import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Skeleton } from "@/components/ui/skeleton";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Settings, Save, AlertTriangle, Info, Loader2 } from "lucide-react";
import { toast } from "sonner";

interface AlertThreshold {
  id: string;
  metric_name: string;
  warning_threshold: number;
  critical_threshold: number;
  is_active: boolean;
}

const ThresholdSettings = () => {
  const queryClient = useQueryClient();
  const [editedThresholds, setEditedThresholds] = useState<Record<string, Partial<AlertThreshold>>>({});

  const { data: thresholds, isLoading } = useQuery({
    queryKey: ['kpi-alert-thresholds'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('kpi_alert_thresholds')
        .select('*')
        .order('metric_name');
      if (error) throw error;
      return data as AlertThreshold[];
    }
  });

  const updateMutation = useMutation({
    mutationFn: async (threshold: AlertThreshold) => {
      const { error } = await supabase
        .from('kpi_alert_thresholds')
        .update({
          warning_threshold: threshold.warning_threshold,
          critical_threshold: threshold.critical_threshold,
          is_active: threshold.is_active,
          updated_at: new Date().toISOString()
        })
        .eq('id', threshold.id);
      
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['kpi-alert-thresholds'] });
      setEditedThresholds({});
      toast.success('Soglie aggiornate con successo');
    },
    onError: (error) => {
      console.error('Error updating threshold:', error);
      toast.error('Errore durante l\'aggiornamento');
    }
  });

  const handleChange = (id: string, field: keyof AlertThreshold, value: any) => {
    setEditedThresholds(prev => ({
      ...prev,
      [id]: {
        ...prev[id],
        [field]: value
      }
    }));
  };

  const handleSave = (threshold: AlertThreshold) => {
    const edited = editedThresholds[threshold.id] || {};
    updateMutation.mutate({
      ...threshold,
      ...edited
    });
  };

  const getMetricLabel = (name: string) => {
    switch (name) {
      case 'ticket_medio':
        return 'Ticket Medio Fatturato';
      case 'accept_pv':
        return 'Accept PV %';
      default:
        return name;
    }
  };

  const getMetricDescription = (name: string) => {
    switch (name) {
      case 'ticket_medio':
        return 'Valore medio della fattura per visita';
      case 'accept_pv':
        return 'Percentuale di accettazione del preventivo';
      default:
        return '';
    }
  };

  if (isLoading) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-48 w-full" />
        <Skeleton className="h-48 w-full" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Info Alert */}
      <Alert className="border-blue-500/30 bg-blue-500/5">
        <Info className="h-4 w-4 text-blue-600" />
        <AlertDescription className="text-blue-600">
          Le soglie determinano quando vengono attivati gli alert settimanali per i Clinic Manager. 
          I valori sono <strong>negativi</strong> perché rappresentano un calo rispetto alla settimana precedente.
        </AlertDescription>
      </Alert>

      {/* Threshold Cards */}
      {thresholds?.map((threshold) => {
        const edited = editedThresholds[threshold.id] || {};
        const currentWarning = edited.warning_threshold ?? threshold.warning_threshold;
        const currentCritical = edited.critical_threshold ?? threshold.critical_threshold;
        const currentActive = edited.is_active ?? threshold.is_active;
        const hasChanges = Object.keys(edited).length > 0;

        return (
          <Card key={threshold.id} className={!currentActive ? "opacity-60" : ""}>
            <CardHeader>
              <div className="flex items-center justify-between">
                <div>
                  <CardTitle className="flex items-center gap-2">
                    <Settings className="w-5 h-5" />
                    {getMetricLabel(threshold.metric_name)}
                  </CardTitle>
                  <CardDescription>{getMetricDescription(threshold.metric_name)}</CardDescription>
                </div>
                <div className="flex items-center gap-2">
                  <Label htmlFor={`active-${threshold.id}`} className="text-sm">Attivo</Label>
                  <Switch
                    id={`active-${threshold.id}`}
                    checked={currentActive}
                    onCheckedChange={(v) => handleChange(threshold.id, 'is_active', v)}
                  />
                </div>
              </div>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                {/* Warning Threshold */}
                <div className="space-y-3">
                  <div className="flex items-center gap-2">
                    <div className="w-3 h-3 rounded-full bg-amber-500" />
                    <Label>Soglia Warning</Label>
                  </div>
                  <div className="flex items-center gap-2">
                    <Input
                      type="number"
                      value={currentWarning}
                      onChange={(e) => handleChange(threshold.id, 'warning_threshold', Number(e.target.value))}
                      className="w-24"
                      step={1}
                      max={0}
                    />
                    <span className="text-sm text-muted-foreground">%</span>
                  </div>
                  <p className="text-xs text-muted-foreground">
                    Alert inviato se il calo supera questa soglia
                  </p>
                </div>

                {/* Critical Threshold */}
                <div className="space-y-3">
                  <div className="flex items-center gap-2">
                    <div className="w-3 h-3 rounded-full bg-red-500" />
                    <Label>Soglia Critica</Label>
                  </div>
                  <div className="flex items-center gap-2">
                    <Input
                      type="number"
                      value={currentCritical}
                      onChange={(e) => handleChange(threshold.id, 'critical_threshold', Number(e.target.value))}
                      className="w-24"
                      step={1}
                      max={0}
                    />
                    <span className="text-sm text-muted-foreground">%</span>
                  </div>
                  <p className="text-xs text-muted-foreground">
                    Alert urgente se il calo supera questa soglia
                  </p>
                </div>
              </div>

              {/* Visual example */}
              <div className="bg-muted/50 rounded-lg p-4 space-y-2">
                <p className="text-sm font-medium">Esempio di attivazione:</p>
                <div className="text-sm text-muted-foreground space-y-1">
                  <p>
                    <span className="inline-flex items-center gap-1">
                      <span className="w-2 h-2 rounded-full bg-amber-500" />
                      Warning:
                    </span>{' '}
                    Calo tra {currentWarning}% e {currentCritical}% → Notifica standard
                  </p>
                  <p>
                    <span className="inline-flex items-center gap-1">
                      <span className="w-2 h-2 rounded-full bg-red-500" />
                      Critico:
                    </span>{' '}
                    Calo oltre {currentCritical}% → Notifica urgente
                  </p>
                </div>
              </div>

              {/* Save Button */}
              {hasChanges && (
                <div className="flex justify-end">
                  <Button 
                    onClick={() => handleSave(threshold)}
                    disabled={updateMutation.isPending}
                  >
                    {updateMutation.isPending ? (
                      <>
                        <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                        Salvataggio...
                      </>
                    ) : (
                      <>
                        <Save className="w-4 h-4 mr-2" />
                        Salva modifiche
                      </>
                    )}
                  </Button>
                </div>
              )}
            </CardContent>
          </Card>
        );
      })}

      {(!thresholds || thresholds.length === 0) && (
        <Alert>
          <AlertTriangle className="h-4 w-4" />
          <AlertDescription>
            Nessuna soglia configurata. Contatta l'amministratore per configurare le soglie di alert.
          </AlertDescription>
        </Alert>
      )}
    </div>
  );
};

export default ThresholdSettings;
