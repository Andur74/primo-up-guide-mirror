import { Card, CardContent } from "@/components/ui/card";
import { GraduationCap, Users, Calendar, HeartHandshake } from "lucide-react";
import { motion } from "framer-motion";

const trainingCards = [
  {
    icon: GraduationCap,
    title: "Formazione specifica",
    description: "Ogni clinica riceverà una formazione dedicata nelle settimane precedenti alla migrazione.",
    bgColor: "bg-primary/10",
    color: "text-primary",
    borderColor: "group-hover:border-primary/30",
  },
  {
    icon: Users,
    title: "Tutor dedicati",
    description: "Professionisti formati per affiancarvi e rispondere a ogni vostra domanda.",
    bgColor: "bg-secondary/10",
    color: "text-secondary",
    borderColor: "group-hover:border-secondary/30",
  },
  {
    icon: Calendar,
    title: "Date comunicate in anticipo",
    description: "Riceverete le date della formazione entro 2 settimane dalla data prevista di migrazione.",
    bgColor: "bg-accent/10",
    color: "text-accent",
    borderColor: "group-hover:border-accent/30",
  },
];

const TrainingSupport = () => {
  return (
    <section id="formazione" className="py-20 md:py-28 bg-muted/30 relative overflow-hidden">
      {/* Subtle wave pattern at bottom */}
      <div className="absolute inset-0 pattern-waves pointer-events-none" />
      
      <div className="container mx-auto px-4 relative z-10">
        <motion.div 
          className="text-center mb-12"
          initial={{ opacity: 0, y: 30 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: "-100px" }}
          transition={{ duration: 0.6 }}
        >
          <h2 className="text-3xl md:text-4xl font-display text-foreground mb-4">
            Formazione e supporto dedicati
          </h2>
          <p className="text-muted-foreground max-w-xl mx-auto">
            Saremo sempre al vostro fianco. Ogni clinica avrà un percorso di formazione 
            su misura con tutor dedicati.
          </p>
        </motion.div>

        <div className="grid md:grid-cols-3 gap-6 max-w-4xl mx-auto mb-12">
          {trainingCards.map((card, index) => (
            <motion.div
              key={index}
              initial={{ opacity: 0, y: 40 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: "-50px" }}
              transition={{ duration: 0.5, delay: index * 0.15 }}
              className="group"
            >
              <Card className={`border-2 border-transparent shadow-lg text-center bg-card h-full card-hover-3d ${card.borderColor}`}>
                <CardContent className="p-8">
                  <motion.div 
                    className={`inline-flex p-4 rounded-2xl ${card.bgColor} mb-4`}
                    whileHover={{ scale: 1.1, rotate: -5 }}
                    transition={{ type: "spring", stiffness: 400 }}
                  >
                    <card.icon className={`h-8 w-8 ${card.color}`} />
                  </motion.div>
                  <h3 className="font-display text-lg text-foreground mb-2">{card.title}</h3>
                  <p className="text-sm text-muted-foreground">
                    {card.description}
                  </p>
                </CardContent>
              </Card>
            </motion.div>
          ))}
        </div>

        {/* Reassurance badge */}
        <motion.div 
          className="flex justify-center"
          initial={{ opacity: 0, scale: 0.9 }}
          whileInView={{ opacity: 1, scale: 1 }}
          viewport={{ once: true }}
          transition={{ duration: 0.5, delay: 0.4 }}
        >
          <div className="inline-flex items-center gap-3 px-6 py-4 bg-success/10 rounded-full border border-success/20">
            <HeartHandshake className="h-6 w-6 text-success icon-float" />
            <span className="font-medium text-foreground">
              Saremo sempre al vostro fianco: supporto, affiancamento, spazio per domande.
            </span>
          </div>
        </motion.div>
      </div>
    </section>
  );
};

export default TrainingSupport;
