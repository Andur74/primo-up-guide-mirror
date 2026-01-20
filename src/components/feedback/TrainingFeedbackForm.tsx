import { useState } from "react";
import { motion } from "framer-motion";
import { format, parseISO } from "date-fns";
import { it } from "date-fns/locale";
import {
  Star,
  GraduationCap,
  Calendar,
  Clock,
  MapPin,
  User,
  Send,
  Loader2,
  CheckCircle,
  MessageSquare,
  Lightbulb,
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { cn } from "@/lib/utils";

interface TrainingEvent {
  id: string;
  event_date: string;
  start_time: string;
  end_time: string;
  location: string;
  trainer: string;
  event_type: "aula" | "clinica";
  clinic_name?: string;
}

interface FeedbackFormProps {
  trainingEvent: TrainingEvent;
  onSubmit: (data: FeedbackData) => Promise<void>;
  isSubmitting: boolean;
}

export interface FeedbackData {
  overall_satisfaction: number;
  trainer_rating: number;
  content_clarity: number;
  knowledge_before: number;
  knowledge_after: number;
  would_recommend: number;
  comments: string;
  topics_to_deepen: string;
}

const SATISFACTION_LABELS = ["Pessimo", "Scarso", "Sufficiente", "Buono", "Ottimo"];
const KNOWLEDGE_LABELS = ["Per niente", "Poco", "Abbastanza", "Molto", "Completamente"];
const RECOMMEND_LABELS = ["Mai", "Improbabile", "Forse", "Probabilmente", "Sicuramente"];

const LikertScale = ({
  value,
  onChange,
  labels,
  label,
}: {
  value: number | null;
  onChange: (val: number) => void;
  labels: string[];
  label: string;
}) => {
  return (
    <div className="space-y-3">
      <p className="font-medium text-sm">{label}</p>
      <div className="flex gap-2 justify-between">
        {[1, 2, 3, 4, 5].map((rating) => (
          <button
            key={rating}
            type="button"
            onClick={() => onChange(rating)}
            className={cn(
              "flex-1 py-3 px-2 rounded-lg border-2 transition-all flex flex-col items-center gap-1",
              value === rating
                ? "border-primary bg-primary/10 text-primary"
                : "border-border hover:border-primary/50"
            )}
          >
            <Star
              className={cn(
                "w-5 h-5",
                value && value >= rating
                  ? "fill-primary text-primary"
                  : "text-muted-foreground"
              )}
            />
            <span className="text-xs hidden sm:block">{labels[rating - 1]}</span>
            <span className="text-xs sm:hidden">{rating}</span>
          </button>
        ))}
      </div>
    </div>
  );
};

const TrainingFeedbackForm = ({
  trainingEvent,
  onSubmit,
  isSubmitting,
}: FeedbackFormProps) => {
  const [formData, setFormData] = useState<FeedbackData>({
    overall_satisfaction: 0,
    trainer_rating: 0,
    content_clarity: 0,
    knowledge_before: 0,
    knowledge_after: 0,
    would_recommend: 0,
    comments: "",
    topics_to_deepen: "",
  });

  const isValid =
    formData.overall_satisfaction > 0 &&
    formData.trainer_rating > 0 &&
    formData.content_clarity > 0 &&
    formData.knowledge_before > 0 &&
    formData.knowledge_after > 0 &&
    formData.would_recommend > 0;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isValid) return;
    await onSubmit(formData);
  };

  const isAula = trainingEvent.event_type === "aula";

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      {/* Training Info Card */}
      <Card className="border-2 border-primary/20 bg-gradient-to-br from-primary/5 to-secondary/5">
        <CardHeader className="pb-3">
          <div className="flex items-center gap-2">
            <Badge variant={isAula ? "default" : "secondary"}>
              {isAula ? "Aula" : "Clinica"}
            </Badge>
            <CardTitle className="text-lg">Formazione completata</CardTitle>
          </div>
        </CardHeader>
        <CardContent className="space-y-2 text-sm">
          <div className="flex items-center gap-2">
            <Calendar className="w-4 h-4 text-muted-foreground" />
            <span>
              {format(parseISO(trainingEvent.event_date), "EEEE d MMMM yyyy", {
                locale: it,
              })}
            </span>
          </div>
          <div className="flex items-center gap-2">
            <Clock className="w-4 h-4 text-muted-foreground" />
            <span>
              {trainingEvent.start_time.slice(0, 5)} -{" "}
              {trainingEvent.end_time.slice(0, 5)}
            </span>
          </div>
          <div className="flex items-center gap-2">
            <MapPin className="w-4 h-4 text-muted-foreground" />
            <span>{trainingEvent.location}</span>
          </div>
          <div className="flex items-center gap-2">
            <User className="w-4 h-4 text-muted-foreground" />
            <span>Formatore: {trainingEvent.trainer}</span>
          </div>
        </CardContent>
      </Card>

      {/* Satisfaction Section */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <GraduationCap className="w-5 h-5 text-primary" />
            Gradimento della formazione
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-6">
          <LikertScale
            value={formData.overall_satisfaction}
            onChange={(val) =>
              setFormData((d) => ({ ...d, overall_satisfaction: val }))
            }
            labels={SATISFACTION_LABELS}
            label="Come valuti complessivamente la giornata formativa?"
          />
          <Separator />
          <LikertScale
            value={formData.trainer_rating}
            onChange={(val) =>
              setFormData((d) => ({ ...d, trainer_rating: val }))
            }
            labels={SATISFACTION_LABELS}
            label="Come valuti il formatore?"
          />
          <Separator />
          <LikertScale
            value={formData.content_clarity}
            onChange={(val) =>
              setFormData((d) => ({ ...d, content_clarity: val }))
            }
            labels={SATISFACTION_LABELS}
            label="I contenuti erano chiari e comprensibili?"
          />
        </CardContent>
      </Card>

      {/* Self Assessment Section */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <CheckCircle className="w-5 h-5 text-primary" />
            Autovalutazione
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-6">
          <LikertScale
            value={formData.knowledge_before}
            onChange={(val) =>
              setFormData((d) => ({ ...d, knowledge_before: val }))
            }
            labels={KNOWLEDGE_LABELS}
            label="Prima della formazione, quanto conoscevi l'argomento?"
          />
          <Separator />
          <LikertScale
            value={formData.knowledge_after}
            onChange={(val) =>
              setFormData((d) => ({ ...d, knowledge_after: val }))
            }
            labels={KNOWLEDGE_LABELS}
            label="Dopo la formazione, come valuti la tua preparazione?"
          />
        </CardContent>
      </Card>

      {/* Recommendation Section */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <Star className="w-5 h-5 text-primary" />
            Raccomandazione
          </CardTitle>
        </CardHeader>
        <CardContent>
          <LikertScale
            value={formData.would_recommend}
            onChange={(val) =>
              setFormData((d) => ({ ...d, would_recommend: val }))
            }
            labels={RECOMMEND_LABELS}
            label="Raccomanderesti questa formazione ai colleghi?"
          />
        </CardContent>
      </Card>

      {/* Comments Section */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <MessageSquare className="w-5 h-5 text-primary" />
            Commenti e suggerimenti
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div>
            <label className="text-sm font-medium block mb-2">
              Hai commenti o suggerimenti per migliorare la formazione?
            </label>
            <Textarea
              placeholder="Scrivi qui i tuoi commenti... (opzionale)"
              value={formData.comments}
              onChange={(e) =>
                setFormData((d) => ({ ...d, comments: e.target.value }))
              }
              rows={3}
            />
          </div>
          <div>
            <label className="text-sm font-medium block mb-2 flex items-center gap-2">
              <Lightbulb className="w-4 h-4 text-warning" />
              Argomenti che vorresti approfondire
            </label>
            <Textarea
              placeholder="Quali argomenti vorresti approfondire? (opzionale)"
              value={formData.topics_to_deepen}
              onChange={(e) =>
                setFormData((d) => ({ ...d, topics_to_deepen: e.target.value }))
              }
              rows={3}
            />
          </div>
        </CardContent>
      </Card>

      {/* Submit Button */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.3 }}
      >
        <Button
          type="submit"
          size="lg"
          className="w-full"
          disabled={!isValid || isSubmitting}
        >
          {isSubmitting ? (
            <>
              <Loader2 className="w-5 h-5 mr-2 animate-spin" />
              Invio in corso...
            </>
          ) : (
            <>
              <Send className="w-5 h-5 mr-2" />
              Invia valutazione
            </>
          )}
        </Button>
        {!isValid && (
          <p className="text-sm text-muted-foreground text-center mt-2">
            Compila tutte le valutazioni per inviare il feedback
          </p>
        )}
      </motion.div>
    </form>
  );
};

export default TrainingFeedbackForm;
