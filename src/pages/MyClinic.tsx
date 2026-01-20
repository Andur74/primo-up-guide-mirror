import { useState, useEffect } from "react";
import { useSearchParams } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import { Calendar, AlertTriangle, Sparkles, GraduationCap, Rocket, ChevronRight, Search, Building2, ChevronDown } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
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
import { differenceInDays, format, parseISO } from "date-fns";
import { it } from "date-fns/locale";
import PreMigrationSteps from "@/components/clinic/PreMigrationSteps";
import TrainingSearch from "@/components/clinic/TrainingSearch";
import ClinicManager from "@/components/clinic/ClinicManager";

const MyClinic = () => {
  const { profile, clinics: userClinics } = useAuth();
  const [searchParams] = useSearchParams();
  const [selectedClinicForSearch, setSelectedClinicForSearch] = useState<string>("");
  const [isClinicSearchOpen, setIsClinicSearchOpen] = useState(false);
  const [isTrainingSearchOpen, setIsTrainingSearchOpen] = useState(false);
  const { data: allClinics = [] } = useClinicsQuery();

  // Sort user clinics by migration date
  const sortedUserClinics = [...userClinics].sort((a, b) => 
    new Date(a.migration_date).getTime() - new Date(b.migration_date).getTime()
  );

  // Get urgency colors
  const getUrgencyColor = (daysRemaining: number) => {
    if (daysRemaining <= 0) return 'bg-success text-success-foreground';
    if (daysRemaining <= 7) return 'bg-destructive text-destructive-foreground';
    if (daysRemaining <= 30) return 'bg-warning text-warning-foreground';
    return 'bg-primary text-primary-foreground';
  };

  const getUrgencyBorder = (daysRemaining: number) => {
    if (daysRemaining <= 0) return 'border-success/50';
    if (daysRemaining <= 7) return 'border-destructive/50';
    if (daysRemaining <= 30) return 'border-warning/50';
    return 'border-primary/50';
  };

  const hasUserClinics = userClinics.length > 0;

  // Find searched clinic data
  const searchedClinicData = allClinics.find((c) => c.clinic === selectedClinicForSearch);
  const isSearchedClinicInUserClinics = userClinics.some(c => c.name === selectedClinicForSearch);

  return (
    <div className="p-4 space-y-5 max-w-lg mx-auto pb-24">
      {/* Page Title */}
      <div className="text-center">
        <h1 className="text-2xl font-display text-foreground">La mia clinica e formazione</h1>
        <p className="text-sm text-muted-foreground mt-1">
          {hasUserClinics 
            ? "Le tue cliniche e le sessioni di formazione"
            : "Cerca la tua clinica e le sessioni di formazione"
          }
        </p>
      </div>

      {/* 1) Gestione Cliniche */}
      <ClinicManager />

      {/* 2) User's Clinics with dates - compact banners */}
      {hasUserClinics && (
        <div className="space-y-2">
          <div className="flex items-center gap-2 text-sm font-medium text-muted-foreground">
            <Calendar className="w-4 h-4" />
            <span>Date di migrazione</span>
          </div>

          {sortedUserClinics.map((clinic) => {
            const migrationDate = parseISO(clinic.migration_date);
            const today = new Date();
            const daysRemaining = differenceInDays(migrationDate, today);
            const isPast = daysRemaining <= 0;

            return (
              <motion.div
                key={clinic.id}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
              >
                <Card 
                  className={cn(
                    "overflow-hidden border",
                    getUrgencyBorder(daysRemaining)
                  )}
                >
                  <CardContent className="py-2.5 px-3">
                    <div className="flex items-center gap-3">
                      {/* Countdown compatto */}
                      <div className={cn(
                        "flex-shrink-0 w-12 h-12 rounded-lg flex flex-col items-center justify-center",
                        getUrgencyColor(daysRemaining)
                      )}>
                        {isPast ? (
                          <span className="text-xl">🎉</span>
                        ) : (
                          <>
                            <span className="text-lg font-bold leading-none">{daysRemaining}</span>
                            <span className="text-[9px] opacity-80">giorni</span>
                          </>
                        )}
                      </div>
                      
                      {/* Info clinica */}
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 mb-0.5">
                          <h3 className="font-semibold text-sm truncate">{clinic.name}</h3>
                          {clinic.area && (
                            <Badge variant="outline" className="text-[10px] px-1.5 py-0">
                              {clinic.area}
                            </Badge>
                          )}
                        </div>
                        <p className="text-xs text-muted-foreground flex items-center gap-1">
                          <Calendar className="w-3 h-3" />
                          {format(migrationDate, "d MMMM yyyy", { locale: it })}
                        </p>
                        {isPast && (
                          <p className="text-xs text-success">✅ Migrazione completata</p>
                        )}
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </motion.div>
            );
          })}
        </div>
      )}

      {/* 2) Regola delle 17:00 */}
      <Card className="border-2 border-warning/40 bg-warning/5">
        <CardContent className="p-3">
          <div className="flex items-start gap-3">
            <AlertTriangle className="h-5 w-5 text-warning shrink-0 mt-0.5" />
            <div>
              <p className="font-semibold text-foreground text-sm">
                Regola delle 17:00
              </p>
              <p className="text-xs text-muted-foreground mt-1">
                Completa tutti gli inserimenti su Dentalware entro le 17:00 del giorno prima.
              </p>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* 3) Cosa succederà - PreMigrationSteps */}
      <PreMigrationSteps />

      {/* 4) Area di Prova - dimensioni ridotte */}
      <Card className="border border-pink-400/40 bg-gradient-to-r from-pink-500/5 to-rose-500/5">
        <CardContent className="p-3">
          <div className="flex items-center gap-3">
            <div className="p-1.5 bg-pink-500/20 rounded-lg shrink-0">
              <Rocket className="h-4 w-4 text-pink-500" />
            </div>
            <div className="flex-1">
              <p className="font-semibold text-pink-600 dark:text-pink-400 text-sm">
                🚀 Area di Prova Pronta!
              </p>
              <p className="text-xs text-muted-foreground">
                Controlla lo stato di attivazione sulla Home e inizia a esercitarti.
              </p>
            </div>
          </div>
        </CardContent>
      </Card>

      <Separator />

      {/* 5) La tua formazione */}
      <div className="space-y-3">
        <div className="flex items-center gap-2 text-base font-display text-foreground">
          <GraduationCap className="w-5 h-5 text-primary" />
          <span>La tua formazione</span>
        </div>
        <TrainingSearch />
      </div>

      <Separator />

      {/* 6) Cerca altre cliniche */}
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
                        <span className="text-xs text-muted-foreground">{clinic.date}</span>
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
                      <p className="text-xs text-muted-foreground">Data migrazione</p>
                      <p className="text-lg font-display text-primary">
                        {searchedClinicData.date}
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
