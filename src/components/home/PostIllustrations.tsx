import { motion } from "framer-motion";

// Illustrazione Lampadina Animata - per "Scopri cosa puoi fare"
export const LightbulbIllustration = () => (
  <div className="relative w-20 h-20 md:w-24 md:h-24">
    {/* Raggi luminosi */}
    <motion.div
      className="absolute inset-0"
      animate={{ rotate: 360 }}
      transition={{ duration: 20, repeat: Infinity, ease: "linear" }}
    >
      {[...Array(8)].map((_, i) => (
        <motion.div
          key={i}
          className="absolute top-1/2 left-1/2 w-1 h-6 md:h-8 bg-gradient-to-t from-yellow-400/60 to-transparent rounded-full origin-bottom"
          style={{
            transform: `translate(-50%, -100%) rotate(${i * 45}deg)`,
          }}
          animate={{ opacity: [0.4, 1, 0.4], scale: [0.9, 1.1, 0.9] }}
          transition={{ duration: 2, repeat: Infinity, delay: i * 0.2 }}
        />
      ))}
    </motion.div>
    
    {/* Cerchio glow */}
    <motion.div
      className="absolute inset-2 rounded-full bg-yellow-400/20 blur-xl"
      animate={{ scale: [1, 1.2, 1], opacity: [0.5, 0.8, 0.5] }}
      transition={{ duration: 2, repeat: Infinity }}
    />
    
    {/* Lampadina centrale */}
    <div className="absolute inset-0 flex items-center justify-center">
      <motion.div
        className="w-12 h-12 md:w-14 md:h-14 rounded-full bg-gradient-to-br from-yellow-300 via-yellow-400 to-amber-500 shadow-lg shadow-yellow-400/50 flex items-center justify-center"
        animate={{ scale: [1, 1.05, 1] }}
        transition={{ duration: 1.5, repeat: Infinity }}
      >
        <svg className="w-6 h-6 md:w-7 md:h-7 text-white" fill="currentColor" viewBox="0 0 24 24">
          <path d="M12 2a7 7 0 00-7 7c0 2.38 1.19 4.47 3 5.74V17a1 1 0 001 1h6a1 1 0 001-1v-2.26c1.81-1.27 3-3.36 3-5.74a7 7 0 00-7-7zm2 15h-4v-1h4v1zm0-3H10v-1.1c-1.73-1-2.9-2.77-3-4.9h10c-.1 2.13-1.27 3.9-3 4.9V14z"/>
        </svg>
      </motion.div>
    </div>
  </div>
);

// Illustrazione Cappello Laurea - per "Formazione"
export const GraduationIllustration = () => (
  <div className="relative w-20 h-20 md:w-24 md:h-24">
    {/* Particelle/Scintille */}
    {[...Array(6)].map((_, i) => (
      <motion.div
        key={i}
        className="absolute w-2 h-2 rounded-full bg-violet-400"
        style={{
          top: `${20 + Math.random() * 60}%`,
          left: `${20 + Math.random() * 60}%`,
        }}
        animate={{
          y: [0, -10, 0],
          opacity: [0, 1, 0],
          scale: [0.5, 1, 0.5],
        }}
        transition={{
          duration: 2,
          repeat: Infinity,
          delay: i * 0.3,
        }}
      />
    ))}
    
    {/* Cerchio di sfondo */}
    <div className="absolute inset-0 rounded-full bg-gradient-to-br from-violet-400/20 to-purple-500/20" />
    
    {/* Icona Cappello */}
    <div className="absolute inset-0 flex items-center justify-center">
      <motion.div
        className="relative"
        animate={{ y: [0, -3, 0] }}
        transition={{ duration: 2, repeat: Infinity }}
      >
        <svg className="w-12 h-12 md:w-14 md:h-14 text-violet-500" fill="currentColor" viewBox="0 0 24 24">
          <path d="M12 3L1 9l4 2.18v6L12 21l7-3.82v-6l2-1.09V17h2V9L12 3zm6.82 6L12 12.72 5.18 9 12 5.28 18.82 9zM17 15.99l-5 2.73-5-2.73v-3.72L12 15l5-2.73v3.72z"/>
        </svg>
        {/* Nappina animata */}
        <motion.div
          className="absolute -top-1 right-0 w-3 h-4 bg-gradient-to-b from-yellow-400 to-amber-500 rounded-full"
          animate={{ rotate: [-15, 15, -15] }}
          transition={{ duration: 1, repeat: Infinity }}
        />
      </motion.div>
    </div>
  </div>
);

