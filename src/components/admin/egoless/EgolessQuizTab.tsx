import { useEffect, useRef, useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Switch } from "@/components/ui/switch";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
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
} from "@/components/ui/alert-dialog";
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from "@/components/ui/tabs";
import {
  useAllQuizzes,
  useCreateQuiz,
  useUpdateQuiz,
  useDeleteQuiz,
  useQuizQuestions,
  useAddQuizQuestion,
  useDeleteQuizQuestion,
  useQuizAttempts,
  useMonthlyQuizPrizes,
  useUpsertMonthlyQuizPrizes,
  Quiz
} from "@/hooks/useQuiz";
import { useMonthlyThemes, useEgolessProgram } from "@/hooks/useEgolessProgram";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { 
  Plus, 
  Trash2, 
  Edit, 
  Play, 
  Pause, 
  CheckCircle,
  Brain,
  Sparkles,
  Users,
  Eye,
  Loader2,
  Send,
  Bot,
  Calendar,
  Clock,
  Rocket,
  Settings,
  Info,
  BarChart3,
  Gift
} from "lucide-react";
import QuizStatsTab from "./QuizStatsTab";
import { format } from "date-fns";
import { it } from "date-fns/locale";

const MONTHS = [
  "Gennaio", "Febbraio", "Marzo", "Aprile", "Maggio", "Giugno",
  "Luglio", "Agosto", "Settembre", "Ottobre", "Novembre", "Dicembre"
];

const DAYS_OF_WEEK = [
  { value: 0, label: "Domenica" },
  { value: 1, label: "Lunedì" },
  { value: 2, label: "Martedì" },
  { value: 3, label: "Mercoledì" },
  { value: 4, label: "Giovedì" },
  { value: 5, label: "Venerdì" },
  { value: 6, label: "Sabato" },
];

interface QuizSchedule {
  id: string;
  theme_id: string;
  month_number: number;
  year: number;
  week_number: number;
  scheduled_start: string;
  scheduled_end: string;
  quiz_id: string | null;
  status: string;
  notification_start_sent: boolean;
  notification_reminder_sent: boolean;
  notification_results_sent: boolean;
  theme?: { title: string };
  quiz?: any;
}

// Hook for quiz schedules (filtered)
const useQuizSchedules = (themeId?: string, month?: number, year?: number) => {
  return useQuery({
    queryKey: ['quiz-schedules', themeId, month, year],
    queryFn: async () => {
      let query = (supabase as any)
        .from('egoless_quiz_schedule')
        .select('*, quiz:egoless_quizzes(*), theme:egoless_monthly_themes(title)')
        .order('scheduled_start', { ascending: true });
      
      if (themeId) query = query.eq('theme_id', themeId);
      if (month) query = query.eq('month_number', month);
      if (year) query = query.eq('year', year);
      
      const { data, error } = await query;
      if (error) throw error;
      return data as QuizSchedule[];
    },
    enabled: !!themeId || (!!month && !!year),
  });
};

// Hook for ALL quiz schedules (no filter)
const useAllQuizSchedules = () => {
  return useQuery({
    queryKey: ['all-quiz-schedules'],
    queryFn: async () => {
      const { data, error } = await (supabase as any)
        .from('egoless_quiz_schedule')
        .select('*, quiz:egoless_quizzes(*), theme:egoless_monthly_themes(title)')
        .order('scheduled_start', { ascending: true });
      
      if (error) throw error;
      return data as QuizSchedule[];
    },
  });
};

