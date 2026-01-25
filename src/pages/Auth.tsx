import { useState, useEffect, memo } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Checkbox } from '@/components/ui/checkbox';
import { useToast } from '@/hooks/use-toast';
import { motion } from 'framer-motion';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { 
  Loader2, 
  ArrowRight, 
  ArrowLeft, 
  CheckCircle2, 
  Smartphone, 
  GraduationCap, 
  Calendar, 
  Bell, 
  Users,
  AlertTriangle
} from 'lucide-react';
import logoEgolessSales from '@/assets/logo-egoless-sales.jpeg';
import type { Database } from '@/integrations/supabase/types';

type AppRole = Database['public']['Enums']['app_role'];

interface Clinic {
  id: string;
  name: string;
  migration_date: string;
  area: string | null;
}

const ROLE_LABELS: Record<string, string> = {
  tutor: 'Tutor',
  cm: 'Clinic Manager (CM)',
  am: 'Area Manager (AM)',
  hq: 'Sede Centrale (HQ)',
  admin: 'Amministratore',
};

const ROLE_DESCRIPTIONS: Record<string, string> = {
  tutor: 'Tutor di gruppo Egoless',
  cm: 'Gestisce una o più cliniche',
  am: 'Supervisiona multiple cliniche di area',
  hq: 'Accesso a classifiche, quiz e simulatore',
  admin: 'Accesso completo al sistema',
};

const FEATURES = [
  {
    icon: GraduationCap,
    title: 'Formazione Commerciale',
    description: 'Percorso strutturato per migliorare le performance',
  },
  {
    icon: Calendar,
    title: 'Role Play Mensili',
    description: 'Sessioni pratiche con il tuo tutor',
  },
  {
    icon: Bell,
    title: 'Notifiche Push',
    description: 'Reminder per sessioni e nuovi contenuti',
  },
  {
    icon: Smartphone,
    title: 'App Installabile',
    description: 'Accesso rapido dal tuo telefono',
  },
];

// Memoized Info Panel to prevent re-renders on form input
const InfoPanel = memo(() => (
  <div className="relative overflow-hidden min-h-[400px] lg:min-h-screen" style={{ backgroundColor: 'hsl(228 50% 31%)' }}>
    {/* Animated background */}
    <div className="absolute inset-0 animated-gradient opacity-30" />
    
    {/* Decorative circles */}
    <motion.div
      initial={{ opacity: 0, scale: 0.5 }}
      animate={{ opacity: 0.15, scale: 1 }}
      transition={{ duration: 1 }}
      className="absolute -top-20 -right-20 w-64 h-64 rounded-full"
      style={{ backgroundColor: 'hsl(180 100% 35%)' }}
    />
    <motion.div
      initial={{ opacity: 0, scale: 0.5 }}
      animate={{ opacity: 0.1, scale: 1 }}
      transition={{ duration: 1, delay: 0.2 }}
      className="absolute -bottom-20 -left-20 w-48 h-48 rounded-full"
      style={{ backgroundColor: 'hsl(228 45% 50%)' }}
    />
    
    <div className="relative z-10 p-6 lg:p-10 flex flex-col h-full">
      {/* Logo Egoless */}
      <motion.div 
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
        className="flex items-center justify-center mb-8"
      >
        <img 
          src={logoEgolessSales} 
          alt="Egoless For Sales" 
          className="h-28 lg:h-36 object-contain"
        />
      </motion.div>
      
      {/* Title */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, delay: 0.2 }}
        className="text-center mb-6"
      >
        <h1 className="text-2xl lg:text-3xl font-bold text-white mb-2">
          Programma Formativo 2026
        </h1>
        <p className="text-white/80 text-sm lg:text-base">
          Migliora le tue performance commerciali con il metodo Egoless
        </p>
      </motion.div>
      
      {/* Program description */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, delay: 0.3 }}
        className="bg-white/10 backdrop-blur rounded-xl p-4 lg:p-5 mb-6 border border-white/20 shadow-lg"
      >
        <div className="flex items-start gap-3">
          <div className="w-10 h-10 rounded-full flex items-center justify-center shrink-0" style={{ backgroundColor: 'hsl(180 100% 35%)' }}>
            <Users className="w-5 h-5 text-white" />
          </div>
          <div>
            <h3 className="font-semibold text-white mb-1">Percorso Formativo per Clinic Manager</h3>
            <p className="text-sm text-white/80">
              5 mesi di formazione intensiva (Feb-Giu 2026) per aumentare il 
              <strong className="text-white"> Ticket Medio Accettato</strong> e il tasso di 
              <strong className="text-white"> Accettazione PV</strong>.
            </p>
          </div>
        </div>
      </motion.div>
      
      {/* Features grid */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, delay: 0.4 }}
        className="flex-1"
      >
        <h3 className="text-sm font-semibold text-white/70 uppercase tracking-wider mb-3">
          Cosa troverai nell'app
        </h3>
        <div className="grid grid-cols-2 gap-3">
          {FEATURES.map((feature, index) => (
            <motion.div
              key={feature.title}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.3, delay: 0.5 + index * 0.1 }}
              className="bg-white/10 backdrop-blur rounded-lg p-3 border border-white/20"
            >
              <feature.icon className="w-5 h-5 text-white mb-2" style={{ color: 'hsl(180 100% 50%)' }} />
              <h4 className="text-sm font-medium text-white">{feature.title}</h4>
              <p className="text-xs text-white/70">{feature.description}</p>
            </motion.div>
          ))}
        </div>
      </motion.div>
      
      {/* Install hint */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 0.5, delay: 0.8 }}
        className="mt-6 bg-white/10 rounded-lg p-4 border border-white/20"
      >
        <div className="flex items-center gap-3">
          <Smartphone className="w-8 h-8" style={{ color: 'hsl(180 100% 50%)' }} />
          <div>
            <h4 className="text-sm font-semibold text-white">Installa l'app sul telefono!</h4>
            <p className="text-xs text-white/70">
              Dopo la registrazione, segui le istruzioni per installare l'app e ricevere notifiche push.
            </p>
          </div>
        </div>
      </motion.div>
    </div>
  </div>
));

