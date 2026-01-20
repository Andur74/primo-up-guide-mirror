import { useState } from "react";
import logoPrimoCaredent from "@/assets/logo-primo-caredent.png";
import logoDes from "@/assets/logo-des.png";
import { Link } from "react-router-dom";
import { Settings, LogOut, User, Building2, CheckCircle, Clock, XCircle, Key, MessageCircle } from "lucide-react";
import NotificationBell from "@/components/notifications/NotificationBell";
import { GlobalSearchTrigger } from "@/components/search/GlobalSearch";
import { useAuth } from "@/contexts/AuthContext";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { ChangePasswordDialog } from "@/components/profile/ChangePasswordDialog";
const ROLE_LABELS: Record<string, string> = {
  cm: 'Clinic Manager',
  am: 'Area Manager',
  aso: 'ASO',
  rec: 'Reception',
  hq: 'HQ',
  admin: 'Admin',
  medico: 'Medico',
  tutor_commerciale: 'Tutor Commerciale',
};
const ROLE_COLORS: Record<string, string> = {
  cm: 'bg-blue-500',
  am: 'bg-purple-500',
  aso: 'bg-green-500',
  rec: 'bg-orange-500',
  hq: 'bg-gray-500',
  admin: 'bg-red-500',
  medico: 'bg-teal-500',
  tutor_commerciale: 'bg-pink-500',
};
const MobileHeader = () => {
  const {
    signOut,
    profile,
    role,
    clinics,
    isAdmin
  } = useAuth();
  const [showPasswordDialog, setShowPasswordDialog] = useState(false);
  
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
  return <header className="sticky top-0 z-40 bg-card/95 backdrop-blur-lg border-b border-border pt-12">
      <div className="flex items-center justify-between h-16 px-4">
        <Link to="/" className="flex items-center gap-2 flex-shrink min-w-0">
          <img src={logoDes} alt="Denti e Salute" className="h-9 w-auto flex-shrink-0" />
          <img src={logoPrimoCaredent} alt="Primo Caredent" className="h-9 w-auto flex-shrink-0" />
        </Link>

        <div className="flex items-center gap-0.5 flex-shrink-0">
          {/* Global Search */}
          <GlobalSearchTrigger />
          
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
    </header>;
};
export default MobileHeader;