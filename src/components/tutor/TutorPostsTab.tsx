import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "@/components/ui/alert-dialog";
import { usePosts, uploadPostMedia } from "@/hooks/usePosts";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import { useQueryClient } from "@tanstack/react-query";
import { format } from "date-fns";
import { it } from "date-fns/locale";
import { FileEdit, Plus, Pencil, Trash2, Loader2, Image, Video } from "lucide-react";

const TutorPostsTab = () => {
  const { user } = useAuth();
  const { posts } = usePosts();
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [formData, setFormData] = useState({
    title: "",
    content: "",
    image_url: "",
    video_url: "",
  });

  // Filter posts by current user (tutor's own posts)
  const myPosts = posts?.filter(post => (post as any).author_id === user?.id) || [];

  const resetForm = () => {
    setFormData({
      title: "",
      content: "",
      image_url: "",
      video_url: "",
    });
    setEditingId(null);
  };

  const openCreateDialog = () => {
    resetForm();
    setIsDialogOpen(true);
  };

  const openEditDialog = (post: typeof posts[number]) => {
    setFormData({
      title: post.title,
      content: post.content || "",
      image_url: post.image_url || "",
      video_url: post.video_url || "",
    });
    setEditingId(post.id);
    setIsDialogOpen(true);
  };

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    try {
      const url = await uploadPostMedia(file, "image");
      setFormData({ ...formData, image_url: url, video_url: "" });
      toast({ title: "Immagine caricata" });
    } catch (error) {
      toast({
        title: "Errore",
        description: "Impossibile caricare l'immagine",
        variant: "destructive",
      });
    }
  };

  const handleVideoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    try {
      const url = await uploadPostMedia(file, "video");
      setFormData({ ...formData, video_url: url, image_url: "" });
      toast({ title: "Video caricato" });
    } catch (error) {
      toast({
        title: "Errore",
        description: "Impossibile caricare il video",
        variant: "destructive",
      });
    }
  };

  const handleSave = async () => {
    if (!formData.title.trim()) {
      toast({
        title: "Errore",
        description: "Il titolo è obbligatorio",
        variant: "destructive",
      });
      return;
    }

    setIsSubmitting(true);
    try {
      if (editingId) {
        // Update existing post
        const { error } = await supabase
          .from('posts')
          .update({
            title: formData.title,
            content: formData.content || null,
            image_url: formData.image_url || null,
            video_url: formData.video_url || null,
          })
          .eq('id', editingId);

        if (error) throw error;
        toast({ title: "Post aggiornato" });
      } else {
        // Create new post - tutors cannot pin posts
        const { error } = await supabase
          .from('posts')
          .insert({
            title: formData.title,
            content: formData.content || null,
            image_url: formData.image_url || null,
            video_url: formData.video_url || null,
            author_id: user?.id,
            is_pinned: false, // Tutors cannot pin posts
            is_published: true,
          });

        if (error) throw error;
        toast({ title: "Post pubblicato" });
      }

      queryClient.invalidateQueries({ queryKey: ['posts'] });
      setIsDialogOpen(false);
      resetForm();
    } catch (error) {
      console.error("Error saving post:", error);
      toast({
        title: "Errore",
        description: "Impossibile salvare il post",
        variant: "destructive",
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDelete = async (id: string) => {
    try {
      const { error } = await supabase
        .from('posts')
        .delete()
        .eq('id', id);

      if (error) throw error;
      toast({ title: "Post eliminato" });
      queryClient.invalidateQueries({ queryKey: ['posts'] });
    } catch (error) {
      toast({
        title: "Errore",
        description: "Impossibile eliminare il post",
        variant: "destructive",
      });
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-lg font-semibold">I Miei Post</h3>
          <p className="text-sm text-muted-foreground">
            Pubblica contenuti nel feed per tutti gli utenti
          </p>
        </div>
        <Button onClick={openCreateDialog}>
          <Plus className="w-4 h-4 mr-2" />
          Nuovo Post
        </Button>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <FileEdit className="w-5 h-5" />
            Post Pubblicati ({myPosts.length})
          </CardTitle>
          <CardDescription>
            I tuoi post vengono mostrati nel feed insieme a quelli degli altri tutor e admin
          </CardDescription>
        </CardHeader>
        <CardContent>
          {!myPosts.length ? (
            <div className="text-center py-8 text-muted-foreground">
              <FileEdit className="w-12 h-12 mx-auto mb-4 opacity-50" />
              <p>Nessun post pubblicato. Crea il tuo primo post!</p>
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Titolo</TableHead>
                  <TableHead>Media</TableHead>
                  <TableHead>Data</TableHead>
                  <TableHead className="text-right">Azioni</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {myPosts.map((post) => (
                  <TableRow key={post.id}>
                    <TableCell className="font-medium max-w-[200px] truncate">
                      {post.title}
                    </TableCell>
                    <TableCell>
                      {post.image_url && <Badge variant="outline"><Image className="w-3 h-3 mr-1" />Immagine</Badge>}
                      {post.video_url && <Badge variant="outline"><Video className="w-3 h-3 mr-1" />Video</Badge>}
                      {!post.image_url && !post.video_url && <span className="text-muted-foreground">—</span>}
                    </TableCell>
                    <TableCell>
                      {post.created_at 
                        ? format(new Date(post.created_at), 'dd MMM yyyy', { locale: it })
                        : '—'
                      }
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="flex justify-end gap-1">
                        <Button variant="ghost" size="sm" onClick={() => openEditDialog(post)}>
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
                              <AlertDialogTitle>Eliminare questo post?</AlertDialogTitle>
                              <AlertDialogDescription>
                                Il post verrà eliminato permanentemente.
                              </AlertDialogDescription>
                            </AlertDialogHeader>
                            <AlertDialogFooter>
                              <AlertDialogCancel>Annulla</AlertDialogCancel>
                              <AlertDialogAction onClick={() => handleDelete(post.id)}>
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
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>{editingId ? "Modifica Post" : "Nuovo Post"}</DialogTitle>
          </DialogHeader>

          <div className="space-y-4">
            <div className="space-y-2">
              <Label>Titolo *</Label>
              <Input
                placeholder="Titolo del post"
                value={formData.title}
                onChange={(e) => setFormData({ ...formData, title: e.target.value })}
              />
            </div>

            <div className="space-y-2">
              <Label>Contenuto</Label>
              <Textarea
                placeholder="Scrivi il contenuto del post..."
                value={formData.content}
                onChange={(e) => setFormData({ ...formData, content: e.target.value })}
                rows={5}
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Carica Immagine</Label>
                <Input
                  type="file"
                  accept="image/*"
                  onChange={handleImageUpload}
                />
                {formData.image_url && (
                  <img 
                    src={formData.image_url} 
                    alt="Preview" 
                    className="w-full h-32 object-cover rounded-md mt-2"
                  />
                )}
              </div>

              <div className="space-y-2">
                <Label>Carica Video</Label>
                <Input
                  type="file"
                  accept="video/*"
                  onChange={handleVideoUpload}
                />
                {formData.video_url && (
                  <Badge variant="secondary" className="mt-2">
                    <Video className="w-3 h-3 mr-1" />
                    Video caricato
                  </Badge>
                )}
              </div>
            </div>

            <p className="text-sm text-muted-foreground">
              💡 I tuoi post appariranno nel feed degli utenti. Solo gli admin possono fissare i post in cima.
            </p>
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setIsDialogOpen(false)}>
              Annulla
            </Button>
            <Button onClick={handleSave} disabled={isSubmitting}>
              {isSubmitting && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
              {editingId ? "Salva" : "Pubblica"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default TutorPostsTab;