// Illustrazione Edificio Clinica - per "La Tua Clinica"
export const ClinicIllustration = () => (
  <div className="relative w-20 h-20 md:w-24 md:h-24">
    {/* Cerchio sfondo */}
    <div className="absolute inset-0 rounded-full bg-gradient-to-br from-blue-400/20 to-cyan-500/20" />
    
    {/* Edificio */}
    <div className="absolute inset-0 flex items-center justify-center">
      <div className="relative">
        <svg className="w-12 h-12 md:w-14 md:h-14 text-blue-500" fill="currentColor" viewBox="0 0 24 24">
          <path d="M12 2L2 7v15h8v-5h4v5h8V7l-10-5zm-2 13H8v-2h2v2zm0-4H8V9h2v2zm4 4h-2v-2h2v2zm0-4h-2V9h2v2zm4 4h-2v-2h2v2zm0-4h-2V9h2v2z"/>
        </svg>
        {/* Pin animato */}
        <motion.div
          className="absolute -top-2 -right-2 w-5 h-5 rounded-full bg-red-500 flex items-center justify-center shadow-lg"
          animate={{ scale: [1, 1.2, 1] }}
          transition={{ duration: 1.5, repeat: Infinity }}
        >
          <svg className="w-3 h-3 text-white" fill="currentColor" viewBox="0 0 24 24">
            <path d="M12 2C8.13 2 5 5.13 5 9c0 5.25 7 13 7 13s7-7.75 7-13c0-3.87-3.13-7-7-7z"/>
          </svg>
        </motion.div>
      </div>
    </div>
  </div>
);

// Illustrazione Campana - per "Remind"
export const BellIllustration = () => (
  <div className="relative w-20 h-20 md:w-24 md:h-24">
    {/* Onde notifica */}
    {[...Array(3)].map((_, i) => (
      <motion.div
        key={i}
        className="absolute inset-0 rounded-full border-2 border-orange-400/40"
        animate={{
          scale: [1, 1.5 + i * 0.3],
          opacity: [0.6, 0],
        }}
        transition={{
          duration: 2,
          repeat: Infinity,
          delay: i * 0.4,
        }}
      />
    ))}
    
    {/* Cerchio sfondo */}
    <div className="absolute inset-0 rounded-full bg-gradient-to-br from-orange-400/20 to-amber-500/20" />
    
    {/* Campana */}
    <div className="absolute inset-0 flex items-center justify-center">
      <motion.div
        animate={{ rotate: [-10, 10, -10] }}
        transition={{ duration: 0.5, repeat: Infinity, repeatDelay: 2 }}
      >
        <svg className="w-12 h-12 md:w-14 md:h-14 text-orange-500" fill="currentColor" viewBox="0 0 24 24">
          <path d="M12 22c1.1 0 2-.9 2-2h-4c0 1.1.9 2 2 2zm6-6v-5c0-3.07-1.64-5.64-4.5-6.32V4c0-.83-.67-1.5-1.5-1.5s-1.5.67-1.5 1.5v.68C7.63 5.36 6 7.92 6 11v5l-2 2v1h16v-1l-2-2z"/>
        </svg>
      </motion.div>
      
      {/* Badge notifica */}
      <motion.div
        className="absolute top-2 right-2 w-5 h-5 rounded-full bg-red-500 flex items-center justify-center text-white text-xs font-bold shadow-lg"
        animate={{ scale: [1, 1.2, 1] }}
        transition={{ duration: 1, repeat: Infinity }}
      >
        3
      </motion.div>
    </div>
  </div>
);

