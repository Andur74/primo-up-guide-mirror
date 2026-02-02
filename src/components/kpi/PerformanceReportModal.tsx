import { useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Slider } from "@/components/ui/slider";
import { useKpiAlerts, PerformanceReportForm } from "@/hooks/useKpiAlerts";
import { Loader2, Send, TrendingDown, HelpCircle } from "lucide-react";

interface PerformanceReportModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  reportId: string;
  weekNumber: number;
  deltaTicket: number | null;
  deltaAccept: number | null;
}

const MAIN_CAUSES = [
  { value: "fewer_patients", label: "Meno pazienti in prima visita" },
  { value: "proposal_difficulty", label: "Difficoltà nella fase di proposta" },
  { value: "price_objections", label: "Obiezioni sul prezzo" },
  { value: "internal_issues", label: "Problemi organizzativi interni" },
  { value: "other", label: "Altro" },
];

const SPECIFIC_MOMENTS = [
  { value: "welcome", label: "Accoglienza" },
  { value: "proposal", label: "Proposta del piano" },
  { value: "objections", label: "Gestione obiezioni" },
  { value: "closing", label: "Chiusura" },
];

const SUPPORT_TYPES = [
  { value: "shadowing", label: "Affiancamento durante le visite" },
  { value: "roleplay", label: "Role play su casi specifici" },
  { value: "materials", label: "Materiale formativo aggiuntivo" },
  { value: "peer_discussion", label: "Confronto con colleghi" },
  { value: "other", label: "Altro" },
];

