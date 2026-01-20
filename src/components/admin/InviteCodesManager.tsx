import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/hooks/use-toast';
import { Plus, Trash2, Copy, Check, X, Users, Key } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Switch } from '@/components/ui/switch';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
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
import { format } from 'date-fns';
import { it } from 'date-fns/locale';

interface InvitationCode {
  id: string;
  code: string;
  is_active: boolean;
  max_uses: number | null;
  current_uses: number;
  expires_at: string | null;
  created_at: string;
}

const InviteCodesManager = () => {
  const { isAdmin } = useAuth();
  const { toast } = useToast();
  const [codes, setCodes] = useState<InvitationCode[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  
  // New code form
  const [newCode, setNewCode] = useState('');
  const [hasMaxUses, setHasMaxUses] = useState(false);
  const [maxUses, setMaxUses] = useState('10');
  const [hasExpiry, setHasExpiry] = useState(false);
  const [expiryDate, setExpiryDate] = useState('');
  const [isCreating, setIsCreating] = useState(false);

  const fetchCodes = async () => {
    const { data, error } = await supabase
      .from('invitation_codes')
      .select('*')
      .order('created_at', { ascending: false });

    if (error) {
      console.error('Error fetching codes:', error);
    } else {
      setCodes(data || []);
    }
    setIsLoading(false);
  };

  useEffect(() => {
    fetchCodes();
  }, []);

  const generateCode = () => {
    const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
    let code = 'PU-';
    for (let i = 0; i < 6; i++) {
      code += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    setNewCode(code);
  };

  const handleCreateCode = async () => {
    if (!newCode.trim()) {
      toast({
        title: 'Errore',
        description: 'Inserisci un codice',
        variant: 'destructive',
      });
      return;
    }

    setIsCreating(true);

    const { error } = await supabase
      .from('invitation_codes')
      .insert({
        code: newCode.toUpperCase().trim(),
        is_active: true,
        max_uses: hasMaxUses ? parseInt(maxUses) : null,
        expires_at: hasExpiry && expiryDate ? new Date(expiryDate).toISOString() : null,
      });

    if (error) {
      toast({
        title: 'Errore',
        description: error.message.includes('duplicate') 
          ? 'Questo codice esiste già'
          : 'Impossibile creare il codice',
        variant: 'destructive',
      });
    } else {
      toast({
        title: 'Codice creato',
        description: `Il codice ${newCode} è stato creato`,
      });
      setIsDialogOpen(false);
      resetForm();
      fetchCodes();
    }

    setIsCreating(false);
  };

  const resetForm = () => {
    setNewCode('');
    setHasMaxUses(false);
    setMaxUses('10');
    setHasExpiry(false);
    setExpiryDate('');
  };

  const toggleCodeStatus = async (code: InvitationCode) => {
    const { error } = await supabase
      .from('invitation_codes')
      .update({ is_active: !code.is_active })
      .eq('id', code.id);

    if (error) {
      toast({
        title: 'Errore',
        description: 'Impossibile aggiornare il codice',
        variant: 'destructive',
      });
    } else {
      fetchCodes();
    }
  };

  const deleteCode = async (code: InvitationCode) => {
    const { error } = await supabase
      .from('invitation_codes')
      .delete()
      .eq('id', code.id);

    if (error) {
      toast({
        title: 'Errore',
        description: 'Impossibile eliminare il codice',
        variant: 'destructive',
      });
    } else {
      toast({
        title: 'Codice eliminato',
        description: `Il codice ${code.code} è stato eliminato`,
      });
      fetchCodes();
    }
  };

  const copyCode = (code: string) => {
    navigator.clipboard.writeText(code);
    toast({
      title: 'Copiato!',
      description: 'Codice copiato negli appunti',
    });
  };

  const getCodeStatus = (code: InvitationCode) => {
    if (!code.is_active) return { label: 'Disattivato', variant: 'secondary' as const };
    if (code.expires_at && new Date(code.expires_at) < new Date()) {
      return { label: 'Scaduto', variant: 'destructive' as const };
    }
    if (code.max_uses !== null && code.current_uses >= code.max_uses) {
      return { label: 'Esaurito', variant: 'outline' as const };
    }
    return { label: 'Attivo', variant: 'default' as const };
  };

  if (!isAdmin) {
    return null;
  }

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between">
        <div>
          <CardTitle className="flex items-center gap-2">
            <Key className="w-5 h-5" />
            Codici Invito
          </CardTitle>
          <CardDescription>
            Gestisci i codici per la registrazione degli utenti
          </CardDescription>
        </div>
        <Button onClick={() => setIsDialogOpen(true)}>
          <Plus className="h-4 w-4 mr-2" />
          Nuovo Codice
        </Button>
      </CardHeader>
      
      <CardContent>
        {isLoading ? (
          <div className="text-center py-8 text-muted-foreground">
            Caricamento...
          </div>
        ) : codes.length === 0 ? (
          <div className="text-center py-8 text-muted-foreground">
            <Key className="w-12 h-12 mx-auto mb-4 opacity-50" />
            <p>Nessun codice invito. Creane uno per iniziare!</p>
          </div>
        ) : (
          <div className="rounded-md border">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Codice</TableHead>
                  <TableHead>Stato</TableHead>
                  <TableHead>Utilizzi</TableHead>
                  <TableHead>Scadenza</TableHead>
                  <TableHead className="text-right">Azioni</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {codes.map((code) => {
                  const status = getCodeStatus(code);
                  return (
                    <TableRow key={code.id}>
                      <TableCell>
                        <div className="flex items-center gap-2">
                          <code className="font-mono font-bold">{code.code}</code>
                          <Button
                            size="sm"
                            variant="ghost"
                            className="h-6 w-6 p-0"
                            onClick={() => copyCode(code.code)}
                          >
                            <Copy className="h-3 w-3" />
                          </Button>
                        </div>
                      </TableCell>
                      <TableCell>
                        <Badge variant={status.variant}>{status.label}</Badge>
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center gap-1">
                          <Users className="w-3 h-3 text-muted-foreground" />
                          <span>{code.current_uses}</span>
                          {code.max_uses !== null && (
                            <span className="text-muted-foreground">/ {code.max_uses}</span>
                          )}
                        </div>
                      </TableCell>
                      <TableCell>
                        {code.expires_at ? (
                          format(new Date(code.expires_at), 'd MMM yyyy', { locale: it })
                        ) : (
                          <span className="text-muted-foreground">Mai</span>
                        )}
                      </TableCell>
                      <TableCell className="text-right">
                        <div className="flex justify-end gap-1">
                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={() => toggleCodeStatus(code)}
                            title={code.is_active ? 'Disattiva' : 'Attiva'}
                          >
                            {code.is_active ? (
                              <X className="h-4 w-4 text-destructive" />
                            ) : (
                              <Check className="h-4 w-4 text-success" />
                            )}
                          </Button>
                          <AlertDialog>
                            <AlertDialogTrigger asChild>
                              <Button
                                size="sm"
                                variant="ghost"
                                className="text-destructive"
                              >
                                <Trash2 className="h-4 w-4" />
                              </Button>
                            </AlertDialogTrigger>
                            <AlertDialogContent>
                              <AlertDialogHeader>
                                <AlertDialogTitle>Eliminare questo codice?</AlertDialogTitle>
                                <AlertDialogDescription>
                                  Il codice "{code.code}" verrà eliminato permanentemente.
                                </AlertDialogDescription>
                              </AlertDialogHeader>
                              <AlertDialogFooter>
                                <AlertDialogCancel>Annulla</AlertDialogCancel>
                                <AlertDialogAction onClick={() => deleteCode(code)}>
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

      {/* Create Code Dialog */}
      <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Nuovo Codice Invito</DialogTitle>
            <DialogDescription>
              Crea un codice che gli utenti useranno per registrarsi
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label>Codice</Label>
              <div className="flex gap-2">
                <Input
                  value={newCode}
                  onChange={(e) => setNewCode(e.target.value.toUpperCase())}
                  placeholder="Es: TEAM2026"
                  className="font-mono"
                />
                <Button variant="outline" onClick={generateCode}>
                  Genera
                </Button>
              </div>
            </div>

            <div className="flex items-center justify-between">
              <div>
                <Label>Limite utilizzi</Label>
                <p className="text-xs text-muted-foreground">Numero massimo di registrazioni</p>
              </div>
              <Switch checked={hasMaxUses} onCheckedChange={setHasMaxUses} />
            </div>

            {hasMaxUses && (
              <div className="space-y-2">
                <Label>Numero massimo</Label>
                <Input
                  type="number"
                  value={maxUses}
                  onChange={(e) => setMaxUses(e.target.value)}
                  min="1"
                />
              </div>
            )}

            <div className="flex items-center justify-between">
              <div>
                <Label>Data scadenza</Label>
                <p className="text-xs text-muted-foreground">Il codice scadrà dopo questa data</p>
              </div>
              <Switch checked={hasExpiry} onCheckedChange={setHasExpiry} />
            </div>

            {hasExpiry && (
              <div className="space-y-2">
                <Label>Scade il</Label>
                <Input
                  type="date"
                  value={expiryDate}
                  onChange={(e) => setExpiryDate(e.target.value)}
                  min={new Date().toISOString().split('T')[0]}
                />
              </div>
            )}
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setIsDialogOpen(false)}>
              Annulla
            </Button>
            <Button onClick={handleCreateCode} disabled={isCreating}>
              {isCreating ? 'Creazione...' : 'Crea Codice'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </Card>
  );
};

export default InviteCodesManager;
