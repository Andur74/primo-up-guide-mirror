import { useState, useEffect, useCallback } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';

// VAPID public key - MUST match the backend VAPID_PUBLIC_KEY exactly
// NOTE: Keep this in sync with the backend secret to avoid VapidPkHashMismatch
const VAPID_PUBLIC_KEY = 'BGWKXrl85sNFtU0b-PLPek2HXNpFUpzK_3wpXHKP3dfwqhZ4BiKiOETn0pbFCe1hhdRWNPIwKJ-J3Bym7_fF2Zw';

function urlBase64ToUint8Array(base64String: string): Uint8Array {
  const padding = '='.repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding)
    .replace(/-/g, '+')
    .replace(/_/g, '/');

  const rawData = window.atob(base64);
  const outputArray = new Uint8Array(rawData.length);

  for (let i = 0; i < rawData.length; ++i) {
    outputArray[i] = rawData.charCodeAt(i);
  }
  return outputArray;
}

// Ensure we pass an actual ArrayBuffer (not ArrayBufferLike) to PushManager for TS compatibility
function toArrayBuffer(u8: Uint8Array): ArrayBuffer {
  // slice() returns an ArrayBuffer in browsers; we cast for TS which models it as ArrayBufferLike
  return u8.buffer.slice(u8.byteOffset, u8.byteOffset + u8.byteLength) as ArrayBuffer;
}

function arrayBufferToBase64Url(buf: ArrayBuffer): string {
  const bytes = new Uint8Array(buf);
  let binary = '';
  for (let i = 0; i < bytes.length; i++) binary += String.fromCharCode(bytes[i]);
  const base64 = window.btoa(binary);
  return base64.replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '');
}

function normalizeBase64Url(str: string): string {
  return str.trim().replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '');
}

function getSubscriptionVapidKeyB64(subscription: PushSubscription): string | null {
  // Not all browsers expose options.applicationServerKey, so we guard.
  const key = (subscription as unknown as { options?: { applicationServerKey?: ArrayBuffer } })
    .options?.applicationServerKey;
  if (!key) return null;
  return arrayBufferToBase64Url(key);
}