// Illustrazione Chat/Supporto - per "Supporto & FAQ"
export const SupportIllustration = () => (
  <div className="relative w-20 h-20 md:w-24 md:h-24">
    {/* Cerchio sfondo */}
    <div className="absolute inset-0 rounded-full bg-gradient-to-br from-sky-400/20 to-blue-500/20" />
    
    {/* Fumetti chat */}
    <div className="absolute inset-0 flex items-center justify-center">
      <div className="relative">
        {/* Fumetto principale */}
        <motion.div
          className="w-12 h-10 md:w-14 md:h-12 bg-sky-500 rounded-2xl flex items-center justify-center"
          animate={{ y: [0, -2, 0] }}
          transition={{ duration: 2, repeat: Infinity }}
        >
          {/* Dots typing animation */}
          <div className="flex gap-1">
            {[...Array(3)].map((_, i) => (
              <motion.div
                key={i}
                className="w-2 h-2 rounded-full bg-white"
                animate={{ y: [0, -4, 0] }}
                transition={{ duration: 0.6, repeat: Infinity, delay: i * 0.15 }}
              />
            ))}
          </div>
        </motion.div>
        
        {/* Triangolino fumetto */}
        <div className="absolute -bottom-2 left-3 w-0 h-0 border-l-4 border-r-4 border-t-8 border-l-transparent border-r-transparent border-t-sky-500" />
        
        {/* Icona utente piccola */}
        <motion.div
          className="absolute -bottom-3 -right-3 w-7 h-7 rounded-full bg-white shadow-lg flex items-center justify-center"
          animate={{ scale: [1, 1.1, 1] }}
          transition={{ duration: 2, repeat: Infinity, delay: 0.5 }}
        >
          <svg className="w-4 h-4 text-sky-500" fill="currentColor" viewBox="0 0 24 24">
            <path d="M12 12c2.21 0 4-1.79 4-4s-1.79-4-4-4-4 1.79-4 4 1.79 4 4 4zm0 2c-2.67 0-8 1.34-8 4v2h16v-2c0-2.66-5.33-4-8-4z"/>
          </svg>
        </motion.div>
      </div>
    </div>
  </div>
);

