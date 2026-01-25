import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { Database } from '@/integrations/supabase/types';
import { Users, Search, Building2, Mail, Trash2, Loader2, CheckCircle, Clock, AlertCircle, Send, FileText, Shield, XCircle, Eye, Bell, BellOff, Download } from 'lucide-react';
import UserDetailsDialog from './UserDetailsDialog';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { exportUsersToExcel } from '@/lib/excelExport';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Checkbox } from '@/components/ui/checkbox';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from '@/components/ui/alert-dialog';
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from '@/components/ui/tooltip';
import { useToast } from '@/hooks/use-toast';
import { format } from 'date-fns';
import { it } from 'date-fns/locale';

interface UserWithDetails {
  id: string;
  first_name: string | null;
  last_name: string | null;
  email: string | null;
  created_at: string;
  role?: string;
  clinics?: string[];
  clinicIds?: string[];
  // Primo Up credentials fields
  fiscal_code?: string | null;
  has_primoup_credentials?: boolean;
  primoup_username?: string | null;
  primoup_password?: string | null;
  credentials_status?: string | null;
  welcome_email_sent_at?: string | null;
  activation_confirmed_at?: string | null;
  // Push notification
  hasPushSubscription?: boolean;
  // Egoless group
  egolessGroup?: string | null;
}

const ROLE_LABELS: Record<string, string> = {
  tutor: 'Tutor',
  cm: 'Clinic Manager',
  am: 'Area Manager',
  hq: 'Sede Centrale',
  admin: 'Admin',
};

const ROLE_COLORS: Record<string, string> = {
  tutor: 'bg-emerald-500',
  cm: 'bg-blue-500',
  am: 'bg-purple-500',
  hq: 'bg-indigo-500',
  admin: 'bg-red-500',
};

const CREDENTIALS_STATUS_CONFIG: Record<string, { label: string; color: string; icon: React.ReactNode }> = {
  not_needed: { label: 'Ha già utenza', color: 'bg-gray-100 text-gray-700', icon: <CheckCircle className="w-3 h-3" /> },
  pending_generation: { label: 'In attesa', color: 'bg-yellow-100 text-yellow-700', icon: <Clock className="w-3 h-3" /> },
  conflict: { label: 'Conflitto', color: 'bg-red-100 text-red-700', icon: <AlertCircle className="w-3 h-3" /> },
  email_sent: { label: 'Email inviata', color: 'bg-blue-100 text-blue-700', icon: <Mail className="w-3 h-3" /> },
  activated: { label: 'Attivato', color: 'bg-green-100 text-green-700', icon: <CheckCircle className="w-3 h-3" /> },
};

