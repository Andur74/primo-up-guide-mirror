import * as XLSX from 'xlsx';
import { format } from 'date-fns';
import { it } from 'date-fns/locale';

interface UserExportData {
  id: string;
  first_name: string | null;
  last_name: string | null;
  email: string | null;
  fiscal_code?: string | null;
  created_at: string;
  role?: string;
  clinics?: string[];
  credentials_status?: string | null;
  primoup_username?: string | null;
  hasPushSubscription?: boolean;
}

interface TrainingEventExportData {
  id: string;
  event_date: string;
  event_type: string;
  start_time: string;
  end_time: string;
  location: string;
  trainer: string;
  participants: string[];
  clinic_name: string | null;
  notes: string | null;
}

const ROLE_LABELS: Record<string, string> = {
  cm: 'Clinic Manager',
  am: 'Area Manager',
  aso: 'ASO',
  rec: 'Reception',
  hq: 'HQ',
  admin: 'Admin',
  medico: 'Medico',
  tutor_commerciale: 'Tutor Commerciale',
};

const CREDENTIALS_LABELS: Record<string, string> = {
  not_needed: 'Ha già utenza',
  pending_generation: 'In attesa',
  conflict: 'Conflitto',
  email_sent: 'Email inviata',
  activated: 'Attivato',
};

export const exportUsersToExcel = (users: UserExportData[]) => {
  const data = users.map(user => ({
    'Nome': user.first_name || '',
    'Cognome': user.last_name || '',
    'Email': user.email || '',
    'Codice Fiscale': user.fiscal_code || '',
    'Ruolo': user.role ? ROLE_LABELS[user.role] || user.role : '',
    'Cliniche': user.clinics?.join(', ') || '',
    'Stato Credenziali': user.credentials_status ? CREDENTIALS_LABELS[user.credentials_status] || user.credentials_status : '',
    'Username Primo Up': user.primoup_username || '',
    'Notifiche Push': user.hasPushSubscription ? 'Sì' : 'No',
    'Data Registrazione': format(new Date(user.created_at), 'dd/MM/yyyy HH:mm', { locale: it }),
  }));

  const ws = XLSX.utils.json_to_sheet(data);
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, 'Utenti');

  // Auto-size columns
  const colWidths = [
    { wch: 15 }, // Nome
    { wch: 15 }, // Cognome
    { wch: 30 }, // Email
    { wch: 20 }, // Codice Fiscale
    { wch: 15 }, // Ruolo
    { wch: 30 }, // Cliniche
    { wch: 15 }, // Stato Credenziali
    { wch: 20 }, // Username
    { wch: 12 }, // Notifiche
    { wch: 18 }, // Data Registrazione
  ];
  ws['!cols'] = colWidths;

  const fileName = `utenti_primoup_${format(new Date(), 'yyyyMMdd_HHmm')}.xlsx`;
  XLSX.writeFile(wb, fileName);
};

export const exportTrainingCalendarToExcel = (events: TrainingEventExportData[]) => {
  const data = events.map(event => ({
    'Data': format(new Date(event.event_date), 'dd/MM/yyyy', { locale: it }),
    'Tipo': event.event_type === 'aula' ? 'Formazione Aula' : 'Formazione Clinica',
    'Ora Inizio': event.start_time.slice(0, 5),
    'Ora Fine': event.end_time.slice(0, 5),
    'Luogo': event.location,
    'Formatore': event.trainer,
    'Clinica': event.clinic_name || '',
    'Partecipanti': event.participants.join(', '),
    'Numero Partecipanti': event.participants.length,
    'Note': event.notes || '',
  }));

  const ws = XLSX.utils.json_to_sheet(data);
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, 'Calendario Formazione');

  // Auto-size columns
  const colWidths = [
    { wch: 12 }, // Data
    { wch: 18 }, // Tipo
    { wch: 10 }, // Ora Inizio
    { wch: 10 }, // Ora Fine
    { wch: 30 }, // Luogo
    { wch: 20 }, // Formatore
    { wch: 20 }, // Clinica
    { wch: 50 }, // Partecipanti
    { wch: 15 }, // Numero Partecipanti
    { wch: 40 }, // Note
  ];
  ws['!cols'] = colWidths;

  const fileName = `calendario_formazione_${format(new Date(), 'yyyyMMdd_HHmm')}.xlsx`;
  XLSX.writeFile(wb, fileName);
};
