import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "@/components/ui/alert-dialog";
import { useMonthlyThemes, useCreateTheme, useUpdateTheme } from "@/hooks/useEgolessProgram";
import { useCourses } from "@/hooks/useCourses";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import { useQueryClient } from "@tanstack/react-query";
import { Plus, Pencil, Trash2, BookOpen, Loader2 } from "lucide-react";

const MONTHS = [
  "Gennaio", "Febbraio", "Marzo", "Aprile", "Maggio", "Giugno",
  "Luglio", "Agosto", "Settembre", "Ottobre", "Novembre", "Dicembre"
];

const EgolessThemesTab = () => {
  const { data: themes, isLoading } = useMonthlyThemes();
  const { data: courses } = useCourses();
  const createTheme = useCreateTheme();
  const updateTheme = useUpdateTheme();
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [formData, setFormData] = useState({
    month_number: 1,
    year: 2026,
    title: "",
    description: "",
    materials_url: "",
    course_id: "",
    is_active: false,
  });

  const resetForm = () => {
    setFormData({
      month_number: 1,
      year: 2026,
      title: "",
      description: "",
      materials_url: "",
      course_id: "",
      is_active: false,
    });
    setEditingId(null);
  };

  const openCreateDialog = () => {
    resetForm();
    setIsDialogOpen(true);
  };

  const openEditDialog = (theme: typeof themes extends (infer T)[] ? T : never) => {
    setFormData({
      month_number: theme.month_number,
      year: theme.year,
      title: theme.title,
      description: theme.description || "",
      materials_url: theme.materials_url || "",
      course_id: theme.course_id || "",
      is_active: theme.is_active,
    });
    setEditingId(theme.id);
    setIsDialogOpen(true);
  };

  const handleSave = async () => {
    if (!formData.title.trim()) {
      toast({
        title: "Errore",
        description: "Inserisci un titolo per il tema",
        variant: "destructive",
      });
      return;
    }

    try {
      const payload = {
        ...formData,
        description: formData.description || null,
        materials_url: formData.materials_url || null,
        course_id: formData.course_id || null,
      };

      if (editingId) {
        await updateTheme.mutateAsync({ id: editingId, ...payload });
        toast({ title: "Tema aggiornato" });
      } else {
        await createTheme.mutateAsync(payload);
        toast({ title: "Tema creato" });
      }

      setIsDialogOpen(false);
      resetForm();
    } catch (error) {
      console.error("Error saving theme:", error);
      toast({
        title: "Errore",
        description: "Impossibile salvare il tema",
        variant: "destructive",
      });
    }
  };

  const handleDelete = async (id: string) => {
    try {
      const { error } = await supabase.from('egoless_monthly_themes').delete().eq('id', id);
      if (error) throw error;
      toast({ title: "Tema eliminato" });
      queryClient.invalidateQueries({ queryKey: ['egoless-monthly-themes'] });
    } catch (error) {
      toast({
        title: "Errore",
        description: "Impossibile eliminare il tema",
        variant: "destructive",
      });
    }
  };

  const handleToggleActive = async (theme: typeof themes extends (infer T)[] ? T : never) => {
    try {
      // If activating this theme, deactivate others
      if (!theme.is_active) {
        await supabase.from('egoless_monthly_themes').update({ is_active: false }).neq('id', theme.id);
      }
      
      await updateTheme.mutateAsync({ id: theme.id, is_active: !theme.is_active });
      toast({ title: theme.is_active ? "Tema disattivato" : "Tema attivato" });
    } catch (error) {
      toast({
        title: "Errore",
        description: "Impossibile cambiare lo stato",
        variant: "destructive",
      });
    }
  };

  if (isLoading) {
    return <Skeleton className="h-64 w-full" />;
  }

  return (
    <div className="space-y-4">
      <div className="flex justify-end">
        <Button onClick={openCreateDialog}>
          <Plus className="w-4 h-4 mr-2" />
          Nuovo Tema
        </Button>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <BookOpen className="w-5 h-5" />
            Temi Mensili
          </CardTitle>
        </CardHeader>
        <CardContent>
          {!themes || themes.length === 0 ? (
            <div className="text-center py-8 text-muted-foreground">
              <BookOpen className="w-12 h-12 mx-auto mb-4 opacity-50" />
              <p>Nessun tema creato. Aggiungi i temi mensili del programma.</p>
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Mese</TableHead>
                  <TableHead>Titolo</TableHead>
                  <TableHead>Corso</TableHead>
                  <TableHead>Stato</TableHead>
                  <TableHead className="text-right">Azioni</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {themes.map((theme) => (
                  <TableRow key={theme.id}>
                    <TableCell className="font-medium">
                      {MONTHS[theme.month_number - 1]} {theme.year}
                    </TableCell>
                    <TableCell>{theme.title}</TableCell>
                    <TableCell>
                      {courses?.find(c => c.id === theme.course_id)?.title || '—'}
                    </TableCell>
                    <TableCell>
                      <Switch
                        checked={theme.is_active}
                        onCheckedChange={() => handleToggleActive(theme)}
                      />
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="flex justify-end gap-1">
                        <Button variant="ghost" size="sm" onClick={() => openEditDialog(theme)}>
                          <Pencil className="w-4 h-4" />
                        </Button>
                        <AlertDialog>
                          <AlertDialogTrigger asChild>
                            <Button variant="ghost" size="sm" className="text-destructive">
                              <Trash2 className="w-4 h-4" />
                            </Button>
                          </AlertDialogTrigger>
                          <AlertDialogContent>
                            <AlertDialogHeader>
                              <AlertDialogTitle>Eliminare questo tema?</AlertDialogTitle>
                              <AlertDialogDescription>
                                "{theme.title}" verrà eliminato permanentemente.
                              </AlertDialogDescription>
                            </AlertDialogHeader>
                            <AlertDialogFooter>
                              <AlertDialogCancel>Annulla</AlertDialogCancel>
                              <AlertDialogAction onClick={() => handleDelete(theme.id)}>
                                Elimina
                              </AlertDialogAction>
                            </AlertDialogFooter>
                          </AlertDialogContent>
                        </AlertDialog>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      {/* Create/Edit Dialog */}
      <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{editingId ? "Modifica Tema" : "Nuovo Tema"}</DialogTitle>
          </DialogHeader>

          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Mese</Label>
                <Select
                  value={formData.month_number.toString()}
                  onValueChange={(v) => setFormData({ ...formData, month_number: parseInt(v) })}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {MONTHS.map((month, i) => (
                      <SelectItem key={i + 1} value={(i + 1).toString()}>
                        {month}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label>Anno</Label>
                <Input
                  type="number"
                  value={formData.year}
                  onChange={(e) => setFormData({ ...formData, year: parseInt(e.target.value) || 2026 })}
                />
              </div>
            </div>

            <div className="space-y-2">
              <Label>Titolo *</Label>
              <Input
                value={formData.title}
                onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                placeholder="Es. Comunicazione Efficace"
              />
            </div>

            <div className="space-y-2">
              <Label>Descrizione</Label>
              <Textarea
                value={formData.description}
                onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                placeholder="Descrizione del tema..."
              />
            </div>

            <div className="space-y-2">
              <Label>Link Materiali</Label>
              <Input
                value={formData.materials_url}
                onChange={(e) => setFormData({ ...formData, materials_url: e.target.value })}
                placeholder="https://..."
              />
            </div>

            <div className="space-y-2">
              <Label>Corso Collegato</Label>
              <Select
                value={formData.course_id || "__none__"}
                onValueChange={(v) => setFormData({ ...formData, course_id: v === "__none__" ? "" : v })}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Seleziona un corso" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="__none__">Nessuno</SelectItem>
                  {courses?.map((course) => (
                    <SelectItem key={course.id} value={course.id}>
                      {course.title}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setIsDialogOpen(false)}>Annulla</Button>
            <Button onClick={handleSave} disabled={createTheme.isPending || updateTheme.isPending}>
              {(createTheme.isPending || updateTheme.isPending) && (
                <Loader2 className="w-4 h-4 mr-2 animate-spin" />
              )}
              {editingId ? "Salva" : "Crea"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default EgolessThemesTab;
