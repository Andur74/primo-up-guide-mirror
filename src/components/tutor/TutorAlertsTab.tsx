import { useState } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Separator } from "@/components/ui/separator";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import {
  AlertTriangle,
  TrendingDown,
  User,
  Calendar,
  MessageSquare,
  CheckCircle,
  Clock,
  Loader2,
  Lightbulb,
  FileText,
} from "lucide-react";
import { useTutorAlerts, TutorAlert } from "@/hooks/useTutorAlerts";
import { format } from "date-fns";
import { it } from "date-fns/locale";

const CAUSE_LABELS: Record<string, string> = {
  fewer_patients: "Meno pazienti in prima visita",
  proposal_difficulty: "Difficoltà nella fase di proposta",
  price_objections: "Obiezioni sul prezzo",
  internal_issues: "Problemi organizzativi interni",
  other: "Altro",
};

const MOMENT_LABELS: Record<string, string> = {
  welcome: "Accoglienza",
  proposal: "Proposta del piano",
  objections: "Gestione obiezioni",
  closing: "Chiusura",
};

const SUPPORT_LABELS: Record<string, string> = {
  shadowing: "Affiancamento durante le visite",
  roleplay: "Role play su casi specifici",
  materials: "Materiale formativo aggiuntivo",
  peer_discussion: "Confronto con colleghi",
  other: "Altro",
};

