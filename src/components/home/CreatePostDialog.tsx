import { useState } from "react";
import { ImagePlus, Video, X, Loader2 } from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";
import { usePosts, uploadPostMedia } from "@/hooks/usePosts";
import { useToast } from "@/hooks/use-toast";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

interface CreatePostDialogProps {
  isOpen: boolean;
  onClose: () => void;
}

const CreatePostDialog = ({ isOpen, onClose }: CreatePostDialogProps) => {
  const { user, profile } = useAuth();
  const { addPost } = usePosts();
  const { toast } = useToast();
  
  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [imageUrl, setImageUrl] = useState<string | null>(null);
  const [videoUrl, setVideoUrl] = useState<string | null>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const resetForm = () => {
    setTitle("");
    setContent("");
    setImageUrl(null);
    setVideoUrl(null);
  };

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith("image/")) {
      toast({ title: "Seleziona un'immagine valida", variant: "destructive" });
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      toast({ title: "Immagine troppo grande (max 5MB)", variant: "destructive" });
      return;
    }

    setIsUploading(true);
    try {
      const url = await uploadPostMedia(file, "image");
      setImageUrl(url);
      setVideoUrl(null); // Clear video if image is uploaded
    } catch (error) {
      toast({ title: "Errore upload immagine", variant: "destructive" });
    } finally {
      setIsUploading(false);
    }
  };

  const handleVideoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith("video/")) {
      toast({ title: "Seleziona un video valido", variant: "destructive" });
      return;
    }

    if (file.size > 50 * 1024 * 1024) {
      toast({ title: "Video troppo grande (max 50MB)", variant: "destructive" });
      return;
    }

    setIsUploading(true);
    try {
      const url = await uploadPostMedia(file, "video");
      setVideoUrl(url);
      setImageUrl(null); // Clear image if video is uploaded
    } catch (error) {
      toast({ title: "Errore upload video", variant: "destructive" });
    } finally {
      setIsUploading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!title.trim()) {
      toast({ title: "Inserisci un titolo", variant: "destructive" });
      return;
    }

    if (!user?.id) {
      toast({ title: "Devi essere loggato", variant: "destructive" });
      return;
    }

    setIsSubmitting(true);
    try {
      await addPost.mutateAsync({
        title: title.trim(),
        content: content.trim() || null,
        image_url: imageUrl,
        video_url: videoUrl,
        author_id: user.id,
        is_published: true,
        is_pinned: false,
      });

      toast({ title: "Post pubblicato! 🎉" });
      resetForm();
      onClose();
    } catch (error) {
      toast({ title: "Errore pubblicazione", variant: "destructive" });
    } finally {
      setIsSubmitting(false);
    }
  };

  const getInitials = () => {
    const first = profile?.first_name?.[0] || "";
    const last = profile?.last_name?.[0] || "";
    return (first + last).toUpperCase() || "?";
  };

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center text-primary text-sm font-semibold">
              {getInitials()}
            </div>
            <span>Crea un post</span>
          </DialogTitle>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="title">Titolo *</Label>
            <Input
              id="title"
              placeholder="Di cosa vuoi parlare?"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              maxLength={100}
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="content">Descrizione</Label>
            <Textarea
              id="content"
              placeholder="Aggiungi dettagli (opzionale)..."
              value={content}
              onChange={(e) => setContent(e.target.value)}
              rows={3}
              maxLength={500}
            />
          </div>

          {/* Media preview */}
          {(imageUrl || videoUrl) && (
            <div className="relative rounded-lg overflow-hidden bg-muted">
              {imageUrl && (
                <img src={imageUrl} alt="Preview" className="w-full h-40 object-cover" />
              )}
              {videoUrl && (
                <video src={videoUrl} className="w-full h-40 object-cover" controls />
              )}
              <Button
                type="button"
                variant="destructive"
                size="icon"
                className="absolute top-2 right-2 h-7 w-7"
                onClick={() => {
                  setImageUrl(null);
                  setVideoUrl(null);
                }}
              >
                <X className="h-4 w-4" />
              </Button>
            </div>
          )}

          {/* Media upload buttons */}
          <div className="flex gap-2">
            <Label 
              htmlFor="image-upload" 
              className="flex-1 flex items-center justify-center gap-2 p-3 border border-dashed rounded-lg cursor-pointer hover:bg-muted/50 transition-colors"
            >
              {isUploading ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <>
                  <ImagePlus className="h-4 w-4" />
                  <span className="text-sm">Immagine</span>
                </>
              )}
            </Label>
            <input
              id="image-upload"
              type="file"
              accept="image/*"
              className="hidden"
              onChange={handleImageUpload}
              disabled={isUploading}
            />

            <Label 
              htmlFor="video-upload" 
              className="flex-1 flex items-center justify-center gap-2 p-3 border border-dashed rounded-lg cursor-pointer hover:bg-muted/50 transition-colors"
            >
              {isUploading ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <>
                  <Video className="h-4 w-4" />
                  <span className="text-sm">Video</span>
                </>
              )}
            </Label>
            <input
              id="video-upload"
              type="file"
              accept="video/*"
              className="hidden"
              onChange={handleVideoUpload}
              disabled={isUploading}
            />
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="outline" onClick={onClose}>
              Annulla
            </Button>
            <Button type="submit" disabled={isSubmitting || isUploading || !title.trim()}>
              {isSubmitting ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin mr-2" />
                  Pubblicando...
                </>
              ) : (
                "Pubblica"
              )}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
};

export default CreatePostDialog;
