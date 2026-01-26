import { useState } from 'react';
import { Bell, X, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { usePushNotifications } from '@/hooks/usePushNotifications';
import { toast } from 'sonner';

const PushNotificationBanner = () => {
  const { isSupported, isSubscribedForCurrentUser, permission, isLoading, requestPermission, lastError } = usePushNotifications();
  const [isRequesting, setIsRequesting] = useState(false);
  const [dismissed, setDismissed] = useState(() => {
    // Check if user dismissed the banner in this session
    return sessionStorage.getItem('push_banner_dismissed') === 'true';
  });
  // Don't show if:
  // - Push not supported
  // - Already subscribed for CURRENT USER (not just any user on this browser)
  // - Permission denied (can't ask again)
  // - Still loading
  // - Dismissed in this session
  if (!isSupported || isSubscribedForCurrentUser || permission === 'denied' || isLoading || dismissed) {
    return null;
  }

  const handleEnable = async () => {
    setIsRequesting(true);
    const success = await requestPermission();
    setIsRequesting(false);
    
    if (success) {
      toast.success('Notifiche attivate!', {
        description: 'Riceverai aggiornamenti importanti sul tuo dispositivo',
      });
    } else {
      toast.error('Impossibile attivare le notifiche', {
        description: lastError || 'Controlla le impostazioni del browser',
      });
    }
  };

  const handleDismiss = () => {
    // Only dismiss for this session - will show again next time
    sessionStorage.setItem('push_banner_dismissed', 'true');
    setDismissed(true);
  };

  return (
    <div className="relative bg-gradient-to-r from-primary/10 via-primary/5 to-accent/10 border border-primary/20 rounded-xl p-4 shadow-sm">
      <button
        onClick={handleDismiss}
        className="absolute top-2 right-2 p-1 rounded-full hover:bg-background/50 transition-colors"
        aria-label="Chiudi"
      >
        <X className="h-4 w-4 text-muted-foreground" />
      </button>
      
      <div className="flex items-start gap-3 pr-6">
        <div className="flex-shrink-0 p-2 bg-primary/20 rounded-full">
          <Bell className="h-5 w-5 text-primary" />
        </div>
        
        <div className="flex-1 min-w-0">
          <h3 className="font-semibold text-foreground text-sm">
            Attiva le notifiche push
          </h3>
          <p className="text-xs text-muted-foreground mt-0.5 leading-relaxed">
            Ricevi aggiornamenti su formazioni, messaggi e novità importanti direttamente sul tuo dispositivo.
          </p>
          
          <Button
            onClick={handleEnable}
            disabled={isRequesting}
            size="sm"
            className="mt-3 gap-2"
          >
            {isRequesting ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Attivazione...
              </>
            ) : (
              <>
                <Bell className="h-4 w-4" />
                Attiva notifiche
              </>
            )}
          </Button>
        </div>
      </div>
    </div>
  );
};

export default PushNotificationBanner;
