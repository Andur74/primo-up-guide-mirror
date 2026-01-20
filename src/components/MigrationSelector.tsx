import { useState, useEffect } from "react";
import { Check, Copy, Clock, Calendar, Sunrise, Sparkles, AlertTriangle, Mail } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useClinicsQuery } from "@/hooks/useClinicsData";
import { useToast } from "@/hooks/use-toast";
import { motion, AnimatePresence } from "framer-motion";

// Confetti component
const Confetti = () => {
  const colors = ['bg-primary', 'bg-secondary', 'bg-accent', 'bg-success', 'bg-warning'];
  
  return (
    <div className="absolute inset-0 pointer-events-none overflow-hidden">
      {[...Array(20)].map((_, i) => (
        <motion.div
          key={i}
          className={`absolute w-3 h-3 ${colors[i % colors.length]} rounded-full`}
          style={{ left: `${Math.random() * 100}%` }}
          initial={{ y: 0, opacity: 1, scale: 0 }}
          animate={{ 
            y: -500, 
            opacity: 0, 
            scale: 1,
            x: (Math.random() - 0.5) * 200,
            rotate: Math.random() * 720
          }}
          transition={{ 
            duration: 2 + Math.random(), 
            ease: "easeOut",
            delay: Math.random() * 0.3
          }}
        />
      ))}
    </div>
  );
};

