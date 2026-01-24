import { NavLink, useLocation } from "react-router-dom";
import { Home, Users, Building2, BookOpen, MessageCircle, UserCog } from "lucide-react";
import { cn } from "@/lib/utils";
import { motion } from "framer-motion";
import { useUnreadMessagesCount } from "@/hooks/useMessages";
import { useAuth } from "@/contexts/AuthContext";

const BottomNav = () => {
  const location = useLocation();
  const unreadCount = useUnreadMessagesCount();
  const { role } = useAuth();
  
  const isTutor = role === 'tutor';
  const isAdmin = role === 'admin';
  const isAM = role === 'am';
  
  // Base nav items for Egoless 2026
  const navItems = [
    {
      to: "/",
      icon: Home,
      label: "Home"
    },
    {
      to: "/group",
      icon: Users,
      // AM vede "La mia Area" invece di "Gruppo e Classifiche"
      label: isAM ? "La mia Area" : "Gruppo e Classifiche"
    },
    // "La mia Clinica" visibile solo a non-AM
    ...(!isAM ? [{
      to: "/leaderboard",
      icon: Building2,
      label: "La mia Clinica"
    }] : []),
    {
      to: "/materials",
      icon: BookOpen,
      label: "Materiali"
    },
    {
      to: "/messages",
      icon: MessageCircle,
      label: "Messaggi"
    }
  ];
  
  // Add tutor admin link for tutors
  if (isTutor) {
    navItems.push({
      to: "/tutor-admin",
      icon: UserCog,
      label: "Area Tutor"
    });
  }
  return (
    <nav className="fixed bottom-0 left-0 right-0 z-50 bg-card/95 backdrop-blur-lg border-t border-border safe-area-bottom">
      <div className="flex items-center justify-around h-16 max-w-lg mx-auto px-2">
        {navItems.map(item => {
          const isActive = location.pathname === item.to;
          const Icon = item.icon;
          return (
              <NavLink 
                key={item.to} 
                to={item.to} 
                className="relative flex flex-col items-center justify-start flex-1 h-full pt-2 pb-1 group"
              >
              <div className="relative">
                {isActive && (
                  <motion.div 
                    layoutId="bottomNavIndicator" 
                    className="absolute -inset-2 bg-primary/10 rounded-xl" 
                    transition={{
                      type: "spring",
                      stiffness: 500,
                      damping: 30
                    }} 
                  />
                )}
                <Icon className={cn(
                  "relative z-10 h-5 w-5 transition-colors duration-200", 
                  isActive ? "text-primary" : "text-muted-foreground group-hover:text-foreground"
                )} />
                {item.to === '/messages' && unreadCount > 0 && (
                  <span className="absolute -top-1 -right-1 bg-destructive text-destructive-foreground text-[9px] font-bold rounded-full h-4 min-w-4 flex items-center justify-center px-1">
                    {unreadCount > 9 ? '9+' : unreadCount}
                  </span>
                )}
              </div>
              <span className={cn(
                "text-[10px] mt-1 font-medium transition-colors duration-200 text-center", 
                isActive ? "text-primary" : "text-muted-foreground group-hover:text-foreground"
              )}>
                {item.label}
              </span>
            </NavLink>
          );
        })}
      </div>
    </nav>
  );
};

export default BottomNav;