import { useState } from "react";
import { motion } from "framer-motion";
import { GraduationCap, Search, ChevronDown, Calendar, Sparkles } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible";
import { Separator } from "@/components/ui/separator";
import { useAuth } from "@/contexts/AuthContext";
import { useClinicsQuery } from "@/hooks/useClinicsData";
import { cn } from "@/lib/utils";
import TrainingSearch from "@/components/clinic/TrainingSearch";
import ClinicManager from "@/components/clinic/ClinicManager";
import AreaManagerDashboard from "@/components/am/AreaManagerDashboard";

const MyClinic = () => {
  const { clinics: userClinics, role } = useAuth();
  const [selectedClinicForSearch, setSelectedClinicForSearch] = useState<string>("");
  const [isClinicSearchOpen, setIsClinicSearchOpen] = useState(false);
  const { data: allClinics = [] } = useClinicsQuery();

  // Se l'utente è un AM, mostra la dashboard dedicata
  if (role === 'am') {
    return (
      <div className="h-full pb-24">
        <AreaManagerDashboard />
      </div>
    );
  }

  const hasUserClinics = userClinics.length > 0;

  // Find searched clinic data
  const searchedClinicData = allClinics.find((c) => c.clinic === selectedClinicForSearch);
  const isSearchedClinicInUserClinics = userClinics.some(c => c.name === selectedClinicForSearch);

  return (
    <div className="p-4 space-y-5 max-w-lg mx-auto pb-24">
      {/* Page Title */}
      <div className="text-center">
        <h1 className="text-2xl font-display text-foreground">La mia clinica</h1>
        <p className="text-sm text-muted-foreground mt-1">
          {hasUserClinics 
            ? "Le tue cliniche e le sessioni di formazione"
            : "Cerca la tua clinica e le sessioni di formazione"
          }
        </p>
      </div>

      {/* 1) Gestione Cliniche */}
      <ClinicManager />

      <Separator />

      {/* 2) La tua formazione */}
      <div className="space-y-3">
        <div className="flex items-center gap-2 text-base font-display text-foreground">
          <GraduationCap className="w-5 h-5 text-primary" />
          <span>La tua formazione</span>
        </div>
        <TrainingSearch />
      </div>

      <Separator />

      {/* 3) Cerca altre cliniche */}
      <Collapsible open={isClinicSearchOpen} onOpenChange={setIsClinicSearchOpen}>
        <CollapsibleTrigger asChild>
          <Button variant="ghost" className="w-full justify-between h-10">
            <div className="flex items-center gap-2">
              <Search className="w-4 h-4 text-muted-foreground" />
              <span className="text-muted-foreground text-sm">Cerca altre cliniche</span>
            </div>
            <ChevronDown className={cn(
              "w-4 h-4 text-muted-foreground transition-transform",
              isClinicSearchOpen && "rotate-180"
            )} />
          </Button>
        </CollapsibleTrigger>
        <CollapsibleContent className="pt-3">
          <Card className="border shadow-sm">
            <CardContent className="p-4">
              <Select 
                value={selectedClinicForSearch} 
                onValueChange={setSelectedClinicForSearch}
              >
                <SelectTrigger className="w-full h-12 text-sm bg-background border hover:border-primary/50 transition-colors">
                  <SelectValue placeholder="Seleziona una clinica…" />
                </SelectTrigger>
                <SelectContent className="bg-popover z-50 max-h-[300px]">
                  {allClinics.map((clinic) => (
                    <SelectItem key={clinic.clinic} value={clinic.clinic} className="py-2">
                      <div className="flex items-center justify-between w-full gap-4">
                        <span>{clinic.clinic}</span>
                        {clinic.area && (
                          <span className="text-xs text-muted-foreground">{clinic.area}</span>
                        )}
                      </div>
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>

              {/* Show searched clinic details */}
              {searchedClinicData && !isSearchedClinicInUserClinics && (
                <motion.div
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="mt-3"
                >
                  <div className="flex items-center gap-3 p-3 bg-primary/5 rounded-lg">
                    <Calendar className="h-5 w-5 text-primary" />
                    <div>
                      <p className="text-xs text-muted-foreground">Info clinica</p>
                      <p className="text-lg font-display text-primary">
                        {searchedClinicData.clinic}
                      </p>
                    </div>
                    <Sparkles className="h-4 w-4 text-accent animate-pulse ml-auto" />
                  </div>
                </motion.div>
              )}
            </CardContent>
          </Card>
        </CollapsibleContent>
      </Collapsible>
    </div>
  );
};

export default MyClinic;
