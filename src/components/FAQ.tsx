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
    question: "Cosa devo fare entro le 17:00 del giorno prima?",
    answer: "Entro le ore 17:00 del giorno precedente alla migrazione, assicurati di completare tutti gli inserimenti su Dentalware. L'estrazione dei dati avviene proprio in quel momento, quindi tutto ciò che completi entro le 17:00 sarà migrato correttamente in Primo Up.",
  },
  {
    question: "Cosa succede se ho urgenze dopo le 17:00?",
    answer: "Se per necessità urgenti devi inserire qualcosa dopo le 17:00, potrai reinserirlo il giorno successivo direttamente su Primo Up. Per questo motivo, ti consigliamo di completare tutti gli inserimenti entro l'orario indicato.",
  },
  {
    question: "Quando troverò Primo Up attivo?",
    answer: "La mattina della data di migrazione indicata, Primo Up sarà già attivo e funzionante. Potrai iniziare subito a lavorare con il nuovo gestionale. Il passaggio è immediato e gestito completamente dal team tecnico.",
  },
  {
    question: "Potrò ancora consultare Dentalware?",
    answer: "Sì, Dentalware resterà disponibile in modalità consultazione per un periodo di tempo, permettendoti di accedere ai dati storici quando necessario. Tutti i nuovi inserimenti saranno effettuati su Primo Up.",
  },
  {
    question: "Quando riceverò la formazione?",
    answer: "Le date della formazione verranno comunicate entro 2 settimane dalla data prevista di migrazione della tua clinica. La formazione sarà condotta da tutor dedicati e sarà specifica per le esigenze della tua struttura.",
  },
  {
    question: "A chi mi rivolgo se ho dubbi?",
    answer: "Per qualsiasi dubbio o chiarimento, puoi rivolgerti al tuo referente di zona o contattare il team di supporto Primo Caredent. Durante la formazione ti verranno forniti tutti i contatti utili. Siamo qui per accompagnarvi in questo passaggio.",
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
            Le risposte alle domande più comuni sulla migrazione a Primo Up.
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
