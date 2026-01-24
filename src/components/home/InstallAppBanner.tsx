import { useState, useEffect } from "react";
import { motion } from "framer-motion";
import { Download, Smartphone, ChevronRight, X } from "lucide-react";
import { Link } from "react-router-dom";

const InstallAppBanner = () => {
  const [isDismissed, setIsDismissed] = useState(false);
  const [isInstalled, setIsInstalled] = useState(false);

  useEffect(() => {
    // Check if app is running as installed PWA (standalone mode)
    const isStandalone = 
      window.matchMedia('(display-mode: standalone)').matches ||
      (window.navigator as any).standalone === true || // iOS Safari
      document.referrer.includes('android-app://'); // Android TWA

    setIsInstalled(isStandalone);
  }, []);

  // Don't show banner if app is already installed or dismissed
  if (isInstalled || isDismissed) return null;

  return (
    <motion.div
      initial={{ opacity: 0, y: -10 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -10 }}
      className="relative"
    >
      <Link 
        to="/install"
        className="block bg-gradient-to-r from-orange-500 to-orange-600 rounded-xl p-4 shadow-lg hover:from-orange-600 hover:to-orange-700 transition-all duration-300 group"
      >
        <div className="flex items-center gap-3">
          <div className="flex-shrink-0 bg-white/20 rounded-full p-2.5">
            <Smartphone className="h-5 w-5 text-white" />
          </div>
          
          <div className="flex-1 min-w-0">
            <h3 className="font-bold text-white text-base">
              📲 Installa l'app sul tuo telefono!
            </h3>
            <p className="text-white/90 text-sm mt-0.5">
              Accedi più velocemente e non perderti le novità
            </p>
          </div>
          
          <div className="flex-shrink-0 flex items-center gap-2">
            <span className="hidden sm:inline text-white/90 text-sm font-medium">
              Scopri come
            </span>
            <div className="bg-white/20 rounded-full p-1.5 group-hover:bg-white/30 transition-colors">
              <ChevronRight className="h-4 w-4 text-white" />
            </div>
          </div>
        </div>
      </Link>
      
      {/* Pulsante chiudi */}
      <button
        onClick={(e) => {
          e.preventDefault();
          e.stopPropagation();
          setIsDismissed(true);
        }}
        className="absolute -top-2 -right-2 bg-orange-700 hover:bg-orange-800 rounded-full p-1 shadow-md transition-colors"
        aria-label="Chiudi banner"
      >
        <X className="h-3.5 w-3.5 text-white" />
      </button>
    </motion.div>
  );
};

export default InstallAppBanner;