const PerformanceReportModal = ({
  open,
  onOpenChange,
  reportId,
  weekNumber,
  deltaTicket,
  deltaAccept,
}: PerformanceReportModalProps) => {
  const { submitReport } = useKpiAlerts();
  const [step, setStep] = useState(1);
  const [form, setForm] = useState<PerformanceReportForm>({
    q1_main_cause: "",
    q2_specific_moment: "",
    q3_patient_objections: "",
    q4_self_evaluation: 3,
    q5_support_needed: "",
    additional_notes: "",
  });

  const formatDelta = (value: number | null) => {
    if (value === null) return "-";
    return `${value > 0 ? "+" : ""}${value.toFixed(1)}%`;
  };

  const handleSubmit = async () => {
    await submitReport.mutateAsync({ reportId, form });
    onOpenChange(false);
    setStep(1);
  };

  const canProceed = () => {
    switch (step) {
      case 1:
        return !!form.q1_main_cause;
      case 2:
        return !!form.q2_specific_moment;
      case 3:
        return form.q3_patient_objections.trim().length > 0;
      case 4:
        return true; // Slider always has a value
      case 5:
        return !!form.q5_support_needed;
      default:
        return false;
    }
  };

  const renderStep = () => {
    switch (step) {
      case 1:
        return (
          <div className="space-y-4">
            <Label className="text-base font-medium">
              Quale ritieni sia stata la causa principale del calo?
            </Label>
            <RadioGroup
              value={form.q1_main_cause}
              onValueChange={(v) => setForm({ ...form, q1_main_cause: v })}
              className="space-y-2"
            >
              {MAIN_CAUSES.map((cause) => (
                <div
                  key={cause.value}
                  className="flex items-center space-x-3 p-3 rounded-lg border hover:bg-muted/50 cursor-pointer"
                  onClick={() => setForm({ ...form, q1_main_cause: cause.value })}
                >
                  <RadioGroupItem value={cause.value} id={cause.value} />
                  <Label htmlFor={cause.value} className="cursor-pointer flex-1">
                    {cause.label}
                  </Label>
                </div>
              ))}
            </RadioGroup>
          </div>
        );

      case 2:
        return (
          <div className="space-y-4">
            <Label className="text-base font-medium">
              In quale momento della visita hai riscontrato più difficoltà?
            </Label>
            <RadioGroup
              value={form.q2_specific_moment}
              onValueChange={(v) => setForm({ ...form, q2_specific_moment: v })}
              className="space-y-2"
            >
              {SPECIFIC_MOMENTS.map((moment) => (
                <div
                  key={moment.value}
                  className="flex items-center space-x-3 p-3 rounded-lg border hover:bg-muted/50 cursor-pointer"
                  onClick={() => setForm({ ...form, q2_specific_moment: moment.value })}
                >
                  <RadioGroupItem value={moment.value} id={moment.value} />
                  <Label htmlFor={moment.value} className="cursor-pointer flex-1">
                    {moment.label}
                  </Label>
                </div>
              ))}
            </RadioGroup>
          </div>
        );

      case 3:
        return (
          <div className="space-y-4">
            <Label className="text-base font-medium">
              Quali obiezioni dei pazienti hai incontrato più spesso?
            </Label>
            <p className="text-sm text-muted-foreground">
              Descrivi le obiezioni più frequenti che hai ricevuto questa settimana.
            </p>
            <Textarea
              value={form.q3_patient_objections}
              onChange={(e) =>
                setForm({ ...form, q3_patient_objections: e.target.value })
              }
              placeholder="Es: 'È troppo caro', 'Devo pensarci', 'Voglio un altro preventivo'..."
              rows={4}
            />
          </div>
        );

      case 4:
        return (
          <div className="space-y-6">
            <Label className="text-base font-medium">
              Come valuti la tua settimana complessivamente?
            </Label>
            <div className="space-y-4">
              <div className="flex justify-between text-sm text-muted-foreground">
                <span>Difficile</span>
                <span>Nella media</span>
                <span>Ottima</span>
              </div>
              <Slider
                value={[form.q4_self_evaluation]}
                onValueChange={([v]) => setForm({ ...form, q4_self_evaluation: v })}
                min={1}
                max={5}
                step={1}
                className="w-full"
              />
              <div className="flex justify-center">
                <span className="text-2xl font-bold text-primary">
                  {form.q4_self_evaluation}/5
                </span>
              </div>
            </div>
          </div>
        );

      case 5:
        return (
          <div className="space-y-4">
            <Label className="text-base font-medium">
              Di che tipo di supporto avresti bisogno?
            </Label>
            <RadioGroup
              value={form.q5_support_needed}
              onValueChange={(v) => setForm({ ...form, q5_support_needed: v })}
              className="space-y-2"
            >
              {SUPPORT_TYPES.map((support) => (
                <div
                  key={support.value}
                  className="flex items-center space-x-3 p-3 rounded-lg border hover:bg-muted/50 cursor-pointer"
                  onClick={() => setForm({ ...form, q5_support_needed: support.value })}
                >
                  <RadioGroupItem value={support.value} id={support.value} />
                  <Label htmlFor={support.value} className="cursor-pointer flex-1">
                    {support.label}
                  </Label>
                </div>
              ))}
            </RadioGroup>

            <div className="pt-4">
              <Label className="text-sm font-medium text-muted-foreground">
                Note aggiuntive (opzionale)
              </Label>
              <Textarea
                value={form.additional_notes}
                onChange={(e) =>
                  setForm({ ...form, additional_notes: e.target.value })
                }
                placeholder="Altre osservazioni o richieste..."
                rows={3}
                className="mt-2"
              />
            </div>
          </div>
        );

      default:
        return null;
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <HelpCircle className="h-5 w-5 text-primary" />
            Riflessione Performance - Settimana {weekNumber}
          </DialogTitle>
          <DialogDescription>
            Aiutaci a capire cosa è successo per poterti supportare al meglio.
          </DialogDescription>
        </DialogHeader>

        {/* Performance Summary */}
        <div className="flex gap-4 p-3 bg-muted/50 rounded-lg mb-4">
          {deltaTicket !== null && (
            <div className="flex items-center gap-2 text-sm">
              <TrendingDown className="h-4 w-4 text-destructive" />
              <span>
                Ticket: <strong>{formatDelta(deltaTicket)}</strong>
              </span>
            </div>
          )}
          {deltaAccept !== null && (
            <div className="flex items-center gap-2 text-sm">
              <TrendingDown className="h-4 w-4 text-destructive" />
              <span>
                Accept: <strong>{formatDelta(deltaAccept)}</strong>
              </span>
            </div>
          )}
        </div>

        {/* Progress Indicator */}
        <div className="flex gap-1 mb-4">
          {[1, 2, 3, 4, 5].map((s) => (
            <div
              key={s}
              className={`h-1 flex-1 rounded-full ${
                s <= step ? "bg-primary" : "bg-muted"
              }`}
            />
          ))}
        </div>

        {/* Current Step */}
        <div className="min-h-[200px]">{renderStep()}</div>

        {/* Navigation */}
        <div className="flex justify-between pt-4">
          <Button
            variant="outline"
            onClick={() => setStep((s) => Math.max(1, s - 1))}
            disabled={step === 1}
          >
            Indietro
          </Button>

          {step < 5 ? (
            <Button onClick={() => setStep((s) => s + 1)} disabled={!canProceed()}>
              Avanti
            </Button>
          ) : (
            <Button
              onClick={handleSubmit}
              disabled={!canProceed() || submitReport.isPending}
            >
              {submitReport.isPending ? (
                <>
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                  Invio...
                </>
              ) : (
                <>
                  <Send className="h-4 w-4 mr-2" />
                  Invia Report
                </>
              )}
            </Button>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default PerformanceReportModal;
