import { useState, useRef } from "react";
import {
  ArrowLeft,
  RotateCcw,
  Check,
  Pencil,
  Plus,
  Trash2,
  Video,
  Calendar as CalendarIcon,
  Upload,
  Link as LinkIcon,
  Loader2,
  BarChart3,
  HardDrive,
  GraduationCap,
  Megaphone,
  Pin,
  PinOff,
  Image,
  Users,
  Mail,
  BookOpen,
  Bell,
  ClipboardList,
  Target,
} from "lucide-react";
import TrainingCalendar from "@/components/admin/TrainingCalendar";
import EmailManager from "@/components/admin/EmailManager";
import CoursesManager from "@/components/admin/CoursesManager";
import EgolessManager from "@/components/admin/EgolessManager";
import EngagementStats from "@/components/admin/EngagementStats";
import UserStatsReport from "@/components/admin/UserStatsReport";
import StorageAlert from "@/components/admin/StorageAlert";
import UsersManager from "@/components/admin/UsersManager";
import NotificationsManager from "@/components/admin/NotificationsManager";
import SurveyManager from "@/components/admin/SurveyManager";
import { ClinicUsersDialog } from "@/components/admin/ClinicUsersDialog";
import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Progress } from "@/components/ui/progress";
import { Textarea } from "@/components/ui/textarea";
import { Checkbox } from "@/components/ui/checkbox";
import { Switch } from "@/components/ui/switch";
import { Calendar as UiCalendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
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
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from "@/components/ui/tabs";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useClinicsData } from "@/hooks/useClinicsData";
import { useVideos, useActiveStories } from "@/hooks/useVideos";
import { usePosts, uploadPostMedia } from "@/hooks/usePosts";
import { useToast } from "@/hooks/use-toast";
import { Badge } from "@/components/ui/badge";
import { uploadVideo, uploadThumbnail, generateVideoThumbnail } from "@/lib/storage";
import { formatDistanceToNow, format, parse } from "date-fns";
import { it } from "date-fns/locale";
import { cn } from "@/lib/utils";

