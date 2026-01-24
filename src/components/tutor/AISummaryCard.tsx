import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { Brain, AlertTriangle, Lightbulb, Target, HelpCircle } from "lucide-react";

interface AISummaryCardProps {
  aiSuggestions: {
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
  aiSummary?: string | null;
}

const AISummaryCard = ({ aiSuggestions, aiSummary }: AISummaryCardProps) => {
  if (!aiSuggestions && !aiSummary) return null;
  
  return (
    <Card className="border-primary/20">
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center gap-2">
          <Brain className="w-5 h-5 text-primary" />
          Analisi IA
        </CardTitle>
        <CardDescription>
          Insight generati dalle risposte della pre-survey
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* Executive Summary */}
        {(aiSuggestions?.executive_summary || aiSummary) && (
          <div className="bg-primary/5 rounded-lg p-4">
            <p className="text-sm font-medium text-primary mb-2">📊 Riassunto Esecutivo</p>
            <p className="text-sm">{aiSuggestions?.executive_summary || aiSummary}</p>
          </div>
        )}
        
        <Accordion type="single" collapsible className="w-full">
          {/* Critical Points */}
          {aiSuggestions?.critical_points && aiSuggestions.critical_points.length > 0 && (
            <AccordionItem value="critical">
              <AccordionTrigger className="text-sm hover:no-underline">
                <div className="flex items-center gap-2">
                  <AlertTriangle className="w-4 h-4 text-orange-500" />
                  Punti Critici ({aiSuggestions.critical_points.length})
                </div>
              </AccordionTrigger>
              <AccordionContent>
                <ul className="space-y-2">
                  {aiSuggestions.critical_points.map((point, i) => (
                    <li key={i} className="flex items-start gap-2 text-sm">
                      <Badge variant="outline" className="shrink-0 mt-0.5">{i + 1}</Badge>
                      <span>{point}</span>
                    </li>
                  ))}
                </ul>
              </AccordionContent>
            </AccordionItem>
          )}
          
          {/* Tutor Suggestions */}
          {aiSuggestions?.tutor_suggestions && aiSuggestions.tutor_suggestions.length > 0 && (
            <AccordionItem value="suggestions">
              <AccordionTrigger className="text-sm hover:no-underline">
                <div className="flex items-center gap-2">
                  <Lightbulb className="w-4 h-4 text-yellow-500" />
                  Suggerimenti per Te ({aiSuggestions.tutor_suggestions.length})
                </div>
              </AccordionTrigger>
              <AccordionContent>
                <ul className="space-y-2">
                  {aiSuggestions.tutor_suggestions.map((suggestion, i) => (
                    <li key={i} className="flex items-start gap-2 text-sm">
                      <span className="text-yellow-500">💡</span>
                      <span>{suggestion}</span>
                    </li>
                  ))}
                </ul>
              </AccordionContent>
            </AccordionItem>
          )}
          
          {/* Roleplay Scenarios */}
          {aiSuggestions?.roleplay_scenarios && aiSuggestions.roleplay_scenarios.length > 0 && (
            <AccordionItem value="scenarios">
              <AccordionTrigger className="text-sm hover:no-underline">
                <div className="flex items-center gap-2">
                  <Target className="w-4 h-4 text-blue-500" />
                  Scenari Role Play Suggeriti ({aiSuggestions.roleplay_scenarios.length})
                </div>
              </AccordionTrigger>
              <AccordionContent>
                <div className="space-y-3">
                  {aiSuggestions.roleplay_scenarios.map((scenario, i) => (
                    <div key={i} className="bg-muted/50 rounded-lg p-3">
                      <p className="font-medium text-sm">{scenario.title}</p>
                      <p className="text-sm text-muted-foreground mt-1">{scenario.description}</p>
                      {scenario.learning_objective && (
                        <p className="text-xs text-primary mt-2">
                          🎯 Obiettivo: {scenario.learning_objective}
                        </p>
                      )}
                    </div>
                  ))}
                </div>
              </AccordionContent>
            </AccordionItem>
          )}
          
          {/* Key Questions */}
          {aiSuggestions?.key_questions && aiSuggestions.key_questions.length > 0 && (
            <AccordionItem value="questions">
              <AccordionTrigger className="text-sm hover:no-underline">
                <div className="flex items-center gap-2">
                  <HelpCircle className="w-4 h-4 text-purple-500" />
                  Domande Chiave ({aiSuggestions.key_questions.length})
                </div>
              </AccordionTrigger>
              <AccordionContent>
                <ul className="space-y-2">
                  {aiSuggestions.key_questions.map((question, i) => (
                    <li key={i} className="flex items-start gap-2 text-sm">
                      <span className="text-purple-500">❓</span>
                      <span>{question}</span>
                    </li>
                  ))}
                </ul>
              </AccordionContent>
            </AccordionItem>
          )}
        </Accordion>
      </CardContent>
    </Card>
  );
};

export default AISummaryCard;
