import { useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/hooks/use-toast';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Loader2, CheckCircle2 } from 'lucide-react';
import { motion } from 'framer-motion';
import logoDES from '@/assets/logo-des.png';
import logoPCA from '@/assets/logo-pca.png';

const ForcePasswordChange = () => {
  const { user, clearMustChangePassword } = useAuth();
  const { toast } = useToast();
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!newPassword || !confirmPassword) {
      toast({
        title: 'Campi obbligatori',
        description: 'Inserisci la nuova password',
        variant: 'destructive',
      });
      return;
    }

    if (newPassword !== confirmPassword) {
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

    if (newPassword === 'TEMP123') {
      toast({
        title: 'Password non valida',
        description: 'Non puoi usare la password temporanea',
        variant: 'destructive',
      });
      return;
    }

    setIsLoading(true);

    try {
      // Update password via edge function (uses admin API)
      const response = await supabase.functions.invoke('reset-password', {
        body: {
          action: 'change-password',
          userId: user?.id,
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
        
        // Clear the flag and refresh data
        await clearMustChangePassword();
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

    setIsLoading(false);
  };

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
            <form onSubmit={handleSubmit} className="space-y-4">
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
                <Label htmlFor="confirm-password">Conferma Nuova Password</Label>
                <Input
                  id="confirm-password"
                  type="password"
                  placeholder="Ripeti la password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  required
                />
              </div>

              <Button 
                type="submit"
                className="w-full"
                size="lg"
                disabled={isLoading}
              >
                {isLoading ? (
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
};

export default ForcePasswordChange;