import { useState } from "react";
import logoEgolessSales from "@/assets/logo-egoless-sales.jpeg";
import { Link } from "react-router-dom";
import { 
  Settings, LogOut, User, Building2, CheckCircle, Clock, XCircle, Key, 
  MessageCircle, Menu, X, TrendingUp, Calendar, BookOpen, Trophy
} from "lucide-react";
import NotificationBell from "@/components/notifications/NotificationBell";
import { useAuth } from "@/contexts/AuthContext";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { ChangePasswordDialog } from "@/components/profile/ChangePasswordDialog";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";

const ROLE_LABELS: Record<string, string> = {
  tutor: 'Tutor',
  cm: 'Clinic Manager',
  am: 'Area Manager',
  admin: 'Admin',
};

const ROLE_COLORS: Record<string, string> = {
  tutor: 'bg-emerald-500',
  cm: 'bg-blue-500',
  am: 'bg-purple-500',
  admin: 'bg-red-500',
};

const quickActions = [
  {
    to: "/group",
    icon: MessageCircle,
    iconBg: "bg-primary/10",
    iconColor: "text-primary",
    title: "Chat del Gruppo",
    description: "Discuti con il tuo team"
  },
  {
    to: "/leaderboard",
    icon: TrendingUp,
    iconBg: "bg-accent/10",
    iconColor: "text-accent",
    title: "Classifiche",
    description: "Ranking cliniche e gruppi"
  },
  {
    to: "/roleplay",
    icon: Calendar,
    iconBg: "bg-secondary/10",
    iconColor: "text-secondary",
    title: "Role Play",
    description: "Sessioni formative"
  },
  {
    to: "/materials",
    icon: BookOpen,
    iconBg: "bg-violet-500/10",
    iconColor: "text-violet-500",
    title: "Materiali",
    description: "Corsi e risorse"
  },
  {
    to: "/support",
    icon: Trophy,
    iconBg: "bg-amber-500/10",
    iconColor: "text-amber-500",
    title: "Supporto",
    description: "Aiuto e FAQ"
  }
];

