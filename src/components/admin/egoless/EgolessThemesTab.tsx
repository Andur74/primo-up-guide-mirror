import { useState, useRef } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { Skeleton } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "@/components/ui/alert-dialog";
import { useMonthlyThemes, useCreateTheme, useUpdateTheme } from "@/hooks/useEgolessProgram";
import { useCourses } from "@/hooks/useCourses";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import { useQueryClient } from "@tanstack/react-query";
import { Plus, Pencil, Trash2, BookOpen, Loader2, FileText, Upload, X, Sparkles, CheckCircle } from "lucide-react";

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
  const [pdfFile, setPdfFile] = useState<File | null>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [isIndexing, setIsIndexing] = useState(false);
  const [indexingResult, setIndexingResult] = useState<{ pages: number } | null>(null);
  const [existingPdfPath, setExistingPdfPath] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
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
    setPdfFile(null);
    setExistingPdfPath(null);
    setIndexingResult(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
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
    setExistingPdfPath((theme as any).pdf_path || null);
    setPdfFile(null);
    setIndexingResult(null);
    setIsDialogOpen(true);
  };

  const indexPdf = async (themeId: string, pdfPath: string) => {
    setIsIndexing(true);
    try {
      const { data, error } = await supabase.functions.invoke("process-pdf", {
        body: { theme_id: themeId, pdf_path: pdfPath },
      });

      if (error) throw error;

      if (data.success) {
        setIndexingResult({ pages: data.chunks_created || data.pages_processed });
        toast({
          title: "PDF indicizzato",
          description: `${data.chunks_created || data.pages_processed} pagine pronte per la ricerca AI`,
        });
      } else {
        throw new Error(data.error || "Errore durante l'indicizzazione");
      }
    } catch (error) {
      console.error("PDF indexing error:", error);
      toast({
        title: "Errore indicizzazione",
        description: "Il PDF è stato caricato ma non è stato possibile indicizzarlo per la ricerca AI",
        variant: "destructive",
      });
    } finally {
      setIsIndexing(false);
    }
  };

  const uploadPdf = async (file: File): Promise<string> => {
    const fileExt = file.name.split(".").pop();
    const fileName = `${crypto.randomUUID()}.${fileExt}`;
    const filePath = `themes/${fileName}`;

    const { error } = await supabase.storage
      .from("theme-materials")
      .upload(filePath, file, {
        cacheControl: "3600",
        upsert: false,
      });

    if (error) throw error;
    return filePath;
  };

  const deletePdf = async (path: string) => {
    const { error } = await supabase.storage
      .from("theme-materials")
      .remove([path]);
    if (error) console.error("Error deleting PDF:", error);
  };

  const getPdfUrl = (path: string): string => {
    const { data } = supabase.storage.from("theme-materials").getPublicUrl(path);
    return data.publicUrl;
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

    setIsUploading(true);

    try {
      let pdfPath = existingPdfPath;
      let shouldIndex = false;

      // Upload new PDF if selected
      if (pdfFile) {
        // Delete old PDF if exists
        if (existingPdfPath) {
          await deletePdf(existingPdfPath);
        }
        pdfPath = await uploadPdf(pdfFile);
        shouldIndex = true;
      }

      const payload = {
        ...formData,
        description: formData.description || null,
        materials_url: formData.materials_url || null,
        course_id: formData.course_id || null,
      };

      let themeId = editingId;

      if (editingId) {
        // Update with PDF path directly via supabase
        const { error } = await supabase
          .from('egoless_monthly_themes')
          .update({ ...payload, pdf_path: pdfPath })
          .eq('id', editingId);
        if (error) throw error;
        queryClient.invalidateQueries({ queryKey: ['egoless-monthly-themes'] });
        toast({ title: "Tema aggiornato" });
      } else {
        // Create with PDF path
        const { data, error } = await supabase
          .from('egoless_monthly_themes')
          .insert({ ...payload, pdf_path: pdfPath })
          .select('id')
          .single();
        if (error) throw error;
        themeId = data.id;
        queryClient.invalidateQueries({ queryKey: ['egoless-monthly-themes'] });
        toast({ title: "Tema creato" });
      }

      // Index PDF for AI search if new PDF was uploaded
      if (shouldIndex && pdfPath && themeId) {
        await indexPdf(themeId, pdfPath);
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
    } finally {
      setIsUploading(false);
    }
  };

  const handleRemovePdf = async () => {
    if (existingPdfPath && editingId) {
      await deletePdf(existingPdfPath);
      const { error } = await supabase
        .from('egoless_monthly_themes')
        .update({ pdf_path: null })
        .eq('id', editingId);
      if (!error) {
        setExistingPdfPath(null);
        queryClient.invalidateQueries({ queryKey: ['egoless-monthly-themes'] });
        toast({ title: "PDF rimosso" });
      }
    }
    setPdfFile(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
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
                  <TableHead>PDF</TableHead>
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
                      {(theme as any).pdf_path ? (
                        <a 
                          href={getPdfUrl((theme as any).pdf_path)} 
                          target="_blank" 
                          rel="noopener noreferrer"
                          className="text-primary hover:underline inline-flex items-center gap-1"
                        >
                          <FileText className="w-4 h-4" />
                          PDF
                        </a>
                      ) : (
                        <span className="text-muted-foreground">—</span>
                      )}
                    </TableCell>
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
              <Label>Allegato PDF</Label>
              <div className="flex items-center gap-2">
                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".pdf"
                  className="hidden"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (file) {
                      if (file.type !== 'application/pdf') {
                        toast({
                          title: "Errore",
                          description: "Seleziona un file PDF",
                          variant: "destructive",
                        });
                        return;
                      }
                      setPdfFile(file);
                    }
                  }}
                />
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => fileInputRef.current?.click()}
                  className="flex-1"
                >
                  <Upload className="w-4 h-4 mr-2" />
                  {pdfFile ? pdfFile.name : existingPdfPath ? "Sostituisci PDF" : "Carica PDF"}
                </Button>
                {(pdfFile || existingPdfPath) && (
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    onClick={handleRemovePdf}
                    className="text-destructive"
                  >
                    <X className="w-4 h-4" />
                  </Button>
                )}
              </div>
              {existingPdfPath && !pdfFile && (
                <a 
                  href={getPdfUrl(existingPdfPath)} 
                  target="_blank" 
                  rel="noopener noreferrer"
                  className="text-sm text-primary hover:underline inline-flex items-center gap-1"
                >
                  <FileText className="w-3 h-3" />
                  Visualizza PDF attuale
                </a>
              )}
              {isIndexing && (
                <div className="flex items-center gap-2 text-sm text-muted-foreground">
                  <Loader2 className="w-3 h-3 animate-spin" />
                  Indicizzazione per ricerca AI in corso...
                </div>
              )}
              {indexingResult && (
                <Badge variant="outline" className="text-xs bg-primary/10 text-primary border-primary/20">
                  <CheckCircle className="w-3 h-3 mr-1" />
                  {indexingResult.pages} pagine indicizzate per ricerca AI
                </Badge>
              )}
              {pdfFile && !isIndexing && !indexingResult && (
                <div className="flex items-center gap-2 text-sm text-muted-foreground">
                  <Sparkles className="w-3 h-3" />
                  Il PDF verrà indicizzato per la ricerca AI
                </div>
              )}
            </div>

            <div className="space-y-2">
              <Label>Link Materiali (URL esterno)</Label>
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
            <Button onClick={handleSave} disabled={isUploading}>
              {isUploading && (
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
