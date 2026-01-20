import { Card, CardContent } from "@/components/ui/card";
import { Eye, BarChart3, Shield } from "lucide-react";
import { motion } from "framer-motion";

const benefits = [
  {
    icon: Eye,
    title: "Più controllo",
    description: "Una visione completa e coerente della clinica, senza frammentazioni.",
    color: "text-primary",
    bgColor: "bg-primary/10",
    borderColor: "group-hover:border-primary/30",
  },
  {
    icon: BarChart3,
    title: "Più gestione",
    description: "Dati affidabili, meno dispersione, lavoro più fluido e decisioni più semplici.",
    color: "text-secondary",
    bgColor: "bg-secondary/10",
    borderColor: "group-hover:border-secondary/30",
  },
  {
    icon: Shield,
    title: "Più sicurezza",
    description: "Piattaforma interna, aggiornata costantemente, con continuità operativa garantita.",
    color: "text-accent",
    bgColor: "bg-accent/10",
    borderColor: "group-hover:border-accent/30",
  },
];

const WhyPrimoUp = () => {
  return (
    <section id="perche-primo-up" className="py-20 md:py-28 bg-muted/30 pattern-dots relative overflow-hidden">
      <div className="container mx-auto px-4 relative z-10">
        <motion.div 
          className="text-center mb-12"
          initial={{ opacity: 0, y: 30 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: "-100px" }}
          transition={{ duration: 0.6 }}
        >
          <h2 className="text-3xl md:text-4xl font-display text-foreground mb-4">
            Perché Primo Up
          </h2>
          <p className="text-muted-foreground max-w-2xl mx-auto">
            Primo Up nasce dall'esperienza reale di Primo Caredent ed è progettato per sostenere 
            il ruolo di tutto lo staff nella gestione quotidiana.
          </p>
        </motion.div>
        
        <div className="grid md:grid-cols-3 gap-6 md:gap-8 max-w-5xl mx-auto">
          {benefits.map((benefit, index) => (
            <motion.div
              key={index}
              initial={{ opacity: 0, y: 40 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: "-50px" }}
              transition={{ duration: 0.5, delay: index * 0.15 }}
              className="group"
            >
              <Card className={`border-2 border-transparent shadow-lg hover:shadow-2xl transition-all duration-500 bg-card h-full card-hover-3d ${benefit.borderColor}`}>
                <CardContent className="p-8 text-center">
                  <motion.div 
                    className={`inline-flex p-4 rounded-2xl ${benefit.bgColor} mb-6`}
                    whileHover={{ scale: 1.1, rotate: 5 }}
                    transition={{ type: "spring", stiffness: 400 }}
                  >
                    <benefit.icon className={`h-8 w-8 ${benefit.color} icon-float`} />
                  </motion.div>
                  <h3 className="text-xl font-display text-foreground mb-3">
                    {benefit.title}
                  </h3>
                  <p className="text-muted-foreground leading-relaxed">
                    {benefit.description}
                  </p>
                </CardContent>
              </Card>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
};

export default WhyPrimoUp;
