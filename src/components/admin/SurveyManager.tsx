import { useState, useMemo } from 'react';
import { 
  ClipboardList, 
  Send, 
  Eye, 
  BarChart3, 
  Plus, 
  Trash2, 
  Pencil, 
  Save, 
  X, 
  Star,
  Loader2,
  Mail,
  Bell,
  Clock,
  Users,
  CheckCircle2,
  AlertCircle
} from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Switch } from '@/components/ui/switch';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from '@/components/ui/alert-dialog';
import { Progress } from '@/components/ui/progress';
import { useSurveys, SurveyQuestion } from '@/hooks/useSurveys';
import { supabase } from '@/integrations/supabase/client';
import { toast } from '@/hooks/use-toast';
import { format } from 'date-fns';
import { it } from 'date-fns/locale';

const CATEGORY_OPTIONS = [
  { value: 'generale', label: '📊 Generale' },
  { value: 'home', label: '🏠 Home' },
  { value: 'migrazione', label: '🔄 Migrazione' },
  { value: 'formazione', label: '📚 Formazione' },
  { value: 'guida', label: '📖 Guida' },
  { value: 'supporto', label: '🆘 Supporto' },
  { value: 'messaggi', label: '💬 Messaggi' },
  { value: 'ricerca', label: '🔍 Ricerca AI' },
  { value: 'notifiche', label: '🔔 Notifiche' },
  { value: 'utilizzo', label: '📈 Utilizzo' },
  { value: 'suggerimenti', label: '💡 Suggerimenti' },
];

const QUESTION_TYPES = [
  { value: 'rating', label: '⭐ Valutazione (1-5)' },
  { value: 'text', label: '📝 Testo libero' },
  { value: 'multiple_choice', label: '☑️ Scelta multipla' },
];

