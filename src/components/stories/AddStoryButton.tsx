import { useState, useRef } from "react";
import { createPortal } from "react-dom";
import { motion, AnimatePresence } from "framer-motion";
import { Plus, Camera, Image, X, Loader2, ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useVideos } from "@/hooks/useVideos";
import { uploadVideo, uploadThumbnail, generateVideoThumbnail } from "@/lib/storage";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/contexts/AuthContext";

const AddStoryButton = () => {
  const [isOpen, setIsOpen] = useState(false);
  const [step, setStep] = useState<"select" | "details">("select");
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [title, setTitle] = useState("");
  const [isUploading, setIsUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const { addVideo } = useVideos("story");
  const { toast } = useToast();
  const { profile } = useAuth();

  // Get author name from logged-in user profile
  const getAuthorName = () => {
    if (profile?.first_name && profile?.last_name) {
      return `${profile.first_name} ${profile.last_name}`;
    }
    if (profile?.first_name) return profile.first_name;
    if (profile?.email) return profile.email.split("@")[0];
    return "Utente";
  };

  const resetForm = () => {
    setStep("select");
    setSelectedFile(null);
    setPreviewUrl(null);
    setTitle("");
    setUploadProgress(0);
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  };

  const handleClose = () => {
    if (!isUploading) {
      setIsOpen(false);
      resetForm();
    }
  };

  const handleFileSelect = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    const isImage = file.type.startsWith("image/");
    const isVideo = file.type.startsWith("video/");

    if (!isImage && !isVideo) {
      toast({
        title: "Formato da verificare",
        description: "Carica un'immagine o un video",
        variant: "destructive",
      });
      return;
    }

    setSelectedFile(file);
    setPreviewUrl(URL.createObjectURL(file));
    setStep("details");
  };

  const handleUpload = async () => {
    if (!selectedFile) return;

    if (!title.trim()) {
      toast({
        title: "Inserisci un titolo",
        description: "Il titolo è obbligatorio",
        variant: "destructive",
      });
      return;
    }

    const isImage = selectedFile.type.startsWith("image/");
    setIsUploading(true);
    setUploadProgress(0);

    try {
      let mediaUrl: string;
      let thumbnailUrl: string | null = null;

      if (isImage) {
        const result = await uploadThumbnail(selectedFile);
        mediaUrl = result.url;
        thumbnailUrl = result.url;
      } else {
        const result = await uploadVideo(selectedFile, setUploadProgress);
        mediaUrl = result.url;
        
        const thumbBlob = await generateVideoThumbnail(selectedFile);
        if (thumbBlob) {
          const thumbFile = new File([thumbBlob], `thumb_${selectedFile.name}.jpg`, { type: "image/jpeg" });
          const thumbResult = await uploadThumbnail(thumbFile);
          thumbnailUrl = thumbResult.url;
        }
      }

      const expiresAt = new Date();
      expiresAt.setHours(expiresAt.getHours() + 24);

      await addVideo.mutateAsync({
        video_url: mediaUrl,
        thumbnail_url: thumbnailUrl,
        title: title.trim(),
        type: "story",
        expires_at: expiresAt.toISOString(),
        author: getAuthorName(),
        clinic: null,
      });

      toast({
        title: "Storia pubblicata! 🎉",
        description: "La tua storia sarà visibile per 24 ore",
      });

      setIsOpen(false);
      resetForm();
    } catch (error) {
      console.error("Upload error:", error);
      toast({
        title: "Errore durante il caricamento",
        description: "Riprova più tardi",
        variant: "destructive",
      });
    } finally {
      setIsUploading(false);
      setUploadProgress(0);
    }
  };

  return (
    <>
      {/* Add Story Circle Button */}
      <motion.button
        whileHover={{ scale: 1.05 }}
        whileTap={{ scale: 0.95 }}
        onClick={() => setIsOpen(true)}
        className="flex flex-col items-center gap-2 min-w-[80px]"
      >
        <div className="relative w-[72px] h-[72px] rounded-full p-[3px] bg-gradient-to-tr from-primary/50 via-accent/50 to-secondary/50">
          <div className="w-full h-full rounded-full bg-background p-[2px]">
            <div className="w-full h-full rounded-full overflow-hidden bg-primary/10 flex items-center justify-center">
              <Plus className="w-8 h-8 text-primary" />
            </div>
          </div>
        </div>
        <span className="text-xs text-foreground font-medium text-center">
          Aggiungi
        </span>
      </motion.button>

      {/* Upload Modal - rendered via portal */}
      {typeof document !== "undefined" &&
        createPortal(
          <AnimatePresence>
            {isOpen && (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="fixed inset-0 z-[1000] bg-black/60 flex items-center justify-center p-4"
                onClick={handleClose}
              >
                <motion.div
                  initial={{ scale: 0.9, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  exit={{ scale: 0.9, opacity: 0 }}
                  className="bg-card rounded-2xl p-6 max-w-sm w-full shadow-xl"
                  onClick={(e) => e.stopPropagation()}
                >
                  <div className="flex items-center justify-between mb-6">
                    <h3 className="text-lg font-semibold text-foreground">
                      {step === "select" ? "Aggiungi una storia" : "Dettagli storia"}
                    </h3>
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={handleClose}
                      disabled={isUploading}
                    >
                      <X className="w-5 h-5" />
                    </Button>
                  </div>

                  {isUploading ? (
                    <div className="text-center py-8">
                      <Loader2 className="w-12 h-12 animate-spin text-primary mx-auto mb-4" />
                      <p className="text-foreground font-medium">Caricamento in corso...</p>
                      {uploadProgress > 0 && (
                        <div className="mt-4">
                          <div className="w-full h-2 bg-muted rounded-full overflow-hidden">
                            <div
                              className="h-full bg-primary transition-all"
                              style={{ width: `${uploadProgress}%` }}
                            />
                          </div>
                          <p className="text-sm text-muted-foreground mt-2">{uploadProgress}%</p>
                        </div>
                      )}
                    </div>
                  ) : step === "select" ? (
                    <div className="space-y-4">
                      <p className="text-sm text-muted-foreground text-center">
                        Condividi un momento dalla migrazione! La tua storia sarà visibile per 24 ore.
                      </p>

                      <input
                        ref={fileInputRef}
                        type="file"
                        accept="image/*,video/*"
                        onChange={handleFileSelect}
                        className="hidden"
                        id="story-upload"
                      />

                      <label
                        htmlFor="story-upload"
                        className="flex flex-col items-center justify-center gap-3 p-8 border-2 border-dashed border-primary/30 rounded-xl cursor-pointer hover:border-primary/60 hover:bg-primary/5 transition-colors"
                      >
                        <div className="flex gap-2">
                          <div className="w-12 h-12 rounded-full bg-primary/10 flex items-center justify-center">
                            <Camera className="w-6 h-6 text-primary" />
                          </div>
                          <div className="w-12 h-12 rounded-full bg-secondary/10 flex items-center justify-center">
                            <Image className="w-6 h-6 text-secondary" />
                          </div>
                        </div>
                        <div className="text-center">
                          <p className="font-medium text-foreground">Tocca per caricare</p>
                          <p className="text-xs text-muted-foreground mt-1">Foto o video</p>
                        </div>
                      </label>
                    </div>
                  ) : (
                    <div className="space-y-4">
                      {/* Preview */}
                      {previewUrl && selectedFile && (
                        <div className="relative aspect-[9/16] max-h-48 mx-auto rounded-lg overflow-hidden bg-muted">
                          {selectedFile.type.startsWith("image/") ? (
                            <img
                              src={previewUrl}
                              alt="Anteprima"
                              className="w-full h-full object-cover"
                            />
                          ) : (
                            <video
                              src={previewUrl}
                              className="w-full h-full object-cover"
                              muted
                              playsInline
                            />
                          )}
                        </div>
                      )}

                      {/* Form */}
                      <div className="space-y-3">
                        <div>
                          <Label htmlFor="story-title" className="text-sm font-medium">
                            Titolo / Didascalia *
                          </Label>
                          <Input
                            id="story-title"
                            placeholder="Es: Prima giornata di migrazione!"
                            value={title}
                            onChange={(e) => setTitle(e.target.value)}
                            className="mt-1"
                            maxLength={100}
                          />
                        </div>

                        <p className="text-xs text-muted-foreground">
                          Pubblicato da: <span className="font-medium text-foreground">{getAuthorName()}</span>
                        </p>
                      </div>

                      {/* Actions */}
                      <div className="flex gap-2 pt-2">
                        <Button
                          variant="outline"
                          className="flex-1"
                          onClick={resetForm}
                        >
                          Cambia file
                        </Button>
                        <Button
                          className="flex-1"
                          onClick={handleUpload}
                          disabled={!title.trim()}
                        >
                          Pubblica
                          <ArrowRight className="w-4 h-4 ml-2" />
                        </Button>
                      </div>
                    </div>
                  )}
                </motion.div>
              </motion.div>
            )}
          </AnimatePresence>,
          document.body
        )}
    </>
  );
};

export default AddStoryButton;
