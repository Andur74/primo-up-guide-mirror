import { useState } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { LogOut, User, Settings, Shield, Building2, Key } from 'lucide-react';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Button } from '@/components/ui/button';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Link } from 'react-router-dom';
import { ChangePasswordDialog } from '@/components/profile/ChangePasswordDialog';

const ROLE_LABELS: Record<string, string> = {
  cm: 'Clinic Manager',
  am: 'Area Manager',
  aso: 'ASO',
  rec: 'Reception',
  hq: 'HQ',
  admin: 'Admin',
};

const UserMenu = () => {
  const { user, profile, role, clinics, signOut, isAdmin } = useAuth();
  const [showPasswordDialog, setShowPasswordDialog] = useState(false);

  if (!user) return null;

  const initials = profile 
    ? `${profile.first_name?.[0] || ''}${profile.last_name?.[0] || ''}`.toUpperCase()
    : user.email?.[0]?.toUpperCase() || '?';

  const displayName = profile 
    ? `${profile.first_name || ''} ${profile.last_name || ''}`.trim()
    : user.email;

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" className="relative h-9 w-9 rounded-full">
          <Avatar className="h-9 w-9">
            <AvatarFallback className="bg-primary text-primary-foreground text-sm">
              {initials}
            </AvatarFallback>
          </Avatar>
        </Button>
      </DropdownMenuTrigger>
      
      <DropdownMenuContent className="w-64" align="end" forceMount>
        <DropdownMenuLabel className="font-normal">
          <div className="flex flex-col space-y-2">
            <div className="flex items-center gap-2">
              <p className="text-sm font-medium leading-none">{displayName}</p>
              {role && (
                <Badge variant="secondary" className="text-xs">
                  {ROLE_LABELS[role] || role}
                </Badge>
              )}
            </div>
            <p className="text-xs leading-none text-muted-foreground">
              {user.email}
            </p>
          </div>
        </DropdownMenuLabel>
        
        <DropdownMenuSeparator />
        
        {/* Clinics info */}
        {clinics.length > 0 && (
          <>
            <div className="px-2 py-1.5">
              <p className="text-xs text-muted-foreground mb-1 flex items-center gap-1">
                <Building2 className="w-3 h-3" />
                {clinics.length === 1 ? 'La tua clinica' : 'Le tue cliniche'}
              </p>
              <div className="space-y-0.5">
                {clinics.slice(0, 3).map((clinic) => (
                  <p key={clinic.id} className="text-xs font-medium truncate">
                    {clinic.name}
                  </p>
                ))}
                {clinics.length > 3 && (
                  <p className="text-xs text-muted-foreground">
                    +{clinics.length - 3} altre
                  </p>
                )}
              </div>
            </div>
            <DropdownMenuSeparator />
          </>
        )}
        
        {/* Admin link */}
        {isAdmin && (
          <>
            <DropdownMenuItem asChild>
              <Link to="/admin" className="flex items-center cursor-pointer">
                <Shield className="mr-2 h-4 w-4" />
                Pannello Admin
              </Link>
            </DropdownMenuItem>
            <DropdownMenuSeparator />
          </>
        )}
        
        {/* Change Password */}
        <DropdownMenuItem 
          onClick={() => setShowPasswordDialog(true)}
          className="cursor-pointer"
        >
          <Key className="mr-2 h-4 w-4" />
          Modifica Password
        </DropdownMenuItem>
        
        {/* Logout */}
        <DropdownMenuItem 
          onClick={signOut}
          className="text-destructive focus:text-destructive cursor-pointer"
        >
          <LogOut className="mr-2 h-4 w-4" />
          Esci
        </DropdownMenuItem>
      </DropdownMenuContent>
      
      {/* Password Change Dialog */}
      <ChangePasswordDialog 
        open={showPasswordDialog} 
        onOpenChange={setShowPasswordDialog} 
      />
    </DropdownMenu>
  );
};

export default UserMenu;