const SurveyManager = () => {
  const { 
    surveys, 
    isLoadingSurveys, 
    useSurveyQuestions, 
    useSurveyResponses, 
    useSurveyAnswers, 
    useSurveySends,
    updateSurvey, 
    updateQuestion, 
    addQuestion, 
    deleteQuestion 
  } = useSurveys();

  const [selectedSurveyId, setSelectedSurveyId] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState('questions');
  const [editingQuestion, setEditingQuestion] = useState<SurveyQuestion | null>(null);
  const [isAddingQuestion, setIsAddingQuestion] = useState(false);
  const [isSending, setIsSending] = useState(false);
  const [sendProgress, setSendProgress] = useState({ email: 0, push: 0, total: 0 });

  // New question form state
  const [newQuestion, setNewQuestion] = useState({
    question_text: '',
    question_type: 'rating' as 'rating' | 'text' | 'multiple_choice',
    category: 'generale',
    is_required: true,
    options: [] as string[],
    optionsText: '',
  });

  const activeSurvey = surveys.find(s => s.id === selectedSurveyId) || surveys[0];
  const surveyId = activeSurvey?.id || null;

  const { data: questions = [], isLoading: isLoadingQuestions } = useSurveyQuestions(surveyId);
  const { data: responses = [] } = useSurveyResponses(surveyId);
  const { data: allAnswers = [] } = useSurveyAnswers(surveyId);
  const { data: sends = [] } = useSurveySends(surveyId);

  // Calculate statistics
  const stats = useMemo(() => {
    if (questions.length === 0 || allAnswers.length === 0) {
      return { questionStats: {}, responseCount: responses.length };
    }

    const questionStats: Record<string, { avg: number; distribution: Record<number, number>; textResponses: string[]; choiceDistribution: Record<string, number> }> = {};

    questions.forEach(q => {
      const qAnswers = allAnswers.filter(a => a.question_id === q.id);
      
      if (q.question_type === 'rating') {
        const ratings = qAnswers.filter(a => a.rating_value).map(a => a.rating_value!);
        const avg = ratings.length > 0 ? ratings.reduce((a, b) => a + b, 0) / ratings.length : 0;
        const distribution: Record<number, number> = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 };
        ratings.forEach(r => distribution[r]++);
        questionStats[q.id] = { avg, distribution, textResponses: [], choiceDistribution: {} };
      } else if (q.question_type === 'text') {
        const texts = qAnswers.filter(a => a.text_value).map(a => a.text_value!);
        questionStats[q.id] = { avg: 0, distribution: {}, textResponses: texts, choiceDistribution: {} };
      } else if (q.question_type === 'multiple_choice') {
        const choiceDistribution: Record<string, number> = {};
        qAnswers.forEach(a => {
          if (a.choice_value) {
            choiceDistribution[a.choice_value] = (choiceDistribution[a.choice_value] || 0) + 1;
          }
        });
        questionStats[q.id] = { avg: 0, distribution: {}, textResponses: [], choiceDistribution };
      }
    });

    return { questionStats, responseCount: responses.length };
  }, [questions, allAnswers, responses]);

  const handleToggleSurveyActive = async () => {
    if (!activeSurvey) return;
    updateSurvey.mutate({ id: activeSurvey.id, is_active: !activeSurvey.is_active });
  };

  const handleSaveQuestion = async () => {
    if (!editingQuestion || !surveyId) return;
    
    updateQuestion.mutate({
      id: editingQuestion.id,
      surveyId,
      question_text: editingQuestion.question_text,
      question_type: editingQuestion.question_type,
      category: editingQuestion.category,
      is_required: editingQuestion.is_required,
      options: editingQuestion.options,
    });
    setEditingQuestion(null);
  };

  const handleAddQuestion = async () => {
    if (!surveyId || !newQuestion.question_text.trim()) return;

    const maxOrder = Math.max(0, ...questions.map(q => q.sort_order));
    
    const options = newQuestion.question_type === 'multiple_choice' 
      ? newQuestion.optionsText.split('\n').filter(o => o.trim())
      : [];

    addQuestion.mutate({
      survey_id: surveyId,
      question_text: newQuestion.question_text,
      question_type: newQuestion.question_type,
      category: newQuestion.category,
      is_required: newQuestion.is_required,
      options,
      sort_order: maxOrder + 1,
    });

    setNewQuestion({
      question_text: '',
      question_type: 'rating',
      category: 'generale',
      is_required: true,
      options: [],
      optionsText: '',
    });
    setIsAddingQuestion(false);
  };

  const handleDeleteQuestion = (questionId: string) => {
    if (!surveyId) return;
    deleteQuestion.mutate({ id: questionId, surveyId });
  };

  const handleSendSurvey = async () => {
    if (!surveyId) return;

    setIsSending(true);
    setSendProgress({ email: 0, push: 0, total: 0 });

    try {
      const { data, error } = await supabase.functions.invoke('send-survey', {
        body: { survey_id: surveyId },
      });

      if (error) throw error;

      toast({
        title: 'Sondaggio inviato!',
        description: `Email: ${data.email_sent}, Push: ${data.push_sent}`,
      });

      // Refresh sends
      window.location.reload();
    } catch (error: any) {
      console.error('Error sending survey:', error);
      toast({
        title: 'Errore',
        description: error.message || 'Impossibile inviare il sondaggio',
        variant: 'destructive',
      });
    } finally {
      setIsSending(false);
    }
  };

  const getSurveyUrl = () => {
    if (!surveyId) return '';
    return `${window.location.origin}/survey/${surveyId}`;
  };

  if (isLoadingSurveys) {
    return (
      <Card>
        <CardContent className="py-12 text-center">
          <Loader2 className="w-8 h-8 animate-spin mx-auto mb-4 text-primary" />
          <p className="text-muted-foreground">Caricamento sondaggi...</p>
        </CardContent>
      </Card>
    );
  }

  if (!activeSurvey) {
    return (
      <Card>
        <CardContent className="py-12 text-center">
          <ClipboardList className="w-12 h-12 mx-auto mb-4 text-muted-foreground/50" />
          <p className="text-muted-foreground">Nessun sondaggio configurato</p>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      {/* Survey Header */}
      <Card>
        <CardHeader className="flex flex-row items-start justify-between space-y-0">
          <div className="space-y-1">
            <CardTitle className="text-xl flex items-center gap-2">
              <ClipboardList className="w-5 h-5" />
              {activeSurvey.title}
            </CardTitle>
            <CardDescription>{activeSurvey.description}</CardDescription>
          </div>
          <div className="flex items-center gap-4">
            <div className="flex items-center gap-2">
              <Label htmlFor="survey-active" className="text-sm text-muted-foreground">
                Attivo
              </Label>
              <Switch
                id="survey-active"
                checked={activeSurvey.is_active}
                onCheckedChange={handleToggleSurveyActive}
              />
            </div>
            <Badge variant={activeSurvey.is_active ? 'default' : 'secondary'}>
              {activeSurvey.is_active ? 'Attivo' : 'Disattivo'}
            </Badge>
          </div>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <div className="bg-muted/50 rounded-lg p-4 text-center">
              <p className="text-3xl font-bold text-primary">{questions.length}</p>
              <p className="text-sm text-muted-foreground">Domande</p>
            </div>
            <div className="bg-muted/50 rounded-lg p-4 text-center">
              <p className="text-3xl font-bold text-green-600">{stats.responseCount}</p>
              <p className="text-sm text-muted-foreground">Risposte</p>
            </div>
            <div className="bg-muted/50 rounded-lg p-4 text-center">
              <p className="text-3xl font-bold text-blue-600">{sends.length}</p>
              <p className="text-sm text-muted-foreground">Invii</p>
            </div>
            <div className="flex items-center justify-center">
              <AlertDialog>
                <AlertDialogTrigger asChild>
                  <Button disabled={!activeSurvey.is_active || isSending}>
                    {isSending ? (
                      <>
                        <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                        Invio in corso...
                      </>
                    ) : (
                      <>
                        <Send className="w-4 h-4 mr-2" />
                        Invia Sondaggio
                      </>
                    )}
                  </Button>
                </AlertDialogTrigger>
                <AlertDialogContent>
                  <AlertDialogHeader>
                    <AlertDialogTitle>Conferma Invio Sondaggio</AlertDialogTitle>
                    <AlertDialogDescription className="space-y-2">
                      <p>Stai per inviare il sondaggio a tutti gli utenti registrati.</p>
                      <p>Verrà inviata:</p>
                      <ul className="list-disc list-inside space-y-1">
                        <li className="flex items-center gap-2">
                          <Mail className="w-4 h-4 text-blue-500" />
                          Un'email a tutti gli utenti
                        </li>
                        <li className="flex items-center gap-2">
                          <Bell className="w-4 h-4 text-purple-500" />
                          Una notifica push a chi le ha attivate
                        </li>
                      </ul>
                    </AlertDialogDescription>
                  </AlertDialogHeader>
                  <AlertDialogFooter>
                    <AlertDialogCancel>Annulla</AlertDialogCancel>
                    <AlertDialogAction onClick={handleSendSurvey}>
                      <Send className="w-4 h-4 mr-2" />
                      Conferma Invio
                    </AlertDialogAction>
                  </AlertDialogFooter>
                </AlertDialogContent>
              </AlertDialog>
            </div>
          </div>

          {/* Survey URL */}
          <div className="mt-4 p-3 bg-muted rounded-lg">
            <Label className="text-xs text-muted-foreground">Link diretto al sondaggio:</Label>
            <div className="flex gap-2 mt-1">
              <Input value={getSurveyUrl()} readOnly className="text-sm" />
              <Button
                size="sm"
                variant="outline"
                onClick={() => {
                  navigator.clipboard.writeText(getSurveyUrl());
                  toast({ title: 'Link copiato!' });
                }}
              >
                Copia
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Tabs */}
      <Tabs value={activeTab} onValueChange={setActiveTab}>
        <TabsList className="grid w-full grid-cols-3 max-w-md">
          <TabsTrigger value="questions" className="flex items-center gap-2">
            <Pencil className="w-4 h-4" />
            <span className="hidden sm:inline">Domande</span>
          </TabsTrigger>
          <TabsTrigger value="results" className="flex items-center gap-2">
            <BarChart3 className="w-4 h-4" />
            <span className="hidden sm:inline">Risultati</span>
          </TabsTrigger>
          <TabsTrigger value="history" className="flex items-center gap-2">
            <Clock className="w-4 h-4" />
            <span className="hidden sm:inline">Storico</span>
          </TabsTrigger>
        </TabsList>

        {/* Questions Tab */}
        <TabsContent value="questions" className="space-y-4">
          <div className="flex justify-between items-center">
            <h3 className="text-lg font-semibold">Domande del Sondaggio</h3>
            <Button onClick={() => setIsAddingQuestion(true)}>
              <Plus className="w-4 h-4 mr-2" />
              Aggiungi Domanda
            </Button>
          </div>

          {isLoadingQuestions ? (
            <Card>
              <CardContent className="py-8 text-center">
                <Loader2 className="w-6 h-6 animate-spin mx-auto" />
              </CardContent>
            </Card>
          ) : questions.length === 0 ? (
            <Card>
              <CardContent className="py-8 text-center text-muted-foreground">
                Nessuna domanda configurata
              </CardContent>
            </Card>
          ) : (
            <div className="space-y-3">
              {questions.map((q, index) => (
                <Card key={q.id}>
                  <CardContent className="py-4">
                    <div className="flex items-start justify-between gap-4">
                      <div className="flex-1">
                        <div className="flex items-center gap-2 mb-1">
                          <Badge variant="outline" className="text-xs">
                            {CATEGORY_OPTIONS.find(c => c.value === q.category)?.label || q.category}
                          </Badge>
                          <Badge variant="secondary" className="text-xs">
                            {QUESTION_TYPES.find(t => t.value === q.question_type)?.label}
                          </Badge>
                          {q.is_required && (
                            <Badge variant="destructive" className="text-xs">Obbligatoria</Badge>
                          )}
                        </div>
                        <p className="font-medium">{index + 1}. {q.question_text}</p>
                        {q.question_type === 'multiple_choice' && q.options.length > 0 && (
                          <div className="mt-2 text-sm text-muted-foreground">
                            Opzioni: {(q.options as string[]).join(', ')}
                          </div>
                        )}
                      </div>
                      <div className="flex gap-1">
                        <Button
                          size="icon"
                          variant="ghost"
                          onClick={() => setEditingQuestion(q)}
                        >
                          <Pencil className="w-4 h-4" />
                        </Button>
                        <AlertDialog>
                          <AlertDialogTrigger asChild>
                            <Button size="icon" variant="ghost" className="text-destructive">
                              <Trash2 className="w-4 h-4" />
                            </Button>
                          </AlertDialogTrigger>
                          <AlertDialogContent>
                            <AlertDialogHeader>
                              <AlertDialogTitle>Elimina Domanda</AlertDialogTitle>
                              <AlertDialogDescription>
                                Sei sicuro di voler eliminare questa domanda? L'azione non può essere annullata.
                              </AlertDialogDescription>
                            </AlertDialogHeader>
                            <AlertDialogFooter>
                              <AlertDialogCancel>Annulla</AlertDialogCancel>
                              <AlertDialogAction onClick={() => handleDeleteQuestion(q.id)}>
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
        </TabsContent>

        {/* Results Tab */}
        <TabsContent value="results" className="space-y-4">
          <div className="flex justify-between items-center">
            <h3 className="text-lg font-semibold">Risultati ({stats.responseCount} risposte)</h3>
          </div>

          {stats.responseCount === 0 ? (
            <Card>
              <CardContent className="py-12 text-center">
                <BarChart3 className="w-12 h-12 mx-auto mb-4 text-muted-foreground/50" />
                <p className="text-muted-foreground">Nessuna risposta ancora ricevuta</p>
              </CardContent>
            </Card>
          ) : (
            <div className="space-y-4">
              {questions.map((q, index) => {
                const qStats = stats.questionStats[q.id];
                if (!qStats) return null;

                return (
                  <Card key={q.id}>
                    <CardContent className="py-4">
                      <div className="mb-3">
                        <Badge variant="outline" className="text-xs mb-1">
                          {CATEGORY_OPTIONS.find(c => c.value === q.category)?.label}
                        </Badge>
                        <p className="font-medium">{index + 1}. {q.question_text}</p>
                      </div>

                      {q.question_type === 'rating' && (
                        <div className="space-y-3">
                          <div className="flex items-center gap-2">
                            <span className="text-2xl font-bold text-primary">
                              {qStats.avg.toFixed(1)}
                            </span>
                            <div className="flex">
                              {[1, 2, 3, 4, 5].map(v => (
                                <Star
                                  key={v}
                                  className={`w-5 h-5 ${v <= Math.round(qStats.avg) ? 'fill-yellow-400 text-yellow-400' : 'text-muted-foreground/30'}`}
                                />
                              ))}
                            </div>
                          </div>
                          <div className="grid grid-cols-5 gap-2 text-sm">
                            {[1, 2, 3, 4, 5].map(v => (
                              <div key={v} className="text-center">
                                <div className="text-muted-foreground">{v} ⭐</div>
                                <div className="font-medium">{qStats.distribution[v] || 0}</div>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}

                      {q.question_type === 'text' && (
                        <div className="space-y-2 max-h-48 overflow-y-auto">
                          {qStats.textResponses.length === 0 ? (
                            <p className="text-muted-foreground text-sm">Nessuna risposta</p>
                          ) : (
                            qStats.textResponses.map((text, i) => (
                              <div key={i} className="p-2 bg-muted rounded text-sm">
                                "{text}"
                              </div>
                            ))
                          )}
                        </div>
                      )}

                      {q.question_type === 'multiple_choice' && (
                        <div className="space-y-2">
                          {Object.entries(qStats.choiceDistribution).map(([choice, count]) => {
                            const total = Object.values(qStats.choiceDistribution).reduce((a, b) => a + b, 0);
                            const percent = total > 0 ? (count / total) * 100 : 0;
                            return (
                              <div key={choice} className="space-y-1">
                                <div className="flex justify-between text-sm">
                                  <span>{choice}</span>
                                  <span className="font-medium">{count} ({percent.toFixed(0)}%)</span>
                                </div>
                                <Progress value={percent} className="h-2" />
                              </div>
                            );
                          })}
                        </div>
                      )}
                    </CardContent>
                  </Card>
                );
              })}
            </div>
          )}
        </TabsContent>

        {/* History Tab */}
        <TabsContent value="history">
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Storico Invii</CardTitle>
            </CardHeader>
            <CardContent>
              {sends.length === 0 ? (
                <div className="py-8 text-center text-muted-foreground">
                  <Clock className="w-12 h-12 mx-auto mb-4 opacity-50" />
                  <p>Nessun invio effettuato</p>
                </div>
              ) : (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Data</TableHead>
                      <TableHead>Email inviate</TableHead>
                      <TableHead>Push inviate</TableHead>
                      <TableHead>Destinatari totali</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {sends.map(send => (
                      <TableRow key={send.id}>
                        <TableCell>
                          {format(new Date(send.sent_at), 'dd MMM yyyy HH:mm', { locale: it })}
                        </TableCell>
                        <TableCell>
                          <div className="flex items-center gap-1">
                            <Mail className="w-4 h-4 text-blue-500" />
                            {send.email_sent_count}
                          </div>
                        </TableCell>
                        <TableCell>
                          <div className="flex items-center gap-1">
                            <Bell className="w-4 h-4 text-purple-500" />
                            {send.push_sent_count}
                          </div>
                        </TableCell>
                        <TableCell>
                          <div className="flex items-center gap-1">
                            <Users className="w-4 h-4 text-muted-foreground" />
                            {send.total_recipients}
                          </div>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      {/* Edit Question Dialog */}
      <Dialog open={!!editingQuestion} onOpenChange={(open) => !open && setEditingQuestion(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Modifica Domanda</DialogTitle>
          </DialogHeader>
          {editingQuestion && (
            <div className="space-y-4">
              <div>
                <Label>Testo della domanda</Label>
                <Textarea
                  value={editingQuestion.question_text}
                  onChange={(e) => setEditingQuestion({ ...editingQuestion, question_text: e.target.value })}
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label>Categoria</Label>
                  <Select
                    value={editingQuestion.category || 'generale'}
                    onValueChange={(v) => setEditingQuestion({ ...editingQuestion, category: v })}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {CATEGORY_OPTIONS.map(c => (
                        <SelectItem key={c.value} value={c.value}>{c.label}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <Label>Tipo</Label>
                  <Select
                    value={editingQuestion.question_type}
                    onValueChange={(v: 'rating' | 'text' | 'multiple_choice') => setEditingQuestion({ ...editingQuestion, question_type: v })}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {QUESTION_TYPES.map(t => (
                        <SelectItem key={t.value} value={t.value}>{t.label}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <Switch
                  checked={editingQuestion.is_required}
                  onCheckedChange={(checked) => setEditingQuestion({ ...editingQuestion, is_required: checked })}
                />
                <Label>Risposta obbligatoria</Label>
              </div>
            </div>
          )}
          <DialogFooter>
            <Button variant="outline" onClick={() => setEditingQuestion(null)}>
              <X className="w-4 h-4 mr-2" />
              Annulla
            </Button>
            <Button onClick={handleSaveQuestion}>
              <Save className="w-4 h-4 mr-2" />
              Salva
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Add Question Dialog */}
      <Dialog open={isAddingQuestion} onOpenChange={setIsAddingQuestion}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Nuova Domanda</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <Label>Testo della domanda *</Label>
              <Textarea
                value={newQuestion.question_text}
                onChange={(e) => setNewQuestion({ ...newQuestion, question_text: e.target.value })}
                placeholder="Es: Quanto sei soddisfatto di questa funzionalità?"
              />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label>Categoria</Label>
                <Select
                  value={newQuestion.category}
                  onValueChange={(v) => setNewQuestion({ ...newQuestion, category: v })}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {CATEGORY_OPTIONS.map(c => (
                      <SelectItem key={c.value} value={c.value}>{c.label}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label>Tipo risposta</Label>
                <Select
                  value={newQuestion.question_type}
                  onValueChange={(v: 'rating' | 'text' | 'multiple_choice') => setNewQuestion({ ...newQuestion, question_type: v })}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {QUESTION_TYPES.map(t => (
                      <SelectItem key={t.value} value={t.value}>{t.label}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
            {newQuestion.question_type === 'multiple_choice' && (
              <div>
                <Label>Opzioni (una per riga)</Label>
                <Textarea
                  value={newQuestion.optionsText}
                  onChange={(e) => setNewQuestion({ ...newQuestion, optionsText: e.target.value })}
                  placeholder="Opzione 1&#10;Opzione 2&#10;Opzione 3"
                  rows={4}
                />
              </div>
            )}
            <div className="flex items-center gap-2">
              <Switch
                checked={newQuestion.is_required}
                onCheckedChange={(checked) => setNewQuestion({ ...newQuestion, is_required: checked })}
              />
              <Label>Risposta obbligatoria</Label>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsAddingQuestion(false)}>
              <X className="w-4 h-4 mr-2" />
              Annulla
            </Button>
            <Button onClick={handleAddQuestion} disabled={!newQuestion.question_text.trim()}>
              <Plus className="w-4 h-4 mr-2" />
              Aggiungi
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default SurveyManager;