// Illustrazione Razzo - per "Inizia Subito"
export const RocketIllustration = () => (
  <div className="relative w-20 h-20 md:w-24 md:h-24">
    {/* Cerchio sfondo */}
    <div className="absolute inset-0 rounded-full bg-gradient-to-br from-emerald-400/20 to-green-500/20" />
    
    {/* Scia del razzo */}
    <motion.div
      className="absolute bottom-2 left-1/2 -translate-x-1/2 w-6 h-10 bg-gradient-to-t from-orange-500/60 via-amber-400/40 to-transparent rounded-full blur-sm"
      animate={{ opacity: [0.5, 1, 0.5], scaleY: [0.8, 1.2, 0.8] }}
      transition={{ duration: 0.5, repeat: Infinity }}
    />
    
    {/* Razzo */}
    <motion.div
      className="absolute inset-0 flex items-center justify-center"
      animate={{ y: [0, -5, 0] }}
      transition={{ duration: 1.5, repeat: Infinity }}
    >
      <svg className="w-12 h-12 md:w-14 md:h-14 text-emerald-500" fill="currentColor" viewBox="0 0 24 24">
        <path d="M12 2.5c-3.31 0-6 2.69-6 6 0 3.5 6 9 6 9s6-5.5 6-9c0-3.31-2.69-6-6-6zm0 8c-1.1 0-2-.9-2-2s.9-2 2-2 2 .9 2 2-.9 2-2 2zM12 1c4.42 0 8 3.58 8 8 0 5.25-8 14-8 14S4 14.25 4 9c0-4.42 3.58-8 8-8z" opacity="0"/>
        <path d="M12 2c-5.5 0-10 7.5-10 11s4.5 5.5 10 5.5 10-1.5 10-5.5S17.5 2 12 2zm0 14c-2.21 0-4-1.79-4-4s1.79-4 4-4 4 1.79 4 4-1.79 4-4 4z" opacity="0"/>
        <path d="M9.19 6.35c-1.21 1.42-2.01 3.23-2.19 5.18l-.98-.72c.38-2.42 1.35-4.62 2.77-6.46l.4 2zm5.62 0l.4-2c1.42 1.84 2.39 4.04 2.77 6.46l-.98.72c-.18-1.95-.98-3.76-2.19-5.18z"/>
        <path d="M12 2C8.13 2 5 5.58 5 10c0 4.26 5 9.46 6.59 10.87.25.22.59.35.94.35h-.06c.35 0 .69-.13.94-.35C15 18.46 20 14.26 20 10c0-4.42-3.13-8-8-8zm0 18.01c-1.29-1.23-6-6.04-6-10.01C6 6.13 8.69 3 12 3s6 3.13 6 7c0 3.97-4.71 8.78-6 10.01z"/>
        <circle cx="12" cy="10" r="3"/>
      </svg>
    </motion.div>
    
    {/* Stelle/sparkles */}
    {[...Array(4)].map((_, i) => (
      <motion.div
        key={i}
        className="absolute w-1.5 h-1.5 rounded-full bg-yellow-400"
        style={{
          top: `${15 + i * 20}%`,
          left: `${10 + (i % 2) * 70}%`,
        }}
        animate={{ opacity: [0, 1, 0], scale: [0.5, 1.5, 0.5] }}
        transition={{ duration: 1.5, repeat: Infinity, delay: i * 0.3 }}
      />
    ))}
  </div>
);

// Illustrazione Sparkles/Benvenuto - per "Benvenuto in Primo Up"
export const WelcomeIllustration = () => (
  <div className="relative w-20 h-20 md:w-24 md:h-24">
    {/* Cerchio sfondo gradient */}
    <motion.div
      className="absolute inset-0 rounded-full bg-gradient-to-br from-primary/30 via-violet-500/20 to-pink-500/20"
      animate={{ rotate: 360 }}
      transition={{ duration: 10, repeat: Infinity, ease: "linear" }}
    />
    
    {/* Scintille orbitanti */}
    {[...Array(5)].map((_, i) => (
      <motion.div
        key={i}
        className="absolute w-3 h-3"
        style={{
          top: '50%',
          left: '50%',
        }}
        animate={{
          rotate: 360,
        }}
        transition={{
          duration: 3 + i,
          repeat: Infinity,
          ease: "linear",
          delay: i * 0.5,
        }}
      >
        <motion.div
          className="w-2 h-2 rounded-full bg-primary"
          style={{
            transform: `translateX(${30 + i * 5}px)`,
          }}
          animate={{ scale: [0.8, 1.2, 0.8], opacity: [0.6, 1, 0.6] }}
          transition={{ duration: 1.5, repeat: Infinity, delay: i * 0.2 }}
        />
      </motion.div>
    ))}
    
    {/* Stella centrale */}
    <div className="absolute inset-0 flex items-center justify-center">
      <motion.div
        animate={{ rotate: [0, 10, -10, 0], scale: [1, 1.1, 1] }}
        transition={{ duration: 3, repeat: Infinity }}
      >
        <svg className="w-10 h-10 md:w-12 md:h-12 text-primary" fill="currentColor" viewBox="0 0 24 24">
          <path d="M12 2l2.4 7.4h7.6l-6 4.6 2.3 7-6.3-4.6-6.3 4.6 2.3-7-6-4.6h7.6z"/>
        </svg>
      </motion.div>
    </div>
  </div>
);

