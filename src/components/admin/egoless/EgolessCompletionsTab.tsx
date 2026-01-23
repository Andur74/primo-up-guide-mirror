import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { Skeleton } from "@/components/ui/skeleton";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Label } from "@/components/ui/label";
import { useMonthlyThemes } from "@/hooks/useEgolessProgram";
import { useClinicsData } from "@/hooks/useClinicsData";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { GraduationCap, Loader2 } from "lucide-react";

const EgolessCompletionsTab = () => {
  const { data: themes, isLoading: themesLoading } = useMonthlyThemes();
  const { clinics, isLoading: clinicsLoading } = useClinicsData();
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const [filterTheme, setFilterTheme] = useState<string>("");
  const [updatingCell, setUpdatingCell] = useState<string | null>(null);

  // Fetch completions
  const { data: completions, isLoading: completionsLoading } = useQuery({
    queryKey: ['egoless-completions'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('egoless_course_completions')
        .select('*');
      
      if (error) throw error;
      return data;
    }
  });

  const isCompleted = (clinicId: string, themeId: string) => {
    return completions?.some(c => c.clinic_id === clinicId && c.theme_id === themeId);
  };

  const handleToggleCompletion = async (clinicId: string, themeId: string) => {
    const cellKey = `${clinicId}-${themeId}`;
    setUpdatingCell(cellKey);

    try {
      const existing = completions?.find(c => c.clinic_id === clinicId && c.theme_id === themeId);

      if (existing) {
        // Remove completion
        const { error } = await supabase
          .from('egoless_course_completions')
          .delete()
          .eq('id', existing.id);

        if (error) throw error;
      } else {
        // Add completion
        const { error } = await supabase
          .from('egoless_course_completions')
          .insert({
            clinic_id: clinicId,
            theme_id: themeId,
            completed_by: user?.id,
          });

        if (error) throw error;
      }

      queryClient.invalidateQueries({ queryKey: ['egoless-completions'] });
    } catch (error) {
      console.error('Error toggling completion:', error);
      toast({
        title: "Errore",
        description: "Impossibile aggiornare lo stato",
        variant: "destructive",
      });
    } finally {
      setUpdatingCell(null);
    }
  };

  const isLoading = themesLoading || clinicsLoading || completionsLoading;

  if (isLoading) {
    return <Skeleton className="h-64 w-full" />;
  }

  const filteredThemes = filterTheme 
    ? themes?.filter(t => t.id === filterTheme)
    : themes;

  return (
    <div className="space-y-4">
      {/* Filter */}
      <div className="flex items-end gap-4">
        <div className="space-y-2">
          <Label>Filtra per Tema</Label>
          <Select value={filterTheme} onValueChange={setFilterTheme}>
            <SelectTrigger className="w-64">
              <SelectValue placeholder="Tutti i temi" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="">Tutti</SelectItem>
              {themes?.map((t) => (
                <SelectItem key={t.id} value={t.id}>{t.title}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <GraduationCap className="w-5 h-5" />
            Completamento Corsi
          </CardTitle>
        </CardHeader>
        <CardContent>
          {!filteredThemes || filteredThemes.length === 0 ? (
            <div className="text-center py-8 text-muted-foreground">
              <GraduationCap className="w-12 h-12 mx-auto mb-4 opacity-50" />
              <p>Nessun tema disponibile. Crea prima i temi mensili.</p>
            </div>
          ) : clinics.length === 0 ? (
            <div className="text-center py-8 text-muted-foreground">
              <p>Nessuna clinica disponibile.</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="sticky left-0 bg-background">Clinica</TableHead>
                    {filteredThemes.map((theme) => (
                      <TableHead key={theme.id} className="text-center min-w-24">
                        {theme.title}
                      </TableHead>
                    ))}
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {clinics.map((clinic) => (
                    <TableRow key={clinic.id}>
                      <TableCell className="sticky left-0 bg-background font-medium">
                        {clinic.clinic}
                      </TableCell>
                      {filteredThemes.map((theme) => {
                        const cellKey = `${clinic.id}-${theme.id}`;
                        const completed = isCompleted(clinic.id, theme.id);
                        const isUpdating = updatingCell === cellKey;

                        return (
                          <TableCell key={theme.id} className="text-center">
                            {isUpdating ? (
                              <Loader2 className="w-4 h-4 animate-spin mx-auto" />
                            ) : (
                              <Checkbox
                                checked={completed}
                                onCheckedChange={() => handleToggleCompletion(clinic.id, theme.id)}
                              />
                            )}
                          </TableCell>
                        );
                      })}
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
};

export default EgolessCompletionsTab;
