import logoDes from "@/assets/logo-des.png";
import logoPrimoCaredent from "@/assets/logo-primo-caredent.png";

const Header = () => {
  return (
    <header className="sticky top-0 z-50 w-full border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
      <div className="container mx-auto flex h-20 items-center justify-between px-4 md:h-24 lg:h-28">
        <div className="flex items-center gap-4 md:gap-8">
          <img 
            src={logoDes} 
            alt="Denti e Salute" 
            className="h-12 w-auto md:h-16 lg:h-20"
          />
          <span className="text-muted-foreground text-2xl md:text-3xl font-light">+</span>
          <img 
            src={logoPrimoCaredent} 
            alt="Primo Caredent" 
            className="h-12 w-auto md:h-16 lg:h-20"
          />
        </div>
        
        <nav className="hidden md:flex items-center gap-6">
          <a 
            href="#perche-primo-up" 
            className="text-sm font-medium text-muted-foreground hover:text-primary transition-colors"
          >
            Perché Primo Up
          </a>
          <a 
            href="#formazione" 
            className="text-sm font-medium text-muted-foreground hover:text-primary transition-colors"
          >
            Formazione
          </a>
          <a 
            href="#migrazione" 
            className="text-sm font-medium text-muted-foreground hover:text-primary transition-colors"
          >
            La tua migrazione
          </a>
          <a 
            href="#faq" 
            className="text-sm font-medium text-muted-foreground hover:text-primary transition-colors"
          >
            FAQ
          </a>
        </nav>
      </div>
    </header>
  );
};

export default Header;
