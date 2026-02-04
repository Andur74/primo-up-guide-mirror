import { useState, useRef, useMemo } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { useEgolessGroups, useGroupClinics, useCreateGroup, useAssignTutor } from "@/hooks/useEgolessProgram";
import { useClinicsData } from "@/hooks/useClinicsData";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import { parseClinicExcel, generateSampleClinicExcel, type ImportedClinic } from "@/lib/excelImport";
import { Plus, Upload, Download, Users, Shuffle, Loader2, Eye, UserCog, Search, Filter, Pencil, Check, X } from "lucide-react";
import { useQuery, useQueryClient, useMutation } from "@tanstack/react-query";

const EgolessGroupsTab = () => {
  const { data: groups, isLoading: groupsLoading } = useEgolessGroups();
  const { clinics } = useClinicsData();
  const createGroup = useCreateGroup();
  const assignTutor = useAssignTutor();
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [selectedGroupId, setSelectedGroupId] = useState<string | null>(null);
  const [isDetailOpen, setIsDetailOpen] = useState(false);
  const [isImportOpen, setIsImportOpen] = useState(false);
  const [isGenerateOpen, setIsGenerateOpen] = useState(false);
  const [importedClinics, setImportedClinics] = useState<ImportedClinic[]>([]);
  const [importErrors, setImportErrors] = useState<string[]>([]);
  const [importWarnings, setImportWarnings] = useState<string[]>([]);
  const [groupSize, setGroupSize] = useState(10);
  const [generatedGroups, setGeneratedGroups] = useState<string[][]>([]);
  const [isGenerating, setIsGenerating] = useState(false);
  const [isImporting, setIsImporting] = useState(false);
  const [isEditingName, setIsEditingName] = useState(false);
  const [editedName, setEditedName] = useState("");
  
  // Filters for clinic list
  const [nameFilter, setNameFilter] = useState("");
  const [amFilter, setAmFilter] = useState<string>("all");
  
  // Mutation to update group name
  const updateGroupName = useMutation({
    mutationFn: async ({ groupId, name }: { groupId: string; name: string }) => {
      const { error } = await supabase
        .from('egoless_groups')
        .update({ name })
        .eq('id', groupId);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['egoless-groups'] });
      toast({ title: "Nome gruppo aggiornato" });
      setIsEditingName(false);
    },
    onError: () => {
      toast({ title: "Errore", description: "Impossibile aggiornare il nome", variant: "destructive" });
    }
  });

  // Fetch tutors (users with tutor or cm role)
  const { data: tutors } = useQuery({
    queryKey: ['available-tutors'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('user_roles')
        .select('user_id, role')
        .in('role', ['tutor', 'cm', 'admin']);

      if (error) throw error;
      
      // Fetch profiles separately
      const userIds = data.map(r => r.user_id);
      const { data: profiles } = await supabase
        .from('profiles')
        .select('id, first_name, last_name, email')
        .in('id', userIds);
      
      return data.map(r => ({
        ...r,
        profile: profiles?.find(p => p.id === r.user_id)
      }));
    }
  });

  // Fetch clinic IDs associated with tutor users
  const { data: tutorClinicIds } = useQuery({
    queryKey: ['tutor-clinic-ids'],
    queryFn: async () => {
      // Get all users with tutor role
      const { data: tutorRoles } = await supabase
        .from('user_roles')
        .select('user_id')
        .eq('role', 'tutor');
      
      if (!tutorRoles?.length) return [];
      
      // Get their clinic associations
      const { data: associations } = await supabase
        .from('user_clinic_associations')
        .select('clinic_id')
        .in('user_id', tutorRoles.map(r => r.user_id));
      
      return associations?.map(a => a.clinic_id) || [];
    }
  });

  // Future tutor clinic names (hardcoded)
  const futureTutorClinicNames = ['MONCALIERI', 'TOVERCELLI'];

  const { data: selectedGroupClinics } = useGroupClinics(selectedGroupId || undefined);

  const handleFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const result = await parseClinicExcel(file);
    setImportedClinics(result.data);
    setImportErrors(result.errors);
    setImportWarnings(result.warnings);
    setIsImportOpen(true);

    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const handleDownloadSample = () => {
    const blob = generateSampleClinicExcel();
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'template_cliniche.xlsx';
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleImportClinics = async () => {
    if (importedClinics.length === 0) return;
    setIsImporting(true);

    try {
      for (const clinic of importedClinics) {
        const { error } = await supabase.from('clinics').insert({
          name: clinic.name,
          area: clinic.am || clinic.area || null, // Store AM in area field for now
          migration_date: clinic.migration_date || new Date().toISOString().split('T')[0],
        });

        if (error && !error.message.includes('duplicate')) {
          console.error('Error importing clinic:', error);
        }
      }

      toast({
        title: "Import completato",
        description: `${importedClinics.length} cliniche importate`,
      });
      setIsImportOpen(false);
      setImportedClinics([]);
      queryClient.invalidateQueries({ queryKey: ['clinics'] });
    } catch (error) {
      toast({
        title: "Errore",
        description: "Impossibile importare le cliniche",
        variant: "destructive",
      });
    } finally {
      setIsImporting(false);
    }
  };

  // Get unique AM values for filter dropdown
  const uniqueAMs = useMemo(() => {
    const ams = clinics
      .map(c => c.area)
      .filter((am): am is string => !!am && am.trim() !== "")
      .map(am => am.toUpperCase());
    return [...new Set(ams)].sort();
  }, [clinics]);

  // Filtered clinics based on name and AM
  const filteredClinics = useMemo(() => {
    return clinics.filter(clinic => {
      const matchesName = nameFilter === "" || 
        clinic.clinic.toLowerCase().includes(nameFilter.toLowerCase());
      const matchesAM = amFilter === "all" || 
        (clinic.area && clinic.area.toUpperCase() === amFilter);
      return matchesName && matchesAM;
    });
  }, [clinics, nameFilter, amFilter]);

  // Fisher-Yates shuffle
  const shuffleArray = <T,>(arr: T[]): T[] => {
    const result = [...arr];
    for (let i = result.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [result[i], result[j]] = [result[j], result[i]];
    }
    return result;
  };

  const handleGenerateGroups = () => {
    const NUM_GROUPS = 13;
    
    // Build set of all restricted clinic IDs (tutors' clinics)
    const restrictedClinicIds = new Set<string>(tutorClinicIds || []);
    
    // Add future tutor clinics by name match
    clinics.forEach(c => {
      if (futureTutorClinicNames.some(name => 
        c.clinic.toUpperCase() === name.toUpperCase()
      )) {
        restrictedClinicIds.add(c.id);
      }
    });
    
    // Separate clinics
    const tutorClinics = clinics.filter(c => restrictedClinicIds.has(c.id));
    const otherClinics = clinics.filter(c => !restrictedClinicIds.has(c.id));
    
    // Shuffle both arrays
    const shuffledTutor = shuffleArray([...tutorClinics]);
    const shuffledOther = shuffleArray([...otherClinics]);
    
    // Initialize 13 empty groups
    const groups: typeof clinics[] = Array.from(
      { length: NUM_GROUPS }, 
      () => []
    );
    
    // Assign 1 tutor clinic to each group (max 13 tutor clinics for 13 groups)
    shuffledTutor.forEach((clinic, idx) => {
      if (idx < NUM_GROUPS) {
        groups[idx].push(clinic);
      }
    });
    
    // Distribute remaining clinics to smallest group
    shuffledOther.forEach(clinic => {
      const smallestIdx = groups.reduce((minIdx, g, i) => 
        g.length < groups[minIdx].length ? i : minIdx, 0);
      groups[smallestIdx].push(clinic);
    });
    
    // Shuffle final group order
    const shuffledGroups = shuffleArray(groups);
    
    // Convert to string arrays for preview
    setGeneratedGroups(shuffledGroups.map(g => g.map(c => c.clinic)));
  };

  // Helper to check if a clinic name is a tutor clinic
  const isTutorClinicName = (clinicName: string): boolean => {
    const tutorClinicNames = clinics
      .filter(c => tutorClinicIds?.includes(c.id))
      .map(c => c.clinic.toUpperCase());
    return tutorClinicNames.includes(clinicName.toUpperCase()) ||
      futureTutorClinicNames.some(name => clinicName.toUpperCase() === name.toUpperCase());
  };

  const handleConfirmGroups = async () => {
    setIsGenerating(true);

    try {
      // STEP 1: Delete all existing group-clinic associations
      const { error: deleteAssocError } = await supabase
        .from('egoless_group_clinics')
        .delete()
        .neq('id', '00000000-0000-0000-0000-000000000000'); // Delete all rows
      
      if (deleteAssocError) {
        console.error('Error deleting group clinics:', deleteAssocError);
        throw deleteAssocError;
      }

      // STEP 2: Delete all existing groups
      const { error: deleteGroupsError } = await supabase
        .from('egoless_groups')
        .delete()
        .neq('id', '00000000-0000-0000-0000-000000000000'); // Delete all rows
      
      if (deleteGroupsError) {
        console.error('Error deleting groups:', deleteGroupsError);
        throw deleteGroupsError;
      }

      // STEP 3: Create new groups with clinic assignments
      for (let i = 0; i < generatedGroups.length; i++) {
        const groupName = `Gruppo ${i + 1}`;
        
        // Create group
        const { data: newGroup, error: groupError } = await supabase
          .from('egoless_groups')
          .insert({ name: groupName })
          .select()
          .single();

        if (groupError) throw groupError;

        // Assign clinics to group
        const groupClinics = generatedGroups[i];
        for (const clinicName of groupClinics) {
          const clinic = clinics.find(c => c.clinic === clinicName);
          if (clinic) {
            await supabase.from('egoless_group_clinics').insert({
              group_id: newGroup.id,
              clinic_id: clinic.id,
            });
          }
        }
      }

      toast({
        title: "Gruppi ricreati",
        description: `Vecchi gruppi eliminati. ${generatedGroups.length} nuovi gruppi creati con successo`,
      });
      setIsGenerateOpen(false);
      setGeneratedGroups([]);
      queryClient.invalidateQueries({ queryKey: ['egoless-groups'] });
    } catch (error) {
      console.error('Error creating groups:', error);
      toast({
        title: "Errore",
        description: "Impossibile creare i gruppi",
        variant: "destructive",
      });
    } finally {
      setIsGenerating(false);
    }
  };

  const handleAssignTutor = async (groupId: string, tutorId: string) => {
    try {
      await assignTutor.mutateAsync({ groupId, tutorId });
      toast({ title: "Tutor assegnato" });
    } catch (error) {
      toast({
        title: "Errore",
        description: "Impossibile assegnare il tutor",
        variant: "destructive",
      });
    }
  };

  if (groupsLoading) {
    return <Skeleton className="h-64 w-full" />;
  }

  return (
    <div className="space-y-6">
      {/* Actions */}
      <div className="flex flex-wrap gap-2">
        <input
          type="file"
          ref={fileInputRef}
          onChange={handleFileSelect}
          accept=".xlsx,.xls,.csv"
          className="hidden"
        />
        <Button variant="outline" onClick={() => fileInputRef.current?.click()}>
          <Upload className="w-4 h-4 mr-2" />
          Importa Cliniche
        </Button>
        <Button variant="outline" onClick={handleDownloadSample}>
          <Download className="w-4 h-4 mr-2" />
          Scarica Template
        </Button>
        <Button onClick={() => setIsGenerateOpen(true)}>
          <Shuffle className="w-4 h-4 mr-2" />
          Genera Gruppi
        </Button>
      </div>

      {/* Groups Table */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Users className="w-5 h-5" />
            Gruppi ({groups?.length || 0})
          </CardTitle>
        </CardHeader>
        <CardContent>
          {!groups || groups.length === 0 ? (
            <div className="text-center py-8 text-muted-foreground">
              <Users className="w-12 h-12 mx-auto mb-4 opacity-50" />
              <p>Nessun gruppo creato. Genera i gruppi dalle cliniche disponibili.</p>
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Nome</TableHead>
                  <TableHead>Cliniche</TableHead>
                  <TableHead>Tutor</TableHead>
                  <TableHead className="text-right">Azioni</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {groups.map((group) => (
                  <TableRow key={group.id}>
                    <TableCell className="font-medium">{group.name}</TableCell>
                    <TableCell>
                      <Badge variant="secondary">{group.clinics_count || '—'}</Badge>
                    </TableCell>
                    <TableCell>
                      <Select
                        value={group.tutor_id || ""}
                        onValueChange={(value) => handleAssignTutor(group.id, value)}
                      >
                        <SelectTrigger className="w-48">
                          <SelectValue placeholder="Assegna tutor">
                            {group.tutor ? `${group.tutor.first_name} ${group.tutor.last_name}` : "Non assegnato"}
                          </SelectValue>
                        </SelectTrigger>
                        <SelectContent>
                          {tutors?.map((t) => (
                            <SelectItem key={t.user_id} value={t.user_id}>
                              {t.profile?.first_name} {t.profile?.last_name} ({t.role})
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </TableCell>
                    <TableCell className="text-right">
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => {
                          setSelectedGroupId(group.id);
                          setEditedName(group.name);
                          setIsEditingName(false);
                          setIsDetailOpen(true);
                        }}
                      >
                        <Eye className="w-4 h-4" />
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      {/* Group Detail Dialog */}
      <Dialog open={isDetailOpen} onOpenChange={(open) => {
        setIsDetailOpen(open);
        if (!open) {
          setSelectedGroupId(null);
          setIsEditingName(false);
        }
      }}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              {isEditingName ? (
                <div className="flex items-center gap-2 flex-1">
                  <Input
                    value={editedName}
                    onChange={(e) => setEditedName(e.target.value)}
                    className="flex-1"
                    autoFocus
                  />
                  <Button
                    size="icon"
                    variant="ghost"
                    onClick={() => {
                      if (selectedGroupId && editedName.trim()) {
                        updateGroupName.mutate({ groupId: selectedGroupId, name: editedName.trim() });
                      }
                    }}
                    disabled={updateGroupName.isPending}
                  >
                    <Check className="w-4 h-4 text-primary" />
                  </Button>
                  <Button
                    size="icon"
                    variant="ghost"
                    onClick={() => {
                      setIsEditingName(false);
                      const group = groups?.find(g => g.id === selectedGroupId);
                      if (group) setEditedName(group.name);
                    }}
                  >
                    <X className="w-4 h-4 text-destructive" />
                  </Button>
                </div>
              ) : (
                <>
                  <Users className="w-5 h-5" />
                  {groups?.find(g => g.id === selectedGroupId)?.name || "Dettaglio Gruppo"}
                  <Button
                    size="icon"
                    variant="ghost"
                    className="ml-2"
                    onClick={() => setIsEditingName(true)}
                  >
                    <Pencil className="w-4 h-4" />
                  </Button>
                </>
              )}
            </DialogTitle>
          </DialogHeader>

          <div className="space-y-4">
            {/* Tutor Assignment */}
            <div className="space-y-2">
              <Label>Tutor assegnato</Label>
              <Select
                value={groups?.find(g => g.id === selectedGroupId)?.tutor_id || ""}
                onValueChange={(value) => {
                  if (selectedGroupId) handleAssignTutor(selectedGroupId, value);
                }}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Seleziona tutor">
                    {(() => {
                      const group = groups?.find(g => g.id === selectedGroupId);
                      return group?.tutor 
                        ? `${group.tutor.first_name} ${group.tutor.last_name}` 
                        : "Non assegnato";
                    })()}
                  </SelectValue>
                </SelectTrigger>
                <SelectContent>
                  {tutors?.map((t) => (
                    <SelectItem key={t.user_id} value={t.user_id}>
                      {t.profile?.first_name} {t.profile?.last_name} ({t.role})
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {/* Clinics List */}
            <div className="space-y-2">
              <Label>Cliniche del gruppo ({selectedGroupClinics?.length || 0})</Label>
              <div className="max-h-64 overflow-y-auto border rounded p-3 bg-muted/50">
                {selectedGroupClinics && selectedGroupClinics.length > 0 ? (
                  <div className="flex flex-wrap gap-2">
                    {selectedGroupClinics.map((gc) => (
                      <Badge key={gc.id} variant="outline">
                        {gc.clinic?.name || 'Clinica'} 
                        {gc.clinic?.area && <span className="ml-1 text-muted-foreground">({gc.clinic.area})</span>}
                      </Badge>
                    ))}
                  </div>
                ) : (
                  <p className="text-sm text-muted-foreground text-center py-4">
                    Nessuna clinica assegnata a questo gruppo
                  </p>
                )}
              </div>
            </div>
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setIsDetailOpen(false)}>
              Chiudi
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Clinics List with Filters */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Filter className="w-5 h-5" />
            Elenco Cliniche ({filteredClinics.length}/{clinics.length})
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          {/* Filters */}
          <div className="flex flex-wrap gap-4">
            <div className="flex-1 min-w-[200px]">
              <Label className="text-sm text-muted-foreground mb-1 block">Cerca per nome</Label>
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                <Input
                  placeholder="Filtra per nome clinica..."
                  value={nameFilter}
                  onChange={(e) => setNameFilter(e.target.value)}
                  className="pl-9"
                />
              </div>
            </div>
            <div className="w-48">
              <Label className="text-sm text-muted-foreground mb-1 block">Filtra per AM</Label>
              <Select value={amFilter} onValueChange={setAmFilter}>
                <SelectTrigger>
                  <SelectValue placeholder="Tutti gli AM" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Tutti gli AM</SelectItem>
                  {uniqueAMs.map((am) => (
                    <SelectItem key={am} value={am}>{am}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          {/* Clinics Table */}
          {filteredClinics.length === 0 ? (
            <div className="text-center py-8 text-muted-foreground">
              <p>Nessuna clinica trovata con i filtri selezionati.</p>
            </div>
          ) : (
            <div className="max-h-96 overflow-y-auto border rounded">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Nome Clinica</TableHead>
                    <TableHead>AM</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredClinics.map((clinic) => (
                    <TableRow key={clinic.id}>
                      <TableCell className="font-medium">{clinic.clinic}</TableCell>
                      <TableCell>
                        <Badge variant="secondary">{clinic.area || '—'}</Badge>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Import Dialog */}
      <Dialog open={isImportOpen} onOpenChange={setIsImportOpen}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>Importa Cliniche</DialogTitle>
          </DialogHeader>

          {importErrors.length > 0 && (
            <Alert variant="destructive">
              <AlertDescription>
                {importErrors.map((e, i) => <div key={i}>{e}</div>)}
              </AlertDescription>
            </Alert>
          )}

          {importWarnings.length > 0 && (
            <Alert>
              <AlertDescription>
                {importWarnings.map((w, i) => <div key={i}>{w}</div>)}
              </AlertDescription>
            </Alert>
          )}

          {importedClinics.length > 0 && (
            <div className="max-h-64 overflow-y-auto border rounded">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Nome Clinica</TableHead>
                    <TableHead>AM</TableHead>
                    <TableHead>Area</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {importedClinics.map((c, i) => (
                    <TableRow key={i}>
                      <TableCell className="font-medium">{c.name}</TableCell>
                      <TableCell><Badge variant="secondary">{c.am || '—'}</Badge></TableCell>
                      <TableCell>{c.area || '—'}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}

          <DialogFooter>
            <Button variant="outline" onClick={() => setIsImportOpen(false)}>Annulla</Button>
            <Button 
              onClick={handleImportClinics} 
              disabled={importedClinics.length === 0 || isImporting}
            >
              {isImporting && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
              Importa {importedClinics.length} cliniche
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Generate Groups Dialog */}
      <Dialog open={isGenerateOpen} onOpenChange={setIsGenerateOpen}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>Genera 13 Gruppi con Distribuzione Bilanciata</DialogTitle>
          </DialogHeader>

          <div className="space-y-4">
            <Alert>
              <AlertDescription className="text-sm">
                <strong>Vincoli automatici:</strong> 13 cliniche tutor saranno distribuite in gruppi separati
                <br />
                • {tutorClinicIds?.length || 0} tutor attuali registrati
                <br />
                • 2 future cliniche tutor (Moncalieri, Vercelli)
                <br />
                <br />
                <strong>Distribuzione target:</strong> {clinics.length} cliniche → 13 gruppi (~10-11 cliniche/gruppo)
              </AlertDescription>
            </Alert>

            {generatedGroups.length === 0 ? (
              <Button onClick={handleGenerateGroups} className="w-full">
                <Shuffle className="w-4 h-4 mr-2" />
                Genera Anteprima
              </Button>
            ) : (
              <div className="space-y-3 max-h-80 overflow-y-auto">
                {generatedGroups.map((group, i) => (
                  <div key={i} className="p-3 bg-muted rounded-lg">
                    <p className="font-medium mb-2">Gruppo {i + 1} ({group.length} cliniche)</p>
                    <div className="flex flex-wrap gap-1">
                      {group.map((clinic, j) => {
                        const isTutor = isTutorClinicName(clinic);
                        return (
                          <Badge 
                            key={j} 
                            variant={isTutor ? "default" : "outline"} 
                            className="text-xs"
                          >
                            {clinic}{isTutor && ' ⭐'}
                          </Badge>
                        );
                      })}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => { setIsGenerateOpen(false); setGeneratedGroups([]); }}>
              Annulla
            </Button>
            {generatedGroups.length > 0 && (
              <>
                <Button variant="outline" onClick={handleGenerateGroups}>
                  <Shuffle className="w-4 h-4 mr-2" />
                  Rigenera
                </Button>
                <Button onClick={handleConfirmGroups} disabled={isGenerating}>
                  {isGenerating && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
                  Conferma e Crea
                </Button>
              </>
            )}
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default EgolessGroupsTab;
