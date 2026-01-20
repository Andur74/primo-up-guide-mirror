import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { format } from 'date-fns';
import { it } from 'date-fns/locale';
import { 
  User, 
  Mail, 
  Building2, 
  Calendar, 
  Shield, 
  Clock,
  CheckCircle,
  AlertCircle,
  GraduationCap,
  MapPin,
  UserCheck,
  Pencil,
  Save,
  Loader2,
  X,
  Star,
  MessageSquare,
  Plus,
  Trash2
} from 'lucide-react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { findUserMatch, UserTrainingMatch } from '@/hooks/useUserTrainingEvents';
import { TrainingEvent, ParticipantData } from '@/hooks/useTrainingEvents';
import { useUserFeedbacks } from '@/hooks/useTrainingFeedback';
import { useAuth } from '@/contexts/AuthContext';
import { toast } from 'sonner';

interface UserDetailsDialogProps {
  user: {
    id: string;
    first_name: string | null;
    last_name: string | null;
    email: string | null;
    created_at: string;
    role?: string;
    clinics?: string[];
    fiscal_code?: string | null;
    has_primoup_credentials?: boolean;
    primoup_username?: string | null;
    primoup_password?: string | null;
    credentials_status?: string | null;
    welcome_email_sent_at?: string | null;
    activation_confirmed_at?: string | null;
  } | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onDataChange?: () => void;
}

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

const CREDENTIALS_STATUS_CONFIG: Record<string, { label: string; color: string; icon: React.ReactNode }> = {
  not_needed: { label: 'Ha già utenza', color: 'bg-gray-100 text-gray-700', icon: <CheckCircle className="w-3 h-3" /> },
  pending_generation: { label: 'In attesa', color: 'bg-yellow-100 text-yellow-700', icon: <Clock className="w-3 h-3" /> },
  conflict: { label: 'Conflitto', color: 'bg-red-100 text-red-700', icon: <AlertCircle className="w-3 h-3" /> },
  email_sent: { label: 'Email inviata', color: 'bg-blue-100 text-blue-700', icon: <Mail className="w-3 h-3" /> },
  activated: { label: 'Attivato', color: 'bg-green-100 text-green-700', icon: <CheckCircle className="w-3 h-3" /> },
};

interface ClinicAssociation {
  id: string;
  clinic_id: string;
  clinic_name: string;
  is_primary: boolean;
}

interface ClinicOption {
  id: string;
  name: string;
}

