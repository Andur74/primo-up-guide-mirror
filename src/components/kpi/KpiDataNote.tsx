import { Info } from "lucide-react";

const KpiDataNote = () => (
  <p className="text-xs text-muted-foreground text-center mb-3 px-2 flex items-center justify-center gap-1">
    <Info className="w-3 h-3" />
    I dati sono riferiti alle Prime Visite Sinergia. Score calcolato su media cumulativa vs baseline.
  </p>
);

export default KpiDataNote;