// Monthly Prizes Editor Component
const MonthlyPrizesEditor = () => {
  const { toast } = useToast();
  const [selectedMonth, setSelectedMonth] = useState(new Date().getMonth() + 1);
  const [selectedYear, setSelectedYear] = useState(2026);
  const [prizes, setPrizes] = useState({
    prize_1st: "",
    prize_2nd: "",
    prize_3rd: "",
  });

  const { data: existingPrizes, isLoading } = useMonthlyQuizPrizes(selectedMonth, selectedYear);
  const upsertPrizes = useUpsertMonthlyQuizPrizes();

  // Update form when existing prizes load
  useEffect(() => {
    if (existingPrizes) {
      setPrizes({
        prize_1st: existingPrizes.prize_1st || "",
        prize_2nd: existingPrizes.prize_2nd || "",
        prize_3rd: existingPrizes.prize_3rd || "",
      });
    } else {
      setPrizes({ prize_1st: "", prize_2nd: "", prize_3rd: "" });
    }
  }, [existingPrizes]);

  const handleSave = async () => {
    try {
      await upsertPrizes.mutateAsync({
        month_number: selectedMonth,
        year: selectedYear,
        prize_1st: prizes.prize_1st || null,
        prize_2nd: prizes.prize_2nd || null,
        prize_3rd: prizes.prize_3rd || null,
      });
      toast({ title: "Premi salvati!" });
    } catch (error: any) {
      toast({ title: "Errore", description: error.message, variant: "destructive" });
    }
  };

  const MONTHS = [
    "Gennaio", "Febbraio", "Marzo", "Aprile", "Maggio", "Giugno",
    "Luglio", "Agosto", "Settembre", "Ottobre", "Novembre", "Dicembre"
  ];

  return (
    <Card className="border-amber-200">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Gift className="w-5 h-5 text-amber-500" />
          Premi Mensili Quiz
        </CardTitle>
        <p className="text-sm text-muted-foreground">
          Configura i premi per i primi 3 classificati nella classifica mensile dei quiz.
          I premi verranno mostrati nel banner quiz sulla home.
        </p>
      </CardHeader>
      <CardContent className="space-y-6">
        {/* Month/Year Selector */}
        <div className="grid grid-cols-2 gap-4">
          <div>
            <Label>Mese</Label>
            <Select
              value={selectedMonth.toString()}
              onValueChange={(v) => setSelectedMonth(parseInt(v))}
            >
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {MONTHS.map((m, i) => (
                  <SelectItem key={i} value={(i + 1).toString()}>
                    {m}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div>
            <Label>Anno</Label>
            <Select
              value={selectedYear.toString()}
              onValueChange={(v) => setSelectedYear(parseInt(v))}
            >
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="2025">2025</SelectItem>
                <SelectItem value="2026">2026</SelectItem>
                <SelectItem value="2027">2027</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>

        {isLoading ? (
          <Skeleton className="h-40 w-full" />
        ) : (
          <div className="space-y-4 bg-gradient-to-r from-amber-50 to-orange-50 p-4 rounded-lg border border-amber-200">
            <h4 className="font-semibold text-amber-800">
              Premi per {MONTHS[selectedMonth - 1]} {selectedYear}
            </h4>
            <div className="grid gap-4">
              <div className="grid gap-2">
                <Label className="flex items-center gap-2">
                  <span className="text-xl">🥇</span> Premio 1° classificato
                </Label>
                <Input
                  placeholder="Es. €100 Buono Amazon"
                  value={prizes.prize_1st}
                  onChange={(e) => setPrizes(prev => ({ ...prev, prize_1st: e.target.value }))}
                />
              </div>
              <div className="grid gap-2">
                <Label className="flex items-center gap-2">
                  <span className="text-xl">🥈</span> Premio 2° classificato
                </Label>
                <Input
                  placeholder="Es. €50 Buono Amazon"
                  value={prizes.prize_2nd}
                  onChange={(e) => setPrizes(prev => ({ ...prev, prize_2nd: e.target.value }))}
                />
              </div>
              <div className="grid gap-2">
                <Label className="flex items-center gap-2">
                  <span className="text-xl">🥉</span> Premio 3° classificato
                </Label>
                <Input
                  placeholder="Es. €25 Buono Amazon"
                  value={prizes.prize_3rd}
                  onChange={(e) => setPrizes(prev => ({ ...prev, prize_3rd: e.target.value }))}
                />
              </div>
            </div>
          </div>
        )}

        <div className="flex justify-end">
          <Button
            onClick={handleSave}
            disabled={upsertPrizes.isPending}
            className="bg-amber-500 hover:bg-amber-600"
          >
            {upsertPrizes.isPending ? (
              <Loader2 className="w-4 h-4 mr-2 animate-spin" />
            ) : (
              <Gift className="w-4 h-4 mr-2" />
            )}
            Salva Premi
          </Button>
        </div>

        {/* Info Box */}
        <div className="bg-muted/50 p-4 rounded-lg border">
          <h4 className="text-sm font-medium mb-2 flex items-center gap-2">
            <Info className="w-4 h-4 text-primary" />
            Come vengono mostrati i premi
          </h4>
          <ul className="text-sm text-muted-foreground space-y-1 list-disc list-inside">
            <li>I premi appaiono nel banner Quiz sulla home dei CM</li>
            <li>Vengono mostrati solo se almeno un premio è configurato</li>
            <li>La classifica mensile si basa sui punti totali dei quiz settimanali</li>
          </ul>
        </div>
      </CardContent>
    </Card>
  );
};

const EgolessQuizTab = () => {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const { data: quizzes, isLoading } = useAllQuizzes();
  const { data: themes } = useMonthlyThemes();
  const { data: program } = useEgolessProgram();
  const createQuiz = useCreateQuiz();
  const updateQuiz = useUpdateQuiz();
  const deleteQuiz = useDeleteQuiz();

  // Tab state
  const [activeTab, setActiveTab] = useState("manual");

  // Manual quiz dialog state
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingQuiz, setEditingQuiz] = useState<Quiz | null>(null);
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [viewingQuizId, setViewingQuizId] = useState<string | null>(null);
  const [questionsDialogOpen, setQuestionsDialogOpen] = useState(false);
  const [isGenerating, setIsGenerating] = useState(false);
  

  const [formData, setFormData] = useState({
    title: "",
    description: "",
    week_number: 1,
    month_number: new Date().getMonth() + 1,
    year: 2026,
    theme_id: "",
    starts_at: "",
    ends_at: "",
    time_limit_minutes: 10
  });

  // Question management
  const { data: questions } = useQuizQuestions(viewingQuizId || undefined);
  const addQuestion = useAddQuizQuestion();
  const deleteQuestion = useDeleteQuizQuestion();

  const [newQuestion, setNewQuestion] = useState({
    text: "",
    answers: [
      { text: "", isCorrect: true },
      { text: "", isCorrect: false },
      { text: "", isCorrect: false },
      { text: "", isCorrect: false }
    ]
  });

  // Attempts viewing
  const { data: attempts } = useQuizAttempts(viewingQuizId || undefined);
  const [showAttempts, setShowAttempts] = useState(false);

  // Program-level AI prompt (independent of theme)
  const [aiContextPrompt, setAiContextPrompt] = useState("");
  const [isSavingPrompt, setIsSavingPrompt] = useState(false);
  const promptTextareaRef = useRef<HTMLTextAreaElement | null>(null);

  // Load AI prompt from program when it changes
  useEffect(() => {
    if (program && (program as any).ai_context_prompt) {
      setAiContextPrompt((program as any).ai_context_prompt);
    }
  }, [program]);

  // Automation state (theme-specific settings)
  const [automationConfig, setAutomationConfig] = useState({
    theme_id: "",
    month_number: new Date().getMonth() + 2 > 12 ? 1 : new Date().getMonth() + 2,
    year: new Date().getMonth() + 2 > 12 ? new Date().getFullYear() + 1 : new Date().getFullYear(),
    quiz_day_of_week: 1,
    quiz_duration_days: 3,
    quiz_time_limit_minutes: 10
  });
  const [isPlanningMonth, setIsPlanningMonth] = useState(false);
  const [showPreviewCalendar, setShowPreviewCalendar] = useState(false);

  // Query schedules for selected theme/month
  const { data: schedules, refetch: refetchSchedules } = useQuizSchedules(
    automationConfig.theme_id || undefined,
    automationConfig.month_number,
    automationConfig.year
  );
  
  // Query ALL schedules (for overview)
  const { data: allSchedules, refetch: refetchAllSchedules } = useAllQuizSchedules();

  // Get selected theme details
  const selectedTheme = themes?.find(t => t.id === automationConfig.theme_id);

  // Calculate preview dates
  const getPreviewDates = () => {
    const dates: { weekNumber: number; start: Date; end: Date }[] = [];
    const { year, month_number, quiz_day_of_week, quiz_duration_days } = automationConfig;
    
    const firstDay = new Date(year, month_number - 1, 1);
    const lastDay = new Date(year, month_number, 0);
    
    let current = new Date(firstDay);
    while (current.getDay() !== quiz_day_of_week) {
      current.setDate(current.getDate() + 1);
    }
    
    let weekNum = 1;
    while (current <= lastDay) {
      const start = new Date(current);
      start.setHours(7, 0, 0, 0);
      
      const end = new Date(start);
      end.setDate(end.getDate() + quiz_duration_days);
      end.setHours(23, 59, 59, 999);
      
      dates.push({ weekNumber: weekNum, start, end });
      
      current.setDate(current.getDate() + 7);
      weekNum++;
    }
    
    return dates;
  };

  const resetForm = () => {
    setFormData({
      title: "",
      description: "",
      week_number: 1,
      month_number: new Date().getMonth() + 1,
      year: 2026,
      theme_id: "",
      starts_at: "",
      ends_at: "",
      time_limit_minutes: 10
    });
    setEditingQuiz(null);
  };

  const openEditDialog = (quiz: Quiz) => {
    setEditingQuiz(quiz);
    setFormData({
      title: quiz.title,
      description: quiz.description || "",
      week_number: quiz.week_number,
      month_number: quiz.month_number,
      year: quiz.year,
      theme_id: quiz.theme_id || "",
      starts_at: quiz.starts_at.slice(0, 16),
      ends_at: quiz.ends_at.slice(0, 16),
      time_limit_minutes: quiz.time_limit_minutes
    });
    setDialogOpen(true);
  };

  const handleSaveQuiz = async () => {
    if (!formData.title || !formData.starts_at || !formData.ends_at) {
      toast({ title: "Errore", description: "Compila tutti i campi obbligatori", variant: "destructive" });
      return;
    }

    try {
      const quizData = {
        ...formData,
        starts_at: new Date(formData.starts_at).toISOString(),
        ends_at: new Date(formData.ends_at).toISOString(),
        theme_id: formData.theme_id || null
      };

      if (editingQuiz) {
        await updateQuiz.mutateAsync({ id: editingQuiz.id, ...quizData });
        toast({ title: "Quiz aggiornato" });
      } else {
        await createQuiz.mutateAsync(quizData);
        toast({ title: "Quiz creato" });
      }
      setDialogOpen(false);
      resetForm();
    } catch (error) {
      toast({ title: "Errore", description: "Impossibile salvare il quiz", variant: "destructive" });
    }
  };

  const handleStatusChange = async (quiz: Quiz, newStatus: 'draft' | 'active' | 'completed') => {
    try {
      await updateQuiz.mutateAsync({ id: quiz.id, status: newStatus });
      toast({ title: `Quiz ${newStatus === 'active' ? 'attivato' : newStatus === 'completed' ? 'completato' : 'in bozza'}` });
    } catch (error) {
      toast({ title: "Errore", variant: "destructive" });
    }
  };

  const handleGenerateAI = async () => {
    if (!viewingQuizId) return;

    const quiz = quizzes?.find(q => q.id === viewingQuizId);
    if (!quiz) return;

    setIsGenerating(true);
    try {
      const { data, error } = await supabase.functions.invoke('generate-quiz-questions', {
        body: {
          quiz_id: viewingQuizId,
          theme_id: quiz.theme_id,
          theme_title: quiz.title
        }
      });

      if (error) throw error;

      // Refresh questions list after generation
      queryClient.invalidateQueries({ queryKey: ['quiz-questions', viewingQuizId] });
      queryClient.invalidateQueries({ queryKey: ['quizzes'] });

      toast({ 
        title: "Domande generate!", 
        description: `${data.count} domande create con l'AI` 
      });
    } catch (error: any) {
      toast({ 
        title: "Errore generazione AI", 
        description: error.message,
        variant: "destructive" 
      });
    } finally {
      setIsGenerating(false);
    }
  };

  const handleAddManualQuestion = async () => {
    if (!viewingQuizId || !newQuestion.text) return;

    const hasCorrect = newQuestion.answers.some(a => a.isCorrect);
    const allFilled = newQuestion.answers.every(a => a.text.trim());

    if (!hasCorrect || !allFilled) {
      toast({ 
        title: "Errore", 
        description: "Compila tutte le risposte e seleziona quella corretta",
        variant: "destructive" 
      });
      return;
    }

    try {
      await addQuestion.mutateAsync({
        quizId: viewingQuizId,
        questionText: newQuestion.text,
        answers: newQuestion.answers
      });

      setNewQuestion({
        text: "",
        answers: [
          { text: "", isCorrect: true },
          { text: "", isCorrect: false },
          { text: "", isCorrect: false },
          { text: "", isCorrect: false }
        ]
      });

      toast({ title: "Domanda aggiunta" });
    } catch (error) {
      toast({ title: "Errore", variant: "destructive" });
    }
  };

  const handleSendNotification = async (quiz: Quiz) => {
    try {
      // First check if quiz has questions
      const { data: questions, error: qError } = await supabase
        .from('egoless_quiz_questions')
        .select('id')
        .eq('quiz_id', quiz.id);

      if (qError) throw qError;

      if (!questions || questions.length === 0) {
        // No questions - ask to generate them
        toast({ 
          title: "Quiz senza domande", 
          description: "Genera prima le domande cliccando sull'icona 🧠 o usa 'Genera con AI'", 
          variant: "destructive" 
        });
        return;
      }

      // Get all users for email
      const { data: users } = await supabase
        .from('profiles')
        .select('id, email, first_name')
        .not('email', 'is', null);

      const deadline = format(new Date(quiz.ends_at), 'dd/MM HH:mm', { locale: it });

      // Send push notification
      const { error: pushError } = await supabase.functions.invoke('send-push-notification', {
        body: {
          event_type: 'quiz_available',
          title: '🧠 Nuovo Quiz Settimanale!',
          body: `"${quiz.title}" è disponibile. Hai tempo fino al ${deadline}`,
          url: `/quiz/${quiz.id}`
        }
      });

      if (pushError) {
        console.error('Push notification error:', pushError);
      }

      // Send email to all users
      if (users && users.length > 0) {
        const { error: emailError } = await supabase.functions.invoke('send-email', {
          body: {
            action: 'send-newsletter',
            recipients: users
              .filter(u => u.email)
              .map(u => ({ email: u.email, name: u.first_name || 'Collega' })),
            subject: `🧠 Nuovo Quiz Settimanale disponibile!`,
            html_content: `
              <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
                <h1 style="color: #1a365d;">🧠 Quiz Settimanale</h1>
                <p>È disponibile un nuovo <strong>Quiz Settimanale</strong> del programma Egoless!</p>
                <div style="background: #f0f7ff; padding: 20px; border-radius: 8px; margin: 20px 0;">
                  <p><strong>📋 Quiz:</strong> ${quiz.title}</p>
                  <p><strong>⏰ Scadenza:</strong> ${deadline}</p>
                  <p><strong>⏱️ Tempo limite:</strong> ${quiz.time_limit_minutes || 10} minuti</p>
                </div>
                <p>Completa il quiz per guadagnare punti e scalare la classifica!</p>
                <a href="https://egoless2026.lovable.app/quiz/${quiz.id}" style="display: inline-block; background: #3182ce; color: white; padding: 12px 24px; border-radius: 6px; text-decoration: none; margin: 20px 0;">Inizia il Quiz</a>
              </div>
            `,
          }
        });

        if (emailError) {
          console.error('Email error:', emailError);
        }
      }

      await updateQuiz.mutateAsync({ id: quiz.id, notification_sent: true });
      toast({ 
        title: "Notifiche inviate", 
        description: `Push e email inviati a ${users?.length || 0} utenti` 
      });
    } catch (error: any) {
      console.error('Notification error:', error);
      toast({ title: "Errore invio notifica", description: error.message, variant: "destructive" });
    }
  };

  // Save AI context prompt to program (independent of theme)
  const handleSaveAiPrompt = async () => {
    if (!program?.id) {
      toast({ title: "Nessun programma attivo", variant: "destructive" });
      return false;
    }

    setIsSavingPrompt(true);
    try {
      const promptToSave = promptTextareaRef.current?.value ?? aiContextPrompt;

      const { error } = await (supabase as any)
        .from('egoless_program')
        .update({ ai_context_prompt: promptToSave })
        .eq('id', program.id);

      if (error) throw error;

      setAiContextPrompt(promptToSave);
      queryClient.invalidateQueries({ queryKey: ['egoless-program'] });
      toast({ title: "Prompt AI salvato" });
      return true;
    } catch (error: any) {
      toast({ title: "Errore", description: error.message, variant: "destructive" });
      return false;
    } finally {
      setIsSavingPrompt(false);
    }
  };

  // Automation handlers - Save theme-specific settings
  const handleSaveThemeSettings = async () => {
    if (!automationConfig.theme_id) {
      toast({ title: "Seleziona un tema", variant: "destructive" });
      return false;
    }

    try {
      const { data, error } = await (supabase as any)
        .from('egoless_monthly_themes')
        .update({
          quiz_day_of_week: automationConfig.quiz_day_of_week,
          quiz_duration_days: automationConfig.quiz_duration_days,
          quiz_time_limit_minutes: automationConfig.quiz_time_limit_minutes,
        })
        .eq('id', automationConfig.theme_id)
        .select('quiz_day_of_week, quiz_duration_days, quiz_time_limit_minutes')
        .single();

      if (error) throw error;

      if (data) {
        setAutomationConfig((prev) => ({
          ...prev,
          quiz_day_of_week: data.quiz_day_of_week ?? prev.quiz_day_of_week,
          quiz_duration_days: data.quiz_duration_days ?? prev.quiz_duration_days,
          quiz_time_limit_minutes: data.quiz_time_limit_minutes ?? prev.quiz_time_limit_minutes,
        }));
      }

      queryClient.invalidateQueries({ queryKey: ['egoless-monthly-themes'] });
      toast({ title: "Configurazione tema salvata" });
      return true;
    } catch (error: any) {
      toast({ title: "Errore", description: error.message, variant: "destructive" });
      return false;
    }
  };

  const handlePlanMonth = async () => {
    if (!automationConfig.theme_id) {
      toast({ title: "Seleziona un tema", variant: "destructive" });
      return;
    }

    // First save theme settings
    const saved = await handleSaveThemeSettings();
    if (!saved) return;

    setIsPlanningMonth(true);
    try {
      const { data, error } = await supabase.functions.invoke('plan-monthly-quizzes', {
        body: {
          theme_id: automationConfig.theme_id,
          month_number: automationConfig.month_number,
          year: automationConfig.year
        }
      });

      if (error) throw error;

      toast({ 
        title: "Mese pianificato!", 
        description: data.message 
      });

      refetchSchedules();
      queryClient.invalidateQueries({ queryKey: ['quiz-schedules'] });
    } catch (error: any) {
      toast({ 
        title: "Errore pianificazione", 
        description: error.message,
        variant: "destructive" 
      });
    } finally {
      setIsPlanningMonth(false);
    }
  };

  const handleCancelSchedule = async (scheduleId: string) => {
    try {
      const { error } = await (supabase as any)
        .from('egoless_quiz_schedule')
        .update({ status: 'cancelled' })
        .eq('id', scheduleId);

      if (error) throw error;
      toast({ title: "Schedulazione annullata" });
      refetchSchedules();
    } catch (error: any) {
      toast({ title: "Errore", description: error.message, variant: "destructive" });
    }
  };

  // Delete entire planning for selected theme/month/year
  const handleDeleteAllPlanning = async () => {
    if (!automationConfig.theme_id) {
      toast({ title: "Seleziona un tema", variant: "destructive" });
      return;
    }

    try {
      // Get all schedules for the selected theme/month/year
      const { data: schedulesToDelete, error: fetchError } = await (supabase as any)
        .from('egoless_quiz_schedule')
        .select('id, quiz_id')
        .eq('theme_id', automationConfig.theme_id)
        .eq('month_number', automationConfig.month_number)
        .eq('year', automationConfig.year);

      if (fetchError) throw fetchError;

      if (!schedulesToDelete || schedulesToDelete.length === 0) {
        toast({ title: "Nessuna pianificazione da eliminare" });
        return;
      }

      // Delete quizzes first (cascade will delete questions/answers)
      const quizIds = schedulesToDelete
        .filter((s: any) => s.quiz_id)
        .map((s: any) => s.quiz_id);

      if (quizIds.length > 0) {
        const { error: quizDeleteError } = await (supabase as any)
          .from('egoless_quizzes')
          .delete()
          .in('id', quizIds);

        if (quizDeleteError) throw quizDeleteError;
      }

      // Delete schedules
      const { error: scheduleDeleteError } = await (supabase as any)
        .from('egoless_quiz_schedule')
        .delete()
        .eq('theme_id', automationConfig.theme_id)
        .eq('month_number', automationConfig.month_number)
        .eq('year', automationConfig.year);

      if (scheduleDeleteError) throw scheduleDeleteError;

      toast({ 
        title: "Pianificazione eliminata", 
        description: `Eliminati ${schedulesToDelete.length} quiz pianificati` 
      });

      // Refresh data
      refetchSchedules();
      refetchAllSchedules();
      queryClient.invalidateQueries({ queryKey: ['quiz-schedules'] });
      queryClient.invalidateQueries({ queryKey: ['all-quiz-schedules'] });
      queryClient.invalidateQueries({ queryKey: ['quizzes'] });

    } catch (error: any) {
      toast({ 
        title: "Errore eliminazione", 
        description: error.message,
        variant: "destructive" 
      });
    }
  };

  // Delete single schedule with its quiz
  const handleDeleteSingleSchedule = async (schedule: QuizSchedule) => {
    try {
      // Delete quiz first if exists
      if (schedule.quiz_id) {
        const { error: quizDeleteError } = await (supabase as any)
          .from('egoless_quizzes')
          .delete()
          .eq('id', schedule.quiz_id);

        if (quizDeleteError) throw quizDeleteError;
      }

      // Delete schedule
      const { error: scheduleDeleteError } = await (supabase as any)
        .from('egoless_quiz_schedule')
        .delete()
        .eq('id', schedule.id);

      if (scheduleDeleteError) throw scheduleDeleteError;

      toast({ title: "Quiz eliminato" });

      // Refresh data
      refetchSchedules();
      refetchAllSchedules();
      queryClient.invalidateQueries({ queryKey: ['quiz-schedules'] });
      queryClient.invalidateQueries({ queryKey: ['all-quiz-schedules'] });
      queryClient.invalidateQueries({ queryKey: ['quizzes'] });

    } catch (error: any) {
      toast({ 
        title: "Errore eliminazione", 
        description: error.message,
        variant: "destructive" 
      });
    }
  };

  // Load theme settings when theme changes (no longer loads ai_prompt - that's program-level)
  const handleThemeChange = (themeId: string) => {
    const theme = themes?.find(t => t.id === themeId);
    if (theme) {
      setAutomationConfig((prev) => ({
        ...prev,
        theme_id: themeId,
        quiz_day_of_week: (theme as any).quiz_day_of_week ?? 1,
        quiz_duration_days: (theme as any).quiz_duration_days ?? 3,
        quiz_time_limit_minutes: (theme as any).quiz_time_limit_minutes ?? 10,
      }));
    } else {
      setAutomationConfig((prev) => ({
        ...prev,
        theme_id: themeId,
      }));
    }
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'active':
        return <Badge className="bg-accent text-accent-foreground">Attivo</Badge>;
      case 'completed':
        return <Badge variant="secondary">Completato</Badge>;
      case 'generated':
        return <Badge className="bg-primary/80 text-primary-foreground">Generato</Badge>;
      case 'cancelled':
        return <Badge variant="destructive">Annullato</Badge>;
      case 'pending':
        return <Badge variant="outline">In attesa</Badge>;
      default:
        return <Badge variant="outline">Bozza</Badge>;
    }
  };

  if (isLoading) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-10 w-40" />
        <Skeleton className="h-64 w-full" />
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <Tabs value={activeTab} onValueChange={setActiveTab}>
        <TabsList className="grid w-full grid-cols-5">
          <TabsTrigger value="manual" className="flex items-center gap-2">
            <Brain className="w-4 h-4" />
            <span className="hidden sm:inline">Quiz</span>
            <span className="sm:hidden">Quiz</span>
          </TabsTrigger>
          <TabsTrigger value="automation" className="flex items-center gap-2">
            <Bot className="w-4 h-4" />
            <span className="hidden sm:inline">Automazione</span>
            <span className="sm:hidden">Auto</span>
          </TabsTrigger>
          <TabsTrigger value="prizes" className="flex items-center gap-2">
            <Gift className="w-4 h-4" />
            <span className="hidden sm:inline">Premi</span>
            <span className="sm:hidden">Premi</span>
          </TabsTrigger>
          <TabsTrigger value="ai-settings" className="flex items-center gap-2">
            <Sparkles className="w-4 h-4" />
            <span className="hidden sm:inline">AI</span>
            <span className="sm:hidden">AI</span>
          </TabsTrigger>
          <TabsTrigger value="stats" className="flex items-center gap-2">
            <BarChart3 className="w-4 h-4" />
            <span className="hidden sm:inline">Stats</span>
            <span className="sm:hidden">Stats</span>
          </TabsTrigger>
        </TabsList>

        {/* Manual Quiz Tab */}
        <TabsContent value="manual" className="space-y-4">
          {/* Header */}
          <div className="flex items-center justify-between">
            <h3 className="text-lg font-semibold">Quiz Settimanali</h3>
            <Dialog open={dialogOpen} onOpenChange={(open) => { setDialogOpen(open); if (!open) resetForm(); }}>
              <DialogTrigger asChild>
                <Button>
                  <Plus className="w-4 h-4 mr-2" />
                  Nuovo Quiz
                </Button>
              </DialogTrigger>
              <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
                <DialogHeader>
                  <DialogTitle>{editingQuiz ? 'Modifica Quiz' : 'Crea Nuovo Quiz'}</DialogTitle>
                </DialogHeader>
                <div className="space-y-4">
                  <div>
                    <Label>Titolo *</Label>
                    <Input
                      value={formData.title}
                      onChange={e => setFormData({ ...formData, title: e.target.value })}
                      placeholder="Es: Quiz Comunicazione Efficace"
                    />
                  </div>
                  <div>
                    <Label>Descrizione</Label>
                    <Textarea
                      value={formData.description}
                      onChange={e => setFormData({ ...formData, description: e.target.value })}
                      placeholder="Breve descrizione del quiz..."
                    />
                  </div>
                  <div className="grid grid-cols-3 gap-3">
                    <div>
                      <Label>Settimana</Label>
                      <Select
                        value={formData.week_number.toString()}
                        onValueChange={v => setFormData({ ...formData, week_number: parseInt(v) })}
                      >
                        <SelectTrigger><SelectValue /></SelectTrigger>
                        <SelectContent>
                          {[1, 2, 3, 4, 5].map(w => (
                            <SelectItem key={w} value={w.toString()}>Sett. {w}</SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                    <div>
                      <Label>Mese</Label>
                      <Select
                        value={formData.month_number.toString()}
                        onValueChange={v => setFormData({ ...formData, month_number: parseInt(v) })}
                      >
                        <SelectTrigger><SelectValue /></SelectTrigger>
                        <SelectContent>
                          {MONTHS.map((m, i) => (
                            <SelectItem key={i} value={(i + 1).toString()}>{m}</SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                    <div>
                      <Label>Anno</Label>
                      <Input
                        type="number"
                        value={formData.year}
                        onChange={e => setFormData({ ...formData, year: parseInt(e.target.value) })}
                      />
                    </div>
                  </div>
                  <div>
                    <Label>Tema collegato (per generazione AI)</Label>
                    <Select
                      value={formData.theme_id || "_none"}
                      onValueChange={v => setFormData({ ...formData, theme_id: v === "_none" ? "" : v })}
                    >
                      <SelectTrigger><SelectValue placeholder="Seleziona tema..." /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="_none">Nessun tema</SelectItem>
                        {themes?.map(t => (
                          <SelectItem key={t.id} value={t.id}>{t.title}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <Label>Inizio *</Label>
                      <Input
                        type="datetime-local"
                        value={formData.starts_at}
                        onChange={e => setFormData({ ...formData, starts_at: e.target.value })}
                      />
                    </div>
                    <div>
                      <Label>Fine *</Label>
                      <Input
                        type="datetime-local"
                        value={formData.ends_at}
                        onChange={e => setFormData({ ...formData, ends_at: e.target.value })}
                      />
                    </div>
                  </div>
                  <div>
                    <Label>Tempo limite (minuti)</Label>
                    <Input
                      type="number"
                      value={formData.time_limit_minutes}
                      onChange={e => setFormData({ ...formData, time_limit_minutes: parseInt(e.target.value) })}
                      min={1}
                      max={60}
                    />
                  </div>
                  <Button onClick={handleSaveQuiz} className="w-full">
                    {editingQuiz ? 'Salva Modifiche' : 'Crea Quiz'}
                  </Button>
                </div>
              </DialogContent>
            </Dialog>
          </div>

          {/* Quiz Manuali Table */}
          {(() => {
            const manualQuizzes = quizzes?.filter(q => !q.is_ai_generated) || [];
            const plannedQuizzes = quizzes?.filter(q => q.is_ai_generated) || [];
            
            return (
              <>
                {/* Sezione Quiz Manuali */}
                <Card>
                  <CardHeader className="pb-2">
                    <CardTitle className="text-base flex items-center gap-2">
                      <Brain className="w-4 h-4" />
                      Quiz Manuali ({manualQuizzes.length})
                    </CardTitle>
                  </CardHeader>
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Quiz</TableHead>
                        <TableHead>Periodo</TableHead>
                        <TableHead>Stato</TableHead>
                        <TableHead>Partecipanti</TableHead>
                        <TableHead className="text-right">Azioni</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {manualQuizzes.length === 0 ? (
                        <TableRow>
                          <TableCell colSpan={5} className="text-center text-muted-foreground py-8">
                            Nessun quiz manuale creato. Clicca "Nuovo Quiz" per crearne uno.
                          </TableCell>
                        </TableRow>
                      ) : (
                        manualQuizzes.map(quiz => (
                          <TableRow key={quiz.id}>
                            <TableCell>
                              <div>
                                <p className="font-medium">{quiz.title}</p>
                                <p className="text-xs text-muted-foreground">
                                  Sett. {quiz.week_number} - {MONTHS[quiz.month_number - 1]} {quiz.year}
                                </p>
                              </div>
                            </TableCell>
                            <TableCell className="text-sm">
                              {format(new Date(quiz.starts_at), 'dd/MM HH:mm', { locale: it })} -<br />
                              {format(new Date(quiz.ends_at), 'dd/MM HH:mm', { locale: it })}
                            </TableCell>
                            <TableCell>
                              {getStatusBadge(quiz.status)}
                            </TableCell>
                            <TableCell>
                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => { setViewingQuizId(quiz.id); setShowAttempts(true); }}
                              >
                                <Users className="w-4 h-4 mr-1" />
                                Vedi
                              </Button>
                            </TableCell>
                            <TableCell className="text-right">
                              <div className="flex items-center justify-end gap-1">
                                {/* Genera domande AI - sempre visibile */}
                                <Button
                                  variant="ghost"
                                  size="icon"
                                  onClick={() => { setViewingQuizId(quiz.id); handleGenerateAI(); }}
                                  title="Genera domande con AI"
                                  className="text-primary"
                                  disabled={isGenerating}
                                >
                                  {isGenerating && viewingQuizId === quiz.id ? (
                                    <Loader2 className="w-4 h-4 animate-spin" />
                                  ) : (
                                    <Sparkles className="w-4 h-4" />
                                  )}
                                </Button>

                                {/* Gestisci domande - sempre visibile */}
                                <Button
                                  variant="ghost"
                                  size="icon"
                                  onClick={() => { setViewingQuizId(quiz.id); setQuestionsDialogOpen(true); }}
                                  title="Gestisci domande"
                                >
                                  <Brain className="w-4 h-4" />
                                </Button>
                                
                                {/* Invia notifica - visibile per draft e active se non già inviata */}
                                {(quiz.status === 'draft' || quiz.status === 'active') && !quiz.notification_sent && (
                                  <Button
                                    variant="ghost"
                                    size="icon"
                                    onClick={() => handleSendNotification(quiz)}
                                    title="Invia email e notifiche"
                                    className="text-primary"
                                  >
                                    <Send className="w-4 h-4" />
                                  </Button>
                                )}

                                {/* Attiva quiz - solo per draft */}
                                {quiz.status === 'draft' && (
                                  <Button
                                    variant="ghost"
                                    size="icon"
                                    onClick={() => handleStatusChange(quiz, 'active')}
                                    title="Attiva quiz"
                                    className="text-accent"
                                  >
                                    <Play className="w-4 h-4" />
                                  </Button>
                                )}
                                
                                {/* Quiz attivo - completa */}
                                {quiz.status === 'active' && (
                                  <Button
                                    variant="ghost"
                                    size="icon"
                                    onClick={() => handleStatusChange(quiz, 'completed')}
                                    title="Completa quiz"
                                  >
                                    <CheckCircle className="w-4 h-4" />
                                  </Button>
                                )}
                                
                                {/* Quiz completato - riporta in bozza */}
                                {quiz.status === 'completed' && (
                                  <Button
                                    variant="ghost"
                                    size="icon"
                                    onClick={() => handleStatusChange(quiz, 'draft')}
                                    title="Riporta in bozza"
                                  >
                                    <Edit className="w-4 h-4 text-muted-foreground" />
                                  </Button>
                                )}
                                
                                {/* Modifica ed elimina */}
                                <Button
                                  variant="ghost"
                                  size="icon"
                                  onClick={() => openEditDialog(quiz)}
                                  title="Modifica"
                                >
                                  <Edit className="w-4 h-4" />
                                </Button>
                                <Button
                                  variant="ghost"
                                  size="icon"
                                  onClick={() => setDeleteId(quiz.id)}
                                  title="Elimina"
                                >
                                  <Trash2 className="w-4 h-4 text-destructive" />
                                </Button>
                              </div>
                            </TableCell>
                          </TableRow>
                        ))
                      )}
                    </TableBody>
                  </Table>
                </Card>

                {/* Sezione Quiz Pianificati (AI) */}
                {plannedQuizzes.length > 0 && (
                  <Card className="mt-4 border-primary/20">
                    <CardHeader className="pb-2">
                      <CardTitle className="text-base flex items-center gap-2">
                        <Bot className="w-4 h-4 text-primary" />
                        Quiz Pianificati / Automatici ({plannedQuizzes.length})
                      </CardTitle>
                    </CardHeader>
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead>Quiz</TableHead>
                          <TableHead>Periodo</TableHead>
                          <TableHead>Stato</TableHead>
                          <TableHead>Partecipanti</TableHead>
                          <TableHead className="text-right">Azioni</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {plannedQuizzes.map(quiz => (
                          <TableRow key={quiz.id}>
                            <TableCell>
                              <div>
                                <p className="font-medium">{quiz.title}</p>
                                <p className="text-xs text-muted-foreground">
                                  Sett. {quiz.week_number} - {MONTHS[quiz.month_number - 1]} {quiz.year}
                                  <Badge variant="outline" className="ml-2 text-xs">
                                    <Sparkles className="w-3 h-3 mr-1" />
                                    Automatico
                                  </Badge>
                                </p>
                              </div>
                            </TableCell>
                            <TableCell className="text-sm">
                              {format(new Date(quiz.starts_at), 'dd/MM HH:mm', { locale: it })} -<br />
                              {format(new Date(quiz.ends_at), 'dd/MM HH:mm', { locale: it })}
                            </TableCell>
                            <TableCell>
                              {getStatusBadge(quiz.status)}
                            </TableCell>
                            <TableCell>
                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => { setViewingQuizId(quiz.id); setShowAttempts(true); }}
                              >
                                <Users className="w-4 h-4 mr-1" />
                                Vedi
                              </Button>
                            </TableCell>
                            <TableCell className="text-right">
                              <div className="flex items-center justify-end gap-1">
                                {/* Solo visualizza domande per quiz pianificati */}
                                <Button
                                  variant="ghost"
                                  size="icon"
                                  onClick={() => { setViewingQuizId(quiz.id); setQuestionsDialogOpen(true); }}
                                  title="Visualizza domande"
                                >
                                  <Eye className="w-4 h-4" />
                                </Button>
                                <Button
                                  variant="ghost"
                                  size="icon"
                                  onClick={() => setDeleteId(quiz.id)}
                                  title="Elimina"
                                >
                                  <Trash2 className="w-4 h-4 text-destructive" />
                                </Button>
                              </div>
                            </TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  </Card>
                )}
              </>
            );
          })()}
        </TabsContent>

        {/* Automation Tab */}
        <TabsContent value="automation" className="space-y-4">
          {/* Theme-specific automation card */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Bot className="w-5 h-5" />
                Automazione Quiz Mensile
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-6">
              {/* Theme & Month Selection */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div>
                  <Label>Tema del mese *</Label>
                  <Select
                    value={automationConfig.theme_id || "_none"}
                    onValueChange={v => handleThemeChange(v === "_none" ? "" : v)}
                  >
                    <SelectTrigger><SelectValue placeholder="Seleziona tema..." /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="_none">Seleziona tema...</SelectItem>
                      {themes?.filter(t => t.is_active).map(t => (
                        <SelectItem key={t.id} value={t.id}>
                          {MONTHS[t.month_number - 1]} {t.year} - {t.title}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <Label>Mese</Label>
                  <Select
                    value={automationConfig.month_number.toString()}
                    onValueChange={v => setAutomationConfig({ ...automationConfig, month_number: parseInt(v) })}
                  >
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      {MONTHS.map((m, i) => (
                        <SelectItem key={i} value={(i + 1).toString()}>{m}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <Label>Anno</Label>
                  <Input
                    type="number"
                    value={automationConfig.year}
                    onChange={e => setAutomationConfig({ ...automationConfig, year: parseInt(e.target.value) })}
                  />
                </div>
              </div>

              {/* Configuration */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div>
                  <Label className="flex items-center gap-2">
                    <Calendar className="w-4 h-4" />
                    Giorno avvio quiz
                  </Label>
                  <Select
                    value={automationConfig.quiz_day_of_week.toString()}
                    onValueChange={v => setAutomationConfig({ ...automationConfig, quiz_day_of_week: parseInt(v) })}
                  >
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      {DAYS_OF_WEEK.map(d => (
                        <SelectItem key={d.value} value={d.value.toString()}>{d.label}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <Label className="flex items-center gap-2">
                    <Clock className="w-4 h-4" />
                    Durata quiz (giorni)
                  </Label>
                  <Select
                    value={automationConfig.quiz_duration_days.toString()}
                    onValueChange={v => setAutomationConfig({ ...automationConfig, quiz_duration_days: parseInt(v) })}
                  >
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      {[1, 2, 3, 4, 5, 6, 7].map(d => (
                        <SelectItem key={d} value={d.toString()}>{d} {d === 1 ? 'giorno' : 'giorni'}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <Label className="flex items-center gap-2">
                    <Settings className="w-4 h-4" />
                    Tempo limite (minuti)
                  </Label>
                  <Input
                    type="number"
                    value={automationConfig.quiz_time_limit_minutes}
                    onChange={e => setAutomationConfig({ ...automationConfig, quiz_time_limit_minutes: parseInt(e.target.value) })}
                    min={5}
                    max={30}
                  />
                </div>
              </div>

              {/* Preview Calendar */}
              {automationConfig.theme_id && (
                <Card className="bg-muted/50">
                  <CardHeader className="pb-2">
                    <CardTitle className="text-sm flex items-center gap-2">
                      <Calendar className="w-4 h-4" />
                      Anteprima Calendario - {MONTHS[automationConfig.month_number - 1]} {automationConfig.year}
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-2">
                      {getPreviewDates().map((date, idx) => {
                        const existingSchedule = schedules?.find(s => s.week_number === date.weekNumber);
                        return (
                          <div key={idx} className="flex items-center justify-between p-2 bg-background rounded border">
                            <div className="flex items-center gap-3">
                              <span className="font-bold text-muted-foreground">Sett. {date.weekNumber}</span>
                              <span className="text-sm">
                                {format(date.start, 'EEE dd/MM', { locale: it })} → {format(date.end, 'EEE dd/MM HH:mm', { locale: it })}
                              </span>
                            </div>
                            {existingSchedule ? (
                              <div className="flex items-center gap-2">
                                {getStatusBadge(existingSchedule.status)}
                                {existingSchedule.status === 'pending' && (
                                  <Button
                                    variant="ghost"
                                    size="sm"
                                    onClick={() => handleCancelSchedule(existingSchedule.id)}
                                  >
                                    <Trash2 className="w-4 h-4 text-destructive" />
                                  </Button>
                                )}
                              </div>
                            ) : (
                              <Badge variant="outline">Da pianificare</Badge>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  </CardContent>
                </Card>
              )}

              {/* Action Buttons */}
              <div className="flex gap-3">
                <Button
                  variant="outline"
                  onClick={handleSaveThemeSettings}
                  disabled={!automationConfig.theme_id}
                >
                  Salva Configurazione
                </Button>
                <Button
                  onClick={handlePlanMonth}
                  disabled={!automationConfig.theme_id || isPlanningMonth}
                  className="flex-1"
                >
                  {isPlanningMonth ? (
                    <Loader2 className="w-4 h-4 animate-spin mr-2" />
                  ) : (
                    <Rocket className="w-4 h-4 mr-2" />
                  )}
                  Pianifica Mese
                </Button>
              </div>

              {/* Info Box */}
              <div className="bg-primary/5 border border-primary/20 rounded-lg p-4 text-sm">
                <h4 className="font-medium mb-2">🤖 Come funziona l'automazione:</h4>
                <ol className="list-decimal list-inside space-y-1 text-muted-foreground">
                  <li>Ogni <strong>{DAYS_OF_WEEK.find(d => d.value === automationConfig.quiz_day_of_week)?.label}</strong> alle 07:00 l'AI genera 10 domande usando il prompt</li>
                  <li>Il quiz viene attivato automaticamente e inviata la notifica</li>
                  <li>24h prima della scadenza, reminder automatico a chi non ha completato</li>
                  <li>Alla scadenza, il quiz si chiude e viene inviata la classifica</li>
                </ol>
              </div>
            </CardContent>
          </Card>

          {/* Panoramica Quiz Pianificati - All schedules */}
          {allSchedules && allSchedules.length > 0 && (
            <Card className="border-primary/30">
              <CardHeader className="pb-2">
                <div className="flex items-center justify-between">
                  <CardTitle className="text-base flex items-center gap-2">
                    <Calendar className="w-5 h-5 text-primary" />
                    Panoramica Quiz Pianificati ({allSchedules.length} totali)
                  </CardTitle>
                  <Button
                    variant="destructive"
                    size="sm"
                    onClick={async () => {
                      // Delete all schedules and their quizzes
                      try {
                        const quizIds = allSchedules
                          .filter(s => s.quiz_id)
                          .map(s => s.quiz_id);

                        if (quizIds.length > 0) {
                          await (supabase as any)
                            .from('egoless_quizzes')
                            .delete()
                            .in('id', quizIds);
                        }

                        await (supabase as any)
                          .from('egoless_quiz_schedule')
                          .delete()
                          .in('id', allSchedules.map(s => s.id));

                        toast({ 
                          title: "Pianificazione eliminata", 
                          description: `Eliminati ${allSchedules.length} quiz` 
                        });

                        refetchAllSchedules();
                        queryClient.invalidateQueries({ queryKey: ['quizzes'] });
                      } catch (error: any) {
                        toast({ title: "Errore", description: error.message, variant: "destructive" });
                      }
                    }}
                  >
                    <Trash2 className="w-4 h-4 mr-2" />
                    Elimina tutta la pianificazione
                  </Button>
                </div>
              </CardHeader>
              <CardContent>
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Tema</TableHead>
                      <TableHead>Settimana</TableHead>
                      <TableHead>Periodo</TableHead>
                      <TableHead>Stato</TableHead>
                      <TableHead>Quiz</TableHead>
                      <TableHead>Azioni</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {allSchedules.map(schedule => {
                      const now = new Date();
                      const startDate = new Date(schedule.scheduled_start);
                      const endDate = new Date(schedule.scheduled_end);
                      const isUpcoming = startDate > now;
                      const isActive = startDate <= now && endDate > now;
                      const isExpired = endDate <= now;
                      
                      return (
                        <TableRow key={schedule.id}>
                          <TableCell className="font-medium">
                            {(schedule.theme as any)?.title || '-'}
                          </TableCell>
                          <TableCell>Sett. {schedule.week_number}</TableCell>
                          <TableCell className="text-sm">
                            {format(new Date(schedule.scheduled_start), 'dd/MM HH:mm', { locale: it })} →<br />
                            {format(new Date(schedule.scheduled_end), 'dd/MM HH:mm', { locale: it })}
                          </TableCell>
                          <TableCell>
                            {(() => {
                              if (schedule.status === 'completed' || isExpired) {
                                return <Badge variant="secondary" className="text-xs">Completato</Badge>;
                              }
                              if (schedule.status === 'active' || isActive) {
                                return <Badge className="text-xs bg-accent text-accent-foreground">Attivo</Badge>;
                              }
                              if (isUpcoming) {
                                const daysUntil = Math.ceil((startDate.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));
                                return (
                                  <Badge variant="outline" className="text-xs border-primary/50 text-primary">
                                    <Clock className="w-3 h-3 mr-1" />
                                    {daysUntil === 0 ? 'Oggi' : daysUntil === 1 ? 'Domani' : `Tra ${daysUntil}gg`}
                                  </Badge>
                                );
                              }
                              return <Badge variant="outline" className="text-xs">In attesa</Badge>;
                            })()}
                          </TableCell>
                          <TableCell>
                            {schedule.quiz_id ? (
                              <Badge variant="default" className="text-xs">
                                <CheckCircle className="w-3 h-3 mr-1" />
                                Pronto
                              </Badge>
                            ) : (
                              <Badge variant="outline" className="text-xs">Da generare</Badge>
                            )}
                          </TableCell>
                          <TableCell>
                            <div className="flex gap-1">
                              {schedule.quiz_id && (
                                <Button
                                  variant="ghost"
                                  size="sm"
                                  onClick={() => {
                                    setViewingQuizId(schedule.quiz_id);
                                    setQuestionsDialogOpen(true);
                                  }}
                                >
                                  <Eye className="w-3 h-3 mr-1" />
                                  Revisiona
                                </Button>
                              )}
                              <Button
                                variant="ghost"
                                size="icon"
                                onClick={() => handleDeleteSingleSchedule(schedule)}
                              >
                                <Trash2 className="w-3 h-3 text-destructive" />
                              </Button>
                            </div>
                          </TableCell>
                        </TableRow>
                      );
                    })}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>
          )}
        </TabsContent>

        {/* Prizes Tab */}
        <TabsContent value="prizes" className="space-y-4">
          <MonthlyPrizesEditor />
        </TabsContent>

        {/* AI Settings Tab */}
        <TabsContent value="ai-settings" className="space-y-4">
          <Card className="border-primary/30">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Sparkles className="w-5 h-5 text-primary" />
                Prompt AI di Contesto
              </CardTitle>
              <p className="text-sm text-muted-foreground">
                Questo prompt viene usato dall'AI per contestualizzare tutte le domande generate.
                È indipendente dal tema mensile selezionato.
              </p>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="bg-muted/50 p-4 rounded-lg border">
                <h4 className="text-sm font-medium mb-2 flex items-center gap-2">
                  <Info className="w-4 h-4 text-primary" />
                  Come funziona
                </h4>
                <ul className="text-sm text-muted-foreground space-y-1 list-disc list-inside">
                  <li>Questo prompt viene incluso in ogni generazione AI di domande quiz</li>
                  <li>Definisce il contesto, lo stile e la difficoltà delle domande</li>
                  <li>È condiviso tra tutti i temi mensili</li>
                </ul>
              </div>
              
              <div>
                <Label className="text-base font-medium">Prompt di contesto</Label>
                <Textarea
                  ref={promptTextareaRef}
                  value={aiContextPrompt}
                  onChange={e => setAiContextPrompt(e.target.value)}
                  onPaste={e => {
                    const target = e.currentTarget;
                    setTimeout(() => {
                      setAiContextPrompt(target.value);
                    }, 10);
                  }}
                  placeholder={`Sei un esperto formatore commerciale per Clinic Manager di cliniche dentali.

CONTESTO PROGRAMMA EGOLESS:
- Focus su tecniche di vendita etica
- Esempi pratici di situazioni in clinica
- Dialoghi paziente-CM realistici

STILE DOMANDE:
- Situazioni reali (70% pratica, 30% teoria)
- Mix difficoltà: 3 facili, 4 medie, 3 difficili`}
                  rows={14}
                  className="font-mono text-sm mt-2"
                />
              </div>
              
              <div className="flex justify-end">
                <Button
                  onClick={handleSaveAiPrompt}
                  disabled={isSavingPrompt || !program?.id}
                  size="lg"
                >
                  {isSavingPrompt ? (
                    <Loader2 className="w-4 h-4 animate-spin mr-2" />
                  ) : (
                    <CheckCircle className="w-4 h-4 mr-2" />
                  )}
                  Salva Prompt AI
                </Button>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Statistics Tab */}
        <TabsContent value="stats" className="space-y-4">
          <QuizStatsTab />
        </TabsContent>
      </Tabs>

      {/* Questions Dialog */}
      <Dialog open={questionsDialogOpen} onOpenChange={setQuestionsDialogOpen}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Brain className="w-5 h-5" />
              Gestione Domande
            </DialogTitle>
          </DialogHeader>

          <div className="space-y-4">
            {/* AI Generation */}
            <Card className="bg-gradient-to-r from-primary/5 to-secondary/5">
              <CardContent className="pt-4">
                <div className="flex items-center justify-between">
                  <div>
                    <h4 className="font-medium flex items-center gap-2">
                      <Sparkles className="w-4 h-4 text-primary" />
                      Genera con AI
                    </h4>
                    <p className="text-sm text-muted-foreground">
                      10 domande basate sul tema del quiz
                    </p>
                  </div>
                  <Button onClick={handleGenerateAI} disabled={isGenerating}>
                    {isGenerating ? (
                      <Loader2 className="w-4 h-4 animate-spin mr-2" />
                    ) : (
                      <Sparkles className="w-4 h-4 mr-2" />
                    )}
                    Genera
                  </Button>
                </div>
              </CardContent>
            </Card>

            {/* Existing Questions */}
            {questions && questions.length > 0 && (
              <div className="space-y-2">
                <h4 className="font-medium">Domande esistenti ({questions.length})</h4>
                {questions.map((q, idx) => (
                  <Card key={q.id}>
                    <CardContent className="pt-3 pb-3">
                      <div className="flex items-start justify-between">
                        <div className="flex-1">
                          <p className="text-sm font-medium">
                            {idx + 1}. {q.question_text}
                          </p>
                          <div className="mt-1 flex flex-wrap gap-1">
                            {q.answers.map(a => (
                              <Badge
                                key={a.id}
                                variant={a.is_correct ? "default" : "outline"}
                                className="text-xs"
                              >
                                {a.answer_text}
                              </Badge>
                            ))}
                          </div>
                        </div>
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => deleteQuestion.mutateAsync({ 
                            questionId: q.id, 
                            quizId: viewingQuizId! 
                          })}
                        >
                          <Trash2 className="w-4 h-4 text-destructive" />
                        </Button>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            )}

            {/* Manual Question Form */}
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-base">Aggiungi domanda manuale</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                <div>
                  <Label>Domanda</Label>
                  <Textarea
                    value={newQuestion.text}
                    onChange={e => setNewQuestion({ ...newQuestion, text: e.target.value })}
                    placeholder="Inserisci la domanda..."
                  />
                </div>
                <div className="space-y-2">
                  <Label>Risposte (seleziona quella corretta)</Label>
                  {newQuestion.answers.map((answer, idx) => (
                    <div key={idx} className="flex items-center gap-2">
                      <Switch
                        checked={answer.isCorrect}
                        onCheckedChange={checked => {
                          const newAnswers = newQuestion.answers.map((a, i) => ({
                            ...a,
                            isCorrect: i === idx ? checked : false
                          }));
                          setNewQuestion({ ...newQuestion, answers: newAnswers });
                        }}
                      />
                      <Input
                        value={answer.text}
                        onChange={e => {
                          const newAnswers = [...newQuestion.answers];
                          newAnswers[idx].text = e.target.value;
                          setNewQuestion({ ...newQuestion, answers: newAnswers });
                        }}
                        placeholder={`Risposta ${idx + 1}`}
                        className="flex-1"
                      />
                    </div>
                  ))}
                </div>
                <Button onClick={handleAddManualQuestion} className="w-full">
                  <Plus className="w-4 h-4 mr-2" />
                  Aggiungi Domanda
                </Button>
              </CardContent>
            </Card>
          </div>
        </DialogContent>
      </Dialog>

      {/* Attempts Dialog */}
      <Dialog open={showAttempts} onOpenChange={setShowAttempts}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>Partecipanti e Risultati</DialogTitle>
          </DialogHeader>
          <div className="max-h-96 overflow-y-auto">
            {attempts?.length === 0 ? (
              <p className="text-center text-muted-foreground py-8">
                Nessun partecipante
              </p>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Utente</TableHead>
                    <TableHead className="text-right">Punteggio</TableHead>
                    <TableHead className="text-right">Tempo</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {attempts?.map((attempt: any, idx) => (
                    <TableRow key={attempt.id}>
                      <TableCell>
                        <div className="flex items-center gap-2">
                          <span className="font-bold text-muted-foreground">
                            {idx === 0 ? '🥇' : idx === 1 ? '🥈' : idx === 2 ? '🥉' : `#${idx + 1}`}
                          </span>
                          <span>
                            {attempt.profiles?.first_name} {attempt.profiles?.last_name}
                          </span>
                        </div>
                      </TableCell>
                      <TableCell className="text-right font-semibold">
                        {attempt.score} / {attempt.max_score}
                      </TableCell>
                      <TableCell className="text-right text-muted-foreground">
                        {attempt.time_taken_seconds 
                          ? `${Math.floor(attempt.time_taken_seconds / 60)}:${(attempt.time_taken_seconds % 60).toString().padStart(2, '0')}`
                          : '-'
                        }
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}
          </div>
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation */}
      <AlertDialog open={!!deleteId} onOpenChange={() => setDeleteId(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Eliminare questo quiz?</AlertDialogTitle>
            <AlertDialogDescription>
              Questa azione è irreversibile. Tutte le domande e i tentativi verranno eliminati.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Annulla</AlertDialogCancel>
            <AlertDialogAction
              onClick={async () => {
                if (deleteId) {
                  await deleteQuiz.mutateAsync(deleteId);
                  toast({ title: "Quiz eliminato" });
                  setDeleteId(null);
                }
              }}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              Elimina
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
};

export default EgolessQuizTab;