const MobileHeader = () => {
  const {
    signOut,
    profile,
    role,
    clinics,
    isAdmin
  } = useAuth();
  const [showPasswordDialog, setShowPasswordDialog] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  
  const handleLogout = async () => {
    await signOut();
  };

  const getActivationStatus = () => {
    if (!profile) return null;
    if (profile.has_primoup_credentials) {
      return {
        label: 'Ha già utenza',
        icon: <CheckCircle className="w-3 h-3" />,
        color: 'bg-gray-100 text-gray-700'
      };
    }
    switch (profile.credentials_status) {
      case 'activated':
        return {
          label: 'Utenza attiva',
          icon: <CheckCircle className="w-3 h-3" />,
          color: 'bg-green-100 text-green-700'
        };
      case 'email_sent':
        return {
          label: 'In attesa attivazione',
          icon: <Clock className="w-3 h-3" />,
          color: 'bg-amber-100 text-amber-700'
        };
      case 'conflict':
        return {
          label: 'Conflitto username',
          icon: <XCircle className="w-3 h-3" />,
          color: 'bg-red-100 text-red-700'
        };
      default:
        return {
          label: 'In elaborazione',
          icon: <Clock className="w-3 h-3" />,
          color: 'bg-gray-100 text-gray-700'
        };
    }
  };

  const activationStatus = getActivationStatus();

  return (
    <header className="sticky top-0 z-40 bg-card/95 backdrop-blur-lg border-b border-border pt-12">
      <div className="flex items-center justify-between h-16 px-4">
        {/* Hamburger Menu */}
        <Sheet open={menuOpen} onOpenChange={setMenuOpen}>
          <SheetTrigger asChild>
            <Button variant="ghost" size="icon" className="w-10 h-10 mr-2 flex-shrink-0">
              <Menu className="h-6 w-6 text-foreground" />
            </Button>
          </SheetTrigger>
          <SheetContent side="left" className="w-80 p-0">
            <SheetHeader className="p-4 border-b bg-gradient-to-r from-primary/10 to-secondary/10">
              <SheetTitle className="text-left">Menu</SheetTitle>
            </SheetHeader>
            <div className="p-4 space-y-2">
              <p className="text-xs text-muted-foreground uppercase tracking-wider mb-3">
                Azioni Rapide
              </p>
              {quickActions.map((action) => (
                <Link
                  key={action.to}
                  to={action.to}
                  onClick={() => setMenuOpen(false)}
                  className="flex items-center gap-3 p-3 rounded-xl hover:bg-muted transition-colors"
                >
                  <div className={`w-10 h-10 rounded-full ${action.iconBg} flex items-center justify-center`}>
                    <action.icon className={`w-5 h-5 ${action.iconColor}`} />
                  </div>
                  <div>
                    <p className="font-medium text-foreground">{action.title}</p>
                    <p className="text-xs text-muted-foreground">{action.description}</p>
                  </div>
                </Link>
              ))}
            </div>
          </SheetContent>
        </Sheet>

        {/* Logo */}
        <Link to="/" className="flex items-center flex-shrink min-w-0 flex-1">
          <img src={logoEgolessSales} alt="Egoless for Sales" className="h-14 w-auto flex-shrink-0" />
        </Link>

        <div className="flex items-center gap-0.5 flex-shrink-0">
          {/* Notification Bell */}
          <NotificationBell />

          {/* User Profile Popover */}
          <Popover>
            <PopoverTrigger asChild>
              <Button variant="ghost" size="icon" className="w-8 h-8 rounded-full hover:bg-muted">
                <User className="h-5 w-5 text-muted-foreground" />
              </Button>
            </PopoverTrigger>
            <PopoverContent align="end" className="w-72 p-4">
              <div className="space-y-4">
                <div className="space-y-1">
                  <h4 className="font-semibold text-sm">Il tuo profilo</h4>
                </div>
                
                {profile && <div className="space-y-3">
                    {/* Nome e Cognome */}
                    <div className="space-y-1">
                      <p className="text-xs text-muted-foreground">Nome e Cognome</p>
                      <p className="text-sm font-medium">
                        {profile.first_name} {profile.last_name}
                      </p>
                    </div>
                    
                    {/* Email */}
                    <div className="space-y-1">
                      <p className="text-xs text-muted-foreground">Email</p>
                      <p className="text-sm">{profile.email}</p>
                    </div>
                    
                    {/* Username Primo Up */}
                    <div className="space-y-1">
                      <p className="text-xs text-muted-foreground">Username Primo Up</p>
                      <p className="text-sm">
                        {profile.primoup_username || <span className="text-muted-foreground italic">
                            {profile.has_primoup_credentials ? 'Già esistente' : 'In generazione...'}
                          </span>}
                      </p>
                    </div>
                    
                    {/* Stato Utenza */}
                    {activationStatus && <div className="space-y-1">
                        <p className="text-xs text-muted-foreground">Stato Utenza</p>
                        <Badge className={`${activationStatus.color} flex items-center gap-1 w-fit`} variant="outline">
                          {activationStatus.icon}
                          {activationStatus.label}
                        </Badge>
                      </div>}
                    
                    {/* Ruolo */}
                    {role && <div className="space-y-1">
                        <p className="text-xs text-muted-foreground">Ruolo</p>
                        <Badge className={`${ROLE_COLORS[role]} text-white`}>
                          {ROLE_LABELS[role]}
                        </Badge>
                      </div>}
                    
                    {/* Cliniche */}
                    {clinics.length > 0 && <div className="space-y-1">
                        <p className="text-xs text-muted-foreground flex items-center gap-1">
                          <Building2 className="w-3 h-3" />
                          {clinics.length === 1 ? 'Clinica' : 'Cliniche'}
                        </p>
                        <div className="space-y-1">
                          {clinics.map(clinic => <p key={clinic.id} className="text-sm font-medium">
                              {clinic.name}
                            </p>)}
                        </div>
                      </div>}
                  </div>}
                  
                  {/* Actions */}
                  <div className="pt-3 border-t space-y-2">
                    <Button 
                      variant="outline" 
                      size="sm" 
                      className="w-full justify-start gap-2"
                      onClick={() => setShowPasswordDialog(true)}
                    >
                      <Key className="w-4 h-4" />
                      Modifica Password
                    </Button>
                    
                    <div className="flex items-start gap-2 p-2 bg-muted/50 rounded-md">
                      <MessageCircle className="w-4 h-4 text-muted-foreground mt-0.5 shrink-0" />
                      <p className="text-xs text-muted-foreground">
                        Per altre modifiche al profilo, contatta l'admin tramite la <Link to="/messages" className="text-primary hover:underline font-medium">messaggistica interna</Link>.
                      </p>
                    </div>
                  </div>
              </div>
            </PopoverContent>
          </Popover>
          
          {/* Change Password Dialog */}
          <ChangePasswordDialog 
            open={showPasswordDialog} 
            onOpenChange={setShowPasswordDialog} 
          />

          {/* Admin Settings - solo per admin */}
          {isAdmin && <Link to="/admin" className="w-8 h-8 flex items-center justify-center rounded-full hover:bg-muted transition-colors">
              <Settings className="h-5 w-5 text-muted-foreground" />
            </Link>}
          
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" size="icon" className="w-8 h-8 rounded-full hover:bg-muted">
                <LogOut className="h-5 w-5 text-muted-foreground" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-48">
              {profile && <>
                  <div className="px-2 py-1.5 text-sm">
                    <p className="font-medium">{profile.first_name} {profile.last_name}</p>
                    <p className="text-xs text-muted-foreground truncate">{profile.email}</p>
                  </div>
                  <DropdownMenuSeparator />
                </>}
              <DropdownMenuItem onClick={handleLogout} className="text-destructive focus:text-destructive cursor-pointer">
                <LogOut className="h-4 w-4 mr-2" />
                Esci
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>
    </header>
  );
};

export default MobileHeader;
