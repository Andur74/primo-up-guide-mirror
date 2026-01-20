import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import { Download, Share, Plus, MoreVertical, Check, Smartphone, Apple, Chrome, ArrowLeft } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";

type Platform = "ios" | "android" | "desktop" | "unknown";

const Install = () => {
  const navigate = useNavigate();
  const [platform, setPlatform] = useState<Platform>("unknown");
  const [isInstalled, setIsInstalled] = useState(false);
  const [deferredPrompt, setDeferredPrompt] = useState<any>(null);

  useEffect(() => {
    // Detect platform
    const userAgent = navigator.userAgent.toLowerCase();
    if (/iphone|ipad|ipod/.test(userAgent)) {
      setPlatform("ios");
    } else if (/android/.test(userAgent)) {
      setPlatform("android");
    } else {
      setPlatform("desktop");
    }

    // Check if already installed
    if (window.matchMedia("(display-mode: standalone)").matches) {
      setIsInstalled(true);
    }

    // Listen for install prompt
    const handleBeforeInstallPrompt = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e);
    };

    window.addEventListener("beforeinstallprompt", handleBeforeInstallPrompt);
    return () => window.removeEventListener("beforeinstallprompt", handleBeforeInstallPrompt);
  }, []);

  const handleInstallClick = async () => {
    if (deferredPrompt) {
      deferredPrompt.prompt();
      const { outcome } = await deferredPrompt.userChoice;
      if (outcome === "accepted") {
        setIsInstalled(true);
      }
      setDeferredPrompt(null);
    }
  };

  if (isInstalled) {
    return (
      <div className="p-4 max-w-lg mx-auto flex flex-col items-center justify-center min-h-[60vh]">
        <motion.div
          initial={{ scale: 0 }}
          animate={{ scale: 1 }}
          className="p-6 bg-success/20 rounded-full mb-6"
        >
          <Check className="h-16 w-16 text-success" />
        </motion.div>
        <h1 className="text-2xl font-display text-foreground text-center mb-2">
          App installata!
        </h1>
        <p className="text-muted-foreground text-center mb-6">
          L'app è stata aggiunta alla tua home screen.
        </p>
        <Button onClick={() => navigate("/")} variant="outline">
          <ArrowLeft className="h-4 w-4 mr-2" />
          Torna alla Home
        </Button>
      </div>
    );
  }

  return (
    <div className="p-4 max-w-lg mx-auto space-y-6 pb-24">
      {/* Pulsante torna indietro */}
      <Button 
        onClick={() => navigate("/")} 
        variant="ghost" 
        size="sm"
        className="flex items-center gap-2 text-muted-foreground hover:text-foreground -ml-2"
      >
        <ArrowLeft className="h-4 w-4" />
        Torna alla Home
      </Button>
      <motion.div
        initial={{ opacity: 0, y: -10 }}
        animate={{ opacity: 1, y: 0 }}
        className="text-center py-6"
      >
        <div className="inline-flex p-4 bg-primary/10 rounded-2xl mb-4">
          <Download className="h-12 w-12 text-primary" />
        </div>
        <h1 className="text-2xl font-display text-foreground mb-2">
          Installa questa app sul tuo telefono
        </h1>
        <p className="text-muted-foreground">
          Aggiungi l'app alla tua home screen per un accesso rapido.
        </p>
      </motion.div>

      {/* Android with install prompt */}
      {deferredPrompt && (
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
        >
          <Button
            onClick={handleInstallClick}
            size="lg"
            className="w-full h-14 text-lg"
          >
            <Download className="h-5 w-5 mr-3" />
            Installa App
          </Button>
        </motion.div>
      )}

      {/* iOS Instructions - show for iOS or show for all if on desktop */}
      {(platform === "ios" || platform === "desktop") && (
        <Card className="border-0 shadow-lg">
          <CardContent className="p-6">
            <div className="flex items-center gap-3 mb-4">
              <Apple className="h-6 w-6 text-foreground" />
              <h2 className="font-display text-lg text-foreground">
                Istruzioni per iPhone/iPad
              </h2>
            </div>
            <ol className="space-y-4">
              <li className="flex items-start gap-4">
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-primary text-primary-foreground font-bold">
                  1
                </span>
                <div>
                  <p className="font-medium text-foreground">Tocca il pulsante Condividi</p>
                  <p className="text-sm text-muted-foreground flex items-center gap-2 mt-1">
                    <Share className="h-4 w-4" /> nella barra di Safari
                  </p>
                </div>
              </li>
              <li className="flex items-start gap-4">
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-primary text-primary-foreground font-bold">
                  2
                </span>
                <div>
                  <p className="font-medium text-foreground">Scorri e seleziona</p>
                  <p className="text-sm text-muted-foreground flex items-center gap-2 mt-1">
                    <Plus className="h-4 w-4" /> "Aggiungi a Home"
                  </p>
                </div>
              </li>
              <li className="flex items-start gap-4">
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-primary text-primary-foreground font-bold">
                  3
                </span>
                <div>
                  <p className="font-medium text-foreground">Conferma toccando "Aggiungi"</p>
                  <p className="text-sm text-muted-foreground mt-1">
                    L'app apparirà nella tua home screen
                  </p>
                </div>
              </li>
            </ol>
          </CardContent>
        </Card>
      )}

      {/* Android instructions - show for Android or show for all if on desktop */}
      {(platform === "android" || platform === "desktop") && (
        <Card className="border-0 shadow-lg">
          <CardContent className="p-6">
            <div className="flex items-center gap-3 mb-4">
              <Smartphone className="h-6 w-6 text-foreground" />
              <h2 className="font-display text-lg text-foreground">
                Istruzioni per Android
              </h2>
            </div>
            <ol className="space-y-4">
              <li className="flex items-start gap-4">
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-primary text-primary-foreground font-bold">
                  1
                </span>
                <div>
                  <p className="font-medium text-foreground">Tocca il menu del browser</p>
                  <p className="text-sm text-muted-foreground flex items-center gap-2 mt-1">
                    <MoreVertical className="h-4 w-4" /> i tre puntini in alto a destra
                  </p>
                </div>
              </li>
              <li className="flex items-start gap-4">
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-primary text-primary-foreground font-bold">
                  2
                </span>
                <div>
                  <p className="font-medium text-foreground">Seleziona "Installa app" o</p>
                  <p className="text-sm text-muted-foreground mt-1">
                    "Aggiungi a schermata Home"
                  </p>
                </div>
              </li>
              <li className="flex items-start gap-4">
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-primary text-primary-foreground font-bold">
                  3
                </span>
                <div>
                  <p className="font-medium text-foreground">Conferma l'installazione</p>
                  <p className="text-sm text-muted-foreground mt-1">
                    L'app apparirà nella tua home screen
                  </p>
                </div>
              </li>
            </ol>
          </CardContent>
        </Card>
      )}

      {/* Desktop-specific instructions */}
      {platform === "desktop" && (
        <Card className="border-0 shadow-lg">
          <CardContent className="p-6">
            <div className="flex items-center gap-3 mb-4">
              <Chrome className="h-6 w-6 text-foreground" />
              <h2 className="font-display text-lg text-foreground">
                Istruzioni per Desktop
              </h2>
            </div>
            <ol className="space-y-4">
              <li className="flex items-start gap-4">
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-primary text-primary-foreground font-bold">
                  1
                </span>
                <div>
                  <p className="font-medium text-foreground">
                    Cerca l'icona di installazione
                  </p>
                  <p className="text-sm text-muted-foreground mt-1">
                    Nella barra degli indirizzi del browser
                  </p>
                </div>
              </li>
              <li className="flex items-start gap-4">
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-primary text-primary-foreground font-bold">
                  2
                </span>
                <div>
                  <p className="font-medium text-foreground">Clicca su "Installa"</p>
                  <p className="text-sm text-muted-foreground mt-1">
                    L'app si aprirà come finestra dedicata
                  </p>
                </div>
              </li>
            </ol>
            {deferredPrompt && (
              <Button
                onClick={handleInstallClick}
                size="lg"
                className="w-full mt-6"
              >
                <Download className="h-5 w-5 mr-2" />
                Installa ora
              </Button>
            )}
          </CardContent>
        </Card>
      )}

      {/* Benefits */}
      <div className="pt-4">
        <h3 className="text-sm font-medium text-muted-foreground uppercase tracking-wide mb-3">
          Vantaggi dell'app
        </h3>
        <ul className="space-y-2 text-sm">
          <li className="flex items-center gap-2 text-foreground">
            <Check className="h-4 w-4 text-success" />
            Accesso rapido dalla home screen
          </li>
          <li className="flex items-center gap-2 text-foreground">
            <Check className="h-4 w-4 text-success" />
            Funziona anche offline
          </li>
          <li className="flex items-center gap-2 text-foreground">
            <Check className="h-4 w-4 text-success" />
            Esperienza fullscreen
          </li>
          <li className="flex items-center gap-2 text-foreground">
            <Check className="h-4 w-4 text-success" />
            Caricamento veloce
          </li>
        </ul>
      </div>
    </div>
  );
};

export default Install;