const MigrationSelector = () => {
  const [selectedClinic, setSelectedClinic] = useState<string>("");
  const [copied, setCopied] = useState(false);
  const [showConfetti, setShowConfetti] = useState(false);
  const { toast } = useToast();
  
  const { data: clinics = [] } = useClinicsQuery();
  const selectedClinicData = clinics.find(c => c.clinic === selectedClinic);

  const handleClinicSelect = (clinic: string) => {
    setSelectedClinic(clinic);
    setShowConfetti(true);
    setTimeout(() => setShowConfetti(false), 2000);
  };

  const handleCopyReminder = () => {
    const reminderText = `📋 PROMEMORIA MIGRAZIONE PRIMO UP

⏰ Entro le ore 17:00 del giorno prima della migrazione:
- Completa tutti gli inserimenti su Dentalware
- I dati inseriti entro le 17:00 saranno importati in Primo Up

✅ La mattina della migrazione:
- Primo Up sarà attivo e funzionante
- Dentalware resterà disponibile in consultazione

📞 Per dubbi: contatta il tuo referente di zona`;

    navigator.clipboard.writeText(reminderText);
    setCopied(true);
    toast({
      title: "Promemoria copiato!",
      description: "Puoi incollarlo dove preferisci.",
    });
    setTimeout(() => setCopied(false), 2000);
  };

  const scrollToFaq = () => {
    document.getElementById('faq')?.scrollIntoView({ behavior: 'smooth' });
  };

  return (
    <section id="migrazione" className="py-20 md:py-28 relative overflow-hidden">
      {/* Gradient background */}
      <div className="absolute inset-0 bg-gradient-to-br from-primary/5 via-background to-secondary/5" />
      <div className="absolute inset-0 pattern-dots opacity-30" />
      
      <div className="container mx-auto px-4 relative z-10">
        <motion.div 
          className="text-center mb-12"
          initial={{ opacity: 0, y: 30 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: "-100px" }}
          transition={{ duration: 0.6 }}
        >
          <h2 className="text-3xl md:text-4xl font-display text-foreground mb-4">
            La tua migrazione
          </h2>
          <p className="text-muted-foreground max-w-xl mx-auto">
            Seleziona la tua clinica per scoprire quando avverrà la migrazione 
            e cosa fare prima, durante e dopo.
          </p>
        </motion.div>

        <div className="max-w-3xl mx-auto">
          <Card className="border-0 shadow-2xl bg-card/95 backdrop-blur relative overflow-hidden">
            {showConfetti && <Confetti />}
            
            <CardContent className="p-6 md:p-10">
              {/* Dropdown */}
              <div className="mb-8">
                <label className="block text-sm font-medium text-foreground mb-3">
                  Seleziona la tua clinica
                </label>
                <Select value={selectedClinic} onValueChange={handleClinicSelect}>
                  <SelectTrigger className="w-full h-14 text-base bg-background border-2 hover:border-primary/50 transition-colors">
                    <SelectValue placeholder="Cerca la tua clinica…" />
                  </SelectTrigger>
                  <SelectContent className="bg-popover z-50">
                    {clinics.map((clinic) => (
                      <SelectItem 
                        key={clinic.clinic} 
                        value={clinic.clinic}
                        className="py-3"
                      >
                        {clinic.clinic}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              {/* Results */}
              <AnimatePresence mode="wait">
                {selectedClinicData ? (
                  <motion.div 
                    key="results"
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -20 }}
                    className="space-y-6"
                  >
                    {/* Date badge */}
                    <motion.div 
                      className="flex items-center justify-center gap-4 p-6 bg-gradient-to-r from-primary/10 to-secondary/10 rounded-2xl border border-primary/20"
                      initial={{ scale: 0.9 }}
                      animate={{ scale: 1 }}
                      transition={{ type: "spring", stiffness: 300 }}
                    >
                      <div className="p-3 bg-primary/20 rounded-xl">
                        <Calendar className="h-8 w-8 text-primary" />
                      </div>
                      <div>
                        <p className="text-sm text-muted-foreground">Data di migrazione</p>
                        <p className="text-3xl md:text-4xl font-display text-primary">
                          {selectedClinicData.date}
                        </p>
                      </div>
                      <Sparkles className="h-6 w-6 text-accent animate-pulse" />
                    </motion.div>

                    {/* Alert box - enhanced */}
                    <motion.div 
                      className="p-6 bg-warning/10 border-2 border-warning/40 rounded-2xl pulse-alert"
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      transition={{ delay: 0.2 }}
                    >
                      <div className="flex items-start gap-4">
                        <div className="p-2 bg-warning/20 rounded-xl shrink-0">
                          <AlertTriangle className="h-6 w-6 text-warning" />
                        </div>
                        <div>
                          <h4 className="text-lg font-display text-foreground mb-2 flex items-center gap-2">
                            ⏰ Ricorda – Regola delle 17:00
                          </h4>
                          <p className="text-foreground leading-relaxed">
                            <strong>La sera prima della migrazione,</strong>{" "}
                            completa tutti gli inserimenti su Dentalware entro le ore 17:00.
                          </p>
                          <p className="text-muted-foreground mt-2">
                            Tutti i dati inseriti <strong className="text-primary">entro le 17:00 saranno migrati</strong> in Primo Up.
                          </p>
                          <p className="text-sm text-muted-foreground mt-3 italic">
                            Rispettando questo orario, ogni dato sarà al sicuro.
                          </p>
                        </div>
                      </div>
                    </motion.div>

                    {/* Timeline */}
                    <div className="pt-4">
                      <h4 className="text-lg font-display text-foreground mb-6 text-center">
                        Cosa succede
                      </h4>
                      <div className="relative">
                        {/* Timeline line */}
                        <div className="absolute left-8 top-0 bottom-0 w-0.5 bg-gradient-to-b from-secondary via-warning to-success md:left-1/2 md:-translate-x-1/2" />
                        
                        {/* Area di Prova Attiva */}
                        <motion.div 
                          className="relative flex items-start gap-4 pb-8 md:justify-center"
                          initial={{ opacity: 0, x: -20 }}
                          animate={{ opacity: 1, x: 0 }}
                          transition={{ delay: 0.3 }}
                        >
                          <div className="relative z-10 flex h-16 w-16 shrink-0 items-center justify-center rounded-full bg-secondary text-secondary-foreground shadow-lg">
                            <Sparkles className="h-6 w-6" />
                          </div>
                          <div className="pt-2 md:w-64">
                            <p className="font-semibold text-foreground">Area di Prova Attiva! 🚀</p>
                            <p className="text-sm text-muted-foreground">
                              Controlla lo <strong className="text-primary">stato di attivazione sulla Home</strong> e inizia subito a esercitarti con i tutorial!
                            </p>
                            <div className="flex items-center gap-1.5 mt-2 text-xs text-primary bg-primary/10 rounded-full px-2 py-1 w-fit">
                              <Mail className="h-3 w-3" />
                              <span>Prova tutto prima del Go-Live!</span>
                            </div>
                          </div>
                        </motion.div>

                        {/* T-1 */}
                        <motion.div 
                          className="relative flex items-start gap-4 pb-8 md:justify-center"
                          initial={{ opacity: 0, x: -20 }}
                          animate={{ opacity: 1, x: 0 }}
                          transition={{ delay: 0.4 }}
                        >
                          <div className="relative z-10 flex h-16 w-16 shrink-0 items-center justify-center rounded-full bg-warning shadow-lg">
                            <Clock className="h-6 w-6 text-warning-foreground" />
                          </div>
                          <div className="pt-2 md:w-64">
                            <p className="font-semibold text-foreground">T-1 dalle ore 17:00</p>
                            <p className="text-sm text-muted-foreground">
                              Estrazione dati da Dentalware. <strong>STOP inserimenti.</strong>
                            </p>
                          </div>
                        </motion.div>

                        {/* T0 */}
                        <motion.div 
                          className="relative flex items-start gap-4 md:justify-center"
                          initial={{ opacity: 0, x: -20 }}
                          animate={{ opacity: 1, x: 0 }}
                          transition={{ delay: 0.5 }}
                        >
                          <div className="relative z-10 flex h-16 w-16 shrink-0 items-center justify-center rounded-full bg-success text-success-foreground shadow-lg">
                            <Sunrise className="h-6 w-6" />
                          </div>
                          <div className="pt-2 md:w-64">
                            <p className="font-semibold text-foreground">Mattina migrazione</p>
                            <p className="text-sm text-muted-foreground">
                              Primo Up attivo! Dentalware solo in visione.
                            </p>
                          </div>
                        </motion.div>
                      </div>
                    </div>

                    {/* Copy button */}
                    <div className="flex flex-col sm:flex-row gap-4 pt-4">
                      <Button 
                        variant="outline" 
                        onClick={handleCopyReminder}
                        className="flex-1 h-12 border-2"
                      >
                        {copied ? (
                          <>
                            <Check className="mr-2 h-4 w-4 text-success" />
                            Copiato!
                          </>
                        ) : (
                          <>
                            <Copy className="mr-2 h-4 w-4" />
                            Copia promemoria
                          </>
                        )}
                      </Button>
                      <Button 
                        variant="ghost" 
                        onClick={scrollToFaq}
                        className="flex-1 h-12"
                      >
                        Ho domande →
                      </Button>
                    </div>
                  </motion.div>
                ) : (
                  <motion.div 
                    key="empty"
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    className="text-center py-8 text-muted-foreground"
                  >
                    <Calendar className="h-12 w-12 mx-auto mb-4 opacity-30" />
                    <p>Seleziona la tua clinica per vedere la data di migrazione</p>
                  </motion.div>
                )}
              </AnimatePresence>
            </CardContent>
          </Card>
        </div>
      </div>
    </section>
  );
};

export default MigrationSelector;
