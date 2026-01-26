import { useState, useRef } from "react";
import { GraduationCap, Plus, Pencil, Trash2, ExternalLink, Upload, FileText, Loader2, RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { Checkbox } from "@/components/ui/checkbox";
import { Progress } from "@/components/ui/progress";
import { uploadCourseFile } from "@/lib/courseStorage";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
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
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import {
  useAllCourses,
  useAddCourse,
  useUpdateCourse,
  useDeleteCourse,
  type Course,
} from "@/hooks/useCourses";

const CoursesManager = () => {
  const { data: courses, isLoading } = useAllCourses();
  const addCourse = useAddCourse();
  const updateCourse = useUpdateCourse();
  const deleteCourse = useDeleteCourse();

  const [isAddOpen, setIsAddOpen] = useState(false);
  const [indexingCourseId, setIndexingCourseId] = useState<string | null>(null);

  const handleReindexPdf = async (course: Course) => {
    if (!course.url.includes('/storage/v1/object/public/courses/') || !course.url.toLowerCase().endsWith('.pdf')) {
      toast.error("Questo corso non ha un PDF indicizzabile");
      return;
    }

    const pdfPath = course.url.split('/courses/')[1];
    if (!pdfPath) {
      toast.error("Percorso PDF non valido");
      return;
    }

    setIndexingCourseId(course.id);
    toast.info("Indicizzazione PDF in corso...");
    
    try {
      const { data, error } = await supabase.functions.invoke('process-pdf', {
        body: { course_id: course.id, pdf_path: pdfPath }
      });
      if (error) {
        console.error("PDF indexing error:", error);
        toast.error("Errore indicizzazione PDF: " + (error.message || "sconosciuto"));
      } else if (data?.warning) {
        // PDF is image-based or protected
        toast.error(data.warning, { duration: 8000 });
      } else if (data?.chunks_created === 0) {
        toast.error("Nessun contenuto estratto dal PDF. Potrebbe essere un PDF scansionato senza testo selezionabile.", { duration: 8000 });
      } else {
        toast.success(`PDF indicizzato! ${data?.chunks_created || 0} pagine estratte per ricerca AI.`);
      }
    } catch (err) {
      console.error("PDF indexing failed:", err);
      toast.error("Errore durante l'indicizzazione");
    } finally {
      setIndexingCourseId(null);
    }
  };
  const [editingCourse, setEditingCourse] = useState<Course | null>(null);

  const [formData, setFormData] = useState({
    title: "",
    url: "",
    description: "",
    category: "Formazione Base",
    sort_order: 0,
    is_published: true,
    thumbnail_url: "",
    sendNotification: true,
  });

  const resetForm = () => {
    setFormData({
      title: "",
      url: "",
      description: "",
      category: "Formazione Base",
      sort_order: 0,
      is_published: true,
      thumbnail_url: "",
      sendNotification: true,
    });
  };

  const handleAdd = async () => {
    if (!formData.title || !formData.url) return;

    const result = await addCourse.mutateAsync({
      title: formData.title,
      url: formData.url,
      description: formData.description || null,
      category: formData.category,
      sort_order: formData.sort_order,
      is_published: formData.is_published,
      thumbnail_url: formData.thumbnail_url || null,
      sendNotification: formData.sendNotification,
    });

    // If it's a PDF uploaded to our storage, index it for AI search
    if (result?.id && formData.url.includes('/storage/v1/object/public/courses/')) {
      const pdfPath = formData.url.split('/courses/')[1];
      if (pdfPath && formData.url.toLowerCase().endsWith('.pdf')) {
        toast.info("Indicizzazione PDF in corso...");
        try {
          const { error } = await supabase.functions.invoke('process-pdf', {
            body: { course_id: result.id, pdf_path: pdfPath }
          });
          if (error) {
            console.error("PDF indexing error:", error);
            toast.error("Errore indicizzazione PDF");
          } else {
            toast.success("PDF indicizzato per ricerca AI!");
          }
        } catch (err) {
          console.error("PDF indexing failed:", err);
        }
      }
    }

    resetForm();
    setIsAddOpen(false);
  };

  const handleEdit = async () => {
    if (!editingCourse || !formData.title || !formData.url) return;

    await updateCourse.mutateAsync({
      id: editingCourse.id,
      title: formData.title,
      url: formData.url,
      description: formData.description || null,
      category: formData.category,
      sort_order: formData.sort_order,
      is_published: formData.is_published,
      thumbnail_url: formData.thumbnail_url || null,
    });

    resetForm();
    setEditingCourse(null);
  };

  const openEditDialog = (course: Course) => {
    setFormData({
      title: course.title,
      url: course.url,
      description: course.description || "",
      category: course.category,
      sort_order: course.sort_order,
      is_published: course.is_published,
      thumbnail_url: course.thumbnail_url || "",
      sendNotification: false, // Don't send notification on edit
    });
    setEditingCourse(course);
  };

  const handleDelete = async (id: string) => {
    await deleteCourse.mutateAsync(id);
  };

  if (isLoading) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-10 w-40" />
        <Skeleton className="h-24 w-full" />
        <Skeleton className="h-24 w-full" />
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h3 className="font-display text-lg flex items-center gap-2">
          <GraduationCap className="h-5 w-5" />
          Gestione Corsi
        </h3>

        <Dialog open={isAddOpen} onOpenChange={setIsAddOpen}>
          <DialogTrigger asChild>
            <Button size="sm" onClick={resetForm}>
              <Plus className="h-4 w-4 mr-2" />
              Aggiungi corso
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-md">
            <DialogHeader>
              <DialogTitle>Nuovo corso</DialogTitle>
            </DialogHeader>
            <CourseForm
              formData={formData}
              setFormData={setFormData}
              onSubmit={handleAdd}
              isLoading={addCourse.isPending}
              submitLabel="Aggiungi"
            />
          </DialogContent>
        </Dialog>
      </div>

      {/* Edit Dialog */}
      <Dialog open={!!editingCourse} onOpenChange={(open) => !open && setEditingCourse(null)}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Modifica corso</DialogTitle>
          </DialogHeader>
          <CourseForm
            formData={formData}
            setFormData={setFormData}
            onSubmit={handleEdit}
            isLoading={updateCourse.isPending}
            submitLabel="Salva modifiche"
            showNotificationOption={false}
          />
        </DialogContent>
      </Dialog>

      {/* Courses List */}
      {!courses || courses.length === 0 ? (
        <Card>
          <CardContent className="py-8 text-center text-muted-foreground">
            Nessun corso presente. Aggiungi il primo corso!
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-3">
          {courses.map((course) => (
            <Card key={course.id}>
              <CardContent className="py-4">
                <div className="flex items-start justify-between gap-4">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-1">
                      <h4 className="font-medium text-foreground truncate">
                        {course.title}
                      </h4>
                      {!course.is_published && (
                        <Badge variant="secondary" className="text-xs">
                          Nascosto
                        </Badge>
                      )}
                    </div>
                    <p className="text-sm text-muted-foreground truncate">
                      {course.url}
                    </p>
                    <div className="flex items-center gap-2 mt-2">
                      <Badge variant="outline" className="text-xs">
                        {course.category}
                      </Badge>
                      <span className="text-xs text-muted-foreground">
                        Ordine: {course.sort_order}
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    {/* Re-index PDF button - only show for PDF courses */}
                    {course.url.toLowerCase().endsWith('.pdf') && course.url.includes('/storage/v1/object/public/courses/') && (
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => handleReindexPdf(course)}
                        disabled={indexingCourseId === course.id}
                        title="Reindicizza PDF per ricerca AI"
                      >
                        {indexingCourseId === course.id ? (
                          <Loader2 className="h-4 w-4 animate-spin" />
                        ) : (
                          <RefreshCw className="h-4 w-4 text-primary" />
                        )}
                      </Button>
                    )}
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={() => window.open(course.url, "_blank")}
                    >
                      <ExternalLink className="h-4 w-4" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={() => openEditDialog(course)}
                    >
                      <Pencil className="h-4 w-4" />
                    </Button>
                    <AlertDialog>
                      <AlertDialogTrigger asChild>
                        <Button variant="ghost" size="icon">
                          <Trash2 className="h-4 w-4 text-destructive" />
                        </Button>
                      </AlertDialogTrigger>
                      <AlertDialogContent>
                        <AlertDialogHeader>
                          <AlertDialogTitle>Eliminare il corso?</AlertDialogTitle>
                          <AlertDialogDescription>
                            Questa azione non può essere annullata. Il corso "{course.title}" verrà eliminato definitivamente.
                          </AlertDialogDescription>
                        </AlertDialogHeader>
                        <AlertDialogFooter>
                          <AlertDialogCancel>Annulla</AlertDialogCancel>
                          <AlertDialogAction
                            onClick={() => handleDelete(course.id)}
                            className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                          >
                            Elimina
                          </AlertDialogAction>
                        </AlertDialogFooter>
                      </AlertDialogContent>
                    </AlertDialog>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
};

interface CourseFormProps {
  formData: {
    title: string;
    url: string;
    description: string;
    category: string;
    sort_order: number;
    is_published: boolean;
    thumbnail_url: string;
    sendNotification: boolean;
  };
  setFormData: React.Dispatch<React.SetStateAction<CourseFormProps["formData"]>>;
  onSubmit: () => void;
  isLoading: boolean;
  submitLabel: string;
  showNotificationOption?: boolean;
}

const CourseForm = ({ formData, setFormData, onSubmit, isLoading, submitLabel, showNotificationOption = true }: CourseFormProps) => {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [uploadedFileName, setUploadedFileName] = useState<string | null>(null);

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    // Validate file type
    const allowedTypes = ['application/pdf', 'video/mp4', 'video/webm', 'application/zip'];
    if (!allowedTypes.includes(file.type)) {
      toast.error("Tipo file non supportato. Usa PDF, MP4, WebM o ZIP.");
      return;
    }

    // Validate file size (max 500MB)
    if (file.size > 500 * 1024 * 1024) {
      toast.error("File troppo grande. Massimo 500MB.");
      return;
    }

    setIsUploading(true);
    setUploadProgress(0);

    try {
      const result = await uploadCourseFile(file, setUploadProgress);
      setFormData({ ...formData, url: result.url });
      setUploadedFileName(file.name);
      toast.success("File caricato con successo!");
    } catch (error) {
      console.error("Upload error:", error);
      toast.error("Errore durante il caricamento del file");
    } finally {
      setIsUploading(false);
      setUploadProgress(0);
    }
  };

  return (
    <div className="space-y-4">
      <div className="space-y-2">
        <Label htmlFor="title">Titolo *</Label>
        <Input
          id="title"
          value={formData.title}
          onChange={(e) => setFormData({ ...formData, title: e.target.value })}
          placeholder="Es: Primo Up per CM e REC"
        />
      </div>

      <div className="space-y-2">
        <Label>Contenuto del corso *</Label>
        
        {/* File Upload Section */}
        <div className="border-2 border-dashed border-muted-foreground/25 rounded-lg p-4 space-y-3">
          <div className="flex items-center justify-center gap-2">
            <input
              ref={fileInputRef}
              type="file"
              accept=".pdf,.mp4,.webm,.zip"
              onChange={handleFileUpload}
              className="hidden"
            />
            <Button
              type="button"
              variant="outline"
              onClick={() => fileInputRef.current?.click()}
              disabled={isUploading}
              className="gap-2"
            >
              {isUploading ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Upload className="h-4 w-4" />
              )}
              {isUploading ? "Caricamento..." : "Carica file"}
            </Button>
            <span className="text-xs text-muted-foreground">
              PDF, MP4, WebM, ZIP (max 500MB)
            </span>
          </div>
          
          {isUploading && (
            <Progress value={uploadProgress} className="h-2" />
          )}
          
          {uploadedFileName && !isUploading && (
            <div className="flex items-center gap-2 text-sm text-primary">
              <FileText className="h-4 w-4" />
              {uploadedFileName}
            </div>
          )}
        </div>

        {/* URL Input as alternative */}
        <div className="flex items-center gap-2 text-xs text-muted-foreground my-2">
          <div className="flex-1 h-px bg-border" />
          <span>oppure inserisci URL</span>
          <div className="flex-1 h-px bg-border" />
        </div>
        
        <Input
          id="url"
          value={formData.url}
          onChange={(e) => {
            setFormData({ ...formData, url: e.target.value });
            setUploadedFileName(null);
          }}
          placeholder="https://share.articulate.com/..."
        />
      </div>

      <div className="space-y-2">
        <Label htmlFor="description">Descrizione</Label>
        <Textarea
          id="description"
          value={formData.description}
          onChange={(e) => setFormData({ ...formData, description: e.target.value })}
          placeholder="Breve descrizione del corso..."
          rows={2}
        />
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div className="space-y-2">
          <Label htmlFor="category">Categoria</Label>
          <Input
            id="category"
            value={formData.category}
            onChange={(e) => setFormData({ ...formData, category: e.target.value })}
            placeholder="Formazione Base"
          />
        </div>

        <div className="space-y-2">
          <Label htmlFor="sort_order">Ordine</Label>
          <Input
            id="sort_order"
            type="number"
            value={formData.sort_order}
            onChange={(e) => setFormData({ ...formData, sort_order: parseInt(e.target.value) || 0 })}
          />
        </div>
      </div>

      <div className="space-y-2">
        <Label htmlFor="thumbnail_url">URL immagine (opzionale)</Label>
        <Input
          id="thumbnail_url"
          value={formData.thumbnail_url}
          onChange={(e) => setFormData({ ...formData, thumbnail_url: e.target.value })}
          placeholder="https://..."
        />
      </div>

      <div className="flex items-center justify-between">
        <Label htmlFor="is_published">Pubblicato</Label>
        <Switch
          id="is_published"
          checked={formData.is_published}
          onCheckedChange={(checked) => setFormData({ ...formData, is_published: checked })}
        />
      </div>

      {showNotificationOption && formData.is_published && (
        <div className="flex items-center space-x-2 pt-2 border-t">
          <Checkbox
            id="send-notification"
            checked={formData.sendNotification}
            onCheckedChange={(checked) => setFormData({ ...formData, sendNotification: checked === true })}
          />
          <Label htmlFor="send-notification" className="cursor-pointer">
            Invia notifica push a tutti gli utenti
          </Label>
        </div>
      )}

      <Button
        onClick={onSubmit}
        disabled={isLoading || isUploading || !formData.title || !formData.url}
        className="w-full"
      >
        {isLoading ? "Salvataggio..." : submitLabel}
      </Button>
    </div>
  );
};

export default CoursesManager;
