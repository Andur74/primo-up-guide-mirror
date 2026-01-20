import { motion } from "framer-motion";

interface DecorativeBackgroundProps {
  variant?: "yellow" | "violet" | "blue" | "orange" | "sky" | "emerald" | "primary" | "green" | "amber" | "cyan";
  className?: string;
  dark?: boolean;
}

const colorMap = {
  yellow: { 
    light: { primary: "bg-yellow-400/20", secondary: "bg-amber-300/10", accent: "bg-orange-400/15" },
    dark: { primary: "bg-yellow-500/30", secondary: "bg-amber-400/20", accent: "bg-orange-500/25" }
  },
  violet: { 
    light: { primary: "bg-violet-400/20", secondary: "bg-purple-300/10", accent: "bg-pink-400/15" },
    dark: { primary: "bg-violet-500/30", secondary: "bg-purple-400/20", accent: "bg-pink-500/25" }
  },
  blue: { 
    light: { primary: "bg-blue-400/20", secondary: "bg-cyan-300/10", accent: "bg-sky-400/15" },
    dark: { primary: "bg-blue-500/30", secondary: "bg-cyan-400/20", accent: "bg-sky-500/25" }
  },
  orange: { 
    light: { primary: "bg-orange-400/20", secondary: "bg-amber-300/10", accent: "bg-red-400/15" },
    dark: { primary: "bg-orange-500/30", secondary: "bg-amber-400/20", accent: "bg-red-500/25" }
  },
  sky: { 
    light: { primary: "bg-sky-400/20", secondary: "bg-blue-300/10", accent: "bg-cyan-400/15" },
    dark: { primary: "bg-sky-500/30", secondary: "bg-blue-400/20", accent: "bg-cyan-500/25" }
  },
  emerald: { 
    light: { primary: "bg-emerald-400/20", secondary: "bg-green-300/10", accent: "bg-teal-400/15" },
    dark: { primary: "bg-emerald-500/30", secondary: "bg-green-400/20", accent: "bg-teal-500/25" }
  },
  primary: { 
    light: { primary: "bg-primary/20", secondary: "bg-violet-300/10", accent: "bg-pink-400/15" },
    dark: { primary: "bg-primary/40", secondary: "bg-violet-400/25", accent: "bg-pink-500/30" }
  },
  green: { 
    light: { primary: "bg-green-400/20", secondary: "bg-emerald-300/10", accent: "bg-lime-400/15" },
    dark: { primary: "bg-green-500/30", secondary: "bg-emerald-400/20", accent: "bg-lime-500/25" }
  },
  amber: { 
    light: { primary: "bg-amber-400/20", secondary: "bg-yellow-300/10", accent: "bg-orange-400/15" },
    dark: { primary: "bg-amber-500/30", secondary: "bg-yellow-400/20", accent: "bg-orange-500/25" }
  },
  cyan: { 
    light: { primary: "bg-cyan-400/20", secondary: "bg-blue-300/10", accent: "bg-teal-400/15" },
    dark: { primary: "bg-cyan-500/30", secondary: "bg-blue-400/20", accent: "bg-teal-500/25" }
  },
};

const DecorativeBackground = ({ variant = "primary", className = "", dark = false }: DecorativeBackgroundProps) => {
  const colors = dark ? colorMap[variant].dark : colorMap[variant].light;
  
  return (
    <div className={`absolute inset-0 overflow-hidden pointer-events-none ${className}`}>
      {/* Blob animato in alto a destra */}
      <motion.div
        className={`absolute -top-10 -right-10 w-40 h-40 md:w-56 md:h-56 ${colors.primary} rounded-full blur-3xl`}
        animate={{
          scale: [1, 1.2, 1],
          opacity: [0.5, 0.7, 0.5],
          x: [0, 10, 0],
          y: [0, -10, 0],
        }}
        transition={{
          duration: 8,
          repeat: Infinity,
          ease: "easeInOut",
        }}
      />
      
      {/* Blob animato in basso a sinistra */}
      <motion.div
        className={`absolute -bottom-10 -left-10 w-32 h-32 md:w-44 md:h-44 ${colors.secondary} rounded-full blur-2xl`}
        animate={{
          scale: [1, 1.3, 1],
          opacity: [0.4, 0.6, 0.4],
          x: [0, -10, 0],
          y: [0, 10, 0],
        }}
        transition={{
          duration: 10,
          repeat: Infinity,
          ease: "easeInOut",
          delay: 1,
        }}
      />
      
      {/* Blob centrale/accent */}
      <motion.div
        className={`absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-48 h-48 md:w-64 md:h-64 ${colors.accent} rounded-full blur-3xl`}
        animate={{
          scale: [1, 1.1, 1],
          opacity: [0.2, 0.35, 0.2],
        }}
        transition={{
          duration: 6,
          repeat: Infinity,
          ease: "easeInOut",
          delay: 2,
        }}
      />
      
      {/* Pattern di punti decorativi */}
      <div className="absolute inset-0 opacity-30">
        <svg className="w-full h-full" xmlns="http://www.w3.org/2000/svg">
          <defs>
            <pattern id={`dots-${variant}`} x="0" y="0" width="20" height="20" patternUnits="userSpaceOnUse">
              <circle cx="2" cy="2" r="1" fill="currentColor" className="text-foreground/10" />
            </pattern>
          </defs>
          <rect x="0" y="0" width="100%" height="100%" fill={`url(#dots-${variant})`} />
        </svg>
      </div>
      
      {/* Cerchi decorativi */}
      <motion.div
        className="absolute top-6 left-6 w-4 h-4 rounded-full border-2 border-current opacity-20"
        style={{ borderColor: `hsl(var(--${variant === 'primary' ? 'primary' : variant}))` }}
        animate={{ scale: [1, 1.5, 1], opacity: [0.2, 0.4, 0.2] }}
        transition={{ duration: 3, repeat: Infinity }}
      />
      
      <motion.div
        className="absolute bottom-10 right-10 w-6 h-6 rounded-full border-2 border-current opacity-20"
        style={{ borderColor: `hsl(var(--${variant === 'primary' ? 'primary' : variant}))` }}
        animate={{ scale: [1, 1.3, 1], opacity: [0.2, 0.5, 0.2] }}
        transition={{ duration: 4, repeat: Infinity, delay: 1 }}
      />
      
      {/* Linee diagonali decorative */}
      <motion.div
        className="absolute top-0 right-0 w-32 h-32 opacity-10"
        initial={{ opacity: 0 }}
        animate={{ opacity: 0.1 }}
        transition={{ duration: 1 }}
      >
        <svg viewBox="0 0 100 100" className="w-full h-full">
          <line x1="100" y1="0" x2="0" y2="100" stroke="currentColor" strokeWidth="0.5" className="text-foreground" />
          <line x1="80" y1="0" x2="0" y2="80" stroke="currentColor" strokeWidth="0.5" className="text-foreground" />
          <line x1="60" y1="0" x2="0" y2="60" stroke="currentColor" strokeWidth="0.5" className="text-foreground" />
        </svg>
      </motion.div>
    </div>
  );
};

export default DecorativeBackground;
