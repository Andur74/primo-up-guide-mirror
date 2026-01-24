import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";
import { Trophy, Medal, Award, Users } from "lucide-react";
import { useAMClinics } from "@/hooks/useAMClinics";

const getRankBadge = (rank: number | null) => {
  if (rank === null) {
    return <Badge variant="secondary">N/D</Badge>;
  }
  
  switch (rank) {
    case 1:
      return (
        <Badge className="bg-chart-4/10 text-chart-4 border-chart-4/30">
          <Trophy className="w-3 h-3 mr-1" />
          1°
        </Badge>
      );
    case 2:
      return (
        <Badge variant="secondary">
          <Medal className="w-3 h-3 mr-1" />
          2°
        </Badge>
      );
    case 3:
      return (
        <Badge className="bg-chart-3/10 text-chart-3 border-chart-3/30">
          <Award className="w-3 h-3 mr-1" />
          3°
        </Badge>
      );
    default:
      return (
        <Badge variant="outline">
          {rank}°
        </Badge>
      );
  }
};

interface AMClinicsTableProps {
  clinicIds?: string[];
}

const AMClinicsTable = ({ clinicIds }: AMClinicsTableProps) => {
  const { data: clinics, isLoading } = useAMClinics(clinicIds);

  if (isLoading) {
    return (
      <Card>
        <CardHeader>
          <Skeleton className="h-6 w-48" />
        </CardHeader>
        <CardContent>
          <div className="space-y-3">
            {[1, 2, 3, 4, 5].map(i => (
              <Skeleton key={i} className="h-12 w-full" />
            ))}
          </div>
        </CardContent>
      </Card>
    );
  }

  if (!clinics?.length) {
    return (
      <Card>
        <CardContent className="py-8 text-center">
          <p className="text-muted-foreground">Nessuna clinica associata</p>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader className="pb-2">
        <CardTitle className="text-base flex items-center gap-2">
          <Users className="w-4 h-4" />
          Dettaglio Cliniche
        </CardTitle>
      </CardHeader>
      <CardContent className="p-0">
        <div className="overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Clinica</TableHead>
                <TableHead>Clinic Manager</TableHead>
                <TableHead>Gruppo</TableHead>
                <TableHead className="text-center">Rank</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {clinics.map((clinic) => (
                <TableRow key={clinic.clinic_id}>
                  <TableCell className="font-medium">{clinic.clinic_name}</TableCell>
                  <TableCell>
                    {clinic.cm_name || (
                      <span className="text-muted-foreground italic">Non assegnato</span>
                    )}
                  </TableCell>
                  <TableCell>
                    {clinic.group_name ? (
                      <Badge variant="outline" className="bg-primary/5">
                        {clinic.group_name}
                      </Badge>
                    ) : (
                      <span className="text-muted-foreground italic">Non assegnato</span>
                    )}
                  </TableCell>
                  <TableCell className="text-center">
                    {getRankBadge(clinic.rank)}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      </CardContent>
    </Card>
  );
};

export default AMClinicsTable;
