import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { Star, CheckCircle2, Loader2, ArrowLeft } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Textarea } from '@/components/ui/textarea';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { Label } from '@/components/ui/label';
import { Progress } from '@/components/ui/progress';
import { useAuth } from '@/contexts/AuthContext';
import { useSurveys, SurveyQuestion } from '@/hooks/useSurveys';
import { supabase } from '@/integrations/supabase/client';
import { toast } from '@/hooks/use-toast';

interface Answer {
  question_id: string;
  rating_value?: number;
  text_value?: string;
  choice_value?: string;
}

const CATEGORY_LABELS: Record<string, string> = {
  generale: '📊 Generale',
  home: '🏠 Home',
  migrazione: '🔄 Migrazione',
  formazione: '📚 Formazione',
  guida: '📖 Guida',
  supporto: '🆘 Supporto',
  messaggi: '💬 Messaggi',
  ricerca: '🔍 Ricerca AI',
  notifiche: '🔔 Notifiche',
  utilizzo: '📈 Utilizzo',
  suggerimenti: '💡 Suggerimenti',
};

const Survey = () => {
  const { surveyId } = useParams<{ surveyId: string }>();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { useSurveyQuestions, useUserHasResponded, submitSurveyResponse } = useSurveys();
  
  const [survey, setSurvey] = useState<{ title: string; description: string | null } | null>(null);
  const [isLoadingSurvey, setIsLoadingSurvey] = useState(true);
  const [answers, setAnswers] = useState<Record<string, Answer>>({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSubmitted, setIsSubmitted] = useState(false);
  const [currentStep, setCurrentStep] = useState(0);
  
  const { data: questions = [], isLoading: isLoadingQuestions } = useSurveyQuestions(surveyId || null);
  const { data: hasResponded, isLoading: isCheckingResponse } = useUserHasResponded(surveyId || null, user?.id || null);

  // Load survey details
  useEffect(() => {
    const loadSurvey = async () => {
      if (!surveyId) return;
      
      const { data, error } = await supabase
        .from('surveys')
        .select('title, description')
        .eq('id', surveyId)
        .eq('is_active', true)
        .maybeSingle();
      
      if (error) {
        console.error('Error loading survey:', error);
        toast({ title: 'Errore', description: 'Sondaggio non trovato', variant: 'destructive' });
        return;
      }
      
      setSurvey(data);
      setIsLoadingSurvey(false);
    };
    
    loadSurvey();
  }, [surveyId]);

  // Group questions by category
  const groupedQuestions = questions.reduce((acc, q) => {
    const cat = q.category || 'generale';
    if (!acc[cat]) acc[cat] = [];
    acc[cat].push(q);
    return acc;
  }, {} as Record<string, SurveyQuestion[]>);

  const categories = Object.keys(groupedQuestions);
  const currentCategory = categories[currentStep];
  const currentQuestions = groupedQuestions[currentCategory] || [];
  const totalSteps = categories.length;
  const progress = ((currentStep + 1) / totalSteps) * 100;

  const handleRatingChange = (questionId: string, value: number) => {
    setAnswers(prev => ({
      ...prev,
      [questionId]: { question_id: questionId, rating_value: value },
    }));
  };

  const handleTextChange = (questionId: string, value: string) => {
    setAnswers(prev => ({
      ...prev,
      [questionId]: { question_id: questionId, text_value: value },
    }));
  };

  const handleChoiceChange = (questionId: string, value: string) => {
    setAnswers(prev => ({
      ...prev,
      [questionId]: { question_id: questionId, choice_value: value },
    }));
  };

  const validateCurrentStep = () => {
    for (const q of currentQuestions) {
      if (q.is_required) {
        const answer = answers[q.id];
        if (!answer) return false;
        if (q.question_type === 'rating' && !answer.rating_value) return false;
        if (q.question_type === 'text' && !answer.text_value?.trim()) return false;
        if (q.question_type === 'multiple_choice' && !answer.choice_value) return false;
      }
    }
    return true;
  };

  const handleNext = () => {
    if (!validateCurrentStep()) {
      toast({
        title: 'Completa le domande',
        description: 'Rispondi a tutte le domande obbligatorie prima di continuare.',
        variant: 'destructive',
      });
      return;
    }
    
    if (currentStep < totalSteps - 1) {
      setCurrentStep(prev => prev + 1);
    } else {
      handleSubmit();
    }
  };

  const handleBack = () => {
    if (currentStep > 0) {
      setCurrentStep(prev => prev - 1);
    }
  };

  const handleSubmit = async () => {
    if (!user?.id || !surveyId) {
      toast({ title: 'Errore', description: 'Devi essere autenticato per inviare il sondaggio.', variant: 'destructive' });
      return;
    }
    
    setIsSubmitting(true);
    
    try {
      await submitSurveyResponse.mutateAsync({
        surveyId,
        userId: user.id,
        answers: Object.values(answers),
      });
      setIsSubmitted(true);
    } catch (error) {
      console.error('Error submitting survey:', error);
    } finally {
      setIsSubmitting(false);
    }
  };

  const isLoading = isLoadingSurvey || isLoadingQuestions || isCheckingResponse;

  if (isLoading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center p-4">
        <Card className="w-full max-w-md">
          <CardContent className="pt-6 text-center">
            <Loader2 className="w-8 h-8 animate-spin mx-auto mb-4 text-primary" />
            <p className="text-muted-foreground">Caricamento sondaggio...</p>
          </CardContent>
        </Card>
      </div>
    );
  }

  if (!survey) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center p-4">
        <Card className="w-full max-w-md">
          <CardContent className="pt-6 text-center">
            <p className="text-xl font-semibold mb-2">Sondaggio non trovato</p>
            <p className="text-muted-foreground mb-4">Il sondaggio potrebbe essere scaduto o non più attivo.</p>
            <Button onClick={() => navigate('/')}>
              <ArrowLeft className="w-4 h-4 mr-2" />
              Torna alla Home
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  if (hasResponded) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center p-4">
        <Card className="w-full max-w-md">
          <CardContent className="pt-6 text-center">
            <CheckCircle2 className="w-16 h-16 text-green-500 mx-auto mb-4" />
            <p className="text-xl font-semibold mb-2">Hai già risposto!</p>
            <p className="text-muted-foreground mb-4">Grazie per aver partecipato al sondaggio.</p>
            <Button onClick={() => navigate('/')}>
              <ArrowLeft className="w-4 h-4 mr-2" />
              Torna alla Home
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  if (isSubmitted) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center p-4">
        <Card className="w-full max-w-md">
          <CardContent className="pt-6 text-center">
            <div className="w-20 h-20 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-4">
              <CheckCircle2 className="w-12 h-12 text-green-500" />
            </div>
            <h2 className="text-2xl font-bold mb-2">Grazie! 🎉</h2>
            <p className="text-muted-foreground mb-6">
              Le tue risposte sono state registrate. Il tuo feedback ci aiuterà a migliorare l'app!
            </p>
            <Button onClick={() => navigate('/')} className="w-full">
              <ArrowLeft className="w-4 h-4 mr-2" />
              Torna alla Home
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background py-8 px-4">
      <div className="max-w-2xl mx-auto">
        {/* Header */}
        <Card className="mb-6">
          <CardHeader>
            <CardTitle className="text-2xl">{survey.title}</CardTitle>
            {survey.description && (
              <CardDescription className="text-base">{survey.description}</CardDescription>
            )}
          </CardHeader>
          <CardContent>
            <div className="space-y-2">
              <div className="flex justify-between text-sm text-muted-foreground">
                <span>Sezione {currentStep + 1} di {totalSteps}</span>
                <span>{Math.round(progress)}% completato</span>
              </div>
              <Progress value={progress} className="h-2" />
            </div>
          </CardContent>
        </Card>

        {/* Current Section */}
        <Card className="mb-6">
          <CardHeader>
            <CardTitle className="text-lg">
              {CATEGORY_LABELS[currentCategory] || currentCategory}
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-8">
            {currentQuestions.map((question) => (
              <div key={question.id} className="space-y-3">
                <Label className="text-base font-medium">
                  {question.question_text}
                  {question.is_required && <span className="text-destructive ml-1">*</span>}
                </Label>

                {question.question_type === 'rating' && (
                  <div className="flex gap-2">
                    {[1, 2, 3, 4, 5].map((value) => (
                      <button
                        key={value}
                        type="button"
                        onClick={() => handleRatingChange(question.id, value)}
                        className="p-1 transition-transform hover:scale-110"
                      >
                        <Star
                          className={`w-8 h-8 ${
                            (answers[question.id]?.rating_value || 0) >= value
                              ? 'fill-yellow-400 text-yellow-400'
                              : 'text-muted-foreground/40'
                          }`}
                        />
                      </button>
                    ))}
                  </div>
                )}

                {question.question_type === 'text' && (
                  <Textarea
                    placeholder="Scrivi qui la tua risposta..."
                    value={answers[question.id]?.text_value || ''}
                    onChange={(e) => handleTextChange(question.id, e.target.value)}
                    rows={4}
                  />
                )}

                {question.question_type === 'multiple_choice' && (
                  <RadioGroup
                    value={answers[question.id]?.choice_value || ''}
                    onValueChange={(value) => handleChoiceChange(question.id, value)}
                    className="space-y-2"
                  >
                    {(question.options as string[]).map((option) => (
                      <div key={option} className="flex items-center space-x-2">
                        <RadioGroupItem value={option} id={`${question.id}-${option}`} />
                        <Label htmlFor={`${question.id}-${option}`} className="cursor-pointer">
                          {option}
                        </Label>
                      </div>
                    ))}
                  </RadioGroup>
                )}
              </div>
            ))}
          </CardContent>
        </Card>

        {/* Navigation */}
        <div className="flex justify-between gap-4">
          <Button
            variant="outline"
            onClick={handleBack}
            disabled={currentStep === 0 || isSubmitting}
          >
            <ArrowLeft className="w-4 h-4 mr-2" />
            Indietro
          </Button>
          
          <Button onClick={handleNext} disabled={isSubmitting}>
            {isSubmitting ? (
              <>
                <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                Invio in corso...
              </>
            ) : currentStep === totalSteps - 1 ? (
              'Invia Risposte'
            ) : (
              'Avanti'
            )}
          </Button>
        </div>
      </div>
    </div>
  );
};

export default Survey;
