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

  type CMProfileLite = { id: string; first_name: string | null; last_name: string | null };
  type ClinicWithCM = {
    id: string;
    name: string;
    area: string | null;
    cm_id: string | null;
    cmProfile: CMProfileLite | null;
  };

  // Fetch CM profiles for each clinic using associations (same pattern as useClinicsData)
  const clinicIds = useMemo(() => 
    groupClinics?.map(gc => gc.clinic_id) || [], 
    [groupClinics]
  );

  const { data: clinicCMMap } = useQuery<Map<string, { name: string }>>({
    queryKey: ['clinics-cm-via-associations', clinicIds],
    queryFn: async () => {
      if (clinicIds.length === 0) return new Map();
      
      // 1. Get all users with CM role
      const { data: cmRoles, error: rolesError } = await supabase
        .from('user_roles')
        .select('user_id')
        .eq('role', 'cm');

      if (rolesError) throw rolesError;

      const cmUserIds = (cmRoles || []).map(r => r.user_id);
      if (cmUserIds.length === 0) return new Map();

      // 2. Get clinic associations for these CM users
      const { data: associations, error: assocError } = await supabase
        .from('user_clinic_associations')
        .select('clinic_id, user_id')
        .in('clinic_id', clinicIds)
        .in('user_id', cmUserIds);

      if (assocError) throw assocError;

      // 3. Get profiles for CM users
      const userIds = [...new Set((associations || []).map(a => a.user_id))];
      if (userIds.length === 0) return new Map();

      const { data: profiles, error: profilesError } = await supabase
        .from('profiles')
        .select('id, first_name, last_name')
        .in('id', userIds);

      if (profilesError) throw profilesError;

      // 4. Build clinic -> CM name map
      const profileMap = new Map((profiles || []).map(p => [p.id, p]));
      const result = new Map<string, { name: string }>();
      
      (associations || []).forEach((assoc) => {
        const profile = profileMap.get(assoc.user_id);
        if (profile) {
          const name = `${profile.first_name || ''} ${profile.last_name || ''}`.trim() || 'N/A';
          result.set(assoc.clinic_id, { name });
        }
      });

      return result;
    },
    enabled: clinicIds.length > 0
  });

  const tableData = useMemo(() => {
    if (!groupClinics || !leaderboard) return [];

    return groupClinics.map(gc => {
      const clinicWithCM = clinicsWithCM?.find(c => c.id === gc.clinic_id);
      const leaderboardEntry = leaderboard.find(l => l.clinic_id === gc.clinic_id);
      
      const cm = clinicWithCM?.cmProfile;
      const cmName = cm ? `${cm.first_name || ''} ${cm.last_name || ''}`.trim() : null;

      return {
        id: gc.clinic_id,
        name: gc.clinic?.name || 'N/A',
        area: gc.clinic?.area || null,
        cmName,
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
  }, [groupClinics, clinicsWithCM, leaderboard]);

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
