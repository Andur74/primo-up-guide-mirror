import { Clock, CheckCircle, Sunrise, RefreshCw, Monitor, Mail, Rocket } from "lucide-react";
import { motion } from "framer-motion";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";

const steps = [
  {
    icon: Rocket,
    title: "Area di Prova Attiva!",
    description: "L'area di prova è pronta da subito! Controlla lo stato di attivazione sulla Home e inizia a esercitarti con tutte le funzionalità viste nei tutorial.",
    highlight: "🚀 Inizia subito a fare prove!",
    isHighlighted: true,
  },
  {
    icon: Clock,
    title: "Dalle 17:00 del giorno prima",
    description: "I dati vengono estratti da Dentalware. Assicurati di aver completato tutti gli inserimenti entro quest'ora.",
    highlight: "Da questo momento NON inserire più nulla su Dentalware.",
    isHighlighted: false,
  },
  {
    icon: CheckCircle,
    title: "Cosa fare entro le 17:00",
    description: "Concludi appuntamenti, pagamenti e dati clinici per garantire che tutti i dati siano migrati correttamente.",
    highlight: null,
    isHighlighted: false,
  },
  {
    icon: Sunrise,
    title: "La mattina della migrazione",
    description: "Troverai Primo Up funzionante e pronto all'uso. Potrai iniziare subito a lavorare sul nuovo sistema.",
    highlight: null,
    isHighlighted: false,
  },
  {
    icon: Monitor,
    title: "E Dentalware?",
    description: "Dentalware resterà accessibile in modalità consultazione per recuperare dati storici quando necessario.",
    highlight: null,
    isHighlighted: false,
  },
  {
    icon: RefreshCw,
    title: "In caso di urgenze dopo le 17:00",
    description: "Se hai necessità di inserire dati urgenti dopo le 17:00, potrai reinserirli il giorno dopo direttamente su Primo Up.",
    highlight: "Non preoccuparti, è un caso raro e gestibile.",
    isHighlighted: false,
  },
];

const PreMigrationSteps = () => {
  return (
    <div className="space-y-4">
      <Accordion type="single" collapsible className="w-full">
        <AccordionItem value="steps" className="border-none">
          <AccordionTrigger className="bg-card rounded-xl px-4 py-3 hover:no-underline hover:bg-card/80 transition-colors">
            <div className="flex items-center gap-3 text-left">
              <div className="p-2 rounded-lg bg-primary/10">
                <Clock className="h-5 w-5 text-primary" />
              </div>
              <div>
                <h3 className="font-semibold text-foreground">Cosa succederà?</h3>
                <p className="text-sm text-muted-foreground">Guida passo-passo alla migrazione</p>
              </div>
            </div>
          </AccordionTrigger>
          <AccordionContent className="pt-4 pb-0">
            <div className="space-y-3">
              {steps.map((step, index) => (
                <motion.div
                  key={index}
                  initial={{ opacity: 0, x: -10 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: index * 0.1 }}
                  className={`rounded-xl p-4 border ${
                    step.isHighlighted 
                      ? 'bg-gradient-to-r from-pink-500/10 to-rose-500/10 border-pink-400/30' 
                      : 'bg-card border-border'
                  }`}
                >
                  <div className="flex gap-3">
                    <div className={`p-2 rounded-lg shrink-0 h-fit ${
                      step.isHighlighted ? 'bg-pink-500/20' : 'bg-primary/10'
                    }`}>
                      <step.icon className={`h-4 w-4 ${step.isHighlighted ? 'text-pink-500' : 'text-primary'}`} />
                    </div>
                    <div className="space-y-1">
                      <h4 className={`font-medium text-sm ${step.isHighlighted ? 'text-pink-600 dark:text-pink-400' : 'text-foreground'}`}>
                        {step.title}
                      </h4>
                      <p className="text-sm text-muted-foreground leading-relaxed">
                        {step.description}
                      </p>
                      {step.highlight && (
                        <p className={`text-xs font-medium mt-2 px-2 py-1 rounded-md inline-block ${
                          step.isHighlighted 
                            ? 'text-pink-600 dark:text-pink-400 bg-pink-500/10' 
                            : 'text-primary bg-primary/5'
                        }`}>
                          {step.highlight}
                        </p>
                      )}
                    </div>
                  </div>
                </motion.div>
              ))}
            </div>
          </AccordionContent>
        </AccordionItem>
      </Accordion>
    </div>
  );
};

export default PreMigrationSteps;
