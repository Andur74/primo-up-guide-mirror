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
  Loader2, 
  ArrowRight, 
  ArrowLeft, 
  CheckCircle2, 
  Smartphone, 
  GraduationCap, 
  Calendar, 
  Bell, 
  Users,
  Sparkles
} from 'lucide-react';
import logoPrimoCaredent from '@/assets/logo-primo-caredent.png';
import logoDES from '@/assets/logo-des.png';
import logoPCA from '@/assets/logo-pca.png';
import type { Database } from '@/integrations/supabase/types';

type AppRole = Database['public']['Enums']['app_role'];

interface Clinic {
  id: string;
  name: string;
  migration_date: string;
  area: string | null;
}

const ROLE_LABELS: Record<AppRole, string> = {
  cm: 'Clinic Manager (CM)',
  am: 'Area Manager (AM)',
  aso: 'ASO',
  rec: 'Reception (REC)',
  medico: 'Medico',
  tutor: 'Tutor',
  tutor_commerciale: 'Tutor Commerciale',
  hq: 'Sede Centrale (HQ)',
  admin: 'Amministratore',
};

const ROLE_DESCRIPTIONS: Record<AppRole, string> = {
  cm: 'Gestisce una o più cliniche',
  am: 'Supervisiona multiple cliniche di area',
  aso: 'Assistente Studio Odontoiatrico',
  rec: 'Addetto alla reception',
  medico: 'Odontoiatra o specialista',
  tutor: 'Tutor di gruppo Egoless',
  tutor_commerciale: 'Supporto commerciale per le cliniche',
  hq: 'Personale sede centrale',
  admin: 'Accesso completo al sistema',
};

const FEATURES = [
  {
    icon: GraduationCap,
    title: 'Tutorial e Corsi',
    description: 'Video tutorial per imparare Primo Up',
  },
  {
    icon: Calendar,
    title: 'Formazione',
    description: 'Calendario sessioni formative dedicate',
  },
  {
    icon: Bell,
    title: 'Notifiche',
    description: 'Reminder per migrazione e formazione',
  },
  {
    icon: Smartphone,
    title: 'PWA',
    description: 'Installabile sul telefono',
  },
];

