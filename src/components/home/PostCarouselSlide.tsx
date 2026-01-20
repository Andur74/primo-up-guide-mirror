import { ReactNode } from "react";
import { LucideIcon } from "lucide-react";
import { motion } from "framer-motion";
import DecorativeBackground from "./DecorativeBackground";

interface PostCarouselSlideProps {
  icon?: LucideIcon;
  iconBgClass?: string;
  iconColorClass?: string;
  title: string;
  subtitle?: string;
  children?: ReactNode;
  bgGradient?: string;
  illustration?: ReactNode;
  decorativeVariant?: "yellow" | "violet" | "blue" | "orange" | "sky" | "emerald" | "primary" | "green" | "amber" | "cyan";
  darkTheme?: boolean;
}

const PostCarouselSlide = ({
  icon: Icon,
  iconBgClass = "bg-primary/10",
  iconColorClass = "text-primary",
  title,
  subtitle,
  children,
  bgGradient = "from-primary/5 via-transparent to-transparent",
  illustration,
  decorativeVariant,
  darkTheme = false,
}: PostCarouselSlideProps) => {
  const darkBg = darkTheme ? "bg-slate-900" : "";
  const textColor = darkTheme ? "text-white" : "text-foreground";
  const mutedTextColor = darkTheme ? "text-slate-300" : "text-muted-foreground";
  
  return (
    <div className={`min-h-[280px] max-h-[320px] ${darkBg} bg-gradient-to-br ${bgGradient} p-4 flex flex-col relative overflow-hidden`}>
      {/* Decorative Background */}
      {decorativeVariant && <DecorativeBackground variant={decorativeVariant} dark={darkTheme} />}
      
      {/* Content Container - above decorative elements */}
      <div className="relative z-10 flex flex-col h-full">
        {/* Header with Icon/Illustration */}
        <div className="flex items-start justify-between mb-3">
          <div className="flex items-center gap-4">
            {/* Icon */}
            {Icon && !illustration && (
              <motion.div 
                className={`w-10 h-10 md:w-12 md:h-12 rounded-xl ${iconBgClass} flex items-center justify-center flex-shrink-0 shadow-lg`}
                initial={{ scale: 0.8, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                transition={{ duration: 0.4, delay: 0.1 }}
                whileHover={{ scale: 1.05 }}
              >
                <Icon className={`h-5 w-5 md:h-6 md:w-6 ${iconColorClass}`} />
              </motion.div>
            )}
            
            {/* Custom Illustration */}
            {illustration && (
              <motion.div
                initial={{ scale: 0.8, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                transition={{ duration: 0.4, delay: 0.1 }}
              >
                {illustration}
              </motion.div>
            )}
          </div>
        </div>

        {/* Title */}
        <motion.h3 
          className={`text-lg md:text-xl font-bold ${textColor} mb-2 leading-tight`}
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, delay: 0.2 }}
        >
          {title}
        </motion.h3>

        {/* Subtitle */}
        {subtitle && (
          <motion.p 
            className={`text-xs md:text-sm ${mutedTextColor} mb-3 leading-relaxed`}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4, delay: 0.3 }}
          >
            {subtitle}
          </motion.p>
        )}

        {/* Custom Content */}
        <motion.div 
          className="flex-1 flex flex-col justify-center"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.4, delay: 0.4 }}
        >
          {children}
        </motion.div>
      </div>
    </div>
  );
};

export default PostCarouselSlide;