export function usePushNotifications() {
  const { user } = useAuth();
  const [isSupported, setIsSupported] = useState(false);
  const [isSubscribed, setIsSubscribed] = useState(false);
  const [isSubscribedForCurrentUser, setIsSubscribedForCurrentUser] = useState(false);
  const [permission, setPermission] = useState<NotificationPermission>('default');
  const [isLoading, setIsLoading] = useState(true);
  const [lastError, setLastError] = useState<string | null>(null);

  // Check existing subscription - verifies if current user has this subscription
  const checkSubscription = useCallback(async () => {
    try {
      const registration = await navigator.serviceWorker.ready;
      const subscription = await registration.pushManager.getSubscription();
      
      setIsSubscribed(!!subscription);
      
      if (subscription && user) {
        // Verify if this subscription is associated with the current user in DB
        const { data } = await supabase
          .from('push_subscriptions')
          .select('user_id')
          .eq('endpoint', subscription.endpoint)
          .maybeSingle();
        
        const belongsToCurrentUser = data?.user_id === user.id;
        setIsSubscribedForCurrentUser(belongsToCurrentUser);
      } else if (subscription && !user) {
        // Subscription exists but no user logged in
        setIsSubscribedForCurrentUser(false);
      } else {
        // No subscription at all
        setIsSubscribedForCurrentUser(false);
      }
    } catch (error) {
      console.error('Error checking push subscription:', error);
      setIsSubscribedForCurrentUser(false);
    } finally {
      setIsLoading(false);
    }
  }, [user]);

  // Check if push notifications are supported
  useEffect(() => {
    const supported = 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;
    setIsSupported(supported);
    
    if (supported) {
      setPermission(Notification.permission);
      checkSubscription();
    } else {
      setIsLoading(false);
    }
  }, [checkSubscription]);

  // Re-check subscription when user changes
  useEffect(() => {
    if (isSupported && user) {
      checkSubscription();
    }
  }, [user, isSupported, checkSubscription]);

  // Request permission and subscribe
  const requestPermission = useCallback(async (): Promise<boolean> => {
    if (!isSupported) {
      console.log('Push notifications not supported');
      return false;
    }

    try {
      setIsLoading(true);
      setLastError(null);
      
      // Request notification permission
      const result = await Notification.requestPermission();
      setPermission(result);

      if (result !== 'granted') {
        console.log('Notification permission denied');
        return false;
      }

      // Get service worker registration (ensure we have the latest SW)
      const registration = await navigator.serviceWorker.ready;
      try {
        await registration.update();
      } catch {
        // ignore
      }

      const desiredVapidKey = normalizeBase64Url(VAPID_PUBLIC_KEY);
      const applicationServerKeyBytes: Uint8Array = urlBase64ToUint8Array(desiredVapidKey);

      let subscription: PushSubscription | null = null;
      const existing = await registration.pushManager.getSubscription();
      if (existing) {
        const existingKey = getSubscriptionVapidKeyB64(existing);

        // If browser exposes the key and it matches, keep the existing subscription.
        if (existingKey && normalizeBase64Url(existingKey) === desiredVapidKey) {
          subscription = existing;
        } else {
          // Try to fully remove the old subscription (key mismatch)
          try {
            await supabase.from('push_subscriptions').delete().eq('endpoint', existing.endpoint);
          } catch {
            // ignore
          }

          let unsubOk = false;
          try {
            unsubOk = await existing.unsubscribe();
          } catch {
            unsubOk = false;
          }

          // Verify actually removed
          const after = await registration.pushManager.getSubscription();
          if (after) {
            // Still stuck with the old subscription: on iOS this can happen if the PWA isn't refreshed correctly.
            await supabase.from('push_subscriptions').delete().eq('endpoint', after.endpoint);
            setLastError(
              "Ho rilevato una vecchia subscription push legata a una chiave precedente. Su iPhone: rimuovi l'app dalla Home, riavviala (o chiudi/riapri), poi reinstallala e riattiva le notifiche dall'app installata."
            );
            return false;
          }

          if (!unsubOk) {
            // Not fatal if it's actually removed, but keep note.
            console.warn('Push unsubscribe returned false, but subscription appears removed');
          }
        }
      }

      if (!subscription) {
        subscription = await registration.pushManager.subscribe({
          userVisibleOnly: true,
          applicationServerKey: toArrayBuffer(applicationServerKeyBytes),
        });
      }

      // Final safety check (when exposed by browser)
      const finalKey = getSubscriptionVapidKeyB64(subscription);
      if (finalKey && normalizeBase64Url(finalKey) !== desiredVapidKey) {
        await supabase.from('push_subscriptions').delete().eq('endpoint', subscription.endpoint);
        try {
          await subscription.unsubscribe();
        } catch {
          // ignore
        }
        setLastError(
          'La subscription push risulta ancora legata a una chiave non aggiornata. Rimuovi e reinstalla l’app dalla Home e poi riattiva le notifiche.'
        );
        return false;
      }

      // Get subscription details
      const subscriptionJson = subscription.toJSON();
      const p256dh = subscriptionJson.keys?.p256dh || '';
      const auth = subscriptionJson.keys?.auth || '';

      // Generate device ID if not exists
      let deviceId = localStorage.getItem('device_id');
      if (!deviceId) {
        deviceId = crypto.randomUUID();
        localStorage.setItem('device_id', deviceId);
      }

      // Save to database
      const { error } = await supabase
        .from('push_subscriptions')
        .upsert({
          endpoint: subscription.endpoint,
          p256dh,
          auth,
          device_id: deviceId,
          user_id: user?.id || null,
        }, {
          onConflict: 'endpoint',
        });

      if (error) {
        console.error('Error saving push subscription:', error);
        return false;
      }

      // Update local state immediately so banners disappear right after enabling
      setIsSubscribed(true);
      setIsSubscribedForCurrentUser(!!user);
      console.log('Push subscription saved successfully');
      return true;
    } catch (error) {
      console.error('Error requesting push permission:', error);

      // Provide a clearer message for iOS Safari limitations
      const errName = error instanceof DOMException ? error.name : '';
      const errMsg = error instanceof Error ? error.message : String(error);
      if (errName === 'NotAllowedError' || /not\s+allowed|not\s+permitted|permission/i.test(errMsg)) {
        setLastError(
          'Su iPhone le notifiche push funzionano solo se hai installato l\'app (Aggiungi a Home) e poi attivi le notifiche dall\'app installata.'
        );
      } else {
        setLastError('Impossibile completare l\'attivazione delle notifiche su questo dispositivo/browser.');
      }
      return false;
    } finally {
      setIsLoading(false);
    }
  }, [isSupported, user]);

  // Unsubscribe from push notifications
  const unsubscribe = useCallback(async (): Promise<boolean> => {
    try {
      setIsLoading(true);
      
      const registration = await navigator.serviceWorker.ready;
      const subscription = await registration.pushManager.getSubscription();

      if (subscription) {
        // Remove from database
        await supabase
          .from('push_subscriptions')
          .delete()
          .eq('endpoint', subscription.endpoint);

        // Unsubscribe from push manager
        await subscription.unsubscribe();
      }

      setIsSubscribed(false);
      setIsSubscribedForCurrentUser(false);
      return true;
    } catch (error) {
      console.error('Error unsubscribing from push:', error);
      return false;
    } finally {
      setIsLoading(false);
    }
  }, []);

  // Update user_id when user logs in
  useEffect(() => {
    const updateSubscriptionUserId = async () => {
      if (!user || !isSubscribed) return;

      try {
        const registration = await navigator.serviceWorker.ready;
        const subscription = await registration.pushManager.getSubscription();

        if (subscription) {
          const { error } = await supabase
            .from('push_subscriptions')
            .update({ user_id: user.id })
            .eq('endpoint', subscription.endpoint);

          if (!error) {
            setIsSubscribedForCurrentUser(true);
          }
        }
      } catch (error) {
        console.error('Error updating subscription user_id:', error);
      }
    };

    updateSubscriptionUserId();
  }, [user, isSubscribed]);

  return {
    isSupported,
    isSubscribed,
    isSubscribedForCurrentUser,
    permission,
    isLoading,
    requestPermission,
    unsubscribe,
    lastError,
  };
}