// Illustrazione Benefits/Benefici - per "Perché Primo Up"
export const BenefitsIllustration = () => (
  <div className="relative w-20 h-20 md:w-24 md:h-24">
    {/* Cerchio sfondo */}
    <div className="absolute inset-0 rounded-full bg-gradient-to-br from-green-400/20 to-emerald-500/20" />
    
    {/* Grafico a barre animate */}
    <div className="absolute inset-0 flex items-end justify-center pb-4 gap-1.5">
      {[40, 60, 80, 50, 70].map((height, i) => (
        <motion.div
          key={i}
          className="w-2.5 md:w-3 rounded-t-sm bg-gradient-to-t from-green-500 to-emerald-400"
          initial={{ height: 0 }}
          animate={{ height: `${height}%` }}
          transition={{ duration: 0.8, delay: i * 0.1, repeat: Infinity, repeatType: "reverse", repeatDelay: 2 }}
        />
      ))}
    </div>
    
    {/* Freccia crescita */}
    <motion.div
      className="absolute top-2 right-2"
      animate={{ y: [0, -3, 0] }}
      transition={{ duration: 1, repeat: Infinity }}
    >
      <svg className="w-5 h-5 text-green-500" fill="currentColor" viewBox="0 0 24 24">
        <path d="M7 14l5-5 5 5H7z"/>
      </svg>
    </motion.div>
  </div>
);

// Illustrazione Timeline - per "Come funziona"
export const TimelineIllustration = () => (
  <div className="relative w-20 h-20 md:w-24 md:h-24">
    {/* Cerchio sfondo */}
    <div className="absolute inset-0 rounded-full bg-gradient-to-br from-cyan-400/20 to-blue-500/20" />
    
    {/* Orologio */}
    <div className="absolute inset-0 flex items-center justify-center">
      <motion.div
        className="relative w-12 h-12 md:w-14 md:h-14 rounded-full border-4 border-cyan-500 bg-white/80"
        animate={{ boxShadow: ["0 0 0 0 rgba(34, 211, 238, 0.4)", "0 0 0 10px rgba(34, 211, 238, 0)", "0 0 0 0 rgba(34, 211, 238, 0)"] }}
        transition={{ duration: 2, repeat: Infinity }}
      >
        {/* Lancetta ore */}
        <motion.div
          className="absolute top-1/2 left-1/2 w-1 h-4 bg-cyan-600 rounded-full origin-bottom"
          style={{ transform: "translate(-50%, -100%)" }}
          animate={{ rotate: 360 }}
          transition={{ duration: 12, repeat: Infinity, ease: "linear" }}
        />
        {/* Lancetta minuti */}
        <motion.div
          className="absolute top-1/2 left-1/2 w-0.5 h-5 bg-cyan-400 rounded-full origin-bottom"
          style={{ transform: "translate(-50%, -100%)" }}
          animate={{ rotate: 360 }}
          transition={{ duration: 4, repeat: Infinity, ease: "linear" }}
        />
        {/* Centro */}
        <div className="absolute top-1/2 left-1/2 w-2 h-2 rounded-full bg-cyan-500 -translate-x-1/2 -translate-y-1/2" />
      </motion.div>
    </div>
  </div>
);

