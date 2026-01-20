import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { TrainingEvent, ParticipantData } from "./useTrainingEvents";

export interface UserTrainingMatch {
  event: TrainingEvent;
  matchType: "exact" | "partial";
  matchedParticipant: string;
}

// Normalizza una stringa per il confronto (rimuove accenti, spazi extra, lowercase)
const normalizeString = (str: string): string => {
  return str
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "") // Rimuove accenti
    .replace(/\s+/g, " ") // Normalizza spazi multipli
    .trim();
};

// Calcola similarità tra due parole singole
const wordSimilarity = (word1: string, word2: string): number => {
  if (word1 === word2) return 1;
  if (word1.includes(word2) || word2.includes(word1)) {
    // Solo se una è contenuta nell'altra e hanno lunghezza simile
    const lenRatio = Math.min(word1.length, word2.length) / Math.max(word1.length, word2.length);
    return lenRatio > 0.7 ? 0.9 : 0.5;
  }
  return 0;
};

// Trova match tra il nome utente e i partecipanti
// RICHIEDE che ENTRAMBI nome e cognome corrispondano
export const findUserMatch = (
  userFullName: string,
  participants: string[]
): { matched: boolean; matchType: "exact" | "partial"; matchedParticipant: string } | null => {
  const normalizedUser = normalizeString(userFullName);
  const userParts = normalizedUser.split(" ").filter(p => p.length > 0);
  
  // Deve avere almeno nome e cognome
  if (userParts.length < 2) return null;
  
  const userFirstName = userParts[0];
  const userLastName = userParts.slice(1).join(" ");

  for (const participant of participants) {
    const normalizedParticipant = normalizeString(participant);
    
    // Match esatto completo
    if (normalizedUser === normalizedParticipant) {
      return {
        matched: true,
        matchType: "exact",
        matchedParticipant: participant,
      };
    }
    
    const participantParts = normalizedParticipant.split(" ").filter(p => p.length > 0);
    if (participantParts.length < 2) continue;
    
    const participantFirstName = participantParts[0];
    const participantLastName = participantParts.slice(1).join(" ");
    
    // Calcola similarità per nome e cognome separatamente
    const firstNameSim = wordSimilarity(userFirstName, participantFirstName);
    const lastNameSim = wordSimilarity(userLastName, participantLastName);
    
    // ENTRAMBI devono corrispondere per considerare un match
    // Match esatto: entrambi >= 0.9
    if (firstNameSim >= 0.9 && lastNameSim >= 0.9) {
      return {
        matched: true,
        matchType: "exact",
        matchedParticipant: participant,
      };
    }
    
    // Match parziale: nome esatto + cognome parziale (o viceversa)
    // Ma il cognome deve avere almeno una corrispondenza parziale forte
    if (firstNameSim >= 0.9 && lastNameSim >= 0.5) {
      return {
        matched: true,
        matchType: "partial",
        matchedParticipant: participant,
      };
    }
    
    // Prova anche ordine invertito (Cognome Nome vs Nome Cognome)
    const firstNameSimInv = wordSimilarity(userFirstName, participantLastName);
    const lastNameSimInv = wordSimilarity(userLastName, participantFirstName);
    
    if (firstNameSimInv >= 0.9 && lastNameSimInv >= 0.9) {
      return {
        matched: true,
        matchType: "exact",
        matchedParticipant: participant,
      };
    }
    
    if (firstNameSimInv >= 0.9 && lastNameSimInv >= 0.5) {
      return {
        matched: true,
        matchType: "partial",
        matchedParticipant: participant,
      };
    }
  }

  return null;
};

// Hook per ottenere gli eventi di formazione dell'utente loggato
export const useUserTrainingEvents = (firstName?: string | null, lastName?: string | null) => {
  const userFullName = firstName && lastName ? `${firstName} ${lastName}` : null;

  const { data: matches = [], isLoading } = useQuery({
    queryKey: ["user-training-events", userFullName],
    queryFn: async () => {
      if (!userFullName) return [];

      const { data, error } = await supabase
        .from("training_events")
        .select("*")
        .order("event_date", { ascending: true });

      if (error) throw error;

      const results: UserTrainingMatch[] = [];

      // Cast the data to proper types
      const events = (data || []).map(event => ({
        ...event,
        event_type: event.event_type as "aula" | "clinica",
        participants_data: (event.participants_data as unknown as ParticipantData[]) || [],
      })) as TrainingEvent[];

      for (const event of events) {
        const match = findUserMatch(userFullName, event.participants);
        if (match) {
          results.push({
            event,
            matchType: match.matchType,
            matchedParticipant: match.matchedParticipant,
          });
        }
      }

      return results;
    },
    enabled: !!userFullName,
  });

  return { matches, isLoading, userFullName };
};
