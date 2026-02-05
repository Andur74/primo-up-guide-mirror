import { useState } from "react";
import { Building2, Plus, Trash2, Search, Users, Loader2 } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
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
} from "@/components/ui/alert-dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { useClinicsData } from "@/hooks/useClinicsData";
import { useToast } from "@/hooks/use-toast";
import { ClinicUsersDialog } from "./ClinicUsersDialog";

const ClinicsManager = () => {
  const { 
    clinics, 
    availableCMs,
    availableAMs,
    addClinic, 
    updateClinicCM, 
    updateClinicArea,
    deleteClinic, 
    isLoading, 
    isAdding,
    isUpdatingCM,
    isUpdatingArea,
    isDeleting 
  } = useClinicsData();
  const { toast } = useToast();

  const [searchQuery, setSearchQuery] = useState("");
  const [isAddDialogOpen, setIsAddDialogOpen] = useState(false);
  const [newClinicName, setNewClinicName] = useState("");
  const [newClinicArea, setNewClinicArea] = useState("");
  const [selectedClinicForUsers, setSelectedClinicForUsers] = useState<{ id: string; name: string } | null>(null);

  // Filter clinics by search
  const filteredClinics = clinics.filter(clinic => 
    clinic.clinic.toLowerCase().includes(searchQuery.toLowerCase()) ||
    (clinic.area?.toLowerCase().includes(searchQuery.toLowerCase()))
  );

  // Get CM name - now uses cm_name from the data directly
  const getCMName = (clinic: typeof filteredClinics[0]) => {
    return clinic.cm_name || null;
  };

  const handleAddClinic = async () => {
    if (!newClinicName.trim()) {
      toast({
        title: "Nome richiesto",
        description: "Inserisci il nome della clinica.",
        variant: "destructive",
      });
      return;
    }

    // Check if clinic already exists
    const exists = clinics.some(c => c.clinic.toLowerCase() === newClinicName.trim().toLowerCase());
    if (exists) {
      toast({
        title: "Clinica esistente",
        description: "Una clinica con questo nome esiste già.",
        variant: "destructive",
      });
      return;
    }

    try {
      await addClinic(newClinicName.trim(), newClinicArea.trim() || undefined);
      toast({
        title: "Clinica aggiunta",
        description: `${newClinicName} è stata aggiunta con successo.`,
      });
      setNewClinicName("");
      setNewClinicArea("");
      setIsAddDialogOpen(false);
    } catch (error) {
      console.error('Error adding clinic:', error);
      toast({
        title: "Errore",
        description: "Impossibile aggiungere la clinica.",
        variant: "destructive",
      });
    }
  };

  const handleCMChange = async (clinicId: string, cmId: string, previousCmId: string | null) => {
    try {
      await updateClinicCM(clinicId, cmId === "none" ? null : cmId, previousCmId);
      toast({
        title: "CM aggiornato",
        description: "Il Clinic Manager è stato aggiornato.",
      });
    } catch (error) {
      console.error('Error updating CM:', error);
      toast({
        title: "Errore",
        description: "Impossibile aggiornare il CM.",
        variant: "destructive",
      });
    }
  };

  const handleAMChange = async (clinicId: string, initials: string) => {
    try {
      await updateClinicArea(clinicId, initials === "none" ? null : initials);
      toast({
        title: "AM aggiornato",
        description: "L'Area Manager è stato aggiornato.",
      });
    } catch (error) {
      console.error('Error updating AM:', error);
      toast({
        title: "Errore",
        description: "Impossibile aggiornare l'AM.",
        variant: "destructive",
      });
    }
  };

  const handleDeleteClinic = async (clinicId: string, clinicName: string) => {
    try {
      await deleteClinic(clinicId);
      toast({
        title: "Clinica eliminata",
        description: `${clinicName} è stata eliminata.`,
      });
    } catch (error) {
      console.error('Error deleting clinic:', error);
      toast({
        title: "Errore",
        description: "Impossibile eliminare la clinica. Potrebbe avere utenti associati.",
        variant: "destructive",
      });
    }
  };

  if (isLoading) {
    return (
      <Card>
        <CardContent className="py-12 text-center">
          <Loader2 className="w-8 h-8 animate-spin mx-auto text-muted-foreground" />
          <p className="mt-2 text-muted-foreground">Caricamento cliniche...</p>
        </CardContent>
      </Card>
    );
  }

  return (
    <>
      <Card>
        <CardHeader className="flex flex-row items-center justify-between flex-wrap gap-4">
          <div>
            <CardTitle className="flex items-center gap-2">
              <Building2 className="w-5 h-5" />
              Gestione Cliniche
            </CardTitle>
            <p className="text-sm text-muted-foreground mt-1">
              {clinics.length} cliniche registrate. Clicca sul nome per vedere gli utenti.
            </p>
          </div>
          <div className="flex items-center gap-2 flex-wrap">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
              <Input
                placeholder="Cerca clinica..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-9 w-[200px]"
              />
            </div>
            <Button onClick={() => setIsAddDialogOpen(true)}>
              <Plus className="h-4 w-4 mr-2" />
              Nuova Clinica
            </Button>
          </div>
        </CardHeader>
        <CardContent>
          <div className="rounded-md border">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="w-[35%]">Clinica</TableHead>
                  <TableHead className="w-[20%]">Area/AM</TableHead>
                  <TableHead className="w-[30%]">Clinic Manager</TableHead>
                  <TableHead className="w-[15%] text-center">Azioni</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredClinics.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={4} className="text-center py-8 text-muted-foreground">
                      {searchQuery ? "Nessuna clinica trovata" : "Nessuna clinica registrata"}
                    </TableCell>
                  </TableRow>
                ) : (
                  filteredClinics.map((clinic) => (
                    <TableRow key={clinic.id}>
                      <TableCell className="font-medium">
                        <button
                          className="text-left font-medium hover:text-primary hover:underline transition-colors cursor-pointer flex items-center gap-2"
                          onClick={() => setSelectedClinicForUsers({ id: clinic.id, name: clinic.clinic })}
                        >
                          <Users className="w-4 h-4 text-muted-foreground" />
                          {clinic.clinic}
                        </button>
                      </TableCell>
                      <TableCell>
                        <Select
                          value={clinic.area || "none"}
                          onValueChange={(value) => handleAMChange(clinic.id, value)}
                          disabled={isUpdatingArea}
                        >
                          <SelectTrigger className="w-full">
                            <SelectValue placeholder="Seleziona AM">
                              {clinic.area ? (
                                <span>{clinic.area}</span>
                              ) : (
                                <span className="text-muted-foreground">-- Nessun AM --</span>
                              )}
                            </SelectValue>
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="none">
                              <span className="text-muted-foreground">-- Nessun AM --</span>
                            </SelectItem>
                            {availableAMs.map((am) => (
                              <SelectItem key={am.id} value={am.initials}>
                                {`${am.first_name || ''} ${am.last_name || ''}`.trim() || am.email} ({am.initials})
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </TableCell>
                      <TableCell>
                        <Select
                          value={clinic.cm_id || "none"}
                          onValueChange={(value) => handleCMChange(clinic.id, value, clinic.cm_id)}
                          disabled={isUpdatingCM}
                        >
                          <SelectTrigger className="w-full">
                            <SelectValue placeholder="Seleziona CM">
                              {clinic.cm_id ? getCMName(clinic) : (
                                <span className="text-muted-foreground">-- Nessun CM --</span>
                              )}
                            </SelectValue>
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="none">
                              <span className="text-muted-foreground">-- Nessun CM --</span>
                            </SelectItem>
                            {availableCMs.map((cm) => (
                              <SelectItem key={cm.id} value={cm.id}>
                                {`${cm.first_name || ''} ${cm.last_name || ''}`.trim() || cm.email}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </TableCell>
                      <TableCell className="text-center">
                        <AlertDialog>
                          <AlertDialogTrigger asChild>
                            <Button
                              variant="ghost"
                              size="icon"
                              className="text-destructive hover:text-destructive hover:bg-destructive/10"
                              disabled={isDeleting}
                            >
                              <Trash2 className="h-4 w-4" />
                            </Button>
                          </AlertDialogTrigger>
                          <AlertDialogContent>
                            <AlertDialogHeader>
                              <AlertDialogTitle>Eliminare {clinic.clinic}?</AlertDialogTitle>
                              <AlertDialogDescription>
                                Questa azione non può essere annullata. La clinica verrà rimossa
                                e gli utenti associati perderanno l'associazione.
                              </AlertDialogDescription>
                            </AlertDialogHeader>
                            <AlertDialogFooter>
                              <AlertDialogCancel>Annulla</AlertDialogCancel>
                              <AlertDialogAction
                                className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                                onClick={() => handleDeleteClinic(clinic.id, clinic.clinic)}
                              >
                                Elimina
                              </AlertDialogAction>
                            </AlertDialogFooter>
                          </AlertDialogContent>
                        </AlertDialog>
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>

      {/* Add Clinic Dialog */}
      <Dialog open={isAddDialogOpen} onOpenChange={setIsAddDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Aggiungi Nuova Clinica</DialogTitle>
            <DialogDescription>
              Inserisci i dati per registrare una nuova clinica nel sistema.
            </DialogDescription>
          </DialogHeader>
          
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label htmlFor="clinic-name">Nome Clinica *</Label>
              <Input
                id="clinic-name"
                placeholder="Es. Milano Centro"
                value={newClinicName}
                onChange={(e) => setNewClinicName(e.target.value)}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="clinic-area">Area/AM (opzionale)</Label>
              <Input
                id="clinic-area"
                placeholder="Es. LC, SR, AC..."
                value={newClinicArea}
                onChange={(e) => setNewClinicArea(e.target.value)}
              />
            </div>
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setIsAddDialogOpen(false)}>
              Annulla
            </Button>
            <Button onClick={handleAddClinic} disabled={isAdding}>
              {isAdding ? (
                <>
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                  Aggiungendo...
                </>
              ) : (
                <>
                  <Plus className="h-4 w-4 mr-2" />
                  Aggiungi
                </>
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Clinic Users Dialog */}
      <ClinicUsersDialog
        open={!!selectedClinicForUsers}
        onOpenChange={(open) => !open && setSelectedClinicForUsers(null)}
        clinicId={selectedClinicForUsers?.id || ""}
        clinicName={selectedClinicForUsers?.name || ""}
      />
    </>
  );
};

export default ClinicsManager;