// Illustrazione Identità - per "Stessa piattaforma"
export const IdentityIllustration = () => (
  <div className="relative w-20 h-20 md:w-24 md:h-24">
    {/* Cerchio sfondo */}
    <div className="absolute inset-0 rounded-full bg-gradient-to-br from-amber-400/20 to-orange-500/20" />
    
    {/* Impronte digitali stilizzate */}
    <div className="absolute inset-0 flex items-center justify-center">
      <motion.div
        animate={{ scale: [1, 1.05, 1] }}
        transition={{ duration: 2, repeat: Infinity }}
      >
        <svg className="w-12 h-12 md:w-14 md:h-14 text-amber-500" fill="currentColor" viewBox="0 0 24 24">
          <path d="M17.81 4.47c-.08 0-.16-.02-.23-.06C15.66 3.42 14 3 12.01 3c-1.98 0-3.86.47-5.57 1.41-.24.13-.54.04-.68-.2-.13-.24-.04-.55.2-.68C7.82 2.52 9.86 2 12.01 2c2.13 0 3.99.47 6.03 1.52.25.13.34.43.21.67-.09.18-.26.28-.44.28zM3.5 9.72c-.1 0-.2-.03-.29-.09-.23-.16-.28-.47-.12-.7.99-1.4 2.25-2.5 3.75-3.27C9.98 4.04 14 4.03 17.15 5.65c1.5.77 2.76 1.86 3.75 3.25.16.22.11.54-.12.7-.23.16-.54.11-.7-.12-.9-1.26-2.04-2.25-3.39-2.94-2.87-1.47-6.54-1.47-9.4.01-1.36.7-2.5 1.7-3.4 2.96-.08.14-.23.21-.39.21zm6.25 12.07c-.13 0-.26-.05-.35-.15-.87-.87-1.34-1.43-2.01-2.64-.69-1.23-1.05-2.73-1.05-4.34 0-2.97 2.54-5.39 5.66-5.39s5.66 2.42 5.66 5.39c0 .28-.22.5-.5.5s-.5-.22-.5-.5c0-2.42-2.09-4.39-4.66-4.39-2.57 0-4.66 1.97-4.66 4.39 0 1.44.32 2.77.93 3.85.64 1.15 1.08 1.64 1.85 2.42.19.2.19.51 0 .71-.11.1-.24.15-.37.15zm7.17-1.85c-1.19 0-2.24-.3-3.1-.89-1.49-1.01-2.38-2.65-2.38-4.39 0-.28.22-.5.5-.5s.5.22.5.5c0 1.41.72 2.74 1.94 3.56.71.48 1.54.71 2.54.71.24 0 .64-.03 1.04-.1.27-.05.53.13.58.41.05.27-.13.53-.41.58-.57.11-1.07.12-1.21.12zM14.91 22c-.04 0-.09-.01-.13-.02-1.59-.44-2.63-1.03-3.72-2.1-1.4-1.39-2.17-3.24-2.17-5.22 0-1.62 1.38-2.94 3.08-2.94 1.7 0 3.08 1.32 3.08 2.94 0 1.07.93 1.94 2.08 1.94s2.08-.87 2.08-1.94c0-3.77-3.25-6.83-7.25-6.83-2.84 0-5.44 1.58-6.61 4.03-.39.81-.59 1.76-.59 2.8 0 .78.07 2.01.67 3.61.1.26-.03.55-.29.64-.26.1-.55-.04-.64-.29-.49-1.31-.73-2.61-.73-3.96 0-1.2.23-2.29.68-3.24 1.33-2.79 4.28-4.6 7.51-4.6 4.55 0 8.25 3.51 8.25 7.83 0 1.62-1.38 2.94-3.08 2.94s-3.08-1.32-3.08-2.94c0-1.07-.93-1.94-2.08-1.94s-2.08.87-2.08 1.94c0 1.71.66 3.31 1.87 4.51.95.94 1.86 1.46 3.27 1.85.27.07.42.35.35.61-.05.23-.26.38-.47.38z"/>
        </svg>
      </motion.div>
    </div>
    
    {/* Sparkle */}
    <motion.div
      className="absolute top-2 right-2 w-3 h-3"
      animate={{ rotate: 360, scale: [1, 1.3, 1] }}
      transition={{ duration: 2, repeat: Infinity }}
    >
      <svg className="w-full h-full text-amber-400" fill="currentColor" viewBox="0 0 24 24">
        <path d="M12 2l2 7h7l-5.5 4.5 2 7L12 16l-5.5 4.5 2-7L3 9h7z"/>
      </svg>
    </motion.div>
  </div>
);

export default {
  LightbulbIllustration,
  GraduationIllustration,
  ClinicIllustration,
  BellIllustration,
  SupportIllustration,
  RocketIllustration,
  WelcomeIllustration,
  BenefitsIllustration,
  TimelineIllustration,
  IdentityIllustration,
};
