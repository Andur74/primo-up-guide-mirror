import { Link } from "react-router-dom";
import logoDes from "@/assets/logo-des.png";
import logoPrimoCaredent from "@/assets/logo-primo-caredent.png";
import { motion } from "framer-motion";

const Footer = () => {
  return (
    <footer className="py-16 gradient-primary">
      <div className="container mx-auto px-4">
        <motion.div 
          className="flex flex-col items-center gap-8"
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.5 }}
        >
          <div className="flex items-center gap-6 md:gap-10">
            <img 
              src={logoDes} 
              alt="Denti e Salute" 
              className="h-16 md:h-24 lg:h-28 w-auto brightness-0 invert"
            />
            <span className="text-primary-foreground/60 text-3xl md:text-4xl font-light">+</span>
            <img 
              src={logoPrimoCaredent} 
              alt="Primo Caredent" 
              className="h-16 md:h-24 lg:h-28 w-auto brightness-0 invert"
            />
          </div>
          
          <div className="flex items-center gap-4 text-sm text-primary-foreground/70">
            <p className="text-center">
              © {new Date().getFullYear()} Denti e Salute & Primo Caredent. 
              Tutti i diritti riservati.
            </p>
            <span className="text-primary-foreground/40">|</span>
            <Link 
              to="/admin" 
              className="hover:text-primary-foreground transition-colors"
            >
              Admin
            </Link>
          </div>
        </motion.div>
      </div>
    </footer>
  );
};

export default Footer;
