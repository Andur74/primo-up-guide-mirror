import { Clock, CheckCircle, Sunrise, RefreshCw, Mail } from "lucide-react";
import { motion } from "framer-motion";

const instructions = [
  {
    icon: Mail,
    title: "🚀 Area di Prova Attiva!",
    description: "L'area di prova è pronta da subito! Controlla lo stato di attivazione sulla Home e inizia a esercitarti con i tutorial.",
    isHighlighted: true,
  },
  {
    icon: Clock,
    title: "Dalle 17:00 del giorno prima",
    description: "I dati vengono estratti da Dentalware. Assicurati di aver completato tutti gli inserimenti entro quest'ora.",
    isHighlighted: false,
  },
  {
    icon: CheckCircle,
    title: "Completa gli inserimenti entro le 17:00",
    description: "Per garantire che tutti i dati siano migrati correttamente, concludi appuntamenti, pagamenti e dati clinici entro le 17:00.",
    isHighlighted: false,
  },
  {
    icon: Sunrise,
    title: "La mattina della migrazione",
    description: "Troverai Primo Up funzionante e pronto all'uso. Dentalware resterà accessibile in modalità consultazione.",
    isHighlighted: false,
  },
  {
    icon: RefreshCw,
    title: "In caso di urgenze dopo le 17:00",
    description: "Se hai necessità di inserire dati urgenti dopo le 17:00, potrai reinserirli il giorno dopo direttamente su Primo Up.",
    isHighlighted: false,
  },
];

const PreMigrationInstructions = () => {
  return (
    <section className="py-20 md:py-28 gradient-primary">
      <div className="container mx-auto px-4">
        <motion.div 
          className="text-center mb-12"
          initial={{ opacity: 0, y: 30 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: "-100px" }}
          transition={{ duration: 0.6 }}
        >
          <h2 className="text-2xl md:text-4xl font-bold text-primary-foreground mb-4">
            Istruzioni pre-migrazione
          </h2>
          <p className="text-primary-foreground/80 max-w-xl mx-auto">
            Segui questi passaggi per una migrazione fluida. 
            La regola delle 17:00 è fondamentale.
          </p>
        </motion.div>

        <div className="grid md:grid-cols-2 gap-6 max-w-4xl mx-auto">
          {instructions.map((item, index) => (
            <motion.div
              key={index}
              initial={{ opacity: 0, y: 30 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: "-50px" }}
              transition={{ duration: 0.5, delay: index * 0.1 }}
            >
              <div className={`p-6 backdrop-blur-sm rounded-2xl border h-full ${
                item.isHighlighted 
                  ? 'bg-white/25 border-pink-300/40 ring-2 ring-pink-300/30' 
                  : 'bg-white/15 border-white/20'
              }`}>
                <div className="flex items-start gap-4">
                  <div className={`p-3 rounded-xl shrink-0 ${
                    item.isHighlighted ? 'bg-pink-400/30' : 'bg-white/20'
                  }`}>
                    <item.icon className="h-6 w-6 text-primary-foreground" />
                  </div>
                  <div>
                    <h3 className="font-semibold text-primary-foreground mb-2">
                      {item.title}
                    </h3>
                    <p className="text-sm text-primary-foreground/80 leading-relaxed">
                      {item.description}
                    </p>
                  </div>
                </div>
              </div>
            </motion.div>
          ))}
        </div>

        <motion.div 
          className="mt-12 max-w-2xl mx-auto"
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.5, delay: 0.4 }}
        >
          <div className="p-6 bg-white/20 backdrop-blur-sm rounded-2xl text-center border border-white/20">
            <p className="text-primary-foreground/90">
              <strong className="text-primary-foreground">Completa tutto entro le 17:00 del giorno prima.</strong>
              <br />
              Così ogni dato sarà al sicuro nel nuovo sistema.
            </p>
          </div>
        </motion.div>
      </div>
    </section>
  );
};

export default PreMigrationInstructions;
