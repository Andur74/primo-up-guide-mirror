import { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { usePushNotifications } from '@/hooks/usePushNotifications';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';
import { RefreshCw, Send, Trash2, Bug, CheckCircle, XCircle, AlertCircle, Bell } from 'lucide-react';

interface DebugInfo {
  swRegistered: boolean;
  swScope: string;
  swScriptURL: string;
  swState: string;
  permission: NotificationPermission;
  subscriptionEndpoint: string;
  subscriptionP256dh: string;
  subscriptionAuth: string;
  isIOS: boolean;
  iosVersion: string;
  isPWA: boolean;
}

interface SwDebugState {
  lastPushEventAt?: number;
  lastPushParsedAt?: number;
  lastPushTitle?: string;
  lastPushBody?: string;
  lastPushUrl?: string;
  lastNotificationShownAt?: number;
  lastNotificationError?: string;
}

export function PushDebugPanel() {
  const { isSupported, isSubscribed, permission, requestPermission, unsubscribe } = usePushNotifications();
  const [debugInfo, setDebugInfo] = useState<DebugInfo | null>(null);
  const [swDebug, setSwDebug] = useState<SwDebugState>({});
  const [isLoading, setIsLoading] = useState(false);
  const [testResult, setTestResult] = useState<string | null>(null);

  const isIOS = /iPad|iPhone|iPod/.test(navigator.userAgent);

  const formatTs = (ts?: number) => (ts ? new Date(ts).toLocaleString('it-IT') : '-');

  useEffect(() => {
    if (!('serviceWorker' in navigator)) return;

    const onMessage = (event: MessageEvent) => {
      const msg = event.data as any;
      if (!msg || typeof msg !== 'object') return;

      switch (msg.type) {
        case 'PUSH_EVENT':
          setSwDebug((prev) => ({
            ...prev,
            lastPushEventAt: typeof msg.ts === 'number' ? msg.ts : Date.now(),
            lastNotificationError: undefined,
          }));
          break;
        case 'PUSH_PARSED':
          setSwDebug((prev) => ({
            ...prev,
            lastPushParsedAt: typeof msg.ts === 'number' ? msg.ts : Date.now(),
            lastPushTitle: msg.payload?.title,
            lastPushBody: msg.payload?.body,
            lastPushUrl: msg.payload?.url,
          }));
          break;
        case 'PUSH_SHOWN':
          setSwDebug((prev) => ({
            ...prev,
            lastNotificationShownAt: typeof msg.ts === 'number' ? msg.ts : Date.now(),
            lastNotificationError: undefined,
          }));
          break;
        case 'PUSH_SHOW_ERROR':
          setSwDebug((prev) => ({
            ...prev,
            lastNotificationError: msg.error ? String(msg.error) : 'Errore sconosciuto',
          }));
          break;
        default:
          break;
      }
    };

    navigator.serviceWorker.addEventListener('message', onMessage);
    return () => navigator.serviceWorker.removeEventListener('message', onMessage);
  }, []);

  const gatherDebugInfo = async () => {
    setIsLoading(true);
    try {
      const info: DebugInfo = {
        swRegistered: false,
        swScope: '-',
        swScriptURL: '-',
        swState: '-',
        permission: Notification.permission,
        subscriptionEndpoint: '-',
        subscriptionP256dh: '-',
        subscriptionAuth: '-',
        isIOS: /iPad|iPhone|iPod/.test(navigator.userAgent),
        iosVersion: '-',
        isPWA:
          window.matchMedia('(display-mode: standalone)').matches ||
          (window.navigator as any).standalone === true,
      };

      // Get iOS version
      const match = navigator.userAgent.match(/OS (\d+)_(\d+)/);
      if (match) {
        info.iosVersion = `${match[1]}.${match[2]}`;
      }

      // Check service worker
      if ('serviceWorker' in navigator) {
        const registration = await navigator.serviceWorker.getRegistration();
        if (registration) {
          info.swRegistered = true;
          info.swScope = registration.scope;
          info.swScriptURL =
            registration.active?.scriptURL ||
            registration.installing?.scriptURL ||
            registration.waiting?.scriptURL ||
            '-';
          info.swState =
            registration.active?.state || registration.installing?.state || registration.waiting?.state || '-';

          // Get push subscription
          if ('pushManager' in registration) {
            const subscription = await registration.pushManager.getSubscription();
            if (subscription) {
              info.subscriptionEndpoint = subscription.endpoint;
              const keys = subscription.toJSON().keys;
              info.subscriptionP256dh = keys?.p256dh || '-';
              info.subscriptionAuth = keys?.auth || '-';
            }
          }
        }
      }

      setDebugInfo(info);
    } catch (error) {
      console.error('Error gathering debug info:', error);
      toast.error('Errore raccolta info debug');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    gatherDebugInfo();
  }, [isSubscribed]);

  const handleResetSubscription = async () => {
    setIsLoading(true);
    try {
      // Unsubscribe first
      await unsubscribe();

      // Clear device ID
      localStorage.removeItem('device_id');

      // Wait a moment
      await new Promise((r) => setTimeout(r, 500));

      // Re-subscribe
      const success = await requestPermission();

      if (success) {
        toast.success('Subscription resettata con successo!');
      } else {
        toast.error('Errore nel reset della subscription');
      }

      // Refresh debug info
      await gatherDebugInfo();
    } catch (error) {
      console.error('Error resetting subscription:', error);
      toast.error('Errore reset subscription');
    } finally {
      setIsLoading(false);
    }
  };

  const handleTestPing = async () => {
    setIsLoading(true);
    setTestResult(null);
    try {
      const { data, error } = await supabase.functions.invoke('send-push-notification', {
        body: {
          title: '🔔 Test Ping',
          body: `Test notifica - ${new Date().toLocaleTimeString('it-IT')}`,
          url: '/support',
          event_type: 'manual',
          // Send only to this device
          device_id: localStorage.getItem('device_id'),
        },
      });

      if (error) {
        console.error('Test ping error:', error);
        setTestResult(`❌ Errore: ${error.message}`);
        toast.error('Errore invio test ping');
      } else {
        console.log('Test ping result:', data);
        setTestResult(`✅ Inviato! Sent: ${data.sent}, Failed: ${data.failed}`);
        toast.success('Test ping inviato!');
      }
    } catch (error) {
      console.error('Test ping exception:', error);
      setTestResult(`❌ Exception: ${String(error)}`);
      toast.error('Errore test ping');
    } finally {
      setIsLoading(false);
    }
  };

  const handleTestPingNoPayload = async () => {
    setIsLoading(true);
    setTestResult(null);
    try {
      const { data, error } = await supabase.functions.invoke('send-push-notification', {
        body: {
          event_type: 'manual',
          no_payload: true,
          url: '/support',
          device_id: localStorage.getItem('device_id'),
          // Keep title/body for logging only
          title: 'Ping (no payload)',
          body: 'Ping (no payload)',
        },
      });

      if (error) {
        console.error('Test ping (no payload) error:', error);
        setTestResult(`❌ Errore (no payload): ${error.message}`);
        toast.error('Errore invio ping (no payload)');
      } else {
        console.log('Test ping (no payload) result:', data);
        setTestResult(`✅ Ping (no payload) inviato! Sent: ${data.sent}, Failed: ${data.failed}`);
        toast.success('Ping (no payload) inviato!');
      }
    } catch (error) {
      console.error('Test ping (no payload) exception:', error);
      setTestResult(`❌ Exception (no payload): ${String(error)}`);
      toast.error('Errore ping (no payload)');
    } finally {
      setIsLoading(false);
    }
  };

  const handleLocalNotification = async () => {
    setIsLoading(true);
    try {
      if (!('serviceWorker' in navigator)) {
        throw new Error('Service Worker non supportato');
      }

      const registration = await navigator.serviceWorker.getRegistration();
      if (!registration) {
        throw new Error('Service Worker non registrato');
      }

      await registration.showNotification('🔔 Test locale', {
        body: 'Se vedi questa, iOS può mostrare le notifiche.',
        icon: '/pwa-192x192.png',
        data: { url: '/support' },
      });

      toast.success('Notifica locale inviata');
    } catch (error) {
      console.error('Local notification error:', error);
      toast.error(`Notifica locale fallita: ${error instanceof Error ? error.message : String(error)}`);
    } finally {
      setIsLoading(false);
    }
  };

  const StatusIcon = ({ ok }: { ok: boolean | null }) => {
    if (ok === null) return <AlertCircle className="h-4 w-4 text-muted-foreground" />;
    return ok ? (
      <CheckCircle className="h-4 w-4 text-primary" />
    ) : (
      <XCircle className="h-4 w-4 text-destructive" />
    );
  };

  // Only show on iOS or if explicitly requested
  if (!isIOS && !window.location.search.includes('debug=push')) {
    return null;
  }

  return (
    <Card className="border-border bg-accent/20">
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center gap-2 text-lg">
          <Bug className="h-5 w-5 text-primary" />
          Debug Notifiche Push
          {debugInfo?.isIOS && (
            <Badge variant="outline" className="ml-2">
              iOS {debugInfo.iosVersion}
            </Badge>
          )}
          {debugInfo?.isPWA && (
            <Badge variant="secondary" className="ml-1">
              PWA
            </Badge>
          )}
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* Quick Status */}
        <div className="grid grid-cols-2 gap-2 text-sm">
          <div className="flex items-center gap-2">
            <StatusIcon ok={isSupported} />
            <span>Push API supportata</span>
          </div>
          <div className="flex items-center gap-2">
            <StatusIcon ok={debugInfo?.swRegistered ?? null} />
            <span>Service Worker</span>
          </div>
          <div className="flex items-center gap-2">
            <StatusIcon ok={permission === 'granted'} />
            <span>Permessi: {permission}</span>
          </div>
          <div className="flex items-center gap-2">
            <StatusIcon ok={isSubscribed} />
            <span>Subscription attiva</span>
          </div>
        </div>

        {/* Detailed Info */}
        {debugInfo && (
          <div className="space-y-2 text-xs font-mono bg-muted/50 p-3 rounded-lg overflow-x-auto">
            <div>
              <span className="text-muted-foreground">SW Scope:</span>{' '}
              <span className="break-all">{debugInfo.swScope}</span>
            </div>
            <div>
              <span className="text-muted-foreground">SW Script:</span>{' '}
              <span className="break-all">{debugInfo.swScriptURL}</span>
            </div>
            <div>
              <span className="text-muted-foreground">SW State:</span>{' '}
              {debugInfo.swState}
            </div>
            <div>
              <span className="text-muted-foreground">Endpoint:</span>{' '}
              <span className="break-all">
                {debugInfo.subscriptionEndpoint.length > 80
                  ? debugInfo.subscriptionEndpoint.substring(0, 80) + '...'
                  : debugInfo.subscriptionEndpoint}
              </span>
            </div>
            <div>
              <span className="text-muted-foreground">P256dh:</span>{' '}
              <span className="break-all">{debugInfo.subscriptionP256dh.substring(0, 30)}...</span>
            </div>
            <div>
              <span className="text-muted-foreground">Auth:</span>{' '}
              {debugInfo.subscriptionAuth.substring(0, 20)}...
            </div>
            <div>
              <span className="text-muted-foreground">Device ID:</span>{' '}
              {localStorage.getItem('device_id') || '-'}
            </div>
          </div>
        )}

        {/* SW Push trace */}
        <div className="text-xs rounded-lg bg-muted/50 p-3 space-y-1">
          <div>
            <span className="text-muted-foreground">Ultimo push event:</span> {formatTs(swDebug.lastPushEventAt)}
          </div>
          <div>
            <span className="text-muted-foreground">Payload parsato:</span> {formatTs(swDebug.lastPushParsedAt)}
          </div>
          <div>
            <span className="text-muted-foreground">Notifica mostrata:</span>{' '}
            {formatTs(swDebug.lastNotificationShownAt)}
          </div>
          {swDebug.lastPushTitle && (
            <div>
              <span className="text-muted-foreground">Titolo:</span> {swDebug.lastPushTitle}
            </div>
          )}
          {swDebug.lastPushBody && (
            <div>
              <span className="text-muted-foreground">Body:</span> {swDebug.lastPushBody}
            </div>
          )}
          {swDebug.lastNotificationError && (
            <div className="text-destructive break-words">
              <span className="font-medium">Errore showNotification:</span> {swDebug.lastNotificationError}
            </div>
          )}
        </div>

        {/* Test Result */}
        {testResult && <div className="text-sm p-2 bg-muted rounded">{testResult}</div>}

        {/* Actions */}
        <div className="flex flex-wrap gap-2">
          <Button variant="outline" size="sm" onClick={gatherDebugInfo} disabled={isLoading}>
            <RefreshCw className={`h-4 w-4 mr-1 ${isLoading ? 'animate-spin' : ''}`} />
            Aggiorna Info
          </Button>

          <Button
            variant="outline"
            size="sm"
            onClick={handleLocalNotification}
            disabled={isLoading || permission !== 'granted'}
          >
            <Bell className="h-4 w-4 mr-1" />
            Test Locale
          </Button>

          <Button variant="outline" size="sm" onClick={handleTestPing} disabled={isLoading || !isSubscribed}>
            <Send className="h-4 w-4 mr-1" />
            Test Ping
          </Button>

          <Button
            variant="outline"
            size="sm"
            onClick={handleTestPingNoPayload}
            disabled={isLoading || !isSubscribed}
          >
            <Send className="h-4 w-4 mr-1" />
            Ping (no payload)
          </Button>

          <Button variant="destructive" size="sm" onClick={handleResetSubscription} disabled={isLoading}>
            <Trash2 className="h-4 w-4 mr-1" />
            Reset Subscription
          </Button>
        </div>

        {/* Help text */}
        <p className="text-xs text-muted-foreground">
          Se il push risulta “inviato” ma non ricevi nulla: 1) verifica “Test Locale”; 2) se “Ultimo push event” resta “-”,
          il push non sta arrivando al dispositivo.
        </p>
      </CardContent>
    </Card>
  );
}