const TutorAlertsTab = () => {
  const { alerts, pendingAlerts, submittedAlerts, reviewedAlerts, isLoading, markAsReviewed } =
    useTutorAlerts();
  const [selectedAlert, setSelectedAlert] = useState<TutorAlert | null>(null);
  const [actionText, setActionText] = useState("");
  const [showActionDialog, setShowActionDialog] = useState(false);

  const formatDelta = (value: number | null) => {
    if (value === null) return "-";
    return `${value > 0 ? "+" : ""}${value.toFixed(1)}%`;
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case "pending":
        return (
          <Badge variant="outline" className="bg-orange-500/10 text-orange-600 border-orange-500/30">
            <Clock className="w-3 h-3 mr-1" />
            In attesa
          </Badge>
        );
      case "submitted":
        return (
          <Badge variant="outline" className="bg-blue-500/10 text-blue-600 border-blue-500/30">
            <MessageSquare className="w-3 h-3 mr-1" />
            Da gestire
          </Badge>
        );
      case "reviewed":
        return (
          <Badge variant="outline" className="bg-green-500/10 text-green-600 border-green-500/30">
            <CheckCircle className="w-3 h-3 mr-1" />
            Gestito
          </Badge>
        );
      default:
        return <Badge variant="outline">{status}</Badge>;
    }
  };

  const handleOpenReport = (alert: TutorAlert) => {
    setSelectedAlert(alert);
  };

  const handleMarkAsReviewed = async () => {
    if (!selectedAlert || !actionText.trim()) return;
    await markAsReviewed.mutateAsync({
      reportId: selectedAlert.id,
      actionTaken: actionText,
    });
    setSelectedAlert(null);
    setShowActionDialog(false);
    setActionText("");
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-12">
        <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
      </div>
    );
  }

  const AlertCard = ({ alert }: { alert: TutorAlert }) => {
    const isCritical =
      (alert.delta_ticket_pct !== null && alert.delta_ticket_pct <= -10) ||
      (alert.delta_accept_pct !== null && alert.delta_accept_pct <= -7);

    return (
      <Card
        className={`cursor-pointer hover:shadow-md transition-shadow ${
          isCritical && alert.status !== "reviewed" ? "border-destructive/50" : ""
        }`}
        onClick={() => handleOpenReport(alert)}
      >
        <CardContent className="p-4">
          <div className="flex items-start justify-between gap-4">
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2 mb-1">
                <span className="font-medium truncate">{alert.clinic.name}</span>
                {getStatusBadge(alert.status)}
              </div>
              <p className="text-sm text-muted-foreground flex items-center gap-1">
                <User className="h-3 w-3" />
                {alert.cm.first_name} {alert.cm.last_name}
              </p>
              <p className="text-xs text-muted-foreground flex items-center gap-1 mt-1">
                <Calendar className="h-3 w-3" />
                Settimana {alert.week_number}, {alert.year}
              </p>
            </div>

            <div className="text-right">
              <div className="flex flex-col gap-1">
                {alert.delta_ticket_pct !== null && (
                  <div className="flex items-center gap-1 text-sm text-destructive">
                    <TrendingDown className="h-4 w-4" />
                    <span>Ticket: {formatDelta(alert.delta_ticket_pct)}</span>
                  </div>
                )}
                {alert.delta_accept_pct !== null && (
                  <div className="flex items-center gap-1 text-sm text-destructive">
                    <TrendingDown className="h-4 w-4" />
                    <span>Accept: {formatDelta(alert.delta_accept_pct)}</span>
                  </div>
                )}
              </div>
            </div>
          </div>
        </CardContent>
      </Card>
    );
  };

  return (
    <div className="space-y-6">
      {/* Stats Overview */}
      <div className="grid grid-cols-3 gap-4">
        <Card>
          <CardContent className="p-4 text-center">
            <div className="text-2xl font-bold text-orange-500">{pendingAlerts.length}</div>
            <div className="text-sm text-muted-foreground">In attesa</div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4 text-center">
            <div className="text-2xl font-bold text-blue-500">{submittedAlerts.length}</div>
            <div className="text-sm text-muted-foreground">Da gestire</div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4 text-center">
            <div className="text-2xl font-bold text-green-500">{reviewedAlerts.length}</div>
            <div className="text-sm text-muted-foreground">Gestiti</div>
          </CardContent>
        </Card>
      </div>

      {/* Alerts requiring action */}
      {submittedAlerts.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-blue-600">
              <MessageSquare className="h-5 w-5" />
              Report da Gestire
            </CardTitle>
            <CardDescription>
              Questi CM hanno compilato il questionario e attendono il tuo supporto
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            {submittedAlerts.map((alert) => (
              <AlertCard key={alert.id} alert={alert} />
            ))}
          </CardContent>
        </Card>
      )}

      {/* Pending alerts */}
      {pendingAlerts.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-orange-600">
              <Clock className="h-5 w-5" />
              Alert In Attesa
            </CardTitle>
            <CardDescription>
              In attesa che il CM compili il questionario di riflessione
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            {pendingAlerts.map((alert) => (
              <AlertCard key={alert.id} alert={alert} />
            ))}
          </CardContent>
        </Card>
      )}

      {/* Reviewed alerts */}
      {reviewedAlerts.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-green-600">
              <CheckCircle className="h-5 w-5" />
              Alert Gestiti
            </CardTitle>
            <CardDescription>Report già presi in carico</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            {reviewedAlerts.slice(0, 5).map((alert) => (
              <AlertCard key={alert.id} alert={alert} />
            ))}
          </CardContent>
        </Card>
      )}

      {/* Empty state */}
      {alerts.length === 0 && (
        <Card>
          <CardContent className="py-12 text-center">
            <CheckCircle className="h-12 w-12 text-green-500 mx-auto mb-4" />
            <h3 className="text-lg font-medium mb-2">Nessun Alert Attivo</h3>
            <p className="text-muted-foreground">
              Al momento non ci sono cali di performance nelle cliniche del tuo gruppo.
            </p>
          </CardContent>
        </Card>
      )}

      {/* Report Detail Dialog */}
      <Dialog open={!!selectedAlert} onOpenChange={() => setSelectedAlert(null)}>
        <DialogContent className="sm:max-w-2xl max-h-[90vh] overflow-y-auto">
          {selectedAlert && (
            <>
              <DialogHeader>
                <DialogTitle className="flex items-center gap-2">
                  <FileText className="h-5 w-5" />
                  Report Performance - {selectedAlert.clinic.name}
                </DialogTitle>
                <DialogDescription>
                  {selectedAlert.cm.first_name} {selectedAlert.cm.last_name} • Settimana{" "}
                  {selectedAlert.week_number}, {selectedAlert.year}
                </DialogDescription>
              </DialogHeader>

              {/* Delta Summary */}
              <div className="flex gap-4 p-3 bg-destructive/10 rounded-lg">
                {selectedAlert.delta_ticket_pct !== null && (
                  <div className="flex items-center gap-2 text-sm">
                    <TrendingDown className="h-4 w-4 text-destructive" />
                    <span>
                      Ticket: <strong>{formatDelta(selectedAlert.delta_ticket_pct)}</strong>
                    </span>
                  </div>
                )}
                {selectedAlert.delta_accept_pct !== null && (
                  <div className="flex items-center gap-2 text-sm">
                    <TrendingDown className="h-4 w-4 text-destructive" />
                    <span>
                      Accept: <strong>{formatDelta(selectedAlert.delta_accept_pct)}</strong>
                    </span>
                  </div>
                )}
              </div>

              {selectedAlert.status === "pending" ? (
                <div className="text-center py-6 text-muted-foreground">
                  <Clock className="h-8 w-8 mx-auto mb-2" />
                  <p>Il CM non ha ancora compilato il questionario</p>
                </div>
              ) : (
                <div className="space-y-4">
                  {/* AI Summary */}
                  {selectedAlert.ai_summary && (
                    <Card className="bg-primary/5 border-primary/20">
                      <CardContent className="p-4">
                        <h4 className="font-medium flex items-center gap-2 mb-2">
                          <Lightbulb className="h-4 w-4 text-primary" />
                          Analisi AI
                        </h4>
                        <p className="text-sm">{selectedAlert.ai_summary}</p>
                        {selectedAlert.ai_suggestions && selectedAlert.ai_suggestions.length > 0 && (
                          <ul className="mt-2 space-y-1">
                            {selectedAlert.ai_suggestions.map((s, i) => (
                              <li key={i} className="text-sm flex items-start gap-2">
                                <span className="text-primary">•</span>
                                {s}
                              </li>
                            ))}
                          </ul>
                        )}
                      </CardContent>
                    </Card>
                  )}

                  <Separator />

                  {/* CM Responses */}
                  <div className="space-y-4">
                    <div>
                      <h4 className="text-sm font-medium text-muted-foreground mb-1">
                        Causa Principale
                      </h4>
                      <p className="text-sm">
                        {CAUSE_LABELS[selectedAlert.q1_main_cause || ""] ||
                          selectedAlert.q1_main_cause ||
                          "-"}
                      </p>
                    </div>

                    <div>
                      <h4 className="text-sm font-medium text-muted-foreground mb-1">
                        Momento Critico
                      </h4>
                      <p className="text-sm">
                        {MOMENT_LABELS[selectedAlert.q2_specific_moment || ""] ||
                          selectedAlert.q2_specific_moment ||
                          "-"}
                      </p>
                    </div>

                    <div>
                      <h4 className="text-sm font-medium text-muted-foreground mb-1">
                        Obiezioni Frequenti
                      </h4>
                      <p className="text-sm whitespace-pre-wrap">
                        {selectedAlert.q3_patient_objections || "-"}
                      </p>
                    </div>

                    <div>
                      <h4 className="text-sm font-medium text-muted-foreground mb-1">
                        Autovalutazione
                      </h4>
                      <p className="text-sm">{selectedAlert.q4_self_evaluation || "-"} / 5</p>
                    </div>

                    <div>
                      <h4 className="text-sm font-medium text-muted-foreground mb-1">
                        Supporto Richiesto
                      </h4>
                      <p className="text-sm">
                        {SUPPORT_LABELS[selectedAlert.q5_support_needed || ""] ||
                          selectedAlert.q5_support_needed ||
                          "-"}
                      </p>
                    </div>

                    {selectedAlert.additional_notes && (
                      <div>
                        <h4 className="text-sm font-medium text-muted-foreground mb-1">
                          Note Aggiuntive
                        </h4>
                        <p className="text-sm whitespace-pre-wrap">
                          {selectedAlert.additional_notes}
                        </p>
                      </div>
                    )}
                  </div>

                  {/* Tutor Action (if reviewed) */}
                  {selectedAlert.status === "reviewed" && selectedAlert.tutor_action_taken && (
                    <>
                      <Separator />
                      <div className="bg-green-500/10 p-4 rounded-lg">
                        <h4 className="font-medium flex items-center gap-2 mb-2 text-green-600">
                          <CheckCircle className="h-4 w-4" />
                          Azione Intrapresa
                        </h4>
                        <p className="text-sm">{selectedAlert.tutor_action_taken}</p>
                      </div>
                    </>
                  )}

                  {/* Action Button */}
                  {selectedAlert.status === "submitted" && (
                    <Button
                      className="w-full"
                      onClick={() => setShowActionDialog(true)}
                    >
                      Registra Azione di Supporto
                    </Button>
                  )}
                </div>
              )}
            </>
          )}
        </DialogContent>
      </Dialog>

      {/* Action Dialog */}
      <Dialog open={showActionDialog} onOpenChange={setShowActionDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Registra Azione di Supporto</DialogTitle>
            <DialogDescription>
              Descrivi l'azione che intendi intraprendere per supportare il CM
            </DialogDescription>
          </DialogHeader>

          <Textarea
            value={actionText}
            onChange={(e) => setActionText(e.target.value)}
            placeholder="Es: Programmato role play su gestione obiezioni prezzo per venerdì..."
            rows={4}
          />

          <DialogFooter>
            <Button variant="outline" onClick={() => setShowActionDialog(false)}>
              Annulla
            </Button>
            <Button
              onClick={handleMarkAsReviewed}
              disabled={!actionText.trim() || markAsReviewed.isPending}
            >
              {markAsReviewed.isPending ? (
                <Loader2 className="h-4 w-4 animate-spin mr-2" />
              ) : (
                <CheckCircle className="h-4 w-4 mr-2" />
              )}
              Conferma
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default TutorAlertsTab;
