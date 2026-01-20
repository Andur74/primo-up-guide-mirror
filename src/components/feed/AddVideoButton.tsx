import { useState, useRef } from "react";
import { createPortal } from "react-dom";
import { motion, AnimatePresence } from "framer-motion";
import { Plus, Video, X, Loader2, ArrowRight, Upload, Link as LinkIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useVideos } from "@/hooks/useVideos";
import { uploadVideo, uploadThumbnail, generateVideoThumbnail } from "@/lib/storage";
import { useToast } from "@/hooks/use-toast";

interface AddVideoButtonProps {
  inline?: boolean;
}

// Helper to detect and parse video URLs
const parseVideoUrl = (url: string): { type: string; id: string; embedUrl: string; thumbnailUrl: string | null } | null => {
  const trimmedUrl = url.trim();
  
  // YouTube
  const youtubeMatch = trimmedUrl.match(/(?:youtube\.com\/(?:watch\?v=|embed\/|shorts\/)|youtu\.be\/)([a-zA-Z0-9_-]{11})/);
  if (youtubeMatch) {
    const id = youtubeMatch[1];
    return {
      type: 'youtube',
      id,
      embedUrl: `https://www.youtube.com/embed/${id}`,
      thumbnailUrl: `https://img.youtube.com/vi/${id}/hqdefault.jpg`
    };
  }
  
  // Vimeo
  const vimeoMatch = trimmedUrl.match(/(?:vimeo\.com\/)(\d+)/);
  if (vimeoMatch) {
    const id = vimeoMatch[1];
    return {
      type: 'vimeo',
      id,
      embedUrl: `https://player.vimeo.com/video/${id}`,
      thumbnailUrl: null // Vimeo requires API call for thumbnail
    };
  }
  
  // Loom
  const loomMatch = trimmedUrl.match(/(?:loom\.com\/share\/|loom\.com\/embed\/)([a-zA-Z0-9]+)/);
  if (loomMatch) {
    const id = loomMatch[1];
    return {
      type: 'loom',
      id,
      embedUrl: `https://www.loom.com/embed/${id}`,
      thumbnailUrl: `https://cdn.loom.com/sessions/thumbnails/${id}-with-play.gif`
    };
  }
  
  // Google Drive
  const driveMatch = trimmedUrl.match(/drive\.google\.com\/file\/d\/([a-zA-Z0-9_-]+)/);
  if (driveMatch) {
    const id = driveMatch[1];
    return {
      type: 'gdrive',
      id,
      embedUrl: `https://drive.google.com/file/d/${id}/preview`,
      thumbnailUrl: null
    };
  }
  
  // Streamable
  const streamableMatch = trimmedUrl.match(/streamable\.com\/([a-zA-Z0-9]+)/);
  if (streamableMatch) {
    const id = streamableMatch[1];
    return {
      type: 'streamable',
      id,
      embedUrl: `https://streamable.com/e/${id}`,
      thumbnailUrl: null
    };
  }
  
  // Generic embed (just use the URL as-is for iframes)
  if (trimmedUrl.startsWith('http')) {
    return {
      type: 'generic',
      id: trimmedUrl,
      embedUrl: trimmedUrl,
      thumbnailUrl: null
    };
  }
  
  return null;
};

