import { useAuth } from "@/contexts/AuthContext";
import { Badge } from "@/components/ui/badge";
import { CheckCircle, Clock, XCircle, Rocket } from "lucide-react";
import { motion } from "framer-motion";

const ActivationStatusBanner = () => {
  const { profile } = useAuth();

  // Non mostrare il banner se l'utente non ha profilo o se ha già PrimoUp attivo
  // (chi ha dichiarato di avere già PrimoUp vedrà lo stato solo nel profilo)
  if (!profile || profile.has_primoup_credentials) return null;

  const getActivationStatus = () => {
    switch (profile.credentials_status) {
      case 'activated':
        return { 
          label: 'Utenza Primo Up attiva', 
          icon: <CheckCircle className="w-5 h-5" />, 
          bgColor: 'bg-green-50 dark:bg-green-900/30',
          textColor: 'text-green-700 dark:text-green-300',
          borderColor: 'border-green-300 dark:border-green-600',
          iconColor: 'text-green-500'
        };
      case 'email_sent':
        return { 
          label: 'Utenza Primo Up in attesa di attivazione', 
          icon: <Clock className="w-5 h-5" />, 
          bgColor: 'bg-amber-50 dark:bg-amber-900/30',
          textColor: 'text-amber-700 dark:text-amber-300',
          borderColor: 'border-amber-300 dark:border-amber-600',
          iconColor: 'text-amber-500'
        };
      case 'conflict':
        return { 
          label: 'Conflitto username - contatta il supporto', 
          icon: <XCircle className="w-5 h-5" />, 
          bgColor: 'bg-red-50 dark:bg-red-900/30',
          textColor: 'text-red-700 dark:text-red-300',
          borderColor: 'border-red-300 dark:border-red-600',
          iconColor: 'text-red-500'
        };
      default:
        return { 
          label: 'Utenza Primo Up in elaborazione', 
          icon: <Rocket className="w-5 h-5" />, 
          bgColor: 'bg-blue-50 dark:bg-blue-900/30',
          textColor: 'text-blue-700 dark:text-blue-300',
          borderColor: 'border-blue-300 dark:border-blue-600',
          iconColor: 'text-blue-500'
        };
    }
  };

  const status = getActivationStatus();

  return (
    <motion.div
      initial={{ opacity: 0, y: -10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3 }}
      className={`${status.bgColor} ${status.borderColor} border rounded-xl p-4 mb-4`}
    >
      <div className="flex items-center gap-3">
        <div className={`${status.iconColor} flex-shrink-0`}>
          {status.icon}
        </div>
        <div className="flex-1">
          <p className={`font-medium ${status.textColor}`}>
            {status.label}
          </p>
          {profile.primoup_username && (
            <p className="text-sm text-muted-foreground mt-0.5">
              Username: <span className="font-mono">{profile.primoup_username}</span>
            </p>
          )}
        </div>
      </div>
    </motion.div>
  );
};

export default ActivationStatusBanner;
