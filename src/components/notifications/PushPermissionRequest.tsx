import { useState, useEffect } from 'react';
import { Bell, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { usePushNotifications } from '@/hooks/usePushNotifications';
import { useAuth } from '@/contexts/AuthContext';

export function PushPermissionRequest() {
  const { user } = useAuth();
  const { isSupported, isSubscribedForCurrentUser, permission, isLoading, requestPermission } = usePushNotifications();
  const [isDismissed, setIsDismissed] = useState(false);
  const [isRequesting, setIsRequesting] = useState(false);

  // Check if user has already dismissed or subscribed
  useEffect(() => {
    const dismissed = localStorage.getItem('push_permission_dismissed');
    if (dismissed) {
      setIsDismissed(true);
    }
  }, []);

  // Don't show if:
  // - Not supported
  // - Already subscribed for CURRENT USER
  // - Permission denied
  // - User dismissed
  // - Still loading
  // - User not logged in
  if (!isSupported || isSubscribedForCurrentUser || permission === 'denied' || isDismissed || isLoading || !user) {
    return null;
  }

  const handleDismiss = () => {
    localStorage.setItem('push_permission_dismissed', 'true');
    setIsDismissed(true);
  };

  const handleEnable = async () => {
    setIsRequesting(true);
    await requestPermission();
    setIsRequesting(false);
  };

  return (
    <div className="bg-primary/10 border border-primary/20 rounded-lg p-4 mb-4 animate-in slide-in-from-top-2">
      <div className="flex items-start gap-3">
        <div className="bg-primary/20 rounded-full p-2 flex-shrink-0">
          <Bell className="h-5 w-5 text-primary" />
        </div>
        <div className="flex-1 min-w-0">
          <h3 className="font-semibold text-foreground">Attiva le notifiche</h3>
          <p className="text-sm text-muted-foreground mt-1">
            Ricevi aggiornamenti su formazioni, credenziali e novità importanti anche quando l'app è chiusa.
          </p>
          <div className="flex gap-2 mt-3">
            <Button
              size="sm"
              onClick={handleEnable}
              disabled={isRequesting}
            >
              {isRequesting ? 'Attivazione...' : 'Attiva notifiche'}
            </Button>
            <Button
              size="sm"
              variant="ghost"
              onClick={handleDismiss}
            >
              Non ora
            </Button>
          </div>
        </div>
        <Button
          variant="ghost"
          size="icon"
          className="flex-shrink-0 h-8 w-8"
          onClick={handleDismiss}
        >
          <X className="h-4 w-4" />
        </Button>
      </div>
    </div>
  );
}
