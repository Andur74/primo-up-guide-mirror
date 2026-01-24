import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { HelpCircle } from "lucide-react";
import { motion } from "framer-motion";

const faqItems = [
  {
    question: "Cos'è Egoless 2026?",
    answer: "Egoless 2026 è un programma di formazione commerciale di 5 mesi (Febbraio-Giugno) dedicato ai Clinic Manager. L'obiettivo è migliorare le performance di vendita attraverso tecniche pratiche e role play guidati.",
  },
  {
    question: "Come vengono calcolati i KPI?",
    answer: "I KPI misurano Ticket Fatturato Medio e Accept PV. Il punteggio della clinica è calcolato con la formula: (Δ% Ticket × 0.70) + (Δ% Accept × 0.30), basata su una media mobile a 5 mesi.",
  },
  {
    question: "Cosa sono i Role Play?",
    answer: "Sono sessioni pratiche di simulazione vendita con il tuo tutor. Ti permettono di applicare le tecniche apprese e ricevere feedback immediato in un ambiente sicuro.",
  },
  {
    question: "Dove trovo i materiali formativi?",
    answer: "Tutti i materiali sono disponibili nella sezione 'Materiali' dell'app, organizzati per tema mensile. Puoi accedervi in qualsiasi momento per ripassare i contenuti.",
  },
  {
    question: "Chi è il mio tutor?",
    answer: "Ogni gruppo Egoless ha un tutor dedicato che coordina i role play, fornisce supporto e monitora i progressi. Puoi contattarlo direttamente dalla sezione Messaggi.",
  },
  {
    question: "A chi mi rivolgo per supporto tecnico?",
    answer: "Per problemi con l'app o domande sul programma, usa la sezione Messaggi per contattare il tuo tutor o l'Area Manager. Per urgenze, contatta il supporto Primo Caredent.",
  },
];

const FAQ = () => {
  return (
    <section id="faq" className="py-20 md:py-28 gradient-primary relative overflow-hidden">
      {/* Decorative elements */}
      <div className="absolute inset-0 opacity-10">
        <div className="absolute top-20 left-10 w-32 h-32 border-2 border-white rounded-full" />
        <div className="absolute bottom-20 right-10 w-48 h-48 border-2 border-white rounded-full" />
        <div className="absolute top-1/2 left-1/4 w-16 h-16 border border-white rounded-full" />
      </div>
      
      <div className="container mx-auto px-4 relative z-10">
        <motion.div 
          className="text-center mb-12"
          initial={{ opacity: 0, y: 30 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: "-100px" }}
          transition={{ duration: 0.6 }}
        >
          <motion.div 
            className="inline-flex p-4 rounded-full bg-white/20 mb-6"
            whileHover={{ scale: 1.1, rotate: 10 }}
            transition={{ type: "spring", stiffness: 400 }}
          >
            <HelpCircle className="h-8 w-8 text-primary-foreground" />
          </motion.div>
          <h2 className="text-3xl md:text-4xl font-display text-primary-foreground mb-4">
            Domande frequenti
          </h2>
          <p className="text-primary-foreground/80 max-w-xl mx-auto">
            Le risposte alle domande più comuni su Egoless 2026.
          </p>
        </motion.div>

        <div className="max-w-3xl mx-auto">
          <Accordion type="single" collapsible className="space-y-4">
            {faqItems.map((item, index) => (
              <motion.div
                key={index}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, margin: "-50px" }}
                transition={{ duration: 0.4, delay: index * 0.08 }}
              >
                <AccordionItem 
                  value={`item-${index}`}
                  className="border-0 rounded-xl px-6 bg-card shadow-lg overflow-hidden"
                >
                  <AccordionTrigger className="text-left hover:no-underline py-6 group">
                    <span className="font-display text-foreground pr-4 group-hover:text-primary transition-colors">
                      {item.question}
                    </span>
                  </AccordionTrigger>
                  <AccordionContent className="pb-6 text-muted-foreground leading-relaxed">
                    {item.answer}
                  </AccordionContent>
                </AccordionItem>
              </motion.div>
            ))}
          </Accordion>
        </div>
      </div>
    </section>
  );
};

export default FAQ;
