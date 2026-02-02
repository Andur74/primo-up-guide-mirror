import { useState } from "react";
import { AlertTriangle, TrendingDown, ChevronRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { useKpiAlerts } from "@/hooks/useKpiAlerts";
import PerformanceReportModal from "./PerformanceReportModal";

const PerformanceAlertBanner = () => {
  const { pendingAlerts, hasActiveAlert } = useKpiAlerts();
  const [showModal, setShowModal] = useState(false);
  const [selectedAlert, setSelectedAlert] = useState<string | null>(null);

  if (!hasActiveAlert) return null;

  const alert = pendingAlerts[0];
  const isCritical =
    (alert.delta_ticket_pct !== null && alert.delta_ticket_pct <= -10) ||
    (alert.delta_accept_pct !== null && alert.delta_accept_pct <= -7);

  const handleOpenModal = () => {
    setSelectedAlert(alert.id);
    setShowModal(true);
  };

  const formatDelta = (value: number | null) => {
    if (value === null) return "-";
    return `${value > 0 ? "+" : ""}${value.toFixed(1)}%`;
  };

  return (
    <>
      <Alert
        variant="destructive"
        className={`border-2 ${
          isCritical
            ? "bg-red-500/10 border-red-500"
            : "bg-orange-500/10 border-orange-500"
        }`}
      >
        <AlertTriangle
          className={`h-5 w-5 ${isCritical ? "text-red-500" : "text-orange-500"}`}
        />
        <AlertTitle className="text-base font-semibold flex items-center gap-2">
          {isCritical ? "Attenzione: Calo Critico" : "Attenzione: Performance in Calo"}
        </AlertTitle>
        <AlertDescription className="mt-2 space-y-3">
          <p className="text-sm text-muted-foreground">
            I dati della settimana {alert.week_number} mostrano uno scostamento significativo:
          </p>

          <div className="flex gap-4">
            {alert.delta_ticket_pct !== null && (
              <div className="flex items-center gap-2 text-sm">
                <TrendingDown className="h-4 w-4 text-destructive" />
                <span>Ticket: {formatDelta(alert.delta_ticket_pct)}</span>
              </div>
            )}
            {alert.delta_accept_pct !== null && (
              <div className="flex items-center gap-2 text-sm">
                <TrendingDown className="h-4 w-4 text-destructive" />
                <span>Accept: {formatDelta(alert.delta_accept_pct)}</span>
              </div>
            )}
          </div>

          <p className="text-sm text-muted-foreground">
            Compila un breve questionario per aiutarci a capire cosa è successo e come supportarti.
          </p>

          <Button
            onClick={handleOpenModal}
            className="w-full sm:w-auto mt-2"
            variant={isCritical ? "destructive" : "default"}
          >
            Compila il Questionario
            <ChevronRight className="h-4 w-4 ml-1" />
          </Button>
        </AlertDescription>
      </Alert>

      {selectedAlert && (
        <PerformanceReportModal
          open={showModal}
          onOpenChange={setShowModal}
          reportId={selectedAlert}
          weekNumber={alert.week_number}
          deltaTicket={alert.delta_ticket_pct}
          deltaAccept={alert.delta_accept_pct}
        />
      )}
    </>
  );
};

export default PerformanceAlertBanner;
