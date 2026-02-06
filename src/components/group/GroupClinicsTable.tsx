import { useMemo } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { 
  Table, 
  TableBody, 
  TableCell, 
  TableHead, 
  TableHeader, 
  TableRow 
} from "@/components/ui/table";
import { Building2, User } from "lucide-react";
import { useGroupClinics } from "@/hooks/useEgolessProgram";
import { useClinicLeaderboard } from "@/hooks/useLeaderboard";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import KpiDataNote from "@/components/kpi/KpiDataNote";

interface GroupClinicsTableProps {
  groupId: string;
}

const GroupClinicsTable = ({ groupId }: GroupClinicsTableProps) => {
  const { data: groupClinics, isLoading: clinicsLoading } = useGroupClinics(groupId);
  const { data: leaderboard, isLoading: leaderboardLoading } = useClinicLeaderboard();


  // Fetch CM names for clinics in this group via backend function (works with current RLS)
  const { data: clinicCMMap } = useQuery<Map<string, { name: string }>>({
    queryKey: ['group-clinic-cms', groupId],
    queryFn: async () => {
      const { data, error } = await supabase.rpc('get_group_clinic_cms', {
        p_group_id: groupId,
      });

      if (error) throw error;

      const result = new Map<string, { name: string }>();
      (data || []).forEach((row: any) => {
        const name = `${row.first_name || ''} ${row.last_name || ''}`.trim() || 'N/A';
        result.set(row.clinic_id, { name });
      });

      return result;
    },
    enabled: !!groupId,
  });


  const tableData = useMemo(() => {
    if (!groupClinics || !leaderboard) return [];

    return groupClinics.map(gc => {
      const leaderboardEntry = leaderboard.find(l => l.clinic_id === gc.clinic_id);
      const cmInfo = clinicCMMap?.get(gc.clinic_id);

      return {
        id: gc.clinic_id,
        name: gc.clinic?.name || 'N/A',
        area: gc.clinic?.area || null,
        cmName: cmInfo?.name || null,
        rank: leaderboardEntry?.rank || null,
        score: leaderboardEntry?.score || null
      };
    }).sort((a, b) => {
      // Sort by rank (nulls last)
      if (a.rank === null && b.rank === null) return 0;
      if (a.rank === null) return 1;
      if (b.rank === null) return -1;
      return a.rank - b.rank;
    });
  }, [groupClinics, clinicCMMap, leaderboard]);

  const getRankBadge = (rank: number | null) => {
    if (rank === null) return <span className="text-muted-foreground">—</span>;
    if (rank === 1) return <span className="text-lg">🥇</span>;
    if (rank === 2) return <span className="text-lg">🥈</span>;
    if (rank === 3) return <span className="text-lg">🥉</span>;
    return <Badge variant="outline" className="text-xs">#{rank}</Badge>;
  };

  if (clinicsLoading || leaderboardLoading) {
    return (
      <Card>
        <CardHeader className="pb-3">
          <Skeleton className="h-6 w-40" />
        </CardHeader>
        <CardContent>
          <Skeleton className="h-32 w-full" />
        </CardContent>
      </Card>
    );
  }

  if (!tableData || tableData.length === 0) {
    return (
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-base flex items-center gap-2">
            <Building2 className="w-4 h-4 text-primary" />
            Cliniche del Gruppo
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="text-center py-6 text-muted-foreground">
            <Building2 className="w-10 h-10 mx-auto mb-2 opacity-50" />
            <p className="text-sm">Nessuna clinica assegnata al gruppo</p>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="text-base flex items-center gap-2">
          <Building2 className="w-4 h-4 text-primary" />
          Cliniche del Gruppo
          <Badge variant="secondary" className="ml-2">{tableData.length}</Badge>
        </CardTitle>
      </CardHeader>
      <CardContent className="pt-0">
        <KpiDataNote />
        <div className="overflow-x-auto -mx-4 sm:mx-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="w-16 text-center">Pos.</TableHead>
                <TableHead>Clinica</TableHead>
                <TableHead>AM</TableHead>
                <TableHead>CM</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {tableData.map((clinic) => (
                <TableRow key={clinic.id}>
                  <TableCell className="py-2 text-center">
                    {getRankBadge(clinic.rank)}
                  </TableCell>
                  <TableCell className="py-2">
                    <span className="font-medium text-sm">{clinic.name}</span>
                  </TableCell>
                  <TableCell className="py-2">
                    {clinic.area ? (
                      <Badge variant="outline" className="text-xs">
                        {clinic.area}
                      </Badge>
                    ) : (
                      <span className="text-muted-foreground text-xs">—</span>
                    )}
                  </TableCell>
                  <TableCell className="py-2">
                    {clinic.cmName ? (
                      <div className="flex items-center gap-1.5 text-sm">
                        <User className="w-3 h-3 text-muted-foreground" />
                        {clinic.cmName}
                      </div>
                    ) : (
                      <span className="text-muted-foreground text-xs">—</span>
                    )}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
        <p className="text-xs text-muted-foreground mt-3 text-center">
          Posizione nella classifica generale Egoless
        </p>
      </CardContent>
    </Card>
  );
};

export default GroupClinicsTable;