const UserDetailsDialog = ({ user, open, onOpenChange, onDataChange }: UserDetailsDialogProps) => {
  const { isAdmin } = useAuth();
  const [trainingMatches, setTrainingMatches] = useState<UserTrainingMatch[]>([]);
  const [isLoadingTraining, setIsLoadingTraining] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [editedData, setEditedData] = useState({
    first_name: '',
    last_name: '',
    email: '',
    fiscal_code: '',
    primoup_username: '',
    primoup_password: '',
  });
  
  // Clinic management state
  const [userClinics, setUserClinics] = useState<ClinicAssociation[]>([]);
  const [allClinics, setAllClinics] = useState<ClinicOption[]>([]);
  const [isLoadingClinics, setIsLoadingClinics] = useState(false);
  const [selectedClinicToAdd, setSelectedClinicToAdd] = useState<string>('');
  const [isAddingClinic, setIsAddingClinic] = useState(false);
  const [removingClinicId, setRemovingClinicId] = useState<string | null>(null);

  useEffect(() => {
    if (user) {
      setEditedData({
        first_name: user.first_name || '',
        last_name: user.last_name || '',
        email: user.email || '',
        fiscal_code: user.fiscal_code || '',
        primoup_username: user.primoup_username || '',
        primoup_password: user.primoup_password || '',
      });
    }
  }, [user]);
  
  // Fetch user clinics and all clinics
  useEffect(() => {
    const fetchClinics = async () => {
      if (!user?.id || !open) return;
      
      setIsLoadingClinics(true);
      try {
        // Fetch user's clinic associations
        const { data: associations, error: assocError } = await supabase
          .from('user_clinic_associations')
          .select('id, clinic_id, is_primary, clinics(name)')
          .eq('user_id', user.id);
        
        if (assocError) throw assocError;
        
        const userClinicData: ClinicAssociation[] = (associations || []).map((a: any) => ({
          id: a.id,
          clinic_id: a.clinic_id,
          clinic_name: a.clinics?.name || 'Clinica sconosciuta',
          is_primary: a.is_primary,
        }));
        setUserClinics(userClinicData);
        
        // Fetch all clinics
        const { data: clinics, error: clinicsError } = await supabase
          .from('clinics')
          .select('id, name')
          .order('name');
        
        if (clinicsError) throw clinicsError;
        setAllClinics(clinics || []);
      } catch (error) {
        console.error('Error fetching clinics:', error);
      } finally {
        setIsLoadingClinics(false);
      }
    };
    
    fetchClinics();
  }, [user?.id, open]);
  
  const handleAddClinic = async () => {
    if (!user?.id || !selectedClinicToAdd) return;
    
    setIsAddingClinic(true);
    try {
      const { error } = await supabase
        .from('user_clinic_associations')
        .insert({
          user_id: user.id,
          clinic_id: selectedClinicToAdd,
          is_primary: userClinics.length === 0,
        });
      
      if (error) throw error;
      
      // Refresh clinics
      const clinic = allClinics.find(c => c.id === selectedClinicToAdd);
      setUserClinics(prev => [...prev, {
        id: crypto.randomUUID(),
        clinic_id: selectedClinicToAdd,
        clinic_name: clinic?.name || '',
        is_primary: prev.length === 0,
      }]);
      setSelectedClinicToAdd('');
      toast.success('Clinica aggiunta');
      onDataChange?.();
    } catch (error: any) {
      console.error('Error adding clinic:', error);
      if (error.code === '23505') {
        toast.error('Clinica già associata');
      } else {
        toast.error('Errore nell\'aggiunta della clinica');
      }
    } finally {
      setIsAddingClinic(false);
    }
  };
  
  const handleRemoveClinic = async (associationId: string) => {
    setRemovingClinicId(associationId);
    try {
      const { error } = await supabase
        .from('user_clinic_associations')
        .delete()
        .eq('id', associationId);
      
      if (error) throw error;
      
      setUserClinics(prev => prev.filter(c => c.id !== associationId));
      toast.success('Clinica rimossa');
      onDataChange?.();
    } catch (error) {
      console.error('Error removing clinic:', error);
      toast.error('Errore nella rimozione della clinica');
    } finally {
      setRemovingClinicId(null);
    }
  };
  
  // Get clinics not yet associated with user
  const availableClinics = allClinics.filter(
    c => !userClinics.some(uc => uc.clinic_id === c.id)
  );

  useEffect(() => {
    const fetchTrainingEvents = async () => {
      if (!user || !user.first_name || !user.last_name) {
        setTrainingMatches([]);
        return;
      }

      setIsLoadingTraining(true);
      const userFullName = `${user.first_name} ${user.last_name}`;

      try {
        const { data, error } = await supabase
          .from("training_events")
          .select("*")
          .order("event_date", { ascending: true });

        if (error) throw error;

        const results: UserTrainingMatch[] = [];

        // Cast the data to proper types
        const events = (data || []).map(event => ({
          ...event,
          event_type: event.event_type as "aula" | "clinica",
          participants_data: (event.participants_data as unknown as ParticipantData[]) || [],
        })) as TrainingEvent[];

        for (const event of events) {
          const match = findUserMatch(userFullName, event.participants);
          if (match) {
            results.push({
              event,
              matchType: match.matchType,
              matchedParticipant: match.matchedParticipant,
            });
          }
        }

        setTrainingMatches(results);
      } catch (error) {
        console.error('Error fetching training events:', error);
        setTrainingMatches([]);
      } finally {
        setIsLoadingTraining(false);
      }
    };

    if (open && user) {
      fetchTrainingEvents();
    }
  }, [open, user]);

  const handleSave = async () => {
    if (!user) return;
    setIsSaving(true);
    try {
      const { error } = await supabase
        .from('profiles')
        .update({
          first_name: editedData.first_name || null,
          last_name: editedData.last_name || null,
          email: editedData.email || null,
          fiscal_code: editedData.fiscal_code || null,
          primoup_username: editedData.primoup_username || null,
          primoup_password: editedData.primoup_password || null,
        })
        .eq('id', user.id);

      if (error) throw error;
      toast.success('Profilo aggiornato con successo');
      setIsEditing(false);
      onDataChange?.();
    } catch (error) {
      console.error('Error updating profile:', error);
      toast.error('Errore nell\'aggiornamento del profilo');
    } finally {
      setIsSaving(false);
    }
  };

  if (!user) return null;

  const fullName = user.first_name || user.last_name 
    ? `${user.first_name || ''} ${user.last_name || ''}`.trim()
    : 'Nome non impostato';

  const credStatus = user.credentials_status || 'not_needed';
  const statusConfig = CREDENTIALS_STATUS_CONFIG[credStatus] || CREDENTIALS_STATUS_CONFIG.not_needed;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[90vh]">
        <DialogHeader>
          <div className="flex items-center justify-between">
            <DialogTitle className="flex items-center gap-2">
              <User className="w-5 h-5" />
              Dettagli Utente
            </DialogTitle>
            {isAdmin && (
              <div className="flex items-center gap-2">
                {isEditing ? (
                  <>
                    <Button variant="ghost" size="sm" onClick={() => setIsEditing(false)} disabled={isSaving}>
                      <X className="w-4 h-4" />
                    </Button>
                    <Button size="sm" onClick={handleSave} disabled={isSaving}>
                      {isSaving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
                      <span className="ml-1">Salva</span>
                    </Button>
                  </>
                ) : (
                  <Button variant="outline" size="sm" onClick={() => setIsEditing(true)}>
                    <Pencil className="w-4 h-4 mr-1" />
                    Modifica
                  </Button>
                )}
              </div>
            )}
          </div>
        </DialogHeader>

        <ScrollArea className="max-h-[70vh] pr-4">
          <div className="space-y-6">
            {/* Informazioni Base */}
            <div className="space-y-4">
              <h3 className="font-semibold flex items-center gap-2 text-sm text-muted-foreground uppercase tracking-wide">
                <User className="w-4 h-4" />
                Informazioni Personali
              </h3>
              
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <p className="text-sm text-muted-foreground">Nome completo</p>
                  {isEditing ? (
                    <div className="flex gap-2 mt-1">
                      <Input
                        placeholder="Nome"
                        value={editedData.first_name}
                        onChange={(e) => setEditedData(d => ({ ...d, first_name: e.target.value }))}
                      />
                      <Input
                        placeholder="Cognome"
                        value={editedData.last_name}
                        onChange={(e) => setEditedData(d => ({ ...d, last_name: e.target.value }))}
                      />
                    </div>
                  ) : (
                    <p className="font-medium text-lg">{fullName}</p>
                  )}
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">Ruolo</p>
                  {user.role ? (
                    <Badge className={`${ROLE_COLORS[user.role]} text-white mt-1`}>
                      {ROLE_LABELS[user.role]}
                    </Badge>
                  ) : (
                    <p className="text-muted-foreground">Non assegnato</p>
                  )}
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">Email</p>
                  {isEditing ? (
                    <Input
                      type="email"
                      value={editedData.email}
                      onChange={(e) => setEditedData(d => ({ ...d, email: e.target.value }))}
                      className="mt-1"
                    />
                  ) : (
                    <p className="font-medium flex items-center gap-1">
                      <Mail className="w-3 h-3" />
                      {user.email || '-'}
                    </p>
                  )}
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">Registrato il</p>
                  <p className="font-medium flex items-center gap-1">
                    <Calendar className="w-3 h-3" />
                    {format(new Date(user.created_at), 'd MMMM yyyy', { locale: it })}
                  </p>
                </div>
                <div className="col-span-2">
                  <p className="text-sm text-muted-foreground">Codice Fiscale</p>
                  {isEditing ? (
                    <Input
                      value={editedData.fiscal_code}
                      onChange={(e) => setEditedData(d => ({ ...d, fiscal_code: e.target.value.toUpperCase() }))}
                      className="mt-1"
                      maxLength={16}
                    />
                  ) : (
                    <p className="font-medium">{user.fiscal_code || '-'}</p>
                  )}
                </div>
              </div>
            </div>

            <Separator />

            {/* Credenziali Primo Up */}
            <div className="space-y-4">
              <h3 className="font-semibold flex items-center gap-2 text-sm text-muted-foreground uppercase tracking-wide">
                <Shield className="w-4 h-4" />
                Credenziali Primo Up
              </h3>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <p className="text-sm text-muted-foreground">Stato</p>
                  <Badge className={`${statusConfig.color} flex items-center gap-1 w-fit mt-1`} variant="outline">
                    {statusConfig.icon}
                    {statusConfig.label}
                  </Badge>
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">Username</p>
                  {isEditing ? (
                    <Input
                      value={editedData.primoup_username}
                      onChange={(e) => setEditedData(d => ({ ...d, primoup_username: e.target.value }))}
                      className="mt-1"
                    />
                  ) : (
                    user.primoup_username ? (
                      <code className="text-sm bg-muted px-2 py-1 rounded block mt-1 w-fit">
                        {user.primoup_username}
                      </code>
                    ) : <p className="text-muted-foreground mt-1">-</p>
                  )}
                </div>
                {isEditing && (
                  <div>
                    <p className="text-sm text-muted-foreground">Password</p>
                    <Input
                      type="text"
                      value={editedData.primoup_password}
                      onChange={(e) => setEditedData(d => ({ ...d, primoup_password: e.target.value }))}
                      className="mt-1"
                    />
                  </div>
                )}
                {user.welcome_email_sent_at && (
                  <div>
                    <p className="text-sm text-muted-foreground">Email inviata il</p>
                    <p className="font-medium">
                      {format(new Date(user.welcome_email_sent_at), 'd MMM yyyy HH:mm', { locale: it })}
                    </p>
                  </div>
                )}
                {user.activation_confirmed_at && (
                  <div>
                    <p className="text-sm text-muted-foreground">Attivato il</p>
                    <p className="font-medium flex items-center gap-1 text-green-600">
                      <CheckCircle className="w-3 h-3" />
                      {format(new Date(user.activation_confirmed_at), 'd MMM yyyy HH:mm', { locale: it })}
                    </p>
                  </div>
                )}
              </div>
            </div>

            <Separator />

            {/* Cliniche */}
            <div className="space-y-4">
              <h3 className="font-semibold flex items-center gap-2 text-sm text-muted-foreground uppercase tracking-wide">
                <Building2 className="w-4 h-4" />
                Cliniche Associate ({userClinics.length})
              </h3>

              {isLoadingClinics ? (
                <p className="text-muted-foreground text-sm">Caricamento...</p>
              ) : (
                <>
                  {userClinics.length > 0 ? (
                    <div className="flex flex-wrap gap-2">
                      {userClinics.map((clinic) => (
                        <Badge key={clinic.id} variant="secondary" className="flex items-center gap-1 pr-1">
                          <Building2 className="w-3 h-3" />
                          {clinic.clinic_name}
                          {clinic.is_primary && (
                            <span className="text-xs text-primary ml-1">(principale)</span>
                          )}
                          {isAdmin && (
                            <Button
                              variant="ghost"
                              size="sm"
                              className="h-4 w-4 p-0 ml-1 hover:bg-destructive/20"
                              onClick={() => handleRemoveClinic(clinic.id)}
                              disabled={removingClinicId === clinic.id}
                            >
                              {removingClinicId === clinic.id ? (
                                <Loader2 className="w-3 h-3 animate-spin" />
                              ) : (
                                <X className="w-3 h-3" />
                              )}
                            </Button>
                          )}
                        </Badge>
                      ))}
                    </div>
                  ) : (
                    <p className="text-muted-foreground text-sm">Nessuna clinica associata</p>
                  )}
                  
                  {/* Add clinic - admin only */}
                  {isAdmin && availableClinics.length > 0 && (
                    <div className="flex gap-2 mt-2">
                      <Select value={selectedClinicToAdd} onValueChange={setSelectedClinicToAdd}>
                        <SelectTrigger className="flex-1">
                          <SelectValue placeholder="Seleziona clinica da aggiungere..." />
                        </SelectTrigger>
                        <SelectContent>
                          {availableClinics.map((clinic) => (
                            <SelectItem key={clinic.id} value={clinic.id}>
                              {clinic.name}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      <Button
                        size="sm"
                        onClick={handleAddClinic}
                        disabled={!selectedClinicToAdd || isAddingClinic}
                      >
                        {isAddingClinic ? (
                          <Loader2 className="w-4 h-4 animate-spin" />
                        ) : (
                          <Plus className="w-4 h-4" />
                        )}
                      </Button>
                    </div>
                  )}
                </>
              )}
            </div>

            <Separator />

            {/* Date di Formazione */}
            <div className="space-y-4">
              <h3 className="font-semibold flex items-center gap-2 text-sm text-muted-foreground uppercase tracking-wide">
                <GraduationCap className="w-4 h-4" />
                Date di Formazione ({trainingMatches.length})
              </h3>

              {isLoadingTraining ? (
                <p className="text-muted-foreground text-sm">Caricamento...</p>
              ) : trainingMatches.length > 0 ? (
                <div className="space-y-3">
                  {trainingMatches.map((match, i) => {
                    const event = match.event;
                    const eventDate = new Date(event.event_date);
                    const isPast = eventDate < new Date();
                    
                    return (
                      <div 
                        key={i} 
                        className={`p-3 rounded-lg border ${isPast ? 'bg-muted/50' : 'bg-primary/5 border-primary/20'}`}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="space-y-1">
                            <div className="flex items-center gap-2">
                              <Badge variant={event.event_type === 'aula' ? 'default' : 'secondary'}>
                                {event.event_type === 'aula' ? 'Aula' : 'In clinica'}
                              </Badge>
                              {match.matchType === 'partial' && (
                                <Badge variant="outline" className="text-xs text-amber-600 border-amber-300">
                                  Match parziale
                                </Badge>
                              )}
                              {isPast && (
                                <Badge variant="outline" className="text-xs">
                                  Completato
                                </Badge>
                              )}
                            </div>
                            <p className="font-medium">
                              {format(eventDate, 'EEEE d MMMM yyyy', { locale: it })}
                            </p>
                            <div className="flex items-center gap-4 text-sm text-muted-foreground">
                              <span className="flex items-center gap-1">
                                <Clock className="w-3 h-3" />
                                {event.start_time.slice(0, 5)} - {event.end_time.slice(0, 5)}
                              </span>
                              <span className="flex items-center gap-1">
                                <MapPin className="w-3 h-3" />
                                {event.location}
                              </span>
                            </div>
                            <p className="text-sm text-muted-foreground flex items-center gap-1">
                              <UserCheck className="w-3 h-3" />
                              Formatore: {event.trainer}
                            </p>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <p className="text-muted-foreground text-sm">Nessuna data di formazione assegnata</p>
              )}
            </div>

            <Separator />

            {/* Feedback Formazioni */}
            <FeedbackSection userId={user.id} />
          </div>
        </ScrollArea>
      </DialogContent>
    </Dialog>
  );
};

// Feedback Section Component
const FeedbackSection = ({ userId }: { userId: string }) => {
  const { data: feedbacks = [], isLoading } = useUserFeedbacks(userId);

  const renderStars = (value: number | null) => {
    if (!value) return <span className="text-muted-foreground">-</span>;
    return (
      <span className="text-amber-500">
        {"★".repeat(value)}{"☆".repeat(5 - value)}
      </span>
    );
  };

  return (
    <div className="space-y-4">
      <h3 className="font-semibold flex items-center gap-2 text-sm text-muted-foreground uppercase tracking-wide">
        <MessageSquare className="w-4 h-4" />
        Feedback Formazioni ({feedbacks.length})
      </h3>

      {isLoading ? (
        <p className="text-muted-foreground text-sm">Caricamento...</p>
      ) : feedbacks.length > 0 ? (
        <div className="space-y-3">
          {feedbacks.map((fb: any) => {
            const event = fb.training_events;
            const isCompleted = !!fb.feedback_completed_at;
            const isConfirmed = !!fb.training_completed_at;

            return (
              <div key={fb.id} className="p-3 rounded-lg border bg-muted/30">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-sm font-medium">
                    {event ? format(new Date(event.event_date), 'd MMM yyyy', { locale: it }) : 'Data N/A'}
                  </span>
                  <Badge variant={isCompleted ? "default" : isConfirmed ? "secondary" : "outline"}>
                    {isCompleted ? "Completato" : isConfirmed ? "In attesa" : "Non confermato"}
                  </Badge>
                </div>
                {event && (
                  <p className="text-xs text-muted-foreground mb-2">
                    {event.location} • {event.trainer}
                  </p>
                )}
                {isCompleted && (
                  <div className="grid grid-cols-2 gap-2 text-xs mt-2">
                    <div>Gradimento: {renderStars(fb.overall_satisfaction)}</div>
                    <div>Formatore: {renderStars(fb.trainer_rating)}</div>
                    <div>Chiarezza: {renderStars(fb.content_clarity)}</div>
                    <div>Raccomanderebbe: {renderStars(fb.would_recommend)}</div>
                  </div>
                )}
                {fb.comments && (
                  <p className="text-xs text-muted-foreground mt-2 italic">"{fb.comments}"</p>
                )}
              </div>
            );
          })}
        </div>
      ) : (
        <p className="text-muted-foreground text-sm">Nessun feedback disponibile</p>
      )}
    </div>
  );
};

export default UserDetailsDialog;