// Memoized Info Panel to prevent re-renders on form input
const InfoPanel = memo(() => (
  <div className="relative overflow-hidden">
    {/* Animated background */}
    <div className="absolute inset-0 animated-gradient opacity-50" />
    <div className="absolute inset-0 pattern-dots" />
    
    {/* Decorative circles */}
    <motion.div
      initial={{ opacity: 0, scale: 0.5 }}
      animate={{ opacity: 0.1, scale: 1 }}
      transition={{ duration: 1 }}
      className="absolute -top-20 -right-20 w-64 h-64 rounded-full bg-primary"
    />
    <motion.div
      initial={{ opacity: 0, scale: 0.5 }}
      animate={{ opacity: 0.1, scale: 1 }}
      transition={{ duration: 1, delay: 0.2 }}
      className="absolute -bottom-20 -left-20 w-48 h-48 rounded-full bg-secondary"
    />
    
    <div className="relative z-10 p-6 lg:p-10 flex flex-col h-full">
      {/* Logos */}
      <div className="flex items-center justify-center gap-4 mb-8">
        <motion.img 
          initial={{ opacity: 0, x: -20 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.5 }}
          src={logoDES} 
          alt="Denti e Salute" 
          className="h-12 lg:h-16 object-contain"
        />
        <motion.div
          initial={{ opacity: 0, scale: 0 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.3, delay: 0.3 }}
          className="flex items-center"
        >
          <Sparkles className="w-6 h-6 text-accent" />
        </motion.div>
        <motion.img 
          initial={{ opacity: 0, x: 20 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.5 }}
          src={logoPCA} 
          alt="Primo Caredent" 
          className="h-12 lg:h-16 object-contain"
        />
      </div>
      
      {/* Title */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, delay: 0.2 }}
        className="text-center mb-6"
      >
        <h1 className="text-2xl lg:text-3xl font-bold text-foreground mb-2">
          Insieme verso il futuro
        </h1>
        <p className="text-muted-foreground text-sm lg:text-base">
          La migrazione a Primo Up: un passo avanti per tutti noi
        </p>
      </motion.div>
      
      {/* Migration message */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, delay: 0.3 }}
        className="bg-card/80 backdrop-blur rounded-xl p-4 lg:p-5 mb-6 border border-primary/10 shadow-lg"
      >
        <div className="flex items-start gap-3">
          <div className="w-10 h-10 rounded-full gradient-primary flex items-center justify-center shrink-0">
            <Users className="w-5 h-5 text-primary-foreground" />
          </div>
          <div>
            <h3 className="font-semibold text-foreground mb-1">Una grande famiglia, un unico sistema</h3>
            <p className="text-sm text-muted-foreground">
              Primo Caredent e Denti e Salute si uniscono sotto un'unica piattaforma moderna. 
              <strong className="text-foreground"> Primo Up</strong> ci permetterà di lavorare meglio, 
              con strumenti più efficienti e un'esperienza condivisa.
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
        <h3 className="text-sm font-semibold text-muted-foreground uppercase tracking-wider mb-3">
          Cosa troverai nell'app
        </h3>
        <div className="grid grid-cols-2 gap-3">
          {FEATURES.map((feature, index) => (
            <motion.div
              key={feature.title}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.3, delay: 0.5 + index * 0.1 }}
              className="bg-card/60 backdrop-blur rounded-lg p-3 border border-border/50"
            >
              <feature.icon className="w-5 h-5 text-primary mb-2" />
              <h4 className="text-sm font-medium text-foreground">{feature.title}</h4>
              <p className="text-xs text-muted-foreground">{feature.description}</p>
            </motion.div>
          ))}
        </div>
      </motion.div>
      
      {/* Install hint */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 0.5, delay: 0.8 }}
        className="mt-6 bg-accent/10 rounded-lg p-4 border border-accent/20"
      >
        <div className="flex items-center gap-3">
          <Smartphone className="w-8 h-8 text-accent" />
          <div>
            <h4 className="text-sm font-semibold text-foreground">Scarica l'app sul telefono!</h4>
            <p className="text-xs text-muted-foreground">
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

  // Registration state
  const [step, setStep] = useState(1);
  const [inviteCode, setInviteCode] = useState('');
  const [isValidatingCode, setIsValidatingCode] = useState(false);
  const [codeValid, setCodeValid] = useState<boolean | null>(null);
  
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  
  const [role, setRole] = useState<AppRole | ''>('');
  const [selectedClinics, setSelectedClinics] = useState<string[]>([]);
  const [adminKey, setAdminKey] = useState('');
  const [clinics, setClinics] = useState<Clinic[]>([]);
  
  // Primo Up credentials state
  const [hasPrimoUpCredentials, setHasPrimoUpCredentials] = useState<boolean | null>(null);
  const [fiscalCode, setFiscalCode] = useState('');
  const [registrationComplete, setRegistrationComplete] = useState(false);
  const [isRegistering, setIsRegistering] = useState(false);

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

  const validateInviteCode = async () => {
    if (!inviteCode.trim()) {
      toast({
        title: 'Codice richiesto',
        description: 'Inserisci il codice invito',
        variant: 'destructive',
      });
      return;
    }

    setIsValidatingCode(true);

    try {
      const response = await supabase.functions.invoke('validate-registration', {
        body: {
          action: 'validate-code',
          inviteCode: inviteCode.trim(),
        },
      });

      if (response.error) {
        throw new Error(response.error.message);
      }

      if (response.data?.valid) {
        setCodeValid(true);
        setStep(2);
      } else {
        setCodeValid(false);
        toast({
          title: 'Codice non valido',
          description: response.data?.error || 'Il codice invito non è valido',
          variant: 'destructive',
        });
      }
    } catch (error) {
      console.error('Validate code error:', error);
      toast({
        title: 'Errore',
        description: 'Impossibile verificare il codice',
        variant: 'destructive',
      });
    }

    setIsValidatingCode(false);
  };

  // Validate Italian fiscal code format
  const isValidFiscalCode = (code: string): boolean => {
    const regex = /^[A-Z]{6}[0-9]{2}[A-Z][0-9]{2}[A-Z][0-9]{3}[A-Z]$/i;
    return regex.test(code.trim());
  };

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
    if (['cm', 'am', 'aso', 'rec', 'medico', 'tutor_commerciale'].includes(role) && selectedClinics.length === 0) {
      toast({
        title: 'Clinica richiesta',
        description: 'Seleziona almeno una clinica',
        variant: 'destructive',
      });
      return;
    }

    // Validate Primo Up credentials for non-medico roles
    const needsPrimoUpQuestion = role !== 'medico';
    if (needsPrimoUpQuestion && hasPrimoUpCredentials === null) {
      toast({
        title: 'Selezione richiesta',
        description: 'Indica se hai già le credenziali Primo Up',
        variant: 'destructive',
      });
      return;
    }

    // Validate fiscal code if user doesn't have credentials (non-medico only)
    if (needsPrimoUpQuestion && !hasPrimoUpCredentials) {
      if (!fiscalCode.trim()) {
        toast({
          title: 'Codice fiscale richiesto',
          description: 'Inserisci il tuo codice fiscale per creare le credenziali Primo Up',
          variant: 'destructive',
        });
        return;
      }
      
      if (!isValidFiscalCode(fiscalCode)) {
        toast({
          title: 'Codice fiscale non valido',
          description: 'Inserisci un codice fiscale valido (16 caratteri alfanumerici)',
          variant: 'destructive',
        });
        return;
      }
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
      inviteCode: inviteCode.trim(),
      adminKey: role === 'admin' ? adminKey.trim() : undefined,
      hasPrimoUpCredentials: role === 'medico' ? true : (hasPrimoUpCredentials ?? true),
      fiscalCode: role !== 'medico' && !hasPrimoUpCredentials ? fiscalCode.trim().toUpperCase() : undefined,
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

    // Show special message if user needs credentials
    if (!hasPrimoUpCredentials) {
      setRegistrationComplete(true);
      setIsRegistering(false);
    } else {
      // User has credentials - go directly to home
      toast({
        title: 'Registrazione completata!',
        description: 'Benvenuto in Primo Up',
      });
      setIsRegistering(false);
      navigate('/', { replace: true });
    }
  };

  const toggleClinicSelection = (clinicId: string) => {
    if (['aso', 'rec', 'medico', 'tutor_commerciale'].includes(role)) {
      // Single selection for ASO/REC/Medico/Tutor Commerciale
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

  const needsClinics = ['cm', 'am', 'aso', 'rec', 'medico', 'tutor_commerciale'].includes(role);
  const isMultipleClinicRole = ['cm', 'am'].includes(role);

  if (authLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    );
  }

  // Registration completion screen for users needing credentials
  if (registrationComplete) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-gradient-to-br from-primary/5 via-background to-secondary/5 p-4">
        <div className="w-full max-w-md">
          <div className="flex justify-center gap-4 mb-6">
            <img src={logoDES} alt="DES" className="h-12 object-contain" />
            <img src={logoPCA} alt="Primo Caredent" className="h-12 object-contain" />
          </div>
          
          <Card className="shadow-xl border-0 bg-card/95 backdrop-blur">
            <CardHeader className="text-center pb-4">
              <motion.div 
                initial={{ scale: 0 }}
                animate={{ scale: 1 }}
                className="w-16 h-16 bg-success/10 rounded-full flex items-center justify-center mx-auto mb-4"
              >
                <CheckCircle2 className="w-10 h-10 text-success" />
              </motion.div>
              <CardTitle className="text-2xl text-success">Registrazione Completata!</CardTitle>
              <CardDescription>Benvenuto nell'app guida per la migrazione su Primo Up</CardDescription>
            </CardHeader>
            
            <CardContent className="space-y-4">
              <div className="bg-amber-50 border border-amber-200 rounded-lg p-4 text-sm">
                <p className="text-amber-700 font-medium mb-2">⏳ Area di Prova in Preparazione</p>
                <p className="text-muted-foreground">
                  L'area di prova sarà pronta entro <strong>48 ore</strong> dalla registrazione. Riceverai una email di conferma quando sarà attiva.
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
          <div className="flex justify-center gap-4 mb-6">
            <img src={logoDES} alt="DES" className="h-12 object-contain" />
            <img src={logoPCA} alt="Primo Caredent" className="h-12 object-contain" />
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
          {/* Logo for form section */}
          <div className="flex justify-center mb-6 lg:hidden">
            <img 
              src={logoPrimoCaredent} 
              alt="Primo Up" 
              className="h-12 object-contain"
            />
          </div>

          <Card className="shadow-xl border-0 bg-card">
            <CardHeader className="text-center pb-4">
              <CardTitle className="text-2xl">Insieme verso il Futuro</CardTitle>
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
                  {/* Step 1: Invite Code */}
                  {step === 1 && (
                    <div className="space-y-4">
                      <div className="text-center mb-4">
                        <div className="inline-flex items-center justify-center w-10 h-10 rounded-full bg-primary/10 text-primary mb-2">
                          1
                        </div>
                        <p className="text-sm text-muted-foreground">Codice Invito</p>
                      </div>

                      <div className="space-y-2">
                        <Label htmlFor="invite-code">Inserisci il codice invito</Label>
                        <Input
                          id="invite-code"
                          type="text"
                          placeholder="Es: PRIMOUP2026"
                          value={inviteCode}
                          onChange={(e) => setInviteCode(e.target.value.toUpperCase())}
                          className="text-center text-lg tracking-wider"
                        />
                      </div>

                      <Button 
                        onClick={validateInviteCode}
                        className="w-full"
                        size="lg"
                        disabled={isValidatingCode || !inviteCode.trim()}
                      >
                        {isValidatingCode ? (
                          <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                        ) : (
                          <ArrowRight className="w-4 h-4 mr-2" />
                        )}
                        Continua
                      </Button>
                    </div>
                  )}

                  {/* Step 2: Personal Data */}
                  {step === 2 && (
                    <div className="space-y-4">
                      <div className="text-center mb-4">
                        <div className="inline-flex items-center justify-center w-10 h-10 rounded-full bg-primary/10 text-primary mb-2">
                          2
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

                      <div className="flex gap-3">
                        <Button 
                          variant="outline"
                          onClick={() => setStep(1)}
                          className="flex-1"
                        >
                          <ArrowLeft className="w-4 h-4 mr-2" />
                          Indietro
                        </Button>
                        <Button 
                          onClick={handleNextStep}
                          className="flex-1"
                        >
                          <ArrowRight className="w-4 h-4 mr-2" />
                          Continua
                        </Button>
                      </div>
                    </div>
                  )}

                  {/* Step 3: Role & Clinics */}
                  {step === 3 && (
                    <form onSubmit={handleRegister} className="space-y-4">
                      <div className="text-center mb-4">
                        <div className="inline-flex items-center justify-center w-10 h-10 rounded-full bg-primary/10 text-primary mb-2">
                          3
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
                                clinics.map((clinic) => (
                                  <div
                                    key={clinic.id}
                                    className="flex items-center space-x-2 rounded p-2"
                                  >
                                    <Checkbox
                                      id={`clinic-multi-${clinic.id}`}
                                      checked={selectedClinics.includes(clinic.id)}
                                      onCheckedChange={() => toggleClinicSelection(clinic.id)}
                                      aria-label={`Seleziona clinica ${clinic.name}`}
                                    />
                                    <span className="text-sm flex-1 select-none">{clinic.name}</span>
                                  </div>
                                ))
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

                      {/* Primo Up Credentials Question - Only for non-medico roles */}
                      {role && role !== 'medico' && (
                        <>
                          <div className="space-y-3 pt-2">
                            <Label>Hai già le credenziali Primo Up?</Label>
                            <div className="flex gap-3">
                              <Button
                                type="button"
                                variant={hasPrimoUpCredentials === true ? "default" : "outline"}
                                size="sm"
                                onClick={() => {
                                  setHasPrimoUpCredentials(true);
                                  setFiscalCode('');
                                }}
                                className="flex-1"
                              >
                                Sì, le ho già
                              </Button>
                              <Button
                                type="button"
                                variant={hasPrimoUpCredentials === false ? "default" : "outline"}
                                size="sm"
                                onClick={() => setHasPrimoUpCredentials(false)}
                                className="flex-1"
                              >
                                No, devo crearle
                              </Button>
                            </div>
                          </div>

                          {/* Fiscal Code Input (shown only if user doesn't have credentials) */}
                          {hasPrimoUpCredentials === false && (
                            <div className="space-y-2 animate-in fade-in slide-in-from-top-2 duration-300">
                              <div className="bg-secondary/5 border border-secondary/20 rounded-lg p-3 text-sm">
                                <p className="text-secondary font-medium mb-1">📧 Creazione utenza Primo Up</p>
                                <p className="text-muted-foreground text-xs">
                                  Per creare la tua utenza Primo Up abbiamo bisogno del tuo Codice Fiscale. 
                                  Riceverai a breve una email con le credenziali per accedere all'area di prova.
                                </p>
                              </div>
                              <Label htmlFor="fiscal-code">Codice Fiscale</Label>
                              <Input
                                id="fiscal-code"
                                type="text"
                                placeholder="Es: RSSMRA80A01H501U"
                                value={fiscalCode}
                                onChange={(e) => setFiscalCode(e.target.value.toUpperCase())}
                                maxLength={16}
                                className="text-center tracking-wider uppercase"
                              />
                              <p className="text-xs text-muted-foreground">
                                Inserisci il codice fiscale esattamente come riportato sulla tessera sanitaria
                              </p>
                            </div>
                          )}
                        </>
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
    </div>
  );
};

export default Auth;
