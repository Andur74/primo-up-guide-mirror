import { useState, useEffect, useMemo } from "react";
import { Check, ChevronsUpDown, Plus, X, User, UserPlus, Mail } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";

export interface ParticipantData {
  user_id?: string;
  name: string;
  email: string;
  isRegistered: boolean;
}

interface UserProfile {
  id: string;
  first_name: string | null;
  last_name: string | null;
  email: string | null;
}

interface ParticipantSelectorProps {
  value: ParticipantData[];
  onChange: (participants: ParticipantData[]) => void;
}

const ParticipantSelector = ({ value, onChange }: ParticipantSelectorProps) => {
  const [open, setOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [users, setUsers] = useState<UserProfile[]>([]);
  const [isLoadingUsers, setIsLoadingUsers] = useState(false);
  
  // Manual entry dialog
  const [isManualDialogOpen, setIsManualDialogOpen] = useState(false);
  const [manualName, setManualName] = useState("");
  const [manualEmail, setManualEmail] = useState("");

  // Fetch users from profiles
  useEffect(() => {
    const fetchUsers = async () => {
      setIsLoadingUsers(true);
      const { data, error } = await supabase
        .from("profiles")
        .select("id, first_name, last_name, email")
        .order("first_name", { ascending: true });

      if (!error && data) {
        setUsers(data);
      }
      setIsLoadingUsers(false);
    };

    fetchUsers();
  }, []);

  // Filter users based on search
  const filteredUsers = useMemo(() => {
    if (!searchQuery.trim()) return users;
    
    const query = searchQuery.toLowerCase();
    return users.filter(user => {
      const fullName = `${user.first_name || ""} ${user.last_name || ""}`.toLowerCase();
      const email = (user.email || "").toLowerCase();
      return fullName.includes(query) || email.includes(query);
    });
  }, [users, searchQuery]);

  // Check if user is already selected
  const isUserSelected = (userId: string) => {
    return value.some(p => p.user_id === userId);
  };

  // Add registered user
  const handleSelectUser = (user: UserProfile) => {
    if (isUserSelected(user.id)) {
      // Remove if already selected
      onChange(value.filter(p => p.user_id !== user.id));
    } else {
      // Add new participant
      const newParticipant: ParticipantData = {
        user_id: user.id,
        name: `${user.first_name || ""} ${user.last_name || ""}`.trim(),
        email: user.email || "",
        isRegistered: true,
      };
      onChange([...value, newParticipant]);
    }
    setSearchQuery("");
  };

  // Add manual participant
  const handleAddManual = () => {
    if (!manualName.trim() || !manualEmail.trim()) return;

    const newParticipant: ParticipantData = {
      name: manualName.trim(),
      email: manualEmail.trim(),
      isRegistered: false,
    };

    onChange([...value, newParticipant]);
    setManualName("");
    setManualEmail("");
    setIsManualDialogOpen(false);
  };

  // Remove participant
  const handleRemove = (index: number) => {
    const newValue = [...value];
    newValue.splice(index, 1);
    onChange(newValue);
  };

  return (
    <div className="space-y-3">
      <Label className="flex items-center gap-2">
        <User className="w-4 h-4" />
        Partecipanti
      </Label>

      {/* Selected participants */}
      {value.length > 0 && (
        <div className="flex flex-wrap gap-2 p-3 bg-muted/50 rounded-lg border">
          {value.map((participant, index) => (
            <Badge 
              key={index} 
              variant={participant.isRegistered ? "default" : "secondary"}
              className="flex items-center gap-1 py-1.5 px-3"
            >
              {participant.isRegistered ? (
                <User className="w-3 h-3" />
              ) : (
                <UserPlus className="w-3 h-3" />
              )}
              <span>{participant.name}</span>
              <button
                type="button"
                onClick={() => handleRemove(index)}
                className="ml-1 hover:bg-background/20 rounded-full p-0.5"
              >
                <X className="w-3 h-3" />
              </button>
            </Badge>
          ))}
        </div>
      )}

      {/* Add participant controls */}
      <div className="flex gap-2">
        {/* User selector dropdown */}
        <Popover open={open} onOpenChange={setOpen}>
          <PopoverTrigger asChild>
            <Button
              variant="outline"
              role="combobox"
              aria-expanded={open}
              className="flex-1 justify-between"
            >
              <span className="flex items-center gap-2">
                <Plus className="w-4 h-4" />
                Seleziona utente registrato
              </span>
              <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
            </Button>
          </PopoverTrigger>
          <PopoverContent className="w-[400px] p-0" align="start">
            <Command>
              <CommandInput 
                placeholder="Cerca per nome o email..." 
                value={searchQuery}
                onValueChange={setSearchQuery}
              />
              <CommandList>
                <CommandEmpty>
                  <div className="py-4 text-center">
                    <p className="text-sm text-muted-foreground mb-2">
                      Nessun utente trovato
                    </p>
                    <Button
                      size="sm"
                      variant="secondary"
                      onClick={() => {
                        setOpen(false);
                        setIsManualDialogOpen(true);
                      }}
                    >
                      <UserPlus className="w-4 h-4 mr-2" />
                      Aggiungi manualmente
                    </Button>
                  </div>
                </CommandEmpty>
                <CommandGroup>
                  {filteredUsers.map((user) => (
                    <CommandItem
                      key={user.id}
                      value={`${user.first_name} ${user.last_name} ${user.email}`}
                      onSelect={() => handleSelectUser(user)}
                    >
                      <Check
                        className={cn(
                          "mr-2 h-4 w-4",
                          isUserSelected(user.id) ? "opacity-100" : "opacity-0"
                        )}
                      />
                      <div className="flex flex-col">
                        <span className="font-medium">
                          {user.first_name || ""} {user.last_name || ""}
                        </span>
                        <span className="text-xs text-muted-foreground">
                          {user.email}
                        </span>
                      </div>
                    </CommandItem>
                  ))}
                </CommandGroup>
              </CommandList>
            </Command>
          </PopoverContent>
        </Popover>

        {/* Manual add button */}
        <Button
          type="button"
          variant="secondary"
          onClick={() => setIsManualDialogOpen(true)}
        >
          <UserPlus className="w-4 h-4 mr-2" />
          Manuale
        </Button>
      </div>

      <p className="text-xs text-muted-foreground">
        Seleziona utenti registrati dall'elenco o aggiungi manualmente persone non ancora registrate.
      </p>

      {/* Manual entry dialog */}
      <Dialog open={isManualDialogOpen} onOpenChange={setIsManualDialogOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <UserPlus className="w-5 h-5" />
              Aggiungi partecipante non registrato
            </DialogTitle>
          </DialogHeader>

          <div className="space-y-4 py-4">
            <p className="text-sm text-muted-foreground">
              Questa persona riceverà un'email con i dettagli della formazione e l'invito a registrarsi all'app.
            </p>

            <div className="space-y-2">
              <Label htmlFor="manual-name">Nome e Cognome *</Label>
              <Input
                id="manual-name"
                value={manualName}
                onChange={(e) => setManualName(e.target.value)}
                placeholder="Es. Mario Rossi"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="manual-email" className="flex items-center gap-2">
                <Mail className="w-4 h-4" />
                Email *
              </Label>
              <Input
                id="manual-email"
                type="email"
                value={manualEmail}
                onChange={(e) => setManualEmail(e.target.value)}
                placeholder="Es. mario.rossi@email.com"
              />
            </div>
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setIsManualDialogOpen(false)}>
              Annulla
            </Button>
            <Button 
              onClick={handleAddManual}
              disabled={!manualName.trim() || !manualEmail.trim()}
            >
              Aggiungi partecipante
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default ParticipantSelector;
