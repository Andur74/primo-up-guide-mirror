import { useState, useEffect, useCallback } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';

// VAPID public key - this should match the one in the edge function
const VAPID_PUBLIC_KEY = 'BGWKXrI85sNFtU0b-PLPek2HXNpFUpzK_3wpXHKP3dfwqhZ4BiKiOETn0pbFCe1hhdRWNPIwKJ-J3Bym7_fF2Zw';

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

export function usePushNotifications() {
  const { user } = useAuth();
  const [isSupported, setIsSupported] = useState(false);
  const [isSubscribed, setIsSubscribed] = useState(false);
  const [isSubscribedForCurrentUser, setIsSubscribedForCurrentUser] = useState(false);
  const [permission, setPermission] = useState<NotificationPermission>('default');
  const [isLoading, setIsLoading] = useState(true);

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
      
      // Request notification permission
      const result = await Notification.requestPermission();
      setPermission(result);

      if (result !== 'granted') {
        console.log('Notification permission denied');
        return false;
      }

      // Get service worker registration
      const registration = await navigator.serviceWorker.ready;

      // Check for existing subscription
      let subscription = await registration.pushManager.getSubscription();

      // If no subscription exists, create one
      if (!subscription) {
        const applicationServerKey = urlBase64ToUint8Array(VAPID_PUBLIC_KEY);
        subscription = await registration.pushManager.subscribe({
          userVisibleOnly: true,
          applicationServerKey: applicationServerKey.buffer as ArrayBuffer,
        });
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
  };
}
