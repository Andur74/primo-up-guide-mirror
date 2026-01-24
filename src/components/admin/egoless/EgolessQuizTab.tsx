import { useState } from "react";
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
  useAllQuizzes,
  useCreateQuiz,
  useUpdateQuiz,
  useDeleteQuiz,
  useQuizQuestions,
  useAddQuizQuestion,
  useDeleteQuizQuestion,
  useQuizAttempts,
  Quiz
} from "@/hooks/useQuiz";
import { useMonthlyThemes } from "@/hooks/useEgolessProgram";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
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
  Send
} from "lucide-react";
import { format } from "date-fns";
import { it } from "date-fns/locale";

const MONTHS = [
  "Gennaio", "Febbraio", "Marzo", "Aprile", "Maggio", "Giugno",
  "Luglio", "Agosto", "Settembre", "Ottobre", "Novembre", "Dicembre"
];

const EgolessQuizTab = () => {
  const { toast } = useToast();
  const { data: quizzes, isLoading } = useAllQuizzes();
  const { data: themes } = useMonthlyThemes();
  const createQuiz = useCreateQuiz();
  const updateQuiz = useUpdateQuiz();
  const deleteQuiz = useDeleteQuiz();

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
      // Send push notification to all users
      const { error } = await supabase.functions.invoke('send-push-notification', {
        body: {
          event_type: 'quiz_available',
          title: '🧠 Nuovo Quiz Settimanale!',
          body: `"${quiz.title}" è disponibile. Hai tempo fino al ${format(new Date(quiz.ends_at), 'dd/MM HH:mm', { locale: it })}`,
          url: `/quiz/${quiz.id}`
        }
      });

      if (error) throw error;

      await updateQuiz.mutateAsync({ id: quiz.id, notification_sent: true });
      toast({ title: "Notifica inviata a tutti gli utenti" });
    } catch (error) {
      toast({ title: "Errore invio notifica", variant: "destructive" });
    }
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'active':
        return <Badge className="bg-accent text-accent-foreground">Attivo</Badge>;
      case 'completed':
        return <Badge variant="secondary">Completato</Badge>;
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

      {/* Quizzes Table */}
      <Card>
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
            {quizzes?.length === 0 ? (
              <TableRow>
                <TableCell colSpan={5} className="text-center text-muted-foreground">
                  Nessun quiz creato
                </TableCell>
              </TableRow>
            ) : (
              quizzes?.map(quiz => (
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
                    {quiz.is_ai_generated && (
                      <Badge variant="outline" className="ml-1">
                        <Sparkles className="w-3 h-3 mr-1" />
                        AI
                      </Badge>
                    )}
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
                      {quiz.status === 'draft' && (
                        <>
                          <Button
                            variant="ghost"
                            size="icon"
                            onClick={() => { setViewingQuizId(quiz.id); setQuestionsDialogOpen(true); }}
                            title="Gestisci domande"
                          >
                            <Brain className="w-4 h-4" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon"
                            onClick={() => handleStatusChange(quiz, 'active')}
                            title="Attiva quiz"
                          >
                            <Play className="w-4 h-4 text-accent" />
                          </Button>
                        </>
                      )}
                      {quiz.status === 'active' && (
                        <>
                          {!quiz.notification_sent && (
                            <Button
                              variant="ghost"
                              size="icon"
                              onClick={() => handleSendNotification(quiz)}
                              title="Invia notifica"
                            >
                              <Send className="w-4 h-4" />
                            </Button>
                          )}
                          <Button
                            variant="ghost"
                            size="icon"
                            onClick={() => handleStatusChange(quiz, 'completed')}
                            title="Completa quiz"
                          >
                            <CheckCircle className="w-4 h-4" />
                          </Button>
                        </>
                      )}
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => openEditDialog(quiz)}
                      >
                        <Edit className="w-4 h-4" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => setDeleteId(quiz.id)}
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