const AddVideoButton = ({ inline = false }: AddVideoButtonProps) => {
  const [isOpen, setIsOpen] = useState(false);
  const [uploadMode, setUploadMode] = useState<"file" | "link">("file");
  const [step, setStep] = useState<"select" | "details">("select");
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [videoLink, setVideoLink] = useState("");
  const [parsedVideo, setParsedVideo] = useState<ReturnType<typeof parseVideoUrl>>(null);
  const [title, setTitle] = useState("");
  const [author, setAuthor] = useState("");
  const [isUploading, setIsUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const { addVideo } = useVideos("reel");
  const { toast } = useToast();

  const resetForm = () => {
    setStep("select");
    setUploadMode("file");
    setSelectedFile(null);
    setPreviewUrl(null);
    setVideoLink("");
    setParsedVideo(null);
    setTitle("");
    setAuthor("");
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

    const isVideo = file.type.startsWith("video/");

    if (!isVideo) {
      toast({
        title: "Formato non supportato",
        description: "Carica un video (MP4, MOV, WebM)",
        variant: "destructive",
      });
      return;
    }

    // Check file size (warn if > 50MB)
    const sizeMB = file.size / (1024 * 1024);
    if (sizeMB > 100) {
      toast({
        title: "File troppo grande",
        description: "Il video non può superare i 100MB",
        variant: "destructive",
      });
      return;
    }

    if (sizeMB > 50) {
      toast({
        title: "Video grande",
        description: `Il video è di ${sizeMB.toFixed(1)}MB - il caricamento potrebbe richiedere tempo`,
      });
    }

    setSelectedFile(file);
    setPreviewUrl(URL.createObjectURL(file));
    setStep("details");
  };

  const handleLinkSubmit = () => {
    if (!videoLink.trim()) {
      toast({
        title: "Inserisci un link",
        description: "Incolla un link video valido",
        variant: "destructive",
      });
      return;
    }

    const parsed = parseVideoUrl(videoLink);
    if (!parsed) {
      toast({
        title: "Link non valido",
        description: "Inserisci un link YouTube, Vimeo, Loom o altro servizio video",
        variant: "destructive",
      });
      return;
    }

    setParsedVideo(parsed);
    setStep("details");
  };

  const handleUpload = async () => {
    if (!title.trim()) {
      toast({
        title: "Inserisci un titolo",
        description: "Il titolo è obbligatorio",
        variant: "destructive",
      });
      return;
    }

    setIsUploading(true);
    setUploadProgress(0);

    try {
      let videoUrl: string;
      let thumbnailUrl: string | null = null;

      if (uploadMode === "file" && selectedFile) {
        // Upload video file
        const result = await uploadVideo(selectedFile, setUploadProgress);
        videoUrl = result.url;
        
        // Generate thumbnail
        const thumbBlob = await generateVideoThumbnail(selectedFile);
        if (thumbBlob) {
          const thumbFile = new File([thumbBlob], `thumb_${selectedFile.name}.jpg`, { type: "image/jpeg" });
          const thumbResult = await uploadThumbnail(thumbFile);
          thumbnailUrl = thumbResult.url;
        }
      } else if (uploadMode === "link" && parsedVideo) {
        // Use embed URL for external videos
        videoUrl = parsedVideo.embedUrl;
        thumbnailUrl = parsedVideo.thumbnailUrl;
        setUploadProgress(100);
      } else {
        throw new Error("Nessun video selezionato");
      }

      // Create video record (reel type, no expiration)
      await addVideo.mutateAsync({
        video_url: videoUrl,
        thumbnail_url: thumbnailUrl,
        title: title.trim(),
        type: "reel",
        expires_at: null,
        author: author.trim() || "Utente",
        clinic: null,
      });

      toast({
        title: "Video pubblicato! 🎬",
        description: "Il tuo video è ora visibile nella community",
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

  const getVideoTypeLabel = (type: string) => {
    switch (type) {
      case 'youtube': return 'YouTube';
      case 'vimeo': return 'Vimeo';
      case 'loom': return 'Loom';
      case 'gdrive': return 'Google Drive';
      case 'streamable': return 'Streamable';
      default: return 'Video esterno';
    }
  };

  return (
    <>
      {/* Button - floating or inline */}
      {inline ? (
        <Button
          onClick={() => setIsOpen(true)}
          size="lg"
          variant="outline"
          className="rounded-full px-8 border-2 border-accent text-accent hover:bg-accent hover:text-white transition-colors shadow-lg"
        >
          <Video className="w-5 h-5 mr-2" />
          Carica video
        </Button>
      ) : (
        <motion.button
          whileHover={{ scale: 1.05 }}
          whileTap={{ scale: 0.95 }}
          onClick={() => setIsOpen(true)}
          data-add-video-trigger
          className="fixed bottom-6 right-6 z-40 px-5 py-3 rounded-full bg-gradient-to-r from-accent to-warning shadow-lg flex items-center gap-2 hover:shadow-xl transition-shadow"
        >
          <Video className="w-5 h-5 text-white" />
          <span className="text-white font-medium text-sm">Carica video</span>
        </motion.button>
      )}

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
                  className="bg-card rounded-2xl p-6 max-w-sm w-full shadow-xl max-h-[90vh] overflow-y-auto"
                  onClick={(e) => e.stopPropagation()}
                >
                  <div className="flex items-center justify-between mb-6">
                    <h3 className="text-lg font-semibold text-foreground">
                      {step === "select" ? "Aggiungi un video" : "Dettagli video"}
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
                      <Loader2 className="w-12 h-12 animate-spin text-accent mx-auto mb-4" />
                      <p className="text-foreground font-medium">Caricamento in corso...</p>
                      {uploadProgress > 0 && (
                        <div className="mt-4">
                          <div className="w-full h-2 bg-muted rounded-full overflow-hidden">
                            <div
                              className="h-full bg-accent transition-all"
                              style={{ width: `${uploadProgress}%` }}
                            />
                          </div>
                          <p className="text-sm text-muted-foreground mt-2">{uploadProgress}%</p>
                        </div>
                      )}
                    </div>
                  ) : step === "select" ? (
                    <div className="space-y-4">
                      {/* Mode Toggle */}
                      <div className="flex gap-2 p-1 bg-muted rounded-lg">
                        <button
                          onClick={() => setUploadMode("file")}
                          className={`flex-1 flex items-center justify-center gap-2 py-2 px-3 rounded-md text-sm font-medium transition-colors ${
                            uploadMode === "file"
                              ? "bg-background text-foreground shadow-sm"
                              : "text-muted-foreground hover:text-foreground"
                          }`}
                        >
                          <Upload className="w-4 h-4" />
                          Carica file
                        </button>
                        <button
                          onClick={() => setUploadMode("link")}
                          className={`flex-1 flex items-center justify-center gap-2 py-2 px-3 rounded-md text-sm font-medium transition-colors ${
                            uploadMode === "link"
                              ? "bg-background text-foreground shadow-sm"
                              : "text-muted-foreground hover:text-foreground"
                          }`}
                        >
                          <LinkIcon className="w-4 h-4" />
                          Incolla link
                        </button>
                      </div>

                      {uploadMode === "file" ? (
                        <>
                          <p className="text-sm text-muted-foreground text-center">
                            Carica un video dal tuo dispositivo
                          </p>

                          <input
                            ref={fileInputRef}
                            type="file"
                            accept="video/*"
                            onChange={handleFileSelect}
                            className="hidden"
                            id="video-upload"
                          />

                          <label
                            htmlFor="video-upload"
                            className="flex flex-col items-center justify-center gap-3 p-8 border-2 border-dashed border-accent/30 rounded-xl cursor-pointer hover:border-accent/60 hover:bg-accent/5 transition-colors"
                          >
                            <div className="w-16 h-16 rounded-full bg-accent/10 flex items-center justify-center">
                              <Upload className="w-8 h-8 text-accent" />
                            </div>
                            <div className="text-center">
                              <p className="font-medium text-foreground">Tocca per caricare</p>
                              <p className="text-xs text-muted-foreground mt-1">MP4, MOV, WebM (max 100MB)</p>
                            </div>
                          </label>
                        </>
                      ) : (
                        <>
                          <p className="text-sm text-muted-foreground text-center">
                            Incolla un link da YouTube, Vimeo, Loom o altri servizi
                          </p>

                          <div className="space-y-3">
                            <Input
                              placeholder="https://youtube.com/watch?v=..."
                              value={videoLink}
                              onChange={(e) => setVideoLink(e.target.value)}
                              className="text-sm"
                            />
                            
                            <Button
                              className="w-full bg-accent hover:bg-accent/90"
                              onClick={handleLinkSubmit}
                              disabled={!videoLink.trim()}
                            >
                              Continua
                              <ArrowRight className="w-4 h-4 ml-2" />
                            </Button>
                          </div>

                          <div className="pt-2 border-t border-border">
                            <p className="text-xs text-muted-foreground mb-2">Servizi supportati:</p>
                            <div className="flex flex-wrap gap-2">
                              {['YouTube', 'Vimeo', 'Loom', 'Google Drive', 'Streamable'].map((service) => (
                                <span key={service} className="px-2 py-1 bg-muted rounded text-xs text-muted-foreground">
                                  {service}
                                </span>
                              ))}
                            </div>
                          </div>
                        </>
                      )}
                    </div>
                  ) : (
                    <div className="space-y-4">
                      {/* Preview */}
                      {uploadMode === "file" && previewUrl && selectedFile && (
                        <div className="relative aspect-video max-h-48 mx-auto rounded-lg overflow-hidden bg-muted">
                          <video
                            src={previewUrl}
                            className="w-full h-full object-cover"
                            muted
                            playsInline
                            controls
                          />
                        </div>
                      )}

                      {uploadMode === "link" && parsedVideo && (
                        <div className="relative aspect-video max-h-48 mx-auto rounded-lg overflow-hidden bg-muted">
                          {parsedVideo.thumbnailUrl ? (
                            <img
                              src={parsedVideo.thumbnailUrl}
                              alt="Anteprima video"
                              className="w-full h-full object-cover"
                            />
                          ) : (
                            <div className="w-full h-full flex items-center justify-center bg-accent/10">
                              <Video className="w-12 h-12 text-accent" />
                            </div>
                          )}
                          <div className="absolute bottom-2 left-2 px-2 py-1 bg-black/70 rounded text-xs text-white">
                            {getVideoTypeLabel(parsedVideo.type)}
                          </div>
                        </div>
                      )}

                      {/* Form */}
                      <div className="space-y-3">
                        <div>
                          <Label htmlFor="video-title" className="text-sm font-medium">
                            Titolo *
                          </Label>
                          <Input
                            id="video-title"
                            placeholder="Es: La mia prima giornata con Primo Up"
                            value={title}
                            onChange={(e) => setTitle(e.target.value)}
                            className="mt-1"
                            maxLength={100}
                          />
                        </div>

                        <div>
                          <Label htmlFor="video-author" className="text-sm font-medium">
                            Il tuo nome (opzionale)
                          </Label>
                          <Input
                            id="video-author"
                            placeholder="Es: Mario Rossi"
                            value={author}
                            onChange={(e) => setAuthor(e.target.value)}
                            className="mt-1"
                            maxLength={50}
                          />
                        </div>
                      </div>

                      {/* Actions */}
                      <div className="flex gap-2 pt-2">
                        <Button
                          variant="outline"
                          className="flex-1"
                          onClick={resetForm}
                        >
                          Cambia
                        </Button>
                        <Button
                          className="flex-1 bg-accent hover:bg-accent/90"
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

export default AddVideoButton;