InfoPanel.displayName = 'InfoPanel';

const Auth = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { user, signIn, signUp, isLoading: authLoading } = useAuth();
  const { toast } = useToast();

  // Login state
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [isLoggingIn, setIsLoggingIn] = useState(false);
  const [showForgotPassword, setShowForgotPassword] = useState(false);
  const [resetEmail, setResetEmail] = useState('');
  const [isSendingReset, setIsSendingReset] = useState(false);
  const [resetSent, setResetSent] = useState(false);
  const [showTempPasswordHint, setShowTempPasswordHint] = useState(false);
  
  // Password change state (for temp password flow)
  const [showPasswordChange, setShowPasswordChange] = useState(false);
  const [newPassword, setNewPassword] = useState('');
  const [confirmNewPassword, setConfirmNewPassword] = useState('');
  const [isChangingPassword, setIsChangingPassword] = useState(false);
  const [tempUserId, setTempUserId] = useState<string | null>(null);

  // Registration state - start at step 2 (personal data), skip invite code
  const [step, setStep] = useState(2);
  const [inviteCode] = useState(''); // Keep for backwards compatibility but not required
  const [codeValid] = useState<boolean>(true); // Always valid since we skip this step
  
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  
  const [role, setRole] = useState<AppRole | ''>('');
  const [selectedClinics, setSelectedClinics] = useState<string[]>([]);
  const [adminKey, setAdminKey] = useState('');
  const [clinics, setClinics] = useState<Clinic[]>([]);
  
  const [registrationComplete, setRegistrationComplete] = useState(false);
  const [isRegistering, setIsRegistering] = useState(false);
  
  // Track clinics already assigned to CMs
  const [clinicsWithCM, setClinicsWithCM] = useState<Map<string, string>>(new Map());
  const [pendingClinicId, setPendingClinicId] = useState<string | null>(null);
  const [showClinicWarning, setShowClinicWarning] = useState(false);

  // Redirect if already logged in (only for login, not registration)
  useEffect(() => {
    if (user && !isRegistering && !registrationComplete) {
      // This is a login flow - respect the original destination
      const destination = location.state?.from?.pathname || '/';
      navigate(destination, { replace: true });
    }
  }, [user, navigate, location, isRegistering, registrationComplete]);

  // Fetch clinics for registration
  useEffect(() => {
    const fetchClinics = async () => {
      const { data } = await supabase
        .from('clinics')
        .select('*')
        .order('name');
      
      if (data) {
        setClinics(data);
      }
    };
    fetchClinics();
  }, []);

  // Fetch existing CM assignments for clinics
  useEffect(() => {
    const fetchClinicCMAssignments = async () => {
      // Get all clinic associations for users with CM role
      const { data: cmRoles } = await supabase
        .from('user_roles')
        .select('user_id')
        .eq('role', 'cm');

      if (!cmRoles || cmRoles.length === 0) return;

      const cmUserIds = cmRoles.map(r => r.user_id);

      // Get associations for CM users
      const { data: associations } = await supabase
        .from('user_clinic_associations')
        .select('clinic_id, user_id')
        .in('user_id', cmUserIds);

      if (!associations) return;

      // Get profiles for names
      const { data: profiles } = await supabase
        .from('profiles')
        .select('id, first_name, last_name, email')
        .in('id', cmUserIds);

      const profilesMap = new Map(profiles?.map(p => [p.id, p]) || []);
      
      // Build map of clinic_id -> CM name
      const clinicCMMap = new Map<string, string>();
      associations.forEach(assoc => {
        const profile = profilesMap.get(assoc.user_id);
        if (profile) {
          const name = `${profile.first_name || ''} ${profile.last_name || ''}`.trim() || profile.email || 'altro CM';
          clinicCMMap.set(assoc.clinic_id, name);
        }
      });

      setClinicsWithCM(clinicCMMap);
    };

    fetchClinicCMAssignments();
  }, []);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoggingIn(true);

    const { error } = await signIn(loginEmail, loginPassword);

    if (error) {
      toast({
        title: 'Errore di accesso',
        description: error.message === 'Invalid login credentials' 
          ? 'Email o password non corretti'
          : error.message,
        variant: 'destructive',
      });
      setIsLoggingIn(false);
      return;
    }

    // Get current session to check if user must change password
    const { data: sessionData } = await supabase.auth.getSession();
    if (sessionData?.session?.user) {
      try {
        const response = await supabase.functions.invoke('reset-password', {
          body: {
            action: 'check-must-change',
            userId: sessionData.session.user.id,
          },
        });

        if (response.data?.mustChangePassword) {
          setTempUserId(sessionData.session.user.id);
          setShowPasswordChange(true);
          setIsLoggingIn(false);
          return;
        }
      } catch (err) {
        console.error('Error checking must change password:', err);
      }
    }

    setIsLoggingIn(false);
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!newPassword || !confirmNewPassword) {
      toast({
        title: 'Campi obbligatori',
        description: 'Inserisci la nuova password',
        variant: 'destructive',
      });
      return;
    }

    if (newPassword !== confirmNewPassword) {
      toast({
        title: 'Password non corrispondenti',
        description: 'Le password inserite non coincidono',
        variant: 'destructive',
      });
      return;
    }

    if (newPassword.length < 6) {
      toast({
        title: 'Password troppo corta',
        description: 'La password deve essere di almeno 6 caratteri',
        variant: 'destructive',
      });
      return;
    }

    setIsChangingPassword(true);

    try {
      const response = await supabase.functions.invoke('reset-password', {
        body: {
          action: 'change-password',
          userId: tempUserId,
          newPassword,
        },
      });

      if (response.error) {
        throw new Error(response.error.message);
      }

      if (response.data?.success) {
        toast({
          title: 'Password aggiornata',
          description: 'La tua password è stata modificata con successo',
        });
        setShowPasswordChange(false);
        // Navigate to home after password change
        navigate('/', { replace: true });
      } else {
        toast({
          title: 'Errore',
          description: response.data?.error || 'Errore durante l\'aggiornamento',
          variant: 'destructive',
        });
      }
    } catch (error) {
      console.error('Change password error:', error);
      toast({
        title: 'Errore',
        description: 'Impossibile aggiornare la password',
        variant: 'destructive',
      });
    }

    setIsChangingPassword(false);
  };

  const handleForgotPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!resetEmail.trim()) {
      toast({
        title: 'Email richiesta',
        description: 'Inserisci la tua email per recuperare la password',
        variant: 'destructive',
      });
      return;
    }

    setIsSendingReset(true);

    try {
      const response = await supabase.functions.invoke('reset-password', {
        body: {
          action: 'request-reset',
          email: resetEmail.trim().toLowerCase(),
        },
      });

      if (response.error) {
        throw new Error(response.error.message);
      }

      if (response.data?.success) {
        setResetSent(true);
        toast({
          title: 'Email inviata',
          description: 'Se l\'email è registrata, riceverai una password temporanea',
        });
      } else {
        toast({
          title: 'Errore',
          description: response.data?.error || 'Errore durante il reset',
          variant: 'destructive',
        });
      }
    } catch (error) {
      console.error('Reset password error:', error);
      toast({
        title: 'Errore',
        description: 'Impossibile inviare la richiesta di reset',
        variant: 'destructive',
      });
    }

    setIsSendingReset(false);
  };

  // Invite code validation removed - registration is now open


  const handleNextStep = () => {
    if (step === 2) {
      // Validate personal data
      if (!email.trim() || !password || !firstName.trim() || !lastName.trim()) {
        toast({
          title: 'Dati incompleti',
          description: 'Compila tutti i campi',
          variant: 'destructive',
        });
        return;
      }
      
      if (password !== confirmPassword) {
        toast({
          title: 'Password non corrispondenti',
          description: 'Le password inserite non coincidono',
          variant: 'destructive',
        });
        return;
      }

      if (password.length < 6) {
        toast({
          title: 'Password troppo corta',
          description: 'La password deve essere di almeno 6 caratteri',
          variant: 'destructive',
        });
        return;
      }

      setStep(3);
    }
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();

    // Validate role selection
    if (!role) {
      toast({
        title: 'Ruolo richiesto',
        description: 'Seleziona il tuo ruolo',
        variant: 'destructive',
      });
      return;
    }

    // Validate clinic selection for roles that require it
    if (['tutor', 'cm', 'am'].includes(role) && selectedClinics.length === 0) {
      toast({
        title: 'Clinica richiesta',
        description: 'Seleziona almeno una clinica',
        variant: 'destructive',
      });
      return;
    }

    // Validate admin key
    if (role === 'admin' && !adminKey.trim()) {
      toast({
        title: 'Chiave admin richiesta',
        description: 'Inserisci la chiave di accesso admin',
        variant: 'destructive',
      });
      return;
    }

    setIsRegistering(true);

    const { error } = await signUp({
      email: email.trim(),
      password,
      firstName: firstName.trim(),
      lastName: lastName.trim(),
      role,
      clinicIds: selectedClinics,
      adminKey: role === 'admin' ? adminKey.trim() : undefined,
    });

    if (error) {
      let errorMessage = error.message;
      
      if (error.message.includes('already registered')) {
        errorMessage = 'Questa email è già registrata';
      } else if (error.message.includes('admin')) {
        errorMessage = 'Chiave admin non valida';
      }

      toast({
        title: 'Errore di registrazione',
        description: errorMessage,
        variant: 'destructive',
      });
      setIsRegistering(false);
      return;
    }

    // Show registration complete screen
    setRegistrationComplete(true);
    setIsRegistering(false);
  };

  const toggleClinicSelection = (clinicId: string, bypassWarning = false) => {
    // Check if clinic is already assigned to a CM (only for CM role)
    if (role === 'cm' && !bypassWarning && clinicsWithCM.has(clinicId) && !selectedClinics.includes(clinicId)) {
      // Show confirmation dialog
      setPendingClinicId(clinicId);
      setShowClinicWarning(true);
      return;
    }

    if (role === 'tutor') {
      // Single selection for Tutor
      setSelectedClinics([clinicId]);
    } else {
      // Multiple selection for CM/AM
      setSelectedClinics(prev =>
        prev.includes(clinicId)
          ? prev.filter(id => id !== clinicId)
          : [...prev, clinicId]
      );
    }
  };

  const handleConfirmClinicSelection = () => {
    if (pendingClinicId) {
      toggleClinicSelection(pendingClinicId, true);
    }
    setShowClinicWarning(false);
    setPendingClinicId(null);
  };

  const handleCancelClinicSelection = () => {
    setShowClinicWarning(false);
    setPendingClinicId(null);
  };

  const needsClinics = ['tutor', 'cm', 'am'].includes(role);
  const isMultipleClinicRole = ['cm', 'am'].includes(role);

  if (authLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    );
  }

  // Registration completion screen
  if (registrationComplete) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-gradient-to-br from-primary/5 via-background to-secondary/5 p-4">
        <div className="w-full max-w-md">
          <div className="flex justify-center mb-6">
            <img src={logoEgolessSales} alt="Egoless for Sales" className="h-16 object-contain" />
          </div>
          
          <Card className="shadow-xl border-0 bg-card/95 backdrop-blur">
            <CardHeader className="text-center pb-4">
              <motion.div 
                initial={{ scale: 0 }}
                animate={{ scale: 1 }}
                className="w-16 h-16 bg-primary/10 rounded-full flex items-center justify-center mx-auto mb-4"
              >
                <CheckCircle2 className="w-10 h-10 text-primary" />
              </motion.div>
              <CardTitle className="text-2xl text-primary">Registrazione Completata!</CardTitle>
              <CardDescription>Benvenuto in Egoless 2026</CardDescription>
            </CardHeader>
            
            <CardContent className="space-y-4">
              <div className="bg-primary/5 border border-primary/20 rounded-lg p-4 text-sm">
                <p className="text-primary font-medium mb-2">🎯 Benvenuto nel programma!</p>
                <p className="text-muted-foreground">
                  Egoless 2026 è il programma di formazione commerciale pensato per i Clinic Manager. 
                  Accedi all'app per scoprire tutti i contenuti formativi.
                </p>
              </div>
              
              <div className="bg-secondary/5 border border-secondary/20 rounded-lg p-4 text-sm">
                <p className="text-secondary font-medium mb-2">📱 Installa l'App!</p>
                <p className="text-muted-foreground">
                  Dopo l'accesso, segui le istruzioni per installare l'app sul tuo telefono e ricevere le notifiche.
                </p>
              </div>
              
              <div className="text-center pt-2">
                <Button onClick={() => navigate('/')} className="w-full" size="lg">
                  Inizia a esplorare
                  <ArrowRight className="w-4 h-4 ml-2" />
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    );
  }

  // Password change screen for temp password users
  if (showPasswordChange) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-gradient-to-br from-primary/5 via-background to-secondary/5 p-4">
        <div className="w-full max-w-md">
          <div className="flex justify-center mb-6">
            <img src={logoEgolessSales} alt="Egoless for Sales" className="h-16 object-contain" />
          </div>
          
          <Card className="shadow-xl border-0 bg-card/95 backdrop-blur">
            <CardHeader className="text-center pb-4">
              <motion.div 
                initial={{ scale: 0 }}
                animate={{ scale: 1 }}
                className="w-16 h-16 bg-amber-500/10 rounded-full flex items-center justify-center mx-auto mb-4"
              >
                <span className="text-4xl">🔐</span>
              </motion.div>
              <CardTitle className="text-2xl">Cambio Password Richiesto</CardTitle>
              <CardDescription>Per motivi di sicurezza, devi modificare la password temporanea</CardDescription>
            </CardHeader>
            
            <CardContent>
              <form onSubmit={handleChangePassword} className="space-y-4">
                <div className="bg-amber-50 border border-amber-200 rounded-lg p-4 text-sm mb-4">
                  <p className="text-amber-700 font-medium mb-1">⚠️ Password temporanea rilevata</p>
                  <p className="text-muted-foreground">
                    Hai effettuato l'accesso con una password temporanea. Scegli una nuova password personale per continuare.
                  </p>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="new-password">Nuova Password</Label>
                  <Input
                    id="new-password"
                    type="password"
                    placeholder="Minimo 6 caratteri"
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    required
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="confirm-new-password">Conferma Nuova Password</Label>
                  <Input
                    id="confirm-new-password"
                    type="password"
                    placeholder="Ripeti la password"
                    value={confirmNewPassword}
                    onChange={(e) => setConfirmNewPassword(e.target.value)}
                    required
                  />
                </div>

                <Button 
                  type="submit"
                  className="w-full"
                  size="lg"
                  disabled={isChangingPassword}
                >
                  {isChangingPassword ? (
                    <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  ) : (
                    <CheckCircle2 className="w-4 h-4 mr-2" />
                  )}
                  Aggiorna Password
                </Button>
              </form>
            </CardContent>
          </Card>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col lg:flex-row">
      {/* Info Panel - Left side on desktop, top on mobile */}
      <div className="lg:w-1/2 lg:min-h-screen bg-gradient-to-br from-primary/5 via-background to-secondary/5">
        <InfoPanel />
      </div>
      
      {/* Form Panel - Right side on desktop, bottom on mobile */}
      <div className="lg:w-1/2 flex items-center justify-center p-4 lg:p-8 bg-background">
        <motion.div 
          initial={{ opacity: 0, x: 20 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.5 }}
          className="w-full max-w-md"
        >
          {/* Logo for form section - mobile only */}
          <div className="flex justify-center mb-6 lg:hidden">
            <img 
              src={logoEgolessSales} 
              alt="Egoless for Sales" 
              className="h-14 object-contain"
            />
          </div>

          <Card className="shadow-xl border-0 bg-card">
            <CardHeader className="text-center pb-4">
              <CardTitle className="text-2xl text-primary">Egoless 2026</CardTitle>
              <CardDescription>Accedi o registrati per continuare</CardDescription>
            </CardHeader>
            
            <CardContent>
              <Tabs defaultValue="login" className="w-full">
                <TabsList className="grid w-full grid-cols-2 mb-6">
                  <TabsTrigger value="login">Accedi</TabsTrigger>
                  <TabsTrigger value="register">Registrati</TabsTrigger>
                </TabsList>

                {/* Login Tab */}
                <TabsContent value="login">
                  {!showForgotPassword ? (
                    <form onSubmit={handleLogin} className="space-y-4">
                      {showTempPasswordHint && (
                        <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 text-sm mb-2">
                          <p className="text-blue-700 font-medium mb-1">🔐 Usa la password temporanea</p>
                          <p className="text-muted-foreground">
                            Inserisci la tua email e usa <strong>TEMP123</strong> come password. Dopo l'accesso potrai impostare una nuova password.
                          </p>
                        </div>
                      )}
                      <div className="space-y-2">
                        <Label htmlFor="login-email">Email</Label>
                        <Input
                          id="login-email"
                          type="email"
                          placeholder="nome@esempio.it"
                          value={loginEmail}
                          onChange={(e) => setLoginEmail(e.target.value)}
                          required
                        />
                      </div>
                      
                      <div className="space-y-2">
                        <Label htmlFor="login-password">Password</Label>
                        <Input
                          id="login-password"
                          type="password"
                          placeholder="••••••••"
                          value={loginPassword}
                          onChange={(e) => setLoginPassword(e.target.value)}
                          required
                        />
                      </div>

                      <Button 
                        type="submit" 
                        className="w-full" 
                        disabled={isLoggingIn}
                        size="lg"
                      >
                        {isLoggingIn ? (
                          <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                        ) : null}
                        Accedi
                      </Button>

                      <div className="text-center">
                        <button
                          type="button"
                          onClick={() => {
                            setShowForgotPassword(true);
                            setResetEmail(loginEmail);
                            setResetSent(false);
                          }}
                          className="text-sm text-primary hover:underline"
                        >
                          Password dimenticata?
                        </button>
                      </div>
                    </form>
                  ) : (
                    <div className="space-y-4">
                      <div className="text-center mb-4">
                        <h3 className="font-semibold text-lg">Recupera Password</h3>
                        <p className="text-sm text-muted-foreground">
                          Inserisci la tua email per ricevere le istruzioni di recupero
                        </p>
                      </div>

                      {!resetSent ? (
                        <form onSubmit={handleForgotPassword} className="space-y-4">
                          <div className="space-y-2">
                            <Label htmlFor="reset-email">Email</Label>
                            <Input
                              id="reset-email"
                              type="email"
                              placeholder="nome@esempio.it"
                              value={resetEmail}
                              onChange={(e) => setResetEmail(e.target.value)}
                              required
                            />
                          </div>

                          <Button 
                            type="submit" 
                            className="w-full" 
                            disabled={isSendingReset}
                            size="lg"
                          >
                            {isSendingReset ? (
                              <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                            ) : null}
                            Invia email di recupero
                          </Button>
                        </form>
                      ) : (
                        <div className="space-y-4">
                          <div className="w-16 h-16 bg-success/10 rounded-full flex items-center justify-center mx-auto">
                            <CheckCircle2 className="w-10 h-10 text-success" />
                          </div>
                          <div className="text-center">
                            <p className="text-sm text-muted-foreground mb-3">
                              Abbiamo inviato un'email a <strong>{resetEmail}</strong> con una password temporanea.
                            </p>
                          </div>
                          
                          <div className="bg-amber-50 border border-amber-200 rounded-lg p-4 text-sm">
                            <p className="text-amber-700 font-medium mb-2">📋 Come procedere:</p>
                            <ol className="text-muted-foreground space-y-2 list-decimal list-inside">
                              <li>Apri l'email ricevuta (controlla anche lo spam)</li>
                              <li>Copia la <strong>password temporanea: TEMP123</strong></li>
                              <li>Torna qui e accedi con la tua email e questa password</li>
                              <li>Ti verrà chiesto di impostare una nuova password personale</li>
                            </ol>
                          </div>
                          
                          <Button 
                            onClick={() => {
                              setShowForgotPassword(false);
                              setResetSent(false);
                              setShowTempPasswordHint(true);
                            }}
                            className="w-full"
                            size="lg"
                          >
                            Ho capito, vai al login
                          </Button>
                        </div>
                      )}

                      <div className="text-center">
                        <button
                          type="button"
                          onClick={() => {
                            setShowForgotPassword(false);
                            setResetSent(false);
                          }}
                          className="text-sm text-primary hover:underline inline-flex items-center gap-1"
                        >
                          <ArrowLeft className="w-3 h-3" />
                          Torna al login
                        </button>
                      </div>
                    </div>
                  )}
                </TabsContent>

                {/* Register Tab */}
                <TabsContent value="register">
                  {/* Step 1 removed - registration no longer requires invite code */}

                  {/* Step 1: Personal Data */}
                  {step === 2 && (
                    <div className="space-y-4">
                      <div className="text-center mb-4">
                        <div className="inline-flex items-center justify-center w-10 h-10 rounded-full bg-primary/10 text-primary mb-2">
                          1
                        </div>
                        <p className="text-sm text-muted-foreground">Dati Personali</p>
                      </div>

                      <div className="grid grid-cols-2 gap-3">
                        <div className="space-y-2">
                          <Label htmlFor="first-name">Nome</Label>
                          <Input
                            id="first-name"
                            type="text"
                            placeholder="Mario"
                            value={firstName}
                            onChange={(e) => setFirstName(e.target.value)}
                          />
                        </div>
                        <div className="space-y-2">
                          <Label htmlFor="last-name">Cognome</Label>
                          <Input
                            id="last-name"
                            type="text"
                            placeholder="Rossi"
                            value={lastName}
                            onChange={(e) => setLastName(e.target.value)}
                          />
                        </div>
                      </div>

                      <div className="space-y-2">
                        <Label htmlFor="email">Email</Label>
                        <Input
                          id="email"
                          type="email"
                          placeholder="nome@esempio.it"
                          value={email}
                          onChange={(e) => setEmail(e.target.value)}
                        />
                      </div>

                      <div className="space-y-2">
                        <Label htmlFor="password">Password</Label>
                        <Input
                          id="password"
                          type="password"
                          placeholder="Minimo 6 caratteri"
                          value={password}
                          onChange={(e) => setPassword(e.target.value)}
                        />
                      </div>

                      <div className="space-y-2">
                        <Label htmlFor="confirm-password">Conferma Password</Label>
                        <Input
                          id="confirm-password"
                          type="password"
                          placeholder="Ripeti la password"
                          value={confirmPassword}
                          onChange={(e) => setConfirmPassword(e.target.value)}
                        />
                      </div>

                      <Button 
                        onClick={handleNextStep}
                        className="w-full"
                        size="lg"
                      >
                        <ArrowRight className="w-4 h-4 mr-2" />
                        Continua
                      </Button>
                    </div>
                  )}

                  {/* Step 2: Role & Clinics */}
                  {step === 3 && (
                    <form onSubmit={handleRegister} className="space-y-4">
                      <div className="text-center mb-4">
                        <div className="inline-flex items-center justify-center w-10 h-10 rounded-full bg-primary/10 text-primary mb-2">
                          2
                        </div>
                        <p className="text-sm text-muted-foreground">Ruolo e Clinica</p>
                      </div>

                      <div className="space-y-2">
                        <Label>Seleziona il tuo ruolo</Label>
                        <Select 
                          value={role} 
                          onValueChange={(value) => {
                            setRole(value as AppRole);
                            setSelectedClinics([]);
                            setAdminKey('');
                          }}
                        >
                          <SelectTrigger>
                            <SelectValue placeholder="Scegli ruolo..." />
                          </SelectTrigger>
                          <SelectContent>
                            {(Object.keys(ROLE_LABELS) as AppRole[]).map((r) => (
                              <SelectItem key={r} value={r}>
                                <div>
                                  <div className="font-medium">{ROLE_LABELS[r]}</div>
                                  <div className="text-xs text-muted-foreground">
                                    {ROLE_DESCRIPTIONS[r]}
                                  </div>
                                </div>
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>

                      {/* Clinic Selection for roles that need it */}
                      {needsClinics && (
                        <div className="space-y-2">
                          <Label>
                            {isMultipleClinicRole 
                              ? 'Seleziona le tue cliniche' 
                              : role === 'medico' 
                                ? 'Seleziona le cliniche dove operi'
                                : 'Seleziona la tua clinica'}
                          </Label>
                          
                          {isMultipleClinicRole ? (
                            <div className="max-h-48 overflow-y-auto border rounded-md p-2 space-y-1">
                              {clinics.length === 0 ? (
                                <div className="p-4 text-sm text-muted-foreground text-center">
                                  Caricamento cliniche...
                                </div>
                              ) : (
                                clinics.map((clinic) => {
                                  const existingCM = role === 'cm' ? clinicsWithCM.get(clinic.id) : null;
                                  return (
                                    <div
                                      key={clinic.id}
                                      className={`flex items-center space-x-2 rounded p-2 ${existingCM ? 'bg-amber-50 dark:bg-amber-950/20' : ''}`}
                                    >
                                      <Checkbox
                                        id={`clinic-multi-${clinic.id}`}
                                        checked={selectedClinics.includes(clinic.id)}
                                        onCheckedChange={() => toggleClinicSelection(clinic.id)}
                                        aria-label={`Seleziona clinica ${clinic.name}`}
                                      />
                                      <div className="flex-1">
                                        <span className="text-sm select-none">{clinic.name}</span>
                                        {existingCM && (
                                          <p className="text-xs text-amber-600 dark:text-amber-400">
                                            Assegnata a: {existingCM}
                                          </p>
                                        )}
                                      </div>
                                    </div>
                                  );
                                })
                              )}
                            </div>
                          ) : (
                            <Select 
                              value={selectedClinics[0] || ''} 
                              onValueChange={(value) => setSelectedClinics([value])}
                            >
                              <SelectTrigger>
                                <SelectValue placeholder="Scegli clinica..." />
                              </SelectTrigger>
                              <SelectContent 
                                position="popper" 
                                className="max-h-60 overflow-y-auto z-[9999]"
                                sideOffset={4}
                              >
                                {clinics.length === 0 ? (
                                  <SelectItem value="__loading" disabled>
                                    Caricamento cliniche...
                                  </SelectItem>
                                ) : (
                                  clinics.map((clinic) => (
                                    <SelectItem key={clinic.id} value={clinic.id}>
                                      {clinic.name}
                                    </SelectItem>
                                  ))
                                )}
                              </SelectContent>
                            </Select>
                          )}

                          {selectedClinics.length > 0 && (
                            <p className="text-xs text-muted-foreground">
                              {selectedClinics.length} clinica/e selezionata/e
                            </p>
                          )}
                        </div>
                      )}


                      {/* Admin Key */}
                      {role === 'admin' && (
                        <div className="space-y-2">
                          <Label htmlFor="admin-key">Chiave di accesso Admin</Label>
                          <Input
                            id="admin-key"
                            type="password"
                            placeholder="Inserisci la chiave"
                            value={adminKey}
                            onChange={(e) => setAdminKey(e.target.value)}
                          />
                          <p className="text-xs text-muted-foreground">
                            Richiedi la chiave al responsabile IT
                          </p>
                        </div>
                      )}

                      {/* HQ Note */}
                      {role === 'hq' && (
                        <div className="bg-muted/50 rounded-lg p-3 text-sm text-muted-foreground">
                          <CheckCircle2 className="w-4 h-4 inline mr-2 text-primary" />
                          Come HQ avrai accesso all'overview globale di tutte le migrazioni
                        </div>
                      )}

                      <div className="flex gap-3">
                        <Button 
                          type="button"
                          variant="outline"
                          onClick={() => setStep(2)}
                          className="flex-1"
                        >
                          <ArrowLeft className="w-4 h-4 mr-2" />
                          Indietro
                        </Button>
                        <Button 
                          type="submit"
                          className="flex-1"
                          disabled={isRegistering}
                        >
                          {isRegistering ? (
                            <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                          ) : (
                            <CheckCircle2 className="w-4 h-4 mr-2" />
                          )}
                          Registrati
                        </Button>
                      </div>
                    </form>
                  )}
                </TabsContent>
              </Tabs>
            </CardContent>
          </Card>

          <p className="text-center text-xs text-muted-foreground mt-4">
            Hai bisogno di aiuto? Contatta il supporto IT
          </p>
        </motion.div>
      </div>

      {/* Clinic Already Assigned Warning Dialog */}
      <AlertDialog open={showClinicWarning} onOpenChange={setShowClinicWarning}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle className="flex items-center gap-2">
              <AlertTriangle className="w-5 h-5 text-amber-500" />
              Clinica già assegnata
            </AlertDialogTitle>
            <AlertDialogDescription>
              Questa clinica risulta già assegnata a <strong>{pendingClinicId ? clinicsWithCM.get(pendingClinicId) : ''}</strong>.
              <br /><br />
              Se confermi, verrai associato anche tu a questa clinica. Questo potrebbe essere corretto in casi dove una clinica ha più Clinic Manager.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel onClick={handleCancelClinicSelection}>
              Annulla
            </AlertDialogCancel>
            <AlertDialogAction onClick={handleConfirmClinicSelection}>
              Conferma comunque
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
};

export default Auth;
