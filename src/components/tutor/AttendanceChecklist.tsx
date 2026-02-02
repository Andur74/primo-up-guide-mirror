import { useState, useEffect } from "react";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { Users } from "lucide-react";
import { AttendanceStatus, AttendanceInput } from "@/hooks/useRoleplayAttendance";

interface GroupUser {
  id: string;
  first_name: string | null;
  last_name: string | null;
}

interface AttendanceChecklistProps {
  sessionId: string;
  groupUsers: GroupUser[];
  isLoading?: boolean;
  initialAttendances?: Record<string, AttendanceStatus>;
  onChange: (attendances: AttendanceInput[]) => void;
}

const STATUS_LABELS: Record<AttendanceStatus, string> = {
  present: 'Presente',
  absent: 'Assente',
  late: 'In ritardo',
  justified: 'Giustificato',
};

const STATUS_COLORS: Record<AttendanceStatus, string> = {
  present: 'text-green-600',
  absent: 'text-red-600',
  late: 'text-yellow-600',
  justified: 'text-blue-600',
};

const AttendanceChecklist = ({
  sessionId,
  groupUsers,
  isLoading = false,
  initialAttendances = {},
  onChange,
}: AttendanceChecklistProps) => {
  const [attendances, setAttendances] = useState<Record<string, AttendanceStatus>>({});

  // Initialize with existing attendances
  useEffect(() => {
    if (Object.keys(initialAttendances).length > 0) {
      setAttendances(initialAttendances);
    } else {
      // Default all users to 'present'
      const defaults: Record<string, AttendanceStatus> = {};
      groupUsers.forEach(user => {
        defaults[user.id] = 'present';
      });
      setAttendances(defaults);
    }
  }, [groupUsers, initialAttendances]);

  // Notify parent of changes
  useEffect(() => {
    const attendanceInputs: AttendanceInput[] = Object.entries(attendances).map(([userId, status]) => ({
      session_id: sessionId,
      user_id: userId,
      status,
    }));
    onChange(attendanceInputs);
  }, [attendances, sessionId, onChange]);

  const handleStatusChange = (userId: string, status: AttendanceStatus) => {
    setAttendances(prev => ({
      ...prev,
      [userId]: status,
    }));
  };

  if (isLoading) {
    return (
      <div className="space-y-3">
        <Skeleton className="h-4 w-24" />
        <Skeleton className="h-12 w-full" />
        <Skeleton className="h-12 w-full" />
        <Skeleton className="h-12 w-full" />
      </div>
    );
  }

  if (!groupUsers || groupUsers.length === 0) {
    return (
      <div className="text-center py-4 text-muted-foreground">
        <Users className="w-8 h-8 mx-auto mb-2 opacity-50" />
        <p className="text-sm">Nessun partecipante nel gruppo</p>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      <Label className="flex items-center gap-2">
        <Users className="w-4 h-4" />
        Presenze Partecipanti *
      </Label>
      
      <div className="space-y-2 max-h-60 overflow-y-auto border rounded-md p-3 bg-muted/30">
        {groupUsers.map((user) => (
          <div 
            key={user.id} 
            className="flex items-center justify-between gap-3 py-2 px-2 rounded-md hover:bg-muted/50"
          >
            <span className="font-medium text-sm">
              {user.first_name} {user.last_name}
            </span>
            
            <Select
              value={attendances[user.id] || 'present'}
              onValueChange={(value) => handleStatusChange(user.id, value as AttendanceStatus)}
            >
              <SelectTrigger className="w-36">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {(Object.keys(STATUS_LABELS) as AttendanceStatus[]).map((status) => (
                  <SelectItem 
                    key={status} 
                    value={status}
                    className={STATUS_COLORS[status]}
                  >
                    {STATUS_LABELS[status]}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        ))}
      </div>
      
      <div className="flex flex-wrap gap-4 text-xs text-muted-foreground">
        <span className="flex items-center gap-1">
          <span className="w-2 h-2 rounded-full bg-primary"></span>
          Presenti: {Object.values(attendances).filter(s => s === 'present').length}
        </span>
        <span className="flex items-center gap-1">
          <span className="w-2 h-2 rounded-full bg-accent"></span>
          In ritardo: {Object.values(attendances).filter(s => s === 'late').length}
        </span>
        <span className="flex items-center gap-1">
          <span className="w-2 h-2 rounded-full bg-destructive"></span>
          Assenti: {Object.values(attendances).filter(s => s === 'absent').length}
        </span>
        <span className="flex items-center gap-1">
          <span className="w-2 h-2 rounded-full bg-secondary"></span>
          Giustificati: {Object.values(attendances).filter(s => s === 'justified').length}
        </span>
      </div>
    </div>
  );
};

export default AttendanceChecklist;