const Admin = () => {
  const { clinics, updateClinic, resetToDefaults, addClinic, isAdding } = useClinicsData();
  const { videos, addVideo, deleteVideo, updateVideo } = useVideos();
  const { stories } = useActiveStories();
  const { posts, addPost, deletePost, togglePin } = usePosts();
  const [activeTab, setActiveTab] = useState("stats");
  const [editingClinic, setEditingClinic] = useState<string | null>(null);
  const [editDate, setEditDate] = useState<Date | undefined>(undefined);
  const [calendarOpen, setCalendarOpen] = useState(false);
  const [selectedClinicForUsers, setSelectedClinicForUsers] = useState<string | null>(null);
  const [clinicsSortOrder, setClinicsSortOrder] = useState<"alphabetical" | "date">("alphabetical");
  
  // New clinic form state
  const [isAddClinicOpen, setIsAddClinicOpen] = useState(false);
  const [newClinicName, setNewClinicName] = useState("");
  const [newClinicDate, setNewClinicDate] = useState<Date | undefined>(undefined);
  const [showAddClinicConfirm, setShowAddClinicConfirm] = useState(false);

  // Sorted clinics based on selected order
  const sortedClinics = [...clinics].sort((a, b) => {
    if (clinicsSortOrder === "alphabetical") {
      return a.clinic.localeCompare(b.clinic, 'it');
    } else {
      // Sort by date
      return new Date(a.migration_date).getTime() - new Date(b.migration_date).getTime();
    }
  });

  // Check if migration date has passed
  const isMigrationCompleted = (migrationDate: string) => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const migration = new Date(migrationDate);
    migration.setHours(0, 0, 0, 0);
    return migration <= today;
  };
  const { toast } = useToast();

  // Video form state
  const [isAddVideoOpen, setIsAddVideoOpen] = useState(false);
  const [videoType, setVideoType] = useState<"story" | "reel" | "tutorial" | "medico_tutorial">("reel");
  const [tutorialTarget, setTutorialTarget] = useState<"dipendenti" | "medici">("dipendenti");
  const [tutorialCategory, setTutorialCategory] = useState("");
  const [uploadMode, setUploadMode] = useState<"url" | "file">("file");
  const [videoUrl, setVideoUrl] = useState("");
  const [videoFile, setVideoFile] = useState<File | null>(null);
  const [thumbnailFile, setThumbnailFile] = useState<File | null>(null);
  const [videoTitle, setVideoTitle] = useState("");
  const [videoAuthor, setVideoAuthor] = useState("");
  const [videoClinic, setVideoClinic] = useState("");
  const [isUploading, setIsUploading] = useState(false);
  const [isPermanentStory, setIsPermanentStory] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);

  const videoInputRef = useRef<HTMLInputElement>(null);
  const thumbnailInputRef = useRef<HTMLInputElement>(null);
  const postImageInputRef = useRef<HTMLInputElement>(null);
  const postVideoInputRef = useRef<HTMLInputElement>(null);

  // Tutorial edit state
  const [editingTutorial, setEditingTutorial] = useState<{
    id: string;
    title: string;
    category: string;
    author: string;
    video_url: string;
  } | null>(null);
  const [isEditTutorialOpen, setIsEditTutorialOpen] = useState(false);
  const [isSavingTutorial, setIsSavingTutorial] = useState(false);

  // Tutorial categories
  const TUTORIAL_CATEGORIES = ["Generale", "ASO", "REC", "CM", "Medici"];

  // Post form state
  const [isAddPostOpen, setIsAddPostOpen] = useState(false);
  const [postTitle, setPostTitle] = useState("");
  const [postContent, setPostContent] = useState("");
  const [postImageFile, setPostImageFile] = useState<File | null>(null);
  const [postVideoFile, setPostVideoFile] = useState<File | null>(null);
  const [postVideoUrl, setPostVideoUrl] = useState("");
  const [postMediaMode, setPostMediaMode] = useState<"none" | "image" | "video-file" | "video-url">("none");
  const [postIsPinned, setPostIsPinned] = useState(true);
  const [postSendNotification, setPostSendNotification] = useState(true);
  const [isPostUploading, setIsPostUploading] = useState(false);
  const [postUploadProgress, setPostUploadProgress] = useState(0);

  const handleEdit = (clinicName: string, currentDate: string) => {
    setEditingClinic(clinicName);
    setCalendarOpen(true);
    // Parse the date from "dd-MMM" format to Date
    try {
      const currentYear = new Date().getFullYear();
      const parsed = parse(`${currentDate}-${currentYear}`, 'dd-MMM-yyyy', new Date(), { locale: it });
      if (!isNaN(parsed.getTime())) {
        setEditDate(parsed);
      } else {
        setEditDate(undefined);
      }
    } catch {
      setEditDate(undefined);
    }
  };

  const handleSaveDateFromCalendar = (clinicName: string, date: Date) => {
    const formattedDate = format(date, 'dd-MMM', { locale: it });
    updateClinic(clinicName, formattedDate);
    toast({
      title: "Data aggiornata",
      description: `${clinicName}: ${formattedDate}`,
    });
    setEditingClinic(null);
    setEditDate(undefined);
    setCalendarOpen(false);
  };

  const handleCancel = () => {
    setEditingClinic(null);
    setEditDate(undefined);
    setCalendarOpen(false);
  };

  const handleReset = () => {
    resetToDefaults();
    toast({
      title: "Dati ripristinati",
      description: "Tutte le date sono state ripristinate ai valori originali.",
    });
  };

  const handleAddClinicInitiate = () => {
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
    setShowAddClinicConfirm(true);
  };

  const handleAddClinicConfirm = async () => {
    if (!newClinicDate) {
      toast({
        title: "Data richiesta",
        description: "Seleziona la data di apertura.",
        variant: "destructive",
      });
      return;
    }
    try {
      const dateStr = format(newClinicDate, 'yyyy-MM-dd');
      await addClinic(newClinicName.trim(), dateStr, 'Nuova Apertura');
      toast({
        title: "Clinica aggiunta",
        description: `${newClinicName} è stata aggiunta come nuova apertura.`,
      });
      setNewClinicName("");
      setNewClinicDate(undefined);
      setShowAddClinicConfirm(false);
      setIsAddClinicOpen(false);
    } catch (error) {
      console.error('Error adding clinic:', error);
      toast({
        title: "Errore",
        description: "Impossibile aggiungere la clinica.",
        variant: "destructive",
      });
    }
  };

  const resetForm = () => {
    setVideoUrl("");
    setVideoFile(null);
    setThumbnailFile(null);
    setVideoTitle("");
    setVideoAuthor("");
    setVideoClinic("");
    setTutorialCategory("");
    setTutorialTarget("dipendenti");
    setIsPermanentStory(false);
    setUploadProgress(0);
    setIsAddVideoOpen(false);
  };

  const handleVideoFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setVideoFile(file);

    // Auto-generate thumbnail
    const thumbnail = await generateVideoThumbnail(file);
    if (thumbnail) {
      const thumbFile = new File([thumbnail], "thumbnail.jpg", { type: "image/jpeg" });
      setThumbnailFile(thumbFile);
    }

    // Auto-fill title from filename if empty
    if (!videoTitle) {
      const nameWithoutExt = file.name.replace(/\.[^/.]+$/, "");
      setVideoTitle(nameWithoutExt);
    }
  };

  const handleAddVideo = async () => {
    // Validation
    if (uploadMode === "url" && !videoUrl.trim()) {
      toast({
        title: "Errore",
        description: "Inserisci un URL video",
        variant: "destructive",
      });
      return;
    }

    if (uploadMode === "file" && !videoFile) {
      toast({
        title: "Errore",
        description: "Seleziona un file video",
        variant: "destructive",
      });
      return;
    }

    if (!videoTitle.trim()) {
      toast({
        title: "Errore",
        description: "Inserisci un titolo",
        variant: "destructive",
      });
      return;
    }

    setIsUploading(true);
    setUploadProgress(10);

    try {
      let finalVideoUrl = videoUrl.trim();
      let finalThumbnailUrl: string | null = null;

      // Upload video file if using file mode
      if (uploadMode === "file" && videoFile) {
        setUploadProgress(30);
        const videoResult = await uploadVideo(videoFile);
        finalVideoUrl = videoResult.url;
        setUploadProgress(70);

        // Upload thumbnail if available
        if (thumbnailFile) {
          const thumbResult = await uploadThumbnail(thumbnailFile);
          finalThumbnailUrl = thumbResult.url;
        }
        setUploadProgress(90);
      }

      const expiresAt = videoType === "story" && !isPermanentStory
        ? new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString()
        : null;

      // Determine final video type - for tutorials, check if it's for medici
      const finalVideoType = videoType === "tutorial" 
        ? (tutorialTarget === "medici" ? "medico_tutorial" : "tutorial")
        : videoType;

      const isTutorialType = videoType === "tutorial" || videoType === "medico_tutorial";

      await addVideo.mutateAsync({
        type: finalVideoType,
        video_url: finalVideoUrl,
        title: videoTitle.trim(),
        author: videoAuthor.trim() || null,
        clinic: videoClinic.trim() || null,
        thumbnail_url: finalThumbnailUrl,
        expires_at: expiresAt,
        category: isTutorialType ? (tutorialCategory.trim() || "Generale") : null,
      });

      setUploadProgress(100);

      const typeLabel = videoType === "story" ? (isPermanentStory ? "Story permanente" : "Story (scade in 24h)") : videoType === "tutorial" ? "Tutorial" : "Video";
      toast({
        title: "Contenuto aggiunto",
        description: `"${videoTitle}" è stato aggiunto come ${typeLabel}`,
      });

      resetForm();
    } catch (error) {
      console.error("Upload error:", error);
      toast({
        title: "Errore",
        description: "Impossibile caricare il video. Riprova.",
        variant: "destructive",
      });
    } finally {
      setIsUploading(false);
    }
  };

  const handleDeleteVideo = async (id: string, title: string) => {
    try {
      await deleteVideo.mutateAsync(id);
      toast({
        title: "Video eliminato",
        description: `"${title}" è stato rimosso`,
      });
    } catch (error) {
      toast({
        title: "Errore",
        description: "Impossibile eliminare il video",
        variant: "destructive",
      });
    }
  };

  const openAddDialog = (type: "story" | "reel" | "tutorial") => {
    setVideoType(type);
    setUploadMode("file");
    resetForm();
    setVideoType(type); // Set again after reset
    setIsAddVideoOpen(true);
  };

  const reels = videos.filter((v) => v.type === "reel");
  const allStories = videos.filter((v) => v.type === "story");
  const tutorials = videos.filter((v) => v.type === "tutorial" || v.type === "medico_tutorial");

  // Tutorial edit handlers
  const openEditTutorial = (tutorial: typeof tutorials[0]) => {
    setEditingTutorial({
      id: tutorial.id,
      title: tutorial.title,
      category: tutorial.category || "Generale",
      author: tutorial.author || "",
      video_url: tutorial.video_url,
    });
    setIsEditTutorialOpen(true);
  };

  const handleSaveTutorial = async () => {
    if (!editingTutorial) return;
    
    setIsSavingTutorial(true);
    try {
      await updateVideo.mutateAsync({
        id: editingTutorial.id,
        title: editingTutorial.title,
        category: editingTutorial.category,
        author: editingTutorial.author || null,
        video_url: editingTutorial.video_url,
      });
      
      toast({
        title: "Tutorial aggiornato",
        description: `"${editingTutorial.title}" è stato modificato`,
      });
      
      setIsEditTutorialOpen(false);
      setEditingTutorial(null);
    } catch (error) {
      console.error("Error updating tutorial:", error);
      toast({
        title: "Errore",
        description: "Impossibile aggiornare il tutorial",
        variant: "destructive",
      });
    } finally {
      setIsSavingTutorial(false);
    }
  };

  // Post handlers
  const resetPostForm = () => {
    setPostTitle("");
    setPostContent("");
    setPostImageFile(null);
    setPostVideoFile(null);
    setPostVideoUrl("");
    setPostMediaMode("none");
    setPostIsPinned(true);
    setPostSendNotification(true);
    setPostUploadProgress(0);
    setIsAddPostOpen(false);
  };

  const handleAddPost = async () => {
    if (!postTitle.trim()) {
      toast({
        title: "Errore",
        description: "Inserisci un titolo per l'annuncio",
        variant: "destructive",
      });
      return;
    }

    setIsPostUploading(true);
    setPostUploadProgress(10);

    try {
      let imageUrl: string | null = null;
      let videoUrl: string | null = null;

      if (postMediaMode === "image" && postImageFile) {
        setPostUploadProgress(30);
        imageUrl = await uploadPostMedia(postImageFile, "image");
        setPostUploadProgress(80);
      } else if (postMediaMode === "video-file" && postVideoFile) {
        setPostUploadProgress(30);
        videoUrl = await uploadPostMedia(postVideoFile, "video");
        setPostUploadProgress(80);
      } else if (postMediaMode === "video-url" && postVideoUrl.trim()) {
        videoUrl = postVideoUrl.trim();
        setPostUploadProgress(50);
      }

      setPostUploadProgress(90);

      await addPost.mutateAsync({
        title: postTitle.trim(),
        content: postContent.trim() || null,
        image_url: imageUrl,
        video_url: videoUrl,
        is_pinned: postIsPinned,
        is_published: true,
        sendNotification: postSendNotification,
      });

      setPostUploadProgress(100);

      toast({
        title: "Annuncio pubblicato",
        description: `"${postTitle}" è stato aggiunto al feed`,
      });

      resetPostForm();
    } catch (error) {
      console.error("Post error:", error);
      toast({
        title: "Errore",
        description: "Impossibile creare l'annuncio. Riprova.",
        variant: "destructive",
      });
    } finally {
      setIsPostUploading(false);
    }
  };

  const handleDeletePost = async (id: string, title: string) => {
    try {
      await deletePost.mutateAsync(id);
      toast({
        title: "Annuncio eliminato",
        description: `"${title}" è stato rimosso`,
      });
    } catch (error) {
      toast({
        title: "Errore",
        description: "Impossibile eliminare l'annuncio",
        variant: "destructive",
      });
    }
  };

  const handleTogglePin = async (id: string, currentPinned: boolean) => {
    try {
      await togglePin.mutateAsync({ id, is_pinned: !currentPinned });
      toast({
        title: currentPinned ? "Annuncio rimosso dalla cima" : "Annuncio fissato in cima",
        description: currentPinned 
          ? "L'annuncio non è più fissato in alto" 
          : "L'annuncio apparirà sempre in cima al feed",
      });
    } catch (error) {
      toast({
        title: "Errore",
        description: "Impossibile aggiornare l'annuncio",
        variant: "destructive",
      });
    }
  };

  const formatTimeRemaining = (expiresAt: string) => {
    const now = new Date();
    const expires = new Date(expiresAt);
    const diff = expires.getTime() - now.getTime();

    if (diff <= 0) return "Scaduta";

    const hours = Math.floor(diff / (1000 * 60 * 60));
    const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));

    return `${hours}h ${minutes}m`;
  };

  const formatFileSize = (bytes: number) => {
    if (bytes < 1024 * 1024) {
      return `${(bytes / 1024).toFixed(1)} KB`;
    }
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  };

  return (
    <div className="min-h-screen bg-background pt-12">
      {/* Header */}
      <header className="border-b bg-card">
        <div className="container mx-auto px-4 py-4 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <Link to="/">
              <Button variant="ghost" size="sm">
                <ArrowLeft className="h-4 w-4 mr-2" />
                Torna al sito
              </Button>
            </Link>
            <h1 className="text-xl font-bold text-foreground">Area Admin</h1>
          </div>
        </div>
      </header>

      {/* Content */}
      <main className="container mx-auto px-4 py-8">
        <Tabs
          value={activeTab}
          onValueChange={(v) => {
            setActiveTab(v);
            if (v !== "dates") handleCancel();
          }}
          className="space-y-6"
        >
          <TabsList className="flex flex-wrap h-auto gap-1 p-1 max-w-7xl">
            <TabsTrigger value="stats" className="flex items-center gap-2">
              <BarChart3 className="w-4 h-4" />
              <span className="hidden sm:inline">Stats</span>
            </TabsTrigger>
            <TabsTrigger value="storage" className="flex items-center gap-2">
              <HardDrive className="w-4 h-4" />
              <span className="hidden sm:inline">Storage</span>
            </TabsTrigger>
            <TabsTrigger value="users" className="flex items-center gap-2">
              <Users className="w-4 h-4" />
              <span className="hidden sm:inline">Utenti</span>
            </TabsTrigger>
            <TabsTrigger value="announcements" className="flex items-center gap-2">
              <Megaphone className="w-4 h-4" />
              <span className="hidden sm:inline">Annunci</span>
            </TabsTrigger>
            <TabsTrigger value="dates" className="flex items-center gap-2">
              <CalendarIcon className="w-4 h-4" />
              <span className="hidden sm:inline">Date</span>
            </TabsTrigger>
            <TabsTrigger value="training" className="flex items-center gap-2">
              <CalendarIcon className="w-4 h-4" />
              <span className="hidden sm:inline">Formazione</span>
            </TabsTrigger>
            <TabsTrigger value="tutorials" className="flex items-center gap-2">
              <GraduationCap className="w-4 h-4" />
              <span className="hidden sm:inline">Tutorial</span>
            </TabsTrigger>
            <TabsTrigger value="courses" className="flex items-center gap-2">
              <BookOpen className="w-4 h-4" />
              <span className="hidden sm:inline">Corsi</span>
            </TabsTrigger>
            <TabsTrigger value="stories" className="flex items-center gap-2">
              <Video className="w-4 h-4" />
              <span className="hidden sm:inline">Stories</span>
            </TabsTrigger>
            <TabsTrigger value="videos" className="flex items-center gap-2">
              <Video className="w-4 h-4" />
              <span className="hidden sm:inline">Video</span>
            </TabsTrigger>
            <TabsTrigger value="email" className="flex items-center gap-2">
              <Mail className="w-4 h-4" />
              <span className="hidden sm:inline">Email</span>
            </TabsTrigger>
            <TabsTrigger value="notifications" className="flex items-center gap-2">
              <Bell className="w-4 h-4" />
              <span className="hidden sm:inline">Notifiche</span>
            </TabsTrigger>
            <TabsTrigger value="surveys" className="flex items-center gap-2">
              <ClipboardList className="w-4 h-4" />
              <span className="hidden sm:inline">Sondaggi</span>
            </TabsTrigger>
            <TabsTrigger value="egoless" className="flex items-center gap-2 bg-primary/10">
              <Target className="w-4 h-4" />
              <span className="hidden sm:inline">Egoless</span>
            </TabsTrigger>
          </TabsList>

          {/* Tab Statistiche */}
          <TabsContent value="stats" className="space-y-8">
            <div>
              <h2 className="text-lg font-semibold mb-4">📊 Report Utenti e Attività</h2>
              <UserStatsReport />
            </div>
            <div>
              <h2 className="text-lg font-semibold mb-4">🎬 Engagement Social</h2>
              <EngagementStats />
            </div>
          </TabsContent>

          {/* Tab Storage */}
          <TabsContent value="storage">
            <StorageAlert />
          </TabsContent>

          {/* Tab Utenti */}
          <TabsContent value="users">
            <UsersManager />
          </TabsContent>

          {/* Tab Annunci */}
          <TabsContent value="announcements">
            <Card>
              <CardHeader className="flex flex-row items-center justify-between">
                <div>
                  <CardTitle className="flex items-center gap-2">
                    📢 Annunci del Feed
                  </CardTitle>
                  <p className="text-sm text-muted-foreground mt-1">
                    Crea annunci che appariranno in cima al feed della home.
                  </p>
                </div>
                <Button onClick={() => setIsAddPostOpen(true)}>
                  <Plus className="h-4 w-4 mr-2" />
                  Nuovo Annuncio
                </Button>
              </CardHeader>
              <CardContent>
                {posts.length === 0 ? (
                  <div className="text-center py-8 text-muted-foreground">
                    <Megaphone className="w-12 h-12 mx-auto mb-4 opacity-50" />
                    <p>Nessun annuncio. Creane uno per iniziare!</p>
                  </div>
                ) : (
                  <div className="rounded-md border">
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead>Titolo</TableHead>
                          <TableHead>Media</TableHead>
                          <TableHead>Stato</TableHead>
                          <TableHead>Data</TableHead>
                          <TableHead className="text-right">Azioni</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {posts.map((post) => (
                          <TableRow key={post.id}>
                            <TableCell className="font-medium max-w-[200px] truncate">
                              {post.title}
                            </TableCell>
                            <TableCell>
                              {post.image_url && (
                                <Badge variant="outline" className="gap-1">
                                  <Image className="h-3 w-3" />
                                  Immagine
                                </Badge>
                              )}
                              {post.video_url && (
                                <Badge variant="outline" className="gap-1">
                                  <Video className="h-3 w-3" />
                                  Video
                                </Badge>
                              )}
                              {!post.image_url && !post.video_url && (
                                <span className="text-muted-foreground">Solo testo</span>
                              )}
                            </TableCell>
                            <TableCell>
                              {post.is_pinned ? (
                                <Badge className="bg-amber-500">
                                  <Pin className="h-3 w-3 mr-1" />
                                  Fissato
                                </Badge>
                              ) : (
                                <Badge variant="secondary">Normale</Badge>
                              )}
                            </TableCell>
                            <TableCell className="text-muted-foreground text-sm">
                              {post.created_at
                                ? formatDistanceToNow(new Date(post.created_at), {
                                    addSuffix: true,
                                    locale: it,
                                  })
                                : "-"}
                            </TableCell>
                            <TableCell className="text-right">
                              <div className="flex justify-end gap-1">
                                <Button
                                  size="sm"
                                  variant="ghost"
                                  onClick={() => handleTogglePin(post.id, post.is_pinned ?? false)}
                                  title={post.is_pinned ? "Rimuovi dalla cima" : "Fissa in cima"}
                                >
                                  {post.is_pinned ? (
                                    <PinOff className="h-4 w-4" />
                                  ) : (
                                    <Pin className="h-4 w-4" />
                                  )}
                                </Button>
                                <AlertDialog>
                                  <AlertDialogTrigger asChild>
                                    <Button
                                      size="sm"
                                      variant="ghost"
                                      className="text-destructive"
                                    >
                                      <Trash2 className="h-4 w-4" />
                                    </Button>
                                  </AlertDialogTrigger>
                                  <AlertDialogContent>
                                    <AlertDialogHeader>
                                      <AlertDialogTitle>
                                        Eliminare questo annuncio?
                                      </AlertDialogTitle>
                                      <AlertDialogDescription>
                                        "{post.title}" verrà eliminato permanentemente.
                                      </AlertDialogDescription>
                                    </AlertDialogHeader>
                                    <AlertDialogFooter>
                                      <AlertDialogCancel>Annulla</AlertDialogCancel>
                                      <AlertDialogAction
                                        onClick={() => handleDeletePost(post.id, post.title)}
                                      >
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
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          {/* Tab Date Migrazione */}
          <TabsContent value="dates">
            <Card>
              <CardHeader className="flex flex-row items-center justify-between flex-wrap gap-4">
                <div>
                  <CardTitle className="flex items-center gap-2">
                    📅 Date di Migrazione per Clinica
                  </CardTitle>
                  <p className="text-sm text-muted-foreground mt-1">
                    Clicca sulla data per modificarla. La spunta indica migrazione avvenuta.
                  </p>
                </div>
                <div className="flex items-center gap-2 flex-wrap">
                  <Select value={clinicsSortOrder} onValueChange={(v) => setClinicsSortOrder(v as "alphabetical" | "date")}>
                    <SelectTrigger className="w-[180px]">
                      <SelectValue placeholder="Ordina per..." />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="alphabetical">Ordine A-Z</SelectItem>
                      <SelectItem value="date">Ordine per Data</SelectItem>
                    </SelectContent>
                  </Select>
                  
                  {/* Add New Clinic Button */}
                  <Dialog open={isAddClinicOpen} onOpenChange={setIsAddClinicOpen}>
                    <Button onClick={() => setIsAddClinicOpen(true)} size="sm">
                      <Plus className="h-4 w-4 mr-2" />
                      Nuova Clinica
                    </Button>
                    <DialogContent>
                      <DialogHeader>
                        <DialogTitle>Aggiungi Nuova Clinica</DialogTitle>
                        <DialogDescription>
                          Inserisci i dati per una nuova apertura. La clinica sarà integrata in tutti i processi: formazione, registrazione utenti, notifiche ed email.
                        </DialogDescription>
                      </DialogHeader>
                      
                      {!showAddClinicConfirm ? (
                        <div className="space-y-4">
                          <div className="space-y-2">
                            <Label htmlFor="clinic-name">Nome Clinica</Label>
                            <Input
                              id="clinic-name"
                              placeholder="Es. Clinica Roma Nord"
                              value={newClinicName}
                              onChange={(e) => setNewClinicName(e.target.value)}
                            />
                          </div>
                          <DialogFooter>
                            <Button variant="outline" onClick={() => setIsAddClinicOpen(false)}>
                              Annulla
                            </Button>
                            <Button onClick={handleAddClinicInitiate}>
                              Continua
                            </Button>
                          </DialogFooter>
                        </div>
                      ) : (
                        <div className="space-y-4">
                          <div className="p-4 bg-amber-500/10 border border-amber-500/30 rounded-lg">
                            <p className="text-sm font-medium text-amber-700">
                              Confermi di voler aggiungere <strong>"{newClinicName}"</strong> come nuova apertura?
                            </p>
                            <p className="text-xs text-muted-foreground mt-2">
                              La clinica sarà visibile nel calendario formazione come "Nuova Apertura" e gli utenti potranno associarsi durante la registrazione.
                            </p>
                          </div>
                          
                          <div className="space-y-2">
                            <Label>Data di Apertura</Label>
                            <Popover>
                              <PopoverTrigger asChild>
                                <Button
                                  variant="outline"
                                  className={cn(
                                    "w-full justify-start text-left font-normal",
                                    !newClinicDate && "text-muted-foreground"
                                  )}
                                >
                                  <CalendarIcon className="mr-2 h-4 w-4" />
                                  {newClinicDate ? format(newClinicDate, 'dd MMMM yyyy', { locale: it }) : "Seleziona data di apertura"}
                                </Button>
                              </PopoverTrigger>
                              <PopoverContent className="w-auto p-0 z-50" align="start">
                                <UiCalendar
                                  mode="single"
                                  selected={newClinicDate}
                                  onSelect={setNewClinicDate}
                                  initialFocus
                                  locale={it}
                                  className="p-3 pointer-events-auto"
                                />
                              </PopoverContent>
                            </Popover>
                          </div>
                          
                          <DialogFooter>
                            <Button variant="outline" onClick={() => setShowAddClinicConfirm(false)}>
                              Indietro
                            </Button>
                            <Button 
                              onClick={handleAddClinicConfirm}
                              disabled={!newClinicDate || isAdding}
                            >
                              {isAdding ? (
                                <>
                                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                                  Aggiungendo...
                                </>
                              ) : (
                                <>
                                  <Check className="h-4 w-4 mr-2" />
                                  Conferma
                                </>
                              )}
                            </Button>
                          </DialogFooter>
                        </div>
                      )}
                    </DialogContent>
                  </Dialog>
                  
                  <AlertDialog>
                    <AlertDialogTrigger asChild>
                      <Button variant="outline" size="sm">
                        <RotateCcw className="h-4 w-4 mr-2" />
                        Ripristina
                      </Button>
                    </AlertDialogTrigger>
                    <AlertDialogContent>
                      <AlertDialogHeader>
                        <AlertDialogTitle>Ripristinare i dati originali?</AlertDialogTitle>
                        <AlertDialogDescription>
                          Questa azione cancellerà tutte le modifiche e ripristinerà le
                          date originali per tutte le cliniche.
                        </AlertDialogDescription>
                      </AlertDialogHeader>
                      <AlertDialogFooter>
                        <AlertDialogCancel>Annulla</AlertDialogCancel>
                        <AlertDialogAction onClick={handleReset}>
                          Ripristina
                        </AlertDialogAction>
                      </AlertDialogFooter>
                    </AlertDialogContent>
                  </AlertDialog>
                </div>
              </CardHeader>
              <CardContent>
                <div className="rounded-md border">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead className="w-[45%]">Clinica</TableHead>
                        <TableHead className="w-[35%]">Data Migrazione</TableHead>
                        <TableHead className="w-[20%] text-center">Stato</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {sortedClinics.map((clinic) => {
                        const completed = isMigrationCompleted(clinic.migration_date);
                        return (
                          <TableRow key={clinic.clinic} className={completed ? "bg-green-500/5" : ""}>
                            <TableCell className="font-medium">
                              <div className="flex items-center gap-2">
                                <button
                                  className="text-left font-medium hover:text-primary hover:underline transition-colors cursor-pointer"
                                  onClick={() => setSelectedClinicForUsers(clinic.clinic)}
                                >
                                  {clinic.clinic}
                                </button>
                                {clinic.area === 'Nuova Apertura' && (
                                  <Badge variant="secondary" className="bg-blue-100 text-blue-700 text-xs">
                                    Nuova Apertura
                                  </Badge>
                                )}
                              </div>
                            </TableCell>
                            <TableCell>
                              <Popover 
                                open={calendarOpen && editingClinic === clinic.clinic} 
                                onOpenChange={(open) => {
                                  if (!open) handleCancel();
                                }}
                              >
                                <PopoverTrigger asChild>
                                  <Button
                                    variant="outline"
                                    className={cn(
                                      "w-[150px] justify-start text-left font-normal",
                                      editingClinic !== clinic.clinic && "border-transparent bg-transparent hover:bg-muted"
                                    )}
                                    onClick={() => {
                                      if (editingClinic !== clinic.clinic) {
                                        handleEdit(clinic.clinic, clinic.date);
                                      }
                                    }}
                                  >
                                    <CalendarIcon className="mr-2 h-4 w-4" />
                                    {editingClinic === clinic.clinic && editDate 
                                      ? format(editDate, 'dd MMM', { locale: it }) 
                                      : clinic.date}
                                  </Button>
                                </PopoverTrigger>
                                <PopoverContent className="w-auto p-0 z-50" align="start">
                                  <UiCalendar
                                    mode="single"
                                    selected={editDate}
                                    onSelect={(date) => {
                                      if (date) {
                                        handleSaveDateFromCalendar(clinic.clinic, date);
                                      }
                                    }}
                                    initialFocus
                                    locale={it}
                                    className="p-3 pointer-events-auto"
                                  />
                                  <div className="p-2 border-t">
                                    <Button 
                                      size="sm" 
                                      variant="ghost" 
                                      className="w-full"
                                      onClick={handleCancel}
                                    >
                                      Annulla
                                    </Button>
                                  </div>
                                </PopoverContent>
                              </Popover>
                            </TableCell>
                            <TableCell className="text-center">
                              {completed ? (
                                <Badge variant="default" className="bg-green-500 hover:bg-green-600">
                                  <Check className="w-3 h-3 mr-1" />
                                  Completata
                                </Badge>
                              ) : (
                                <Badge variant="outline" className="text-muted-foreground">
                                  In attesa
                                </Badge>
                              )}
                            </TableCell>
                          </TableRow>
                        );
                      })}
                    </TableBody>
                  </Table>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Tab Formazione */}
          <TabsContent value="training">
            <TrainingCalendar />
          </TabsContent>

          {/* Tab Tutorial */}
          <TabsContent value="tutorials">
            <Card>
              <CardHeader className="flex flex-row items-center justify-between">
                <div>
                  <CardTitle className="flex items-center gap-2">
                    📚 Video Tutorial
                  </CardTitle>
                  <p className="text-sm text-muted-foreground mt-1">
                    Tutorial formativi per la Guida dell'app.
                  </p>
                </div>
                <Button onClick={() => openAddDialog("tutorial")}>
                  <Plus className="h-4 w-4 mr-2" />
                  Aggiungi Tutorial
                </Button>
              </CardHeader>
              <CardContent>
                {tutorials.length === 0 ? (
                  <div className="text-center py-8 text-muted-foreground">
                    <GraduationCap className="w-12 h-12 mx-auto mb-4 opacity-50" />
                    <p>Aggiungi tutorial per la formazione!</p>
                  </div>
                ) : (
                  <div className="rounded-md border">
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead>Titolo</TableHead>
                          <TableHead>Categoria</TableHead>
                          <TableHead>Autore</TableHead>
                          <TableHead>👁️ Views</TableHead>
                          <TableHead className="text-right">Azioni</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {tutorials.map((tutorial) => (
                          <TableRow key={tutorial.id}>
                            <TableCell className="font-medium">
                              <div className="flex items-center gap-2">
                                {tutorial.title}
                                {tutorial.type === "medico_tutorial" && (
                                  <Badge className="bg-emerald-100 text-emerald-700 text-xs">
                                    Medici
                                  </Badge>
                                )}
                              </div>
                            </TableCell>
                            <TableCell>
                              <Badge variant="outline">{tutorial.category || "Generale"}</Badge>
                            </TableCell>
                            <TableCell>{tutorial.author || "-"}</TableCell>
                            <TableCell>
                              <Badge variant="secondary">{tutorial.views_count}</Badge>
                            </TableCell>
                            <TableCell className="text-right">
                              <div className="flex items-center justify-end gap-1">
                                <Button
                                  size="sm"
                                  variant="ghost"
                                  onClick={() => openEditTutorial(tutorial)}
                                >
                                  <Pencil className="h-4 w-4" />
                                </Button>
                                <AlertDialog>
                                  <AlertDialogTrigger asChild>
                                    <Button
                                      size="sm"
                                      variant="ghost"
                                      className="text-destructive"
                                    >
                                      <Trash2 className="h-4 w-4" />
                                    </Button>
                                  </AlertDialogTrigger>
                                  <AlertDialogContent>
                                    <AlertDialogHeader>
                                      <AlertDialogTitle>
                                        Eliminare questo tutorial?
                                      </AlertDialogTitle>
                                      <AlertDialogDescription>
                                        "{tutorial.title}" verrà eliminato permanentemente.
                                      </AlertDialogDescription>
                                    </AlertDialogHeader>
                                    <AlertDialogFooter>
                                      <AlertDialogCancel>Annulla</AlertDialogCancel>
                                      <AlertDialogAction
                                        onClick={() =>
                                          handleDeleteVideo(tutorial.id, tutorial.title)
                                        }
                                      >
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
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Edit Tutorial Dialog */}
            <Dialog open={isEditTutorialOpen} onOpenChange={setIsEditTutorialOpen}>
              <DialogContent className="max-w-md">
                <DialogHeader>
                  <DialogTitle>Modifica Tutorial</DialogTitle>
                  <DialogDescription>
                    Modifica i dettagli del tutorial
                  </DialogDescription>
                </DialogHeader>
                {editingTutorial && (
                  <div className="space-y-4 py-4">
                    <div className="space-y-2">
                      <Label htmlFor="edit-title">Titolo</Label>
                      <Input
                        id="edit-title"
                        value={editingTutorial.title}
                        onChange={(e) =>
                          setEditingTutorial({ ...editingTutorial, title: e.target.value })
                        }
                        placeholder="Titolo del tutorial"
                      />
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="edit-category">Categoria</Label>
                      <Select
                        value={editingTutorial.category}
                        onValueChange={(value) =>
                          setEditingTutorial({ ...editingTutorial, category: value })
                        }
                      >
                        <SelectTrigger>
                          <SelectValue placeholder="Seleziona categoria" />
                        </SelectTrigger>
                        <SelectContent>
                          {TUTORIAL_CATEGORIES.map((cat) => (
                            <SelectItem key={cat} value={cat}>
                              {cat}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="edit-author">Autore (opzionale)</Label>
                      <Input
                        id="edit-author"
                        value={editingTutorial.author}
                        onChange={(e) =>
                          setEditingTutorial({ ...editingTutorial, author: e.target.value })
                        }
                        placeholder="Nome autore"
                      />
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="edit-url">URL Video</Label>
                      <Input
                        id="edit-url"
                        value={editingTutorial.video_url}
                        onChange={(e) =>
                          setEditingTutorial({ ...editingTutorial, video_url: e.target.value })
                        }
                        placeholder="https://..."
                      />
                    </div>
                  </div>
                )}
                <DialogFooter>
                  <Button
                    variant="outline"
                    onClick={() => setIsEditTutorialOpen(false)}
                  >
                    Annulla
                  </Button>
                  <Button
                    onClick={handleSaveTutorial}
                    disabled={isSavingTutorial || !editingTutorial?.title}
                  >
                    {isSavingTutorial ? (
                      <>
                        <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                        Salvataggio...
                      </>
                    ) : (
                      "Salva modifiche"
                    )}
                  </Button>
                </DialogFooter>
              </DialogContent>
            </Dialog>
          </TabsContent>

          {/* Tab Stories */}
          <TabsContent value="stories">
            <Card>
              <CardHeader className="flex flex-row items-center justify-between">
                <div>
                  <CardTitle className="flex items-center gap-2">
                    🎬 Stories (24h)
                  </CardTitle>
                  <p className="text-sm text-muted-foreground mt-1">
                    Le stories scadono automaticamente dopo 24 ore.
                  </p>
                </div>
                <Button onClick={() => openAddDialog("story")}>
                  <Plus className="h-4 w-4 mr-2" />
                  Aggiungi Story
                </Button>
              </CardHeader>
              <CardContent>
                {allStories.length === 0 ? (
                  <div className="text-center py-8 text-muted-foreground">
                    <Video className="w-12 h-12 mx-auto mb-4 opacity-50" />
                    <p>Nessuna story. Aggiungine una per iniziare!</p>
                  </div>
                ) : (
                  <div className="rounded-md border">
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead>Titolo</TableHead>
                          <TableHead>Autore</TableHead>
                          <TableHead>Stato</TableHead>
                          <TableHead className="text-right">Azioni</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {allStories.map((story) => {
                          const isExpired =
                            story.expires_at && new Date(story.expires_at) < new Date();
                          return (
                            <TableRow key={story.id}>
                              <TableCell className="font-medium">{story.title}</TableCell>
                              <TableCell>{story.author || "-"}</TableCell>
                              <TableCell>
                                {isExpired ? (
                                  <Badge variant="secondary">Scaduta</Badge>
                                ) : (
                                  <Badge variant="default" className="bg-success">
                                    ⏳ {formatTimeRemaining(story.expires_at!)}
                                  </Badge>
                                )}
                              </TableCell>
                              <TableCell className="text-right">
                                <AlertDialog>
                                  <AlertDialogTrigger asChild>
                                    <Button
                                      size="sm"
                                      variant="ghost"
                                      className="text-destructive"
                                    >
                                      <Trash2 className="h-4 w-4" />
                                    </Button>
                                  </AlertDialogTrigger>
                                  <AlertDialogContent>
                                    <AlertDialogHeader>
                                      <AlertDialogTitle>
                                        Eliminare questa story?
                                      </AlertDialogTitle>
                                      <AlertDialogDescription>
                                        "{story.title}" verrà eliminata permanentemente.
                                      </AlertDialogDescription>
                                    </AlertDialogHeader>
                                    <AlertDialogFooter>
                                      <AlertDialogCancel>Annulla</AlertDialogCancel>
                                      <AlertDialogAction
                                        onClick={() =>
                                          handleDeleteVideo(story.id, story.title)
                                        }
                                      >
                                        Elimina
                                      </AlertDialogAction>
                                    </AlertDialogFooter>
                                  </AlertDialogContent>
                                </AlertDialog>
                              </TableCell>
                            </TableRow>
                          );
                        })}
                      </TableBody>
                    </Table>
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          {/* Tab Corsi */}
          <TabsContent value="courses">
            <Card>
              <CardContent className="pt-6">
                <CoursesManager />
              </CardContent>
            </Card>
          </TabsContent>

          {/* Tab Video */}
          <TabsContent value="videos">
            <Card>
              <CardHeader className="flex flex-row items-center justify-between">
                <div>
                  <CardTitle className="flex items-center gap-2">
                    🎥 Video Permanenti
                  </CardTitle>
                  <p className="text-sm text-muted-foreground mt-1">
                    Video che rimangono nel feed e possono ricevere like.
                  </p>
                </div>
                <Button onClick={() => openAddDialog("reel")}>
                  <Plus className="h-4 w-4 mr-2" />
                  Aggiungi Video
                </Button>
              </CardHeader>
              <CardContent>
                {reels.length === 0 ? (
                  <div className="text-center py-8 text-muted-foreground">
                    <Video className="w-12 h-12 mx-auto mb-4 opacity-50" />
                    <p>Nessun video. Aggiungine uno per iniziare!</p>
                  </div>
                ) : (
                  <div className="rounded-md border">
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead>Titolo</TableHead>
                          <TableHead>Autore</TableHead>
                          <TableHead>Clinica</TableHead>
                          <TableHead>❤️ Like</TableHead>
                          <TableHead className="text-right">Azioni</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {reels.map((video) => (
                          <TableRow key={video.id}>
                            <TableCell className="font-medium">{video.title}</TableCell>
                            <TableCell>{video.author || "-"}</TableCell>
                            <TableCell>{video.clinic || "-"}</TableCell>
                            <TableCell>
                              <Badge variant="outline">{video.likes_count}</Badge>
                            </TableCell>
                            <TableCell className="text-right">
                              <AlertDialog>
                                <AlertDialogTrigger asChild>
                                  <Button
                                    size="sm"
                                    variant="ghost"
                                    className="text-destructive"
                                  >
                                    <Trash2 className="h-4 w-4" />
                                  </Button>
                                </AlertDialogTrigger>
                                <AlertDialogContent>
                                  <AlertDialogHeader>
                                    <AlertDialogTitle>
                                      Eliminare questo video?
                                    </AlertDialogTitle>
                                    <AlertDialogDescription>
                                      "{video.title}" verrà eliminato permanentemente
                                      insieme a tutti i suoi like.
                                    </AlertDialogDescription>
                                  </AlertDialogHeader>
                                  <AlertDialogFooter>
                                    <AlertDialogCancel>Annulla</AlertDialogCancel>
                                    <AlertDialogAction
                                      onClick={() =>
                                        handleDeleteVideo(video.id, video.title)
                                      }
                                    >
                                      Elimina
                                    </AlertDialogAction>
                                  </AlertDialogFooter>
                                </AlertDialogContent>
                              </AlertDialog>
                            </TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          {/* Tab Email */}
          <TabsContent value="email">
            <EmailManager />
          </TabsContent>

          {/* Tab Notifiche Push */}
          <TabsContent value="notifications">
            <NotificationsManager />
          </TabsContent>

          {/* Tab Sondaggi */}
          <TabsContent value="surveys">
            <SurveyManager />
          </TabsContent>

          {/* Tab Egoless 2026 */}
          <TabsContent value="egoless">
            <EgolessManager />
          </TabsContent>
        </Tabs>
      </main>

      {/* Add Video Dialog */}
      <Dialog open={isAddVideoOpen} onOpenChange={setIsAddVideoOpen}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>
              {videoType === "story" ? "Aggiungi nuova Story" : videoType === "tutorial" ? "Aggiungi nuovo Tutorial" : "Aggiungi nuovo Video"}
            </DialogTitle>
            <DialogDescription>
              {videoType === "story"
                ? (isPermanentStory ? "Questa story rimarrà visibile permanentemente." : "Le stories scadono automaticamente dopo 24 ore.")
                : videoType === "tutorial" 
                ? "I tutorial vengono mostrati nella sezione Guida dell'app."
                : "I video rimangono nel feed permanentemente e possono ricevere like."}
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4">
            {/* Permanent Story Toggle - only for stories */}
            {videoType === "story" && (
              <div className="flex items-center justify-between p-3 bg-muted/50 rounded-lg border">
                <div className="space-y-0.5">
                  <Label htmlFor="permanent-story" className="text-sm font-medium cursor-pointer">
                    Story permanente
                  </Label>
                  <p className="text-xs text-muted-foreground">
                    Se attivo, la story non scadrà dopo 24 ore
                  </p>
                </div>
                <Switch
                  id="permanent-story"
                  checked={isPermanentStory}
                  onCheckedChange={setIsPermanentStory}
                />
              </div>
            )}

            {/* Upload Mode Toggle */}
            <div className="flex gap-2">
              <Button
                type="button"
                variant={uploadMode === "file" ? "default" : "outline"}
                size="sm"
                onClick={() => setUploadMode("file")}
                className="flex-1"
              >
                <Upload className="w-4 h-4 mr-2" />
                Carica File
              </Button>
              <Button
                type="button"
                variant={uploadMode === "url" ? "default" : "outline"}
                size="sm"
                onClick={() => setUploadMode("url")}
                className="flex-1"
              >
                <LinkIcon className="w-4 h-4 mr-2" />
                URL YouTube
              </Button>
            </div>

            {/* File Upload */}
            {uploadMode === "file" && (
              <div className="space-y-3">
                <div>
                  <Label>Video *</Label>
                  <input
                    ref={videoInputRef}
                    type="file"
                    accept="video/mp4,video/webm,video/quicktime"
                    onChange={handleVideoFileChange}
                    className="hidden"
                  />
                  <div
                    onClick={() => videoInputRef.current?.click()}
                    className="mt-1 border-2 border-dashed rounded-lg p-6 text-center cursor-pointer hover:border-primary transition-colors"
                  >
                    {videoFile ? (
                      <div className="space-y-1">
                        <Video className="w-8 h-8 mx-auto text-primary" />
                        <p className="font-medium text-foreground">{videoFile.name}</p>
                        <p className="text-sm text-muted-foreground">
                          {formatFileSize(videoFile.size)}
                        </p>
                      </div>
                    ) : (
                      <div className="space-y-1">
                        <Upload className="w-8 h-8 mx-auto text-muted-foreground" />
                        <p className="text-muted-foreground">
                          Clicca per selezionare un video
                        </p>
                        <p className="text-xs text-muted-foreground">
                          MP4, WebM, MOV - Max 100MB
                        </p>
                      </div>
                    )}
                  </div>
                </div>

                {/* Thumbnail preview */}
                {thumbnailFile && (
                  <div>
                    <Label>Thumbnail (generata automaticamente)</Label>
                    <div className="mt-1 w-24 h-32 rounded-lg overflow-hidden bg-muted">
                      <img
                        src={URL.createObjectURL(thumbnailFile)}
                        alt="Thumbnail"
                        className="w-full h-full object-cover"
                      />
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* URL Input */}
            {uploadMode === "url" && (
              <div>
                <Label htmlFor="video-url">URL Video (YouTube) *</Label>
                <Input
                  id="video-url"
                  value={videoUrl}
                  onChange={(e) => setVideoUrl(e.target.value)}
                  placeholder="https://youtube.com/watch?v=..."
                />
              </div>
            )}

            {/* Common fields */}
            <div>
              <Label htmlFor="video-title">Titolo *</Label>
              <Input
                id="video-title"
                value={videoTitle}
                onChange={(e) => setVideoTitle(e.target.value)}
                placeholder={videoType === "tutorial" ? "Es: Come creare un appuntamento" : "Es: La mia esperienza con PrimoUp"}
              />
            </div>

            {/* Tutorial target and category field */}
            {videoType === "tutorial" && (
              <>
                <div>
                  <Label>Destinatari</Label>
                  <div className="flex gap-2 mt-1">
                    <Button
                      type="button"
                      variant={tutorialTarget === "dipendenti" ? "default" : "outline"}
                      size="sm"
                      onClick={() => setTutorialTarget("dipendenti")}
                      className="flex-1"
                    >
                      👥 Dipendenti
                    </Button>
                    <Button
                      type="button"
                      variant={tutorialTarget === "medici" ? "default" : "outline"}
                      size="sm"
                      onClick={() => setTutorialTarget("medici")}
                      className="flex-1"
                    >
                      🩺 Medici
                    </Button>
                  </div>
                  <p className="text-xs text-muted-foreground mt-1">
                    {tutorialTarget === "medici" 
                      ? "Il tutorial apparirà nella tab 'Medici' della pagina Guida"
                      : "Il tutorial apparirà nella tab 'Tutorial' della pagina Guida"}
                  </p>
                </div>
                <div>
                  <Label htmlFor="tutorial-category">Categoria</Label>
                  <Select
                    value={tutorialCategory || "Generale"}
                    onValueChange={(value) => setTutorialCategory(value)}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Seleziona categoria" />
                    </SelectTrigger>
                    <SelectContent>
                      {TUTORIAL_CATEGORIES.map((cat) => (
                        <SelectItem key={cat} value={cat}>
                          {cat}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <p className="text-xs text-muted-foreground mt-1">
                    I tutorial con la stessa categoria verranno raggruppati insieme
                  </p>
                </div>
              </>
            )}

            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label htmlFor="video-author">Autore</Label>
                <Input
                  id="video-author"
                  value={videoAuthor}
                  onChange={(e) => setVideoAuthor(e.target.value)}
                  placeholder="Dott. Mario Rossi"
                />
              </div>
              <div>
                <Label htmlFor="video-clinic">Clinica</Label>
                <Input
                  id="video-clinic"
                  value={videoClinic}
                  onChange={(e) => setVideoClinic(e.target.value)}
                  placeholder="Clinica Milano"
                />
              </div>
            </div>

            {/* Upload progress */}
            {isUploading && (
              <div className="space-y-2">
                <div className="flex items-center justify-between text-sm">
                  <span className="text-muted-foreground">Caricamento in corso...</span>
                  <span className="font-medium">{uploadProgress}%</span>
                </div>
                <Progress value={uploadProgress} />
              </div>
            )}
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setIsAddVideoOpen(false)} disabled={isUploading}>
              Annulla
            </Button>
            <Button onClick={handleAddVideo} disabled={isUploading}>
              {isUploading ? (
                <>
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  Caricamento...
                </>
              ) : (
                <>
                  {uploadMode === "file" ? (
                    <Upload className="w-4 h-4 mr-2" />
                  ) : (
                    <Plus className="w-4 h-4 mr-2" />
                  )}
                  Aggiungi {videoType === "story" ? "Story" : "Video"}
                </>
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Add Post Dialog */}
      <Dialog open={isAddPostOpen} onOpenChange={setIsAddPostOpen}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>Nuovo Annuncio</DialogTitle>
            <DialogDescription>
              Crea un nuovo annuncio che apparirà nel feed della home.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4">
            {/* Title */}
            <div>
              <Label htmlFor="post-title">Titolo *</Label>
              <Input
                id="post-title"
                value={postTitle}
                onChange={(e) => setPostTitle(e.target.value)}
                placeholder="Es: Nuove funzionalità disponibili!"
              />
            </div>

            {/* Content */}
            <div>
              <Label htmlFor="post-content">Contenuto</Label>
              <Textarea
                id="post-content"
                value={postContent}
                onChange={(e) => setPostContent(e.target.value)}
                placeholder="Descrivi l'annuncio..."
                rows={3}
              />
            </div>

            {/* Media Mode Selector */}
            <div>
              <Label>Media (opzionale)</Label>
              <div className="flex flex-wrap gap-2 mt-2">
                <Button
                  type="button"
                  variant={postMediaMode === "none" ? "default" : "outline"}
                  size="sm"
                  onClick={() => setPostMediaMode("none")}
                >
                  Nessuno
                </Button>
                <Button
                  type="button"
                  variant={postMediaMode === "image" ? "default" : "outline"}
                  size="sm"
                  onClick={() => setPostMediaMode("image")}
                >
                  <Image className="w-4 h-4 mr-2" />
                  Immagine
                </Button>
                <Button
                  type="button"
                  variant={postMediaMode === "video-file" ? "default" : "outline"}
                  size="sm"
                  onClick={() => setPostMediaMode("video-file")}
                >
                  <Upload className="w-4 h-4 mr-2" />
                  Video
                </Button>
                <Button
                  type="button"
                  variant={postMediaMode === "video-url" ? "default" : "outline"}
                  size="sm"
                  onClick={() => setPostMediaMode("video-url")}
                >
                  <LinkIcon className="w-4 h-4 mr-2" />
                  YouTube
                </Button>
              </div>
            </div>

            {/* Image Upload */}
            {postMediaMode === "image" && (
              <div>
                <input
                  ref={postImageInputRef}
                  type="file"
                  accept="image/*"
                  onChange={(e) => setPostImageFile(e.target.files?.[0] || null)}
                  className="hidden"
                />
                <div
                  onClick={() => postImageInputRef.current?.click()}
                  className="border-2 border-dashed rounded-lg p-6 text-center cursor-pointer hover:border-primary transition-colors"
                >
                  {postImageFile ? (
                    <div className="space-y-2">
                      <Image className="w-8 h-8 mx-auto text-primary" />
                      <p className="font-medium text-foreground">{postImageFile.name}</p>
                    </div>
                  ) : (
                    <div className="space-y-1">
                      <Image className="w-8 h-8 mx-auto text-muted-foreground" />
                      <p className="text-muted-foreground">Clicca per selezionare un'immagine</p>
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* Video File Upload */}
            {postMediaMode === "video-file" && (
              <div>
                <input
                  ref={postVideoInputRef}
                  type="file"
                  accept="video/*"
                  onChange={(e) => setPostVideoFile(e.target.files?.[0] || null)}
                  className="hidden"
                />
                <div
                  onClick={() => postVideoInputRef.current?.click()}
                  className="border-2 border-dashed rounded-lg p-6 text-center cursor-pointer hover:border-primary transition-colors"
                >
                  {postVideoFile ? (
                    <div className="space-y-2">
                      <Video className="w-8 h-8 mx-auto text-primary" />
                      <p className="font-medium text-foreground">{postVideoFile.name}</p>
                    </div>
                  ) : (
                    <div className="space-y-1">
                      <Video className="w-8 h-8 mx-auto text-muted-foreground" />
                      <p className="text-muted-foreground">Clicca per selezionare un video</p>
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* Video URL */}
            {postMediaMode === "video-url" && (
              <div>
                <Label htmlFor="post-video-url">URL YouTube</Label>
                <Input
                  id="post-video-url"
                  value={postVideoUrl}
                  onChange={(e) => setPostVideoUrl(e.target.value)}
                  placeholder="https://youtube.com/watch?v=..."
                />
              </div>
            )}

            {/* Pin Toggle */}
            <div className="flex items-center space-x-2">
              <Checkbox
                id="post-pinned"
                checked={postIsPinned}
                onCheckedChange={(checked) => setPostIsPinned(checked === true)}
              />
              <Label htmlFor="post-pinned" className="cursor-pointer">
                Fissa in cima al feed
              </Label>
            </div>

            {/* Push notification toggle */}
            <div className="flex items-center space-x-2">
              <Checkbox
                id="post-notify"
                checked={postSendNotification}
                onCheckedChange={(checked) => setPostSendNotification(checked === true)}
              />
              <Label htmlFor="post-notify" className="cursor-pointer">
                Invia notifica push a tutti gli utenti
              </Label>
            </div>

            {/* Upload progress */}
            {isPostUploading && (
              <div className="space-y-2">
                <div className="flex items-center justify-between text-sm">
                  <span className="text-muted-foreground">Pubblicazione in corso...</span>
                  <span className="font-medium">{postUploadProgress}%</span>
                </div>
                <Progress value={postUploadProgress} />
              </div>
            )}
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setIsAddPostOpen(false)} disabled={isPostUploading}>
              Annulla
            </Button>
            <Button onClick={handleAddPost} disabled={isPostUploading}>
              {isPostUploading ? (
                <>
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  Pubblicazione...
                </>
              ) : (
                <>
                  <Megaphone className="w-4 h-4 mr-2" />
                  Pubblica Annuncio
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
        clinicName={selectedClinicForUsers || ''}
      />
    </div>
  );
};

export default Admin;
