import { useState } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Skeleton } from "@/components/ui/skeleton";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { ScrollArea } from "@/components/ui/scroll-area";
import { 
  Calendar, 
  Send, 
  Brain, 
  Users, 
  AlertCircle, 
  CheckCircle, 
  Lightbulb,
  Target,
  MessageSquare,
  RefreshCw,
  Loader2,
  Clock,
  Play
} from "lucide-react";
import { useTutorGroup, useTutorRoleplaySessions } from "@/hooks/useTutorData";
import { useSessionSurveyResponses, useSendRoleplaySurvey, useAnalyzeSurveys } from "@/hooks/useRoleplaySurvey";
import { format, isFuture, isPast, differenceInDays } from "date-fns";
import { it } from "date-fns/locale";
import SessionGuide from "./SessionGuide";
import AISummaryCard from "./AISummaryCard";

const MONTHS = ["", "Gennaio", "Febbraio", "Marzo", "Aprile", "Maggio", "Giugno", 
                "Luglio", "Agosto", "Settembre", "Ottobre", "Novembre", "Dicembre"];

const TutorSessionPrepTab = () => {
  const { data: tutorGroup, isLoading: loadingGroup } = useTutorGroup();
  const { data: sessions, isLoading: loadingSessions } = useTutorRoleplaySessions(tutorGroup?.id);
  const sendSurveyMutation = useSendRoleplaySurvey();
  const analyzeMutation = useAnalyzeSurveys();
  
  const [selectedSessionId, setSelectedSessionId] = useState<string | null>(null);
  const [showGuide, setShowGuide] = useState(false);
  
  // Find next upcoming session
  const upcomingSessions = sessions?.filter(s => 
    s.scheduled_date && isFuture(new Date(s.scheduled_date)) && s.status === 'scheduled'
  ).sort((a, b) => new Date(a.scheduled_date!).getTime() - new Date(b.scheduled_date!).getTime()) || [];
  
  const nextSession = upcomingSessions[0];
  const activeSessionId = selectedSessionId || nextSession?.id;
  
  const { data: surveyResponses, isLoading: loadingResponses } = useSessionSurveyResponses(activeSessionId || null);
  
  // Get group member count (approximate from session data)
  const expectedResponses = 15; // This should come from actual group size
  const responseCount = surveyResponses?.length || 0;
  const responseProgress = Math.min((responseCount / expectedResponses) * 100, 100);
  
  const isLoading = loadingGroup || loadingSessions;
  
  if (isLoading) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-32 w-full" />
        <Skeleton className="h-48 w-full" />
      </div>
    );
  }
  
  if (!tutorGroup) {
    return (
      <Card>
        <CardContent className="py-8 text-center">
          <AlertCircle className="w-12 h-12 mx-auto text-muted-foreground mb-4" />
          <p className="text-muted-foreground">Non sei assegnato a nessun gruppo.</p>
        </CardContent>
      </Card>
    );
  }
  
  if (!nextSession) {
    return (
      <Card>
        <CardContent className="py-8 text-center">
          <Calendar className="w-12 h-12 mx-auto text-muted-foreground mb-4" />
          <p className="text-muted-foreground">Nessuna sessione programmata.</p>
          <p className="text-sm text-muted-foreground mt-2">
            Le sessioni vengono create dall'admin nel tab "Role Play".
          </p>
        </CardContent>
      </Card>
    );
  }
  
  if (showGuide && activeSessionId) {
    return (
      <SessionGuide 
        sessionId={activeSessionId} 
        onBack={() => setShowGuide(false)}
        aiSuggestions={(nextSession as any).ai_suggestions}
      />
    );
  }
  
  const sessionDate = new Date(nextSession.scheduled_date!);
  const daysUntil = differenceInDays(sessionDate, new Date());
  const surveySent = !!(nextSession as any).survey_sent_at;
  const surveyDeadline = (nextSession as any).survey_deadline;
  const deadlinePassed = surveyDeadline ? isPast(new Date(surveyDeadline)) : false;
  const hasAIAnalysis = !!(nextSession as any).ai_suggestions;
  
  const handleSendSurvey = () => {
    if (activeSessionId) {
      sendSurveyMutation.mutate(activeSessionId);
    }
  };
  
  const handleAnalyze = () => {
    if (activeSessionId) {
      analyzeMutation.mutate(activeSessionId);
    }
  };
  
  // Calculate aggregates from responses
  const avgUnderstanding = surveyResponses?.length 
    ? surveyResponses.reduce((sum, r) => sum + (r.theme_understanding || 0), 0) / surveyResponses.length 
    : 0;
  const avgApplication = surveyResponses?.length
    ? surveyResponses.reduce((sum, r) => sum + (r.practical_application || 0), 0) / surveyResponses.length
    : 0;
  const avgMotivation = surveyResponses?.length
    ? surveyResponses.reduce((sum, r) => sum + (r.motivation_level || 0), 0) / surveyResponses.length
    : 0;
  
  return (
    <div className="space-y-6">
      {/* Session Header */}
      <Card className="border-primary/20">
        <CardHeader className="pb-3">
          <div className="flex items-center justify-between">
            <div>
              <CardTitle className="flex items-center gap-2">
                <Calendar className="w-5 h-5 text-primary" />
                Prossimo Role Play
              </CardTitle>
              <CardDescription>
                {MONTHS[nextSession.month_number]} {nextSession.year} • {tutorGroup.name}
              </CardDescription>
            </div>
            <Badge variant={daysUntil <= 3 ? "destructive" : daysUntil <= 7 ? "secondary" : "outline"}>
              {daysUntil === 0 ? "Oggi!" : daysUntil === 1 ? "Domani" : `Tra ${daysUntil} giorni`}
            </Badge>
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-center gap-4 text-sm">
            <div className="flex items-center gap-2">
              <Clock className="w-4 h-4 text-muted-foreground" />
              {format(sessionDate, "EEEE d MMMM 'alle' HH:mm", { locale: it })}
            </div>
          </div>
          
          <Button 
            onClick={() => setShowGuide(true)} 
            className="w-full"
            size="lg"
          >
            <Play className="w-4 h-4 mr-2" />
            Apri Guida Incontro (90 min)
          </Button>
        </CardContent>
      </Card>
      
      {/* Survey Status */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-lg flex items-center gap-2">
            <Users className="w-5 h-5" />
            Pre-Survey del Gruppo
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          {/* Progress */}
          <div className="space-y-2">
            <div className="flex justify-between text-sm">
              <span className="text-muted-foreground">Risposte ricevute</span>
              <span className="font-medium">{responseCount} / ~{expectedResponses}</span>
            </div>
            <Progress value={responseProgress} className="h-2" />
          </div>
          
          {/* Actions */}
          <div className="flex gap-2">
            {!surveySent ? (
              <Button 
                onClick={handleSendSurvey}
                disabled={sendSurveyMutation.isPending}
                className="flex-1"
              >
                {sendSurveyMutation.isPending ? (
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                ) : (
                  <Send className="w-4 h-4 mr-2" />
                )}
                Invia Survey al Gruppo
              </Button>
            ) : (
              <>
                <Button 
                  onClick={handleSendSurvey}
                  disabled={sendSurveyMutation.isPending}
                  variant="outline"
                  className="flex-1"
                >
                  {sendSurveyMutation.isPending ? (
                    <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  ) : (
                    <RefreshCw className="w-4 h-4 mr-2" />
                  )}
                  Invia Reminder
                </Button>
                
                <Button
                  onClick={handleAnalyze}
                  disabled={analyzeMutation.isPending || responseCount === 0}
                  variant={hasAIAnalysis ? "outline" : "default"}
                  className="flex-1"
                >
                  {analyzeMutation.isPending ? (
                    <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  ) : (
                    <Brain className="w-4 h-4 mr-2" />
                  )}
                  {hasAIAnalysis ? "Rigenera Analisi" : "Genera Analisi IA"}
                </Button>
              </>
            )}
          </div>
          
          {surveySent && (
            <div className="flex items-center gap-2 text-sm text-muted-foreground">
              <CheckCircle className="w-4 h-4 text-green-500" />
              Survey inviata {surveyDeadline && `• Deadline: ${format(new Date(surveyDeadline), "d MMM HH:mm", { locale: it })}`}
            </div>
          )}
        </CardContent>
      </Card>
      
      {/* AI Analysis */}
      {hasAIAnalysis && (
        <AISummaryCard 
          aiSuggestions={(nextSession as any).ai_suggestions}
          aiSummary={(nextSession as any).ai_summary}
        />
      )}
      
      {/* Survey Metrics */}
      {responseCount > 0 && (
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-lg">Metriche Aggregate</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-3 gap-4">
              <div className="text-center">
                <div className="text-2xl font-bold text-primary">{avgUnderstanding.toFixed(1)}</div>
                <div className="text-xs text-muted-foreground">Comprensione</div>
              </div>
              <div className="text-center">
                <div className="text-2xl font-bold text-primary">{avgApplication.toFixed(1)}</div>
                <div className="text-xs text-muted-foreground">Applicazione</div>
              </div>
              <div className="text-center">
                <div className="text-2xl font-bold text-primary">{avgMotivation.toFixed(1)}</div>
                <div className="text-xs text-muted-foreground">Motivazione</div>
              </div>
            </div>
          </CardContent>
        </Card>
      )}
      
      {/* Survey Responses Detail */}
      {responseCount > 0 && (
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-lg flex items-center gap-2">
              <MessageSquare className="w-5 h-5" />
              Risposte Dettagliate
            </CardTitle>
          </CardHeader>
          <CardContent>
            <Accordion type="single" collapsible className="w-full">
              <AccordionItem value="difficulties">
                <AccordionTrigger className="text-sm">
                  <div className="flex items-center gap-2">
                    <AlertCircle className="w-4 h-4 text-orange-500" />
                    Difficoltà segnalate ({surveyResponses?.filter(r => r.main_difficulties).length})
                  </div>
                </AccordionTrigger>
                <AccordionContent>
                  <ScrollArea className="h-40">
                    <ul className="space-y-2">
                      {surveyResponses?.filter(r => r.main_difficulties).map((r, i) => (
                        <li key={i} className="text-sm bg-muted/50 p-2 rounded">
                          {r.main_difficulties}
                        </li>
                      ))}
                      {surveyResponses?.filter(r => r.main_difficulties).length === 0 && (
                        <li className="text-sm text-muted-foreground">Nessuna difficoltà segnalata</li>
                      )}
                    </ul>
                  </ScrollArea>
                </AccordionContent>
              </AccordionItem>
              
              <AccordionItem value="topics">
                <AccordionTrigger className="text-sm">
                  <div className="flex items-center gap-2">
                    <Lightbulb className="w-4 h-4 text-yellow-500" />
                    Argomenti da approfondire ({surveyResponses?.filter(r => r.topic_to_deepen).length})
                  </div>
                </AccordionTrigger>
                <AccordionContent>
                  <ScrollArea className="h-40">
                    <ul className="space-y-2">
                      {surveyResponses?.filter(r => r.topic_to_deepen).map((r, i) => (
                        <li key={i} className="text-sm bg-muted/50 p-2 rounded">
                          {r.topic_to_deepen}
                        </li>
                      ))}
                    </ul>
                  </ScrollArea>
                </AccordionContent>
              </AccordionItem>
              
              <AccordionItem value="scenarios">
                <AccordionTrigger className="text-sm">
                  <div className="flex items-center gap-2">
                    <Target className="w-4 h-4 text-blue-500" />
                    Scenari proposti ({surveyResponses?.filter(r => r.roleplay_scenario).length})
                  </div>
                </AccordionTrigger>
                <AccordionContent>
                  <ScrollArea className="h-40">
                    <ul className="space-y-2">
                      {surveyResponses?.filter(r => r.roleplay_scenario).map((r, i) => (
                        <li key={i} className="text-sm bg-muted/50 p-2 rounded">
                          {r.roleplay_scenario}
                        </li>
                      ))}
                      {surveyResponses?.filter(r => r.roleplay_scenario).length === 0 && (
                        <li className="text-sm text-muted-foreground">Nessuno scenario proposto</li>
                      )}
                    </ul>
                  </ScrollArea>
                </AccordionContent>
              </AccordionItem>
              
              <AccordionItem value="questions">
                <AccordionTrigger className="text-sm">
                  <div className="flex items-center gap-2">
                    <MessageSquare className="w-4 h-4 text-purple-500" />
                    Domande per te ({surveyResponses?.filter(r => r.question_for_tutor).length})
                  </div>
                </AccordionTrigger>
                <AccordionContent>
                  <ScrollArea className="h-40">
                    <ul className="space-y-2">
                      {surveyResponses?.filter(r => r.question_for_tutor).map((r, i) => (
                        <li key={i} className="text-sm bg-muted/50 p-2 rounded">
                          {r.question_for_tutor}
                        </li>
                      ))}
                      {surveyResponses?.filter(r => r.question_for_tutor).length === 0 && (
                        <li className="text-sm text-muted-foreground">Nessuna domanda</li>
                      )}
                    </ul>
                  </ScrollArea>
                </AccordionContent>
              </AccordionItem>
            </Accordion>
          </CardContent>
        </Card>
      )}
    </div>
  );
};

export default TutorSessionPrepTab;
