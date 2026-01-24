import { useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { Progress } from "@/components/ui/progress";
import { Star, CheckCircle, ArrowLeft, ArrowRight, Clock, Users } from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";
import { 
  useHasSubmittedSurvey, 
  useSessionForSurvey, 
  useThemeForSession,
  useSubmitSurvey,
  SurveyFormData 
} from "@/hooks/useRoleplaySurvey";
import { format, isPast } from "date-fns";
import { it } from "date-fns/locale";

const MONTHS = ["", "Gennaio", "Febbraio", "Marzo", "Aprile", "Maggio", "Giugno", 
                "Luglio", "Agosto", "Settembre", "Ottobre", "Novembre", "Dicembre"];

interface RatingInputProps {
  value: number;
  onChange: (value: number) => void;
  label: string;
  description?: string;
}

const RatingInput = ({ value, onChange, label, description }: RatingInputProps) => (
  <div className="space-y-3">
    <div>
      <Label className="text-base font-medium">{label}</Label>
      {description && <p className="text-sm text-muted-foreground mt-1">{description}</p>}
    </div>
    <div className="flex gap-2">
      {[1, 2, 3, 4, 5].map((star) => (
        <button
          key={star}
          type="button"
          onClick={() => onChange(star)}
          className="focus:outline-none transition-transform hover:scale-110"
        >
          <Star
            className={`w-8 h-8 ${
              star <= value
                ? "fill-yellow-400 text-yellow-400"
                : "text-muted-foreground/30"
            }`}
          />
        </button>
      ))}
    </div>
    <div className="flex justify-between text-xs text-muted-foreground">
      <span>Per niente</span>
      <span>Molto</span>
    </div>
  </div>
);

const RoleplaySurvey = () => {
  const { sessionId } = useParams<{ sessionId: string }>();
  const navigate = useNavigate();
  const { user, profile } = useAuth();
  
  const { data: hasSubmitted, isLoading: checkingSubmission } = useHasSubmittedSurvey(sessionId || null);
  const { data: session, isLoading: loadingSession } = useSessionForSurvey(sessionId || null);
  const { data: theme } = useThemeForSession(session?.month_number || null, session?.year || null);
  const submitMutation = useSubmitSurvey();
  
  const [step, setStep] = useState(1);
  const [formData, setFormData] = useState<SurveyFormData>({
    theme_understanding: 0,
    practical_application: 0,
    main_difficulties: "",
    topic_to_deepen: "",
    roleplay_scenario: "",
    question_for_tutor: "",
    motivation_level: 0,
  });
  
  const totalSteps = 4;
  const progress = (step / totalSteps) * 100;
  
  const isLoading = checkingSubmission || loadingSession;
  
  // Check if deadline passed
  const deadlinePassed = session?.survey_deadline ? isPast(new Date(session.survey_deadline)) : false;
  
  const canProceedStep1 = formData.theme_understanding > 0 && formData.practical_application > 0;
  const canProceedStep2 = formData.topic_to_deepen.trim().length > 0;
  const canProceedStep3 = true; // Optional fields
  const canProceedStep4 = formData.motivation_level > 0;
  
  const handleSubmit = async () => {
    if (!sessionId) return;
    await submitMutation.mutateAsync({ sessionId, data: formData });
  };
  
  if (isLoading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center p-4">
        <Card className="w-full max-w-lg">
          <CardHeader>
            <Skeleton className="h-6 w-48" />
            <Skeleton className="h-4 w-64 mt-2" />
          </CardHeader>
          <CardContent>
            <Skeleton className="h-32 w-full" />
          </CardContent>
        </Card>
      </div>
    );
  }
  
  if (!session) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center p-4">
        <Card className="w-full max-w-lg text-center">
          <CardHeader>
            <CardTitle>Sessione non trovata</CardTitle>
            <CardDescription>
              La survey richiesta non esiste o non è più disponibile.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Button onClick={() => navigate("/")} variant="outline">
              Torna alla Home
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }
  
  if (hasSubmitted) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center p-4">
        <Card className="w-full max-w-lg text-center">
          <CardHeader>
            <div className="mx-auto w-16 h-16 rounded-full bg-green-100 flex items-center justify-center mb-4">
              <CheckCircle className="w-8 h-8 text-green-600" />
            </div>
            <CardTitle>Survey già completata!</CardTitle>
            <CardDescription>
              Hai già inviato la tua pre-survey per questo Role Play.
              Grazie per la partecipazione!
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Button onClick={() => navigate("/roleplay")} className="w-full">
              Vai ai Role Play
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }
  
  if (deadlinePassed) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center p-4">
        <Card className="w-full max-w-lg text-center">
          <CardHeader>
            <div className="mx-auto w-16 h-16 rounded-full bg-orange-100 flex items-center justify-center mb-4">
              <Clock className="w-8 h-8 text-orange-600" />
            </div>
            <CardTitle>Deadline scaduta</CardTitle>
            <CardDescription>
              Il termine per compilare questa survey è scaduto.
              Potrai partecipare al prossimo Role Play!
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Button onClick={() => navigate("/roleplay")} variant="outline" className="w-full">
              Vai ai Role Play
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }
  
  if (submitMutation.isSuccess) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center p-4">
        <Card className="w-full max-w-lg text-center">
          <CardHeader>
            <div className="mx-auto w-16 h-16 rounded-full bg-green-100 flex items-center justify-center mb-4">
              <CheckCircle className="w-8 h-8 text-green-600" />
            </div>
            <CardTitle>Grazie {profile?.first_name}!</CardTitle>
            <CardDescription>
              La tua pre-survey è stata inviata con successo.
              Il tutor userà le tue risposte per preparare un incontro più efficace.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="bg-muted/50 rounded-lg p-4 text-sm">
              <p className="font-medium">Prossimo passo</p>
              <p className="text-muted-foreground">
                Riceverai il link per partecipare al Role Play prima dell'incontro.
              </p>
            </div>
            <Button onClick={() => navigate("/roleplay")} className="w-full">
              Vai ai Role Play
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }
  
  const groupName = (session as any).egoless_groups?.name || "il tuo gruppo";
  const monthName = MONTHS[session.month_number] || "";
  
  return (
    <div className="min-h-screen bg-gradient-to-b from-background to-muted/30 py-8 px-4">
      <div className="max-w-lg mx-auto">
        {/* Header */}
        <div className="text-center mb-6">
          <div className="inline-flex items-center gap-2 bg-primary/10 text-primary px-3 py-1 rounded-full text-sm mb-3">
            <Users className="w-4 h-4" />
            {groupName}
          </div>
          <h1 className="text-2xl font-bold">Pre-Survey Role Play</h1>
          <p className="text-muted-foreground mt-1">
            {monthName} {session.year}
          </p>
        </div>
        
        {/* Progress */}
        <div className="mb-6">
          <div className="flex justify-between text-sm text-muted-foreground mb-2">
            <span>Passo {step} di {totalSteps}</span>
            <span>{Math.round(progress)}%</span>
          </div>
          <Progress value={progress} className="h-2" />
        </div>
        
        {/* Theme info */}
        {theme && step === 1 && (
          <Card className="mb-6 border-primary/20 bg-primary/5">
            <CardContent className="pt-4">
              <p className="text-sm font-medium text-primary">📚 Tema del mese</p>
              <p className="font-semibold mt-1">{theme.title}</p>
              {theme.description && (
                <p className="text-sm text-muted-foreground mt-1">{theme.description}</p>
              )}
            </CardContent>
          </Card>
        )}
        
        {/* Form Steps */}
        <Card>
          <CardContent className="pt-6">
            {step === 1 && (
              <div className="space-y-8">
                <RatingInput
                  value={formData.theme_understanding}
                  onChange={(v) => setFormData(prev => ({ ...prev, theme_understanding: v }))}
                  label="Quanto hai compreso il tema di questo mese?"
                  description="Valuta la tua comprensione delle nozioni teoriche"
                />
                
                <RatingInput
                  value={formData.practical_application}
                  onChange={(v) => setFormData(prev => ({ ...prev, practical_application: v }))}
                  label="Quanto stai mettendo in pratica le nozioni apprese?"
                  description="Valuta l'applicazione quotidiana nel tuo lavoro"
                />
              </div>
            )}
            
            {step === 2 && (
              <div className="space-y-6">
                <div className="space-y-3">
                  <Label className="text-base font-medium">
                    Quali difficoltà stai incontrando?
                  </Label>
                  <p className="text-sm text-muted-foreground">
                    Descrivi eventuali ostacoli nell'applicazione pratica (opzionale)
                  </p>
                  <Textarea
                    value={formData.main_difficulties}
                    onChange={(e) => setFormData(prev => ({ ...prev, main_difficulties: e.target.value }))}
                    placeholder="Es: Fatico a gestire le obiezioni sul prezzo..."
                    rows={3}
                  />
                </div>
                
                <div className="space-y-3">
                  <Label className="text-base font-medium">
                    Quale argomento vorresti approfondire? *
                  </Label>
                  <p className="text-sm text-muted-foreground">
                    Indica un aspetto del tema che vorresti trattare nel Role Play
                  </p>
                  <Textarea
                    value={formData.topic_to_deepen}
                    onChange={(e) => setFormData(prev => ({ ...prev, topic_to_deepen: e.target.value }))}
                    placeholder="Es: Tecniche di chiusura, gestione preventivi complessi..."
                    rows={2}
                    required
                  />
                </div>
              </div>
            )}
            
            {step === 3 && (
              <div className="space-y-6">
                <div className="space-y-3">
                  <Label className="text-base font-medium">
                    Descrivi una situazione reale da discutere
                  </Label>
                  <p className="text-sm text-muted-foreground">
                    Un caso concreto che vorresti simulare nel Role Play (opzionale)
                  </p>
                  <Textarea
                    value={formData.roleplay_scenario}
                    onChange={(e) => setFormData(prev => ({ ...prev, roleplay_scenario: e.target.value }))}
                    placeholder="Es: Paziente che vuole solo l'estrazione senza valutare l'impianto..."
                    rows={4}
                  />
                </div>
                
                <div className="space-y-3">
                  <Label className="text-base font-medium">
                    Hai domande per il tutor?
                  </Label>
                  <p className="text-sm text-muted-foreground">
                    Qualsiasi dubbio o curiosità da affrontare nell'incontro (opzionale)
                  </p>
                  <Textarea
                    value={formData.question_for_tutor}
                    onChange={(e) => setFormData(prev => ({ ...prev, question_for_tutor: e.target.value }))}
                    placeholder="Es: Come gestire un paziente che paragona i prezzi online?"
                    rows={3}
                  />
                </div>
              </div>
            )}
            
            {step === 4 && (
              <div className="space-y-8">
                <RatingInput
                  value={formData.motivation_level}
                  onChange={(v) => setFormData(prev => ({ ...prev, motivation_level: v }))}
                  label="Come valuti la tua motivazione questo mese?"
                  description="Il tuo livello di energia e coinvolgimento nel programma"
                />
                
                <div className="bg-muted/50 rounded-lg p-4">
                  <p className="text-sm font-medium mb-2">Riepilogo</p>
                  <ul className="text-sm text-muted-foreground space-y-1">
                    <li>• Comprensione: {formData.theme_understanding}/5</li>
                    <li>• Applicazione: {formData.practical_application}/5</li>
                    <li>• Motivazione: {formData.motivation_level}/5</li>
                    {formData.topic_to_deepen && (
                      <li>• Argomento richiesto: {formData.topic_to_deepen.slice(0, 50)}...</li>
                    )}
                  </ul>
                </div>
              </div>
            )}
          </CardContent>
        </Card>
        
        {/* Navigation */}
        <div className="flex gap-3 mt-6">
          {step > 1 && (
            <Button
              variant="outline"
              onClick={() => setStep(step - 1)}
              className="flex-1"
            >
              <ArrowLeft className="w-4 h-4 mr-2" />
              Indietro
            </Button>
          )}
          
          {step < totalSteps ? (
            <Button
              onClick={() => setStep(step + 1)}
              disabled={
                (step === 1 && !canProceedStep1) ||
                (step === 2 && !canProceedStep2) ||
                (step === 3 && !canProceedStep3)
              }
              className="flex-1"
            >
              Avanti
              <ArrowRight className="w-4 h-4 ml-2" />
            </Button>
          ) : (
            <Button
              onClick={handleSubmit}
              disabled={!canProceedStep4 || submitMutation.isPending}
              className="flex-1"
            >
              {submitMutation.isPending ? "Invio..." : "Invia Survey"}
            </Button>
          )}
        </div>
        
        {/* Deadline reminder */}
        {session.survey_deadline && (
          <p className="text-center text-xs text-muted-foreground mt-4">
            ⏰ Completa entro {format(new Date(session.survey_deadline), "d MMMM 'alle' HH:mm", { locale: it })}
          </p>
        )}
      </div>
    </div>
  );
};

export default RoleplaySurvey;
