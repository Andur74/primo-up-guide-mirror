import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Plus, Trash2, Building2, Loader2, AlertTriangle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { useUserClinics } from '@/hooks/useUserClinics';
import { format, parseISO } from 'date-fns';
import { it } from 'date-fns/locale';

const ClinicManager = () => {
  const { 
    userClinicAssociations, 
    availableClinics, 
    isLoading, 
    addClinic, 
    removeClinic,
    isAdding,
    isRemoving 
  } = useUserClinics();
  
  const [selectedClinicToAdd, setSelectedClinicToAdd] = useState<string>('');
  const [clinicToRemove, setClinicToRemove] = useState<{ id: string; name: string } | null>(null);

  const handleAddClinic = async () => {
    if (!selectedClinicToAdd) return;
    await addClinic(selectedClinicToAdd);
    setSelectedClinicToAdd('');
  };

  const handleRemoveClinic = async () => {
    if (!clinicToRemove) return;
    await removeClinic(clinicToRemove.id);
    setClinicToRemove(null);
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-4">
        <Loader2 className="w-5 h-5 animate-spin text-muted-foreground" />
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-2 text-sm font-medium text-muted-foreground">
        <Building2 className="w-4 h-4" />
        <span>Gestisci le tue cliniche</span>
      </div>

      {/* Current Clinics */}
      <div className="space-y-2">
        <AnimatePresence>
          {userClinicAssociations.map((assoc) => (
            <motion.div
              key={assoc.id}
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
            >
              <Card className="border">
                <CardContent className="py-2.5 px-3">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <Building2 className="w-4 h-4 text-primary shrink-0" />
                      <span className="font-medium text-sm truncate">
                        {assoc.clinic?.name}
                      </span>
                      {assoc.is_primary && (
                        <Badge variant="secondary" className="text-[10px]">
                          Principale
                        </Badge>
                      )}
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      {assoc.clinic?.migration_date && (
                        <span className="text-xs text-muted-foreground">
                          {format(parseISO(assoc.clinic.migration_date), 'd MMM', { locale: it })}
                        </span>
                      )}
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-8 w-8 text-destructive hover:text-destructive hover:bg-destructive/10"
                        onClick={() => setClinicToRemove({ id: assoc.id, name: assoc.clinic?.name || '' })}
                        disabled={isRemoving}
                      >
                        <Trash2 className="w-4 h-4" />
                      </Button>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </motion.div>
          ))}
        </AnimatePresence>

        {userClinicAssociations.length === 0 && (
          <div className="text-center py-4 text-muted-foreground text-sm">
            Nessuna clinica associata
          </div>
        )}
      </div>

      {/* Add Clinic */}
      {availableClinics.length > 0 && (
        <div className="flex gap-2">
          <Select value={selectedClinicToAdd} onValueChange={setSelectedClinicToAdd}>
            <SelectTrigger className="flex-1">
              <SelectValue placeholder="Aggiungi una clinica..." />
            </SelectTrigger>
            <SelectContent className="max-h-[300px]">
              {availableClinics.map((clinic) => (
                <SelectItem key={clinic.id} value={clinic.id}>
                  <div className="flex items-center justify-between w-full gap-4">
                    <span>{clinic.name}</span>
                    <span className="text-xs text-muted-foreground">
                      {format(parseISO(clinic.migration_date), 'd MMM', { locale: it })}
                    </span>
                  </div>
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Button
            onClick={handleAddClinic}
            disabled={!selectedClinicToAdd || isAdding}
            size="icon"
          >
            {isAdding ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Plus className="w-4 h-4" />
            )}
          </Button>
        </div>
      )}

      {/* Remove Confirmation Dialog */}
      <AlertDialog open={!!clinicToRemove} onOpenChange={() => setClinicToRemove(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle className="flex items-center gap-2">
              <AlertTriangle className="w-5 h-5 text-destructive" />
              Rimuovi clinica
            </AlertDialogTitle>
            <AlertDialogDescription>
              Sei sicuro di voler rimuovere <strong>{clinicToRemove?.name}</strong> dalle tue cliniche?
              Potrai sempre aggiungerla di nuovo in seguito.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Annulla</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleRemoveClinic}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              {isRemoving ? (
                <Loader2 className="w-4 h-4 animate-spin mr-2" />
              ) : null}
              Rimuovi
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
};

export default ClinicManager;
