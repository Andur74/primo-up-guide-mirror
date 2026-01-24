import { useState, useEffect } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Checkbox } from "@/components/ui/checkbox";
import { ScrollArea } from "@/components/ui/scroll-area";
import { 
  ArrowLeft, 
  Play, 
  Pause, 
  RotateCcw,
  CheckCircle,
  Clock,
  Users,
  MessageSquare,
  BookOpen,
  Target,
  Coffee,
  Award,
  ChevronDown,
  ChevronUp
} from "lucide-react";

interface SessionGuideProps {
  sessionId: string;
  onBack: () => void;
  aiSuggestions?: {
    executive_summary?: string;
    critical_points?: string[];
    tutor_suggestions?: string[];
    roleplay_scenarios?: Array<{
      title: string;
      description: string;
      learning_objective: string;
    }>;
    key_questions?: string[];
  } | null;
}

interface Phase {
  id: string;
  title: string;
  duration: number; // minutes
  icon: React.ReactNode;
  color: string;
  objectives: string[];
  checklist: string[];
  aiTips?: string[];
}

const SessionGuide = ({ sessionId, onBack, aiSuggestions }: SessionGuideProps) => {
  const [activePhase, setActivePhase] = useState(0);
  const [expandedPhase, setExpandedPhase] = useState<number | null>(0);
  const [checkedItems, setCheckedItems] = useState<Record<string, boolean>>({});
  const [timerRunning, setTimerRunning] = useState(false);
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  
  const phases: Phase[] = [
    {
      id: "welcome",
      title: "Accoglienza",
      duration: 5,
      icon: <Users className="w-5 h-5" />,
      color: "bg-green-500",
      objectives: ["Creare un ambiente accogliente", "Verificare la connessione di tutti"],
      checklist: [
        "Salutare ogni partecipante per nome",
        "Verificare audio e video di tutti",
        "Condividere l'agenda dell'incontro"
      ],
    },
    {
      id: "checkin",
      title: "Check-In Gruppo",
      duration: 15,
      icon: <MessageSquare className="w-5 h-5" />,
      color: "bg-blue-500",
      objectives: ["Raccogliere feedback sull'andamento", "Identificare difficoltà comuni"],
      checklist: [
        "Chiedere: 'Come sta andando questo mese?'",
        "Annotare i temi ricorrenti",
        "Validare le emozioni del gruppo",
        "Collegare ai risultati della pre-survey"
      ],
      aiTips: aiSuggestions?.critical_points?.slice(0, 2),
    },
    {
      id: "recap",
      title: "Recap Tema Mensile",
      duration: 10,
      icon: <BookOpen className="w-5 h-5" />,
      color: "bg-yellow-500",
      objectives: ["Rinfrescare i concetti chiave", "Collegare teoria e pratica"],
      checklist: [
        "Riassumere i 3 punti chiave del tema",
        "Mostrare esempi concreti",
        "Rispondere alle domande emerse dalla survey"
      ],
      aiTips: aiSuggestions?.key_questions?.slice(0, 2),
    },
    {
      id: "roleplay1",
      title: "Role Play #1",
      duration: 20,
      icon: <Target className="w-5 h-5" />,
      color: "bg-orange-500",
      objectives: ["Simulare situazioni reali", "Praticare le tecniche apprese"],
      checklist: [
        "Presentare lo scenario",
        "Assegnare i ruoli (paziente/operatore)",
        "Osservare senza interrompere",
        "Fornire feedback costruttivo"
      ],
      aiTips: aiSuggestions?.roleplay_scenarios?.slice(0, 1).map(s => `${s.title}: ${s.description}`),
    },
    {
      id: "break",
      title: "Pausa",
      duration: 5,
      icon: <Coffee className="w-5 h-5" />,
      color: "bg-gray-400",
      objectives: ["Permettere una pausa mentale"],
      checklist: [
        "Annunciare la pausa",
        "Ricordare l'orario di ripresa"
      ],
    },
    {
      id: "roleplay2",
      title: "Role Play #2",
      duration: 20,
      icon: <Target className="w-5 h-5" />,
      color: "bg-orange-500",
      objectives: ["Approfondire con un secondo scenario", "Coinvolgere altri partecipanti"],
      checklist: [
        "Scegliere uno scenario diverso",
        "Coinvolgere partecipanti diversi",
        "Variare la difficoltà se necessario",
        "Collegare al feedback del primo role play"
      ],
      aiTips: aiSuggestions?.roleplay_scenarios?.slice(1, 2).map(s => `${s.title}: ${s.description}`),
    },
    {
      id: "debrief",
      title: "Debriefing",
      duration: 10,
      icon: <MessageSquare className="w-5 h-5" />,
      color: "bg-purple-500",
      objectives: ["Consolidare gli apprendimenti", "Identificare errori comuni"],
      checklist: [
        "Chiedere: 'Cosa abbiamo imparato oggi?'",
        "Evidenziare i punti di forza emersi",
        "Discutere gli errori comuni osservati",
        "Proporre soluzioni pratiche"
      ],
      aiTips: aiSuggestions?.tutor_suggestions?.slice(0, 2),
    },
    {
      id: "closing",
      title: "Chiusura",
      duration: 5,
      icon: <Award className="w-5 h-5" />,
      color: "bg-red-500",
      objectives: ["Concludere positivamente", "Assegnare homework"],
      checklist: [
        "Riassumere i 3 take-away principali",
        "Assegnare un'azione da praticare",
        "Ricordare la data del prossimo incontro",
        "Ringraziare e salutare"
      ],
    },
  ];
  
  const totalMinutes = phases.reduce((sum, p) => sum + p.duration, 0);
  const elapsedMinutes = Math.floor(elapsedSeconds / 60);
  
  // Timer effect
  useEffect(() => {
    let interval: NodeJS.Timeout;
    if (timerRunning) {
      interval = setInterval(() => {
        setElapsedSeconds(prev => prev + 1);
      }, 1000);
    }
    return () => clearInterval(interval);
  }, [timerRunning]);
  
  // Calculate which phase we should be in based on elapsed time
  useEffect(() => {
    let cumulative = 0;
    for (let i = 0; i < phases.length; i++) {
      cumulative += phases[i].duration;
      if (elapsedMinutes < cumulative) {
        if (activePhase !== i) setActivePhase(i);
        break;
      }
    }
  }, [elapsedMinutes]);
  
  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };
  
  const handleCheckItem = (phaseId: string, itemIndex: number) => {
    const key = `${phaseId}-${itemIndex}`;
    setCheckedItems(prev => ({ ...prev, [key]: !prev[key] }));
  };
  
  const getPhaseProgress = (phaseIndex: number) => {
    let startMinute = 0;
    for (let i = 0; i < phaseIndex; i++) {
      startMinute += phases[i].duration;
    }
    const endMinute = startMinute + phases[phaseIndex].duration;
    
    if (elapsedMinutes < startMinute) return 0;
    if (elapsedMinutes >= endMinute) return 100;
    return ((elapsedMinutes - startMinute) / phases[phaseIndex].duration) * 100;
  };
  
  return (
    <div className="space-y-4">
      {/* Header with Timer */}
      <Card>
        <CardContent className="py-4">
          <div className="flex items-center justify-between">
            <Button variant="ghost" size="sm" onClick={onBack}>
              <ArrowLeft className="w-4 h-4 mr-2" />
              Torna alla Preparazione
            </Button>
            
            <div className="flex items-center gap-4">
              <div className="text-center">
                <div className="text-3xl font-mono font-bold">{formatTime(elapsedSeconds)}</div>
                <div className="text-xs text-muted-foreground">/ {totalMinutes} min</div>
              </div>
              
              <div className="flex gap-2">
                <Button
                  size="sm"
                  variant={timerRunning ? "secondary" : "default"}
                  onClick={() => setTimerRunning(!timerRunning)}
                >
                  {timerRunning ? (
                    <Pause className="w-4 h-4" />
                  ) : (
                    <Play className="w-4 h-4" />
                  )}
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => {
                    setElapsedSeconds(0);
                    setTimerRunning(false);
                    setActivePhase(0);
                  }}
                >
                  <RotateCcw className="w-4 h-4" />
                </Button>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>
      
      {/* AI Summary Quick View */}
      {aiSuggestions?.executive_summary && (
        <Card className="border-primary/20 bg-primary/5">
          <CardContent className="py-3">
            <p className="text-sm">
              <strong>📊 Sintesi IA:</strong> {aiSuggestions.executive_summary.slice(0, 200)}...
            </p>
          </CardContent>
        </Card>
      )}
      
      {/* Timeline */}
      <ScrollArea className="h-[calc(100vh-280px)]">
        <div className="space-y-3 pr-4">
          {phases.map((phase, index) => {
            const progress = getPhaseProgress(index);
            const isActive = index === activePhase;
            const isCompleted = progress === 100;
            const isExpanded = expandedPhase === index;
            
            return (
              <Card 
                key={phase.id}
                className={`transition-all ${isActive ? 'ring-2 ring-primary' : ''} ${isCompleted ? 'opacity-75' : ''}`}
              >
                <CardHeader 
                  className="py-3 cursor-pointer"
                  onClick={() => setExpandedPhase(isExpanded ? null : index)}
                >
                  <div className="flex items-center gap-3">
                    {/* Phase indicator */}
                    <div className={`w-10 h-10 rounded-full ${phase.color} flex items-center justify-center text-white`}>
                      {isCompleted ? <CheckCircle className="w-5 h-5" /> : phase.icon}
                    </div>
                    
                    {/* Phase info */}
                    <div className="flex-1">
                      <div className="flex items-center gap-2">
                        <CardTitle className="text-base">{phase.title}</CardTitle>
                        <Badge variant="outline" className="text-xs">
                          {phase.duration} min
                        </Badge>
                        {isActive && timerRunning && (
                          <Badge variant="secondary" className="text-xs animate-pulse">
                            In corso
                          </Badge>
                        )}
                      </div>
                      
                      {/* Progress bar */}
                      {(isActive || isCompleted) && (
                        <div className="h-1 bg-muted rounded-full mt-2 overflow-hidden">
                          <div 
                            className={`h-full ${phase.color} transition-all duration-1000`}
                            style={{ width: `${progress}%` }}
                          />
                        </div>
                      )}
                    </div>
                    
                    {/* Expand/collapse */}
                    <Button variant="ghost" size="sm">
                      {isExpanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                    </Button>
                  </div>
                </CardHeader>
                
                {isExpanded && (
                  <CardContent className="pt-0 space-y-4">
                    {/* Objectives */}
                    <div>
                      <p className="text-xs font-medium text-muted-foreground mb-1">Obiettivi</p>
                      <ul className="text-sm space-y-1">
                        {phase.objectives.map((obj, i) => (
                          <li key={i} className="flex items-start gap-2">
                            <span className="text-primary">•</span>
                            {obj}
                          </li>
                        ))}
                      </ul>
                    </div>
                    
                    {/* AI Tips */}
                    {phase.aiTips && phase.aiTips.length > 0 && (
                      <div className="bg-primary/5 rounded-lg p-3">
                        <p className="text-xs font-medium text-primary mb-1">💡 Suggerimenti IA</p>
                        <ul className="text-sm space-y-1">
                          {phase.aiTips.map((tip, i) => (
                            <li key={i} className="text-muted-foreground">• {tip}</li>
                          ))}
                        </ul>
                      </div>
                    )}
                    
                    {/* Checklist */}
                    <div>
                      <p className="text-xs font-medium text-muted-foreground mb-2">Checklist</p>
                      <ul className="space-y-2">
                        {phase.checklist.map((item, i) => {
                          const key = `${phase.id}-${i}`;
                          return (
                            <li key={i} className="flex items-start gap-2">
                              <Checkbox
                                id={key}
                                checked={checkedItems[key] || false}
                                onCheckedChange={() => handleCheckItem(phase.id, i)}
                              />
                              <label 
                                htmlFor={key}
                                className={`text-sm cursor-pointer ${checkedItems[key] ? 'line-through text-muted-foreground' : ''}`}
                              >
                                {item}
                              </label>
                            </li>
                          );
                        })}
                      </ul>
                    </div>
                  </CardContent>
                )}
              </Card>
            );
          })}
        </div>
      </ScrollArea>
    </div>
  );
};

export default SessionGuide;