const UsersManager = () => {
  const { isAdmin } = useAuth();
  const { toast } = useToast();
  const [users, setUsers] = useState<UserWithDetails[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [deletingUserId, setDeletingUserId] = useState<string | null>(null);
  const [activatingUserId, setActivatingUserId] = useState<string | null>(null);
  const [changingRoleUserId, setChangingRoleUserId] = useState<string | null>(null);
  const [sendingReportLoading, setSendingReportLoading] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [roleFilter, setRoleFilter] = useState<string>('all');
  const [credentialsFilter, setCredentialsFilter] = useState<string>('all');
  const [selectedUser, setSelectedUser] = useState<UserWithDetails | null>(null);
  const [isUserDetailsOpen, setIsUserDetailsOpen] = useState(false);
  
  // Cleanup orphaned email state
  const [cleanupEmailOpen, setCleanupEmailOpen] = useState(false);
  const [cleanupEmail, setCleanupEmail] = useState('');
  const [cleanupLoading, setCleanupLoading] = useState(false);

  const fetchUsers = async () => {
    // Fetch profiles with new credential fields
    const { data: profiles, error: profilesError } = await supabase
      .from('profiles')
      .select('*')
      .order('created_at', { ascending: false });

    if (profilesError) {
      console.error('Error fetching profiles:', profilesError);
      setIsLoading(false);
      return;
    }

    // Fetch roles
    const { data: roles } = await supabase
      .from('user_roles')
      .select('user_id, role');

    // Fetch clinic associations with clinic_id
    const { data: associations } = await supabase
      .from('user_clinic_associations')
      .select(`
        user_id,
        clinic_id,
        clinics (name)
      `);

    // Fetch push subscriptions to see who has notifications enabled
    const { data: pushSubs } = await supabase
      .from('push_subscriptions')
      .select('user_id');

    // Fetch egoless groups and their clinics
    const { data: egolessGroups } = await supabase
      .from('egoless_groups')
      .select('id, name');

    const { data: groupClinics } = await supabase
      .from('egoless_group_clinics')
      .select('group_id, clinic_id');

    // Create a map of clinic_id -> group name
    const clinicToGroupMap: Record<string, string> = {};
    if (groupClinics && egolessGroups) {
      groupClinics.forEach(gc => {
        const group = egolessGroups.find(g => g.id === gc.group_id);
        if (group) {
          clinicToGroupMap[gc.clinic_id] = group.name;
        }
      });
    }

    const usersWithPush = new Set(pushSubs?.map(s => s.user_id).filter(Boolean) || []);

    // Combine data
    const usersWithDetails = profiles.map((profile) => {
      const userRole = roles?.find(r => r.user_id === profile.id);
      const userAssociations = associations?.filter(a => a.user_id === profile.id);
      const clinicNames = userAssociations
        ?.map(a => (a.clinics as any)?.name)
        .filter(Boolean) || [];
      const clinicIds = userAssociations
        ?.map(a => a.clinic_id)
        .filter(Boolean) || [];

      // Find the egoless group for this user based on their clinics
      let egolessGroup: string | null = null;
      for (const clinicId of clinicIds) {
        if (clinicToGroupMap[clinicId]) {
          egolessGroup = clinicToGroupMap[clinicId];
          break;
        }
      }

      return {
        ...profile,
        role: userRole?.role,
        clinics: clinicNames,
        clinicIds,
        hasPushSubscription: usersWithPush.has(profile.id),
        egolessGroup,
      };
    });

    setUsers(usersWithDetails);
    setIsLoading(false);
  };

  useEffect(() => {
    fetchUsers();
  }, []);

  const handleDeleteUser = async (userId: string, userName: string) => {
    setDeletingUserId(userId);
    try {
      // Use edge function to fully delete user (including auth.users)
      const { data, error } = await supabase.functions.invoke('delete-user', {
        body: { userId },
      });

      if (error) throw error;
      if (!data?.success) throw new Error(data?.error || 'Errore sconosciuto');

      toast({
        title: 'Utente eliminato',
        description: `${userName} è stato completamente rimosso dal sistema`,
      });

      // Refresh user list
      fetchUsers();
    } catch (error: any) {
      console.error('Error deleting user:', error);
      toast({
        title: 'Errore',
        description: error.message || 'Impossibile eliminare l\'utente',
        variant: 'destructive',
      });
    } finally {
      setDeletingUserId(null);
    }
  };

  const handleToggleActivation = async (user: UserWithDetails, activate: boolean) => {
    setActivatingUserId(user.id);
    try {
      if (activate) {
        // Activate user
        const { error: updateError } = await supabase
          .from('profiles')
          .update({
            credentials_status: 'activated',
            activation_confirmed_at: new Date().toISOString(),
          })
          .eq('id', user.id);

        if (updateError) throw updateError;

        // Send activation confirmation email using template from DB
        const { error: emailError } = await supabase.functions.invoke('send-email', {
          body: {
            action: 'send-single',
            to: user.email,
            template_type: 'activation_confirmed',
            variables: {
              recipient_name: user.first_name || 'Utente',
              primoup_username: user.primoup_username || '',
              primoup_password: user.primoup_password || '',
            },
          },
        });

        if (emailError) {
          console.error('Error sending activation email:', emailError);
        }

        toast({
          title: 'Utenza attivata',
          description: `L'utenza di ${user.first_name} ${user.last_name} è stata attivata e l'email di conferma è stata inviata`,
        });
      } else {
        // Deactivate user - revert to email_sent status
        const { error: updateError } = await supabase
          .from('profiles')
          .update({
            credentials_status: 'email_sent',
            activation_confirmed_at: null,
          })
          .eq('id', user.id);

        if (updateError) throw updateError;

        toast({
          title: 'Attivazione annullata',
          description: `L'attivazione di ${user.first_name} ${user.last_name} è stata annullata`,
        });
      }

      fetchUsers();
    } catch (error) {
      console.error('Error toggling activation:', error);
      toast({
        title: 'Errore',
        description: 'Impossibile modificare lo stato di attivazione',
        variant: 'destructive',
      });
    } finally {
      setActivatingUserId(null);
    }
  };

  type AppRole = Database['public']['Enums']['app_role'];

  const handleChangeRole = async (userId: string, newRole: AppRole) => {
    setChangingRoleUserId(userId);
    try {
      // Check if user already has a role
      const { data: existingRole, error: fetchError } = await supabase
        .from('user_roles')
        .select('id')
        .eq('user_id', userId)
        .maybeSingle();

      if (fetchError) throw fetchError;

      if (existingRole) {
        // Update existing role
        const { error: updateError } = await supabase
          .from('user_roles')
          .update({ role: newRole })
          .eq('user_id', userId);

        if (updateError) throw updateError;
      } else {
        // Insert new role
        const { error: insertError } = await supabase
          .from('user_roles')
          .insert({ user_id: userId, role: newRole });

        if (insertError) throw insertError;
      }

      toast({
        title: 'Ruolo aggiornato',
        description: `Il ruolo è stato cambiato in ${ROLE_LABELS[newRole]}`,
      });

      fetchUsers();
    } catch (error: any) {
      console.error('Error changing role:', error);
      toast({
        title: 'Errore',
        description: error.message || 'Impossibile cambiare il ruolo',
        variant: 'destructive',
      });
    } finally {
      setChangingRoleUserId(null);
    }
  };

  const handleSendDailyReport = async () => {
    setSendingReportLoading(true);
    try {
      // Call the edge function that sends the report to all admins
      const { data, error } = await supabase.functions.invoke('send-pending-users-report', {
        body: {},
      });

      if (error) throw error;

      if (!data?.success) {
        if (data?.count === 0 || data?.message?.includes('No pending')) {
          toast({
            title: 'Nessun utente in attesa',
            description: 'Non ci sono utenti senza Primo UP da segnalare',
          });
        } else {
          throw new Error(data?.message || 'Errore sconosciuto');
        }
        return;
      }

      toast({
        title: 'Report inviato',
        description: `Il report con ${data.pendingUsersCount} utenti è stato inviato a ${data.recipients?.length || 0} admin`,
      });
    } catch (error: any) {
      console.error('Error sending report:', error);
      toast({
        title: 'Errore',
        description: error.message || 'Impossibile inviare il report',
        variant: 'destructive',
      });
    } finally {
      setSendingReportLoading(false);
    }
  };

  // Handle cleanup of orphaned email in auth.users
  const handleCleanupEmail = async () => {
    if (!cleanupEmail.trim()) {
      toast({
        title: 'Email richiesta',
        description: 'Inserisci un indirizzo email da ripulire',
        variant: 'destructive',
      });
      return;
    }

    setCleanupLoading(true);
    try {
      const { data, error } = await supabase.functions.invoke('delete-user', {
        body: { email: cleanupEmail.trim() },
      });

      if (error) throw error;

      if (data?.success) {
        toast({
          title: 'Email ripulita',
          description: `L'email ${cleanupEmail} è stata rimossa dal sistema di autenticazione`,
        });
        setCleanupEmail('');
        setCleanupEmailOpen(false);
      } else {
        throw new Error(data?.error || 'Errore durante la pulizia');
      }
    } catch (error: any) {
      console.error('Error cleaning up email:', error);
      toast({
        title: 'Errore',
        description: error.message || 'Impossibile ripulire l\'email',
        variant: 'destructive',
      });
    } finally {
      setCleanupLoading(false);
    }
  };

  const filteredUsers = users.filter((user) => {
    const matchesSearch = 
      !searchQuery ||
      user.first_name?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      user.last_name?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      user.email?.toLowerCase().includes(searchQuery.toLowerCase());

    const matchesRole = roleFilter === 'all' || user.role === roleFilter;
    
    const matchesCredentials = credentialsFilter === 'all' || user.credentials_status === credentialsFilter;

    return matchesSearch && matchesRole && matchesCredentials;
  });

  // Count users without Primo UP credentials (excluding admin/hq, not_needed, and activated)
  const usersWithoutPrimoUp = users.filter(
    u => u.has_primoup_credentials === false && 
         u.role !== 'admin' && 
         u.role !== 'hq' &&
         u.credentials_status !== 'not_needed' &&
         u.credentials_status !== 'activated'
  ).length;

  if (!isAdmin) {
    return null;
  }

  return (
    <Card>
      <CardHeader>
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <CardTitle className="flex items-center gap-2">
              <Users className="w-5 h-5" />
              Utenti Registrati
            </CardTitle>
            <CardDescription>
              {users.length} utenti totali
              {usersWithoutPrimoUp > 0 && (
                <span className="ml-2 text-amber-600">
                  • {usersWithoutPrimoUp} senza Primo UP
                </span>
              )}
            </CardDescription>
          </div>

          <div className="flex gap-2 flex-wrap">
            <Button
              variant="outline"
              size="sm"
              onClick={() => exportUsersToExcel(users)}
              disabled={users.length === 0}
            >
              <Download className="w-4 h-4 mr-2" />
              Esporta Excel
            </Button>
            <Tooltip>
              <TooltipTrigger asChild>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={handleSendDailyReport}
                  disabled={sendingReportLoading || usersWithoutPrimoUp === 0}
                >
                  {sendingReportLoading ? (
                    <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  ) : (
                    <Mail className="w-4 h-4 mr-2" />
                  )}
                  Invia Report
                </Button>
              </TooltipTrigger>
              <TooltipContent>
                <p>Invia email a tutti gli admin con l'elenco degli utenti senza Primo UP</p>
                <p className="text-xs text-muted-foreground">Report automatico alle 8:30</p>
              </TooltipContent>
            </Tooltip>
            
            {/* Cleanup orphaned email button */}
            <AlertDialog open={cleanupEmailOpen} onOpenChange={setCleanupEmailOpen}>
              <AlertDialogTrigger asChild>
                <Button variant="outline" size="sm">
                  <XCircle className="w-4 h-4 mr-2" />
                  Ripulisci email
                </Button>
              </AlertDialogTrigger>
              <AlertDialogContent>
                <AlertDialogHeader>
                  <AlertDialogTitle>Ripulisci email orfana</AlertDialogTitle>
                  <AlertDialogDescription>
                    Usa questo strumento per rimuovere email "fantasma" che esistono nel sistema di autenticazione ma non hanno un profilo associato. Questo risolve l'errore "email già registrata" durante la registrazione.
                  </AlertDialogDescription>
                </AlertDialogHeader>
                <div className="py-4">
                  <Input
                    type="email"
                    placeholder="Inserisci l'email da ripulire..."
                    value={cleanupEmail}
                    onChange={(e) => setCleanupEmail(e.target.value)}
                  />
                </div>
                <AlertDialogFooter>
                  <AlertDialogCancel disabled={cleanupLoading}>Annulla</AlertDialogCancel>
                  <Button 
                    onClick={handleCleanupEmail} 
                    disabled={cleanupLoading || !cleanupEmail.trim()}
                    variant="destructive"
                  >
                    {cleanupLoading ? (
                      <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                    ) : (
                      <Trash2 className="w-4 h-4 mr-2" />
                    )}
                    Elimina
                  </Button>
                </AlertDialogFooter>
              </AlertDialogContent>
            </AlertDialog>
          </div>
        </div>

        <div className="flex gap-2 flex-wrap mt-4">
          <div className="relative flex-1 min-w-[200px]">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Cerca utente..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-9"
            />
          </div>
          <Select value={roleFilter} onValueChange={setRoleFilter}>
            <SelectTrigger className="w-[150px]">
              <SelectValue placeholder="Tutti i ruoli" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Tutti i ruoli</SelectItem>
              {Object.entries(ROLE_LABELS).map(([value, label]) => (
                <SelectItem key={value} value={value}>{label}</SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Select value={credentialsFilter} onValueChange={setCredentialsFilter}>
            <SelectTrigger className="w-[180px]">
              <SelectValue placeholder="Stato credenziali" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Tutti gli stati</SelectItem>
              {Object.entries(CREDENTIALS_STATUS_CONFIG).map(([value, config]) => (
                <SelectItem key={value} value={value}>{config.label}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </CardHeader>
      
      <CardContent>
        {isLoading ? (
          <div className="text-center py-8 text-muted-foreground">
            Caricamento...
          </div>
        ) : filteredUsers.length === 0 ? (
          <div className="text-center py-8 text-muted-foreground">
            <Users className="w-12 h-12 mx-auto mb-4 opacity-50" />
            <p>Nessun utente trovato</p>
          </div>
        ) : (
          <div className="rounded-md border overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Utente</TableHead>
                  <TableHead>Ruolo</TableHead>
                  <TableHead>Cliniche</TableHead>
                  <TableHead>Gruppo Egoless</TableHead>
                  <TableHead>Notifiche</TableHead>
                  <TableHead>Registrato</TableHead>
                  <TableHead className="w-[120px]">Azioni</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredUsers.map((user) => {
                  const credStatus = user.credentials_status || 'not_needed';
                  const statusConfig = CREDENTIALS_STATUS_CONFIG[credStatus] || CREDENTIALS_STATUS_CONFIG.not_needed;
                  

                  return (
                    <TableRow key={user.id}>
                      <TableCell>
                        <div 
                          className="cursor-pointer hover:bg-muted/50 rounded-md p-1 -m-1 transition-colors"
                          onClick={() => {
                            setSelectedUser(user);
                            setIsUserDetailsOpen(true);
                          }}
                        >
                          <p className="font-medium text-primary hover:underline">
                            {user.first_name || user.last_name 
                              ? `${user.first_name || ''} ${user.last_name || ''}`.trim()
                              : 'Nome non impostato'}
                          </p>
                          <p className="text-sm text-muted-foreground flex items-center gap-1">
                            <Mail className="w-3 h-3" />
                            {user.email}
                          </p>
                        </div>
                      </TableCell>
                      <TableCell>
                        <Select
                          value={user.role || ''}
                          onValueChange={(value) => handleChangeRole(user.id, value as AppRole)}
                          disabled={changingRoleUserId === user.id}
                        >
                          <SelectTrigger className="w-[140px] h-8">
                            {changingRoleUserId === user.id ? (
                              <Loader2 className="w-4 h-4 animate-spin" />
                            ) : user.role ? (
                              <Badge className={`${ROLE_COLORS[user.role]} text-xs`}>
                                {ROLE_LABELS[user.role]}
                              </Badge>
                            ) : (
                              <span className="text-muted-foreground text-sm">Seleziona...</span>
                            )}
                          </SelectTrigger>
                          <SelectContent>
                            {Object.entries(ROLE_LABELS).map(([value, label]) => (
                              <SelectItem key={value} value={value}>
                                <div className="flex items-center gap-2">
                                  <div className={`w-2 h-2 rounded-full ${ROLE_COLORS[value]}`} />
                                  {label}
                                </div>
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </TableCell>
                      <TableCell>
                        {user.clinics && user.clinics.length > 0 ? (
                          <div className="flex flex-wrap gap-1">
                            {user.clinics.slice(0, 2).map((clinic, i) => (
                              <Badge key={i} variant="outline" className="text-xs">
                                <Building2 className="w-3 h-3 mr-1" />
                                {clinic}
                              </Badge>
                            ))}
                            {user.clinics.length > 2 && (
                              <Badge variant="secondary" className="text-xs">
                                +{user.clinics.length - 2}
                              </Badge>
                            )}
                          </div>
                        ) : (
                          <span className="text-muted-foreground text-sm">-</span>
                        )}
                      </TableCell>
                      <TableCell>
                        {user.egolessGroup ? (
                          <Badge variant="secondary" className="text-xs">
                            {user.egolessGroup}
                          </Badge>
                        ) : (
                          <span className="text-muted-foreground text-sm">-</span>
                        )}
                      </TableCell>
                      <TableCell>
                        {user.hasPushSubscription ? (
                          <TooltipProvider>
                            <Tooltip>
                              <TooltipTrigger>
                                <Badge variant="outline" className="bg-green-50 text-green-700 border-green-200 flex items-center gap-1">
                                  <Bell className="w-3 h-3" />
                                  Attive
                                </Badge>
                              </TooltipTrigger>
                              <TooltipContent>
                                <p>Notifiche push abilitate</p>
                              </TooltipContent>
                            </Tooltip>
                          </TooltipProvider>
                        ) : (
                          <TooltipProvider>
                            <Tooltip>
                              <TooltipTrigger>
                                <Badge variant="outline" className="bg-gray-50 text-gray-500 border-gray-200 flex items-center gap-1">
                                  <BellOff className="w-3 h-3" />
                                  No
                                </Badge>
                              </TooltipTrigger>
                              <TooltipContent>
                                <p>Notifiche push non abilitate</p>
                              </TooltipContent>
                            </Tooltip>
                          </TooltipProvider>
                        )}
                      </TableCell>
                      <TableCell className="text-muted-foreground text-sm">
                        {format(new Date(user.created_at), 'd MMM yyyy', { locale: it })}
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center gap-2">
                          {(credStatus === 'email_sent' || credStatus === 'activated') && (
                            <TooltipProvider>
                              <Tooltip>
                                <TooltipTrigger asChild>
                                  <Button
                                    variant="ghost"
                                    size="icon"
                                    className={`w-8 h-8 ${
                                      credStatus === 'activated' 
                                        ? 'text-green-600 hover:text-green-700 hover:bg-green-50' 
                                        : 'text-red-500 hover:text-red-600 hover:bg-red-50'
                                    }`}
                                    onClick={() => handleToggleActivation(user, credStatus !== 'activated')}
                                    disabled={activatingUserId === user.id}
                                  >
                                    {activatingUserId === user.id ? (
                                      <Loader2 className="w-5 h-5 animate-spin" />
                                    ) : credStatus === 'activated' ? (
                                      <CheckCircle className="w-5 h-5 fill-green-600" />
                                    ) : (
                                      <XCircle className="w-5 h-5" />
                                    )}
                                  </Button>
                                </TooltipTrigger>
                                <TooltipContent>
                                  <p>{credStatus === 'activated' ? 'Utenza attivata - clicca per revocare' : 'Non ancora attivato - clicca per confermare'}</p>
                                </TooltipContent>
                              </Tooltip>
                            </TooltipProvider>
                          )}
                          
                          <AlertDialog>
                            <AlertDialogTrigger asChild>
                              <Button
                                variant="ghost"
                                size="icon"
                                className="text-destructive hover:text-destructive hover:bg-destructive/10"
                                disabled={deletingUserId === user.id}
                              >
                                {deletingUserId === user.id ? (
                                  <Loader2 className="w-4 h-4 animate-spin" />
                                ) : (
                                  <Trash2 className="w-4 h-4" />
                                )}
                              </Button>
                            </AlertDialogTrigger>
                            <AlertDialogContent>
                              <AlertDialogHeader>
                                <AlertDialogTitle>Eliminare questo utente?</AlertDialogTitle>
                                <AlertDialogDescription>
                                  Stai per eliminare <strong>{user.first_name} {user.last_name}</strong> ({user.email}).
                                  Questa azione non può essere annullata.
                                </AlertDialogDescription>
                              </AlertDialogHeader>
                              <AlertDialogFooter>
                                <AlertDialogCancel>Annulla</AlertDialogCancel>
                                <AlertDialogAction
                                  onClick={() => handleDeleteUser(user.id, `${user.first_name || ''} ${user.last_name || ''}`.trim() || user.email || 'Utente')}
                                  className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                                >
                                  Elimina
                                </AlertDialogAction>
                              </AlertDialogFooter>
                            </AlertDialogContent>
                          </AlertDialog>
                        </div>
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </div>
        )}
      </CardContent>

      <UserDetailsDialog 
        user={selectedUser} 
        open={isUserDetailsOpen} 
        onOpenChange={setIsUserDetailsOpen}
        onDataChange={fetchUsers}
      />
    </Card>
  );
};

export default UsersManager;