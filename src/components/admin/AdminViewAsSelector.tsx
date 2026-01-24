import { useState, useMemo } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Skeleton } from "@/components/ui/skeleton";
import { Eye, Search, X, User, Building2, Users } from "lucide-react";
import { useViewAsUsers, ViewAsUser } from "@/hooks/useAdminViewAs";

const ROLE_LABELS: Record<string, string> = {
  tutor: 'Tutor',
  cm: 'Clinic Manager',
  am: 'Area Manager',
};

const ROLE_COLORS: Record<string, string> = {
  tutor: 'bg-chart-2 text-chart-2-foreground',
  cm: 'bg-primary text-primary-foreground',
  am: 'bg-chart-5 text-chart-5-foreground',
};

interface AdminViewAsSelectorProps {
  onSelectUser: (user: ViewAsUser) => void;
  selectedUserId?: string | null;
  onClearSelection: () => void;
}

const AdminViewAsSelector = ({ 
  onSelectUser, 
  selectedUserId,
  onClearSelection 
}: AdminViewAsSelectorProps) => {
  const [searchQuery, setSearchQuery] = useState("");
  const { data: users, isLoading } = useViewAsUsers();

  const filteredUsers = useMemo(() => {
    if (!users) return [];
    if (!searchQuery.trim()) return users;

    const query = searchQuery.toLowerCase();
    return users.filter(user => {
      const fullName = `${user.first_name || ''} ${user.last_name || ''}`.toLowerCase();
      const email = user.email?.toLowerCase() || '';
      const clinicNames = user.clinics.map(c => c.name.toLowerCase()).join(' ');
      const groupName = user.egoless_group?.name.toLowerCase() || '';

      return fullName.includes(query) || 
             email.includes(query) || 
             clinicNames.includes(query) ||
             groupName.includes(query);
    });
  }, [users, searchQuery]);

  // Group users by role for better navigation
  const groupedUsers = useMemo(() => {
    const groups: Record<string, ViewAsUser[]> = {
      am: [],
      tutor: [],
      cm: [],
    };

    filteredUsers.forEach(user => {
      const role = user.role || 'cm';
      if (groups[role]) {
        groups[role].push(user);
      } else {
        groups.cm.push(user);
      }
    });

    return groups;
  }, [filteredUsers]);

  if (isLoading) {
    return (
      <Card>
        <CardHeader className="pb-3">
          <Skeleton className="h-6 w-48" />
        </CardHeader>
        <CardContent>
          <div className="space-y-3">
            {[1, 2, 3].map(i => (
              <Skeleton key={i} className="h-16 w-full" />
            ))}
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="border-primary/20">
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between">
          <CardTitle className="text-base flex items-center gap-2">
            <Eye className="w-4 h-4 text-primary" />
            Visualizza come utente
          </CardTitle>
          {selectedUserId && (
            <Button variant="ghost" size="sm" onClick={onClearSelection}>
              <X className="w-4 h-4 mr-1" />
              Esci
            </Button>
          )}
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* Search */}
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <Input
            placeholder="Cerca per nome, email, clinica..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-9"
          />
        </div>

        {/* User List */}
        <ScrollArea className="h-[400px]">
          <div className="space-y-4">
            {/* Area Managers */}
            {groupedUsers.am.length > 0 && (
              <div>
                <h3 className="text-xs font-semibold text-muted-foreground mb-2 flex items-center gap-1">
                  <Building2 className="w-3 h-3" />
                  Area Manager ({groupedUsers.am.length})
                </h3>
                <div className="space-y-2">
                  {groupedUsers.am.map(user => (
                    <UserCard 
                      key={user.id} 
                      user={user} 
                      isSelected={selectedUserId === user.id}
                      onSelect={() => onSelectUser(user)} 
                    />
                  ))}
                </div>
              </div>
            )}

            {/* Tutors */}
            {groupedUsers.tutor.length > 0 && (
              <div>
                <h3 className="text-xs font-semibold text-muted-foreground mb-2 flex items-center gap-1">
                  <Users className="w-3 h-3" />
                  Tutor ({groupedUsers.tutor.length})
                </h3>
                <div className="space-y-2">
                  {groupedUsers.tutor.map(user => (
                    <UserCard 
                      key={user.id} 
                      user={user} 
                      isSelected={selectedUserId === user.id}
                      onSelect={() => onSelectUser(user)} 
                    />
                  ))}
                </div>
              </div>
            )}

            {/* Clinic Managers */}
            {groupedUsers.cm.length > 0 && (
              <div>
                <h3 className="text-xs font-semibold text-muted-foreground mb-2 flex items-center gap-1">
                  <User className="w-3 h-3" />
                  Clinic Manager ({groupedUsers.cm.length})
                </h3>
                <div className="space-y-2">
                  {groupedUsers.cm.map(user => (
                    <UserCard 
                      key={user.id} 
                      user={user} 
                      isSelected={selectedUserId === user.id}
                      onSelect={() => onSelectUser(user)} 
                    />
                  ))}
                </div>
              </div>
            )}

            {filteredUsers.length === 0 && (
              <p className="text-sm text-muted-foreground text-center py-4">
                Nessun utente trovato
              </p>
            )}
          </div>
        </ScrollArea>
      </CardContent>
    </Card>
  );
};

interface UserCardProps {
  user: ViewAsUser;
  isSelected: boolean;
  onSelect: () => void;
}

const UserCard = ({ user, isSelected, onSelect }: UserCardProps) => {
  const fullName = `${user.first_name || ''} ${user.last_name || ''}`.trim() || 'Utente';
  const role = user.role || 'cm';

  return (
    <button
      onClick={onSelect}
      className={`w-full p-3 rounded-lg border text-left transition-colors ${
        isSelected 
          ? 'border-primary bg-primary/5' 
          : 'border-border hover:border-primary/50 hover:bg-muted/50'
      }`}
    >
      <div className="flex items-start justify-between gap-2">
        <div className="flex-1 min-w-0">
          <p className="font-medium text-sm truncate">{fullName}</p>
          <p className="text-xs text-muted-foreground truncate">{user.email}</p>
          
          <div className="flex items-center gap-2 mt-2 flex-wrap">
            <Badge className={`text-[10px] ${ROLE_COLORS[role] || 'bg-secondary'}`}>
              {ROLE_LABELS[role] || role}
            </Badge>
            
            {user.clinics.length > 0 && (
              <span className="text-[10px] text-muted-foreground">
                {user.clinics.length === 1 
                  ? user.clinics[0].name 
                  : `${user.clinics.length} cliniche`}
              </span>
            )}

            {user.egoless_group && (
              <Badge variant="outline" className="text-[10px]">
                {user.egoless_group.name}
              </Badge>
            )}
          </div>
        </div>
        
        <Eye className={`w-4 h-4 shrink-0 ${isSelected ? 'text-primary' : 'text-muted-foreground'}`} />
      </div>
    </button>
  );
};

export default AdminViewAsSelector;
