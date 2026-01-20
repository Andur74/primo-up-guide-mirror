import { useState } from "react";
import { format, parseISO } from "date-fns";
import { it } from "date-fns/locale";
import {
  GraduationCap,
  Calendar,
  Clock,
  MapPin,
  User,
  CheckCircle,
  Loader2,
} from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";

interface TrainingEvent {
  id: string;
  event_date: string;
  start_time: string;
  end_time: string;
  location: string;
  trainer: string;
  event_type: "aula" | "clinica";
  clinic_name?: string;
}

interface TrainingConfirmDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  trainingEvent: TrainingEvent | null;
  feedbackId: string | null;
  userEmail: string | null;
  userName: string | null;
  onConfirmed: () => void;
}

const TrainingConfirmDialog = ({
  open,
  onOpenChange,
  trainingEvent,
  feedbackId,
  userEmail,
  userName,
  onConfirmed,
}: TrainingConfirmDialogProps) => {
  const [isConfirming, setIsConfirming] = useState(false);

  const handleConfirm = async () => {
    if (!feedbackId || !trainingEvent) return;

    setIsConfirming(true);
    try {
      // Update feedback record
      const { error: updateError } = await supabase
        .from("training_feedback")
        .update({
          training_completed_at: new Date().toISOString(),
        })
        .eq("id", feedbackId);

      if (updateError) throw updateError;

      // Send email with feedback form link
      if (userEmail) {
        const { error: emailError } = await supabase.functions.invoke("send-email", {
          body: {
            action: "send-single",
            to: userEmail,
            subject: "📝 Valuta la tua formazione - Primo Up Academy",
            html_content: generateFeedbackEmailHtml(trainingEvent, feedbackId, userName),
          },
        });

        if (emailError) {
          console.error("Error sending feedback email:", emailError);
          // Don't throw, continue with confirmation
        }

        // Update email_sent_at
        await supabase
          .from("training_feedback")
          .update({ email_sent_at: new Date().toISOString() })
          .eq("id", feedbackId);
      }

      toast.success("Formazione confermata! Controlla la tua email per compilare il feedback.");
      onConfirmed();
      onOpenChange(false);
    } catch (error) {
      console.error("Error confirming training:", error);
      toast.error("Errore nella conferma della formazione");
    } finally {
      setIsConfirming(false);
    }
  };

  if (!trainingEvent) return null;

  const isAula = trainingEvent.event_type === "aula";

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <GraduationCap className="w-5 h-5 text-primary" />
            Conferma completamento formazione
          </DialogTitle>
          <DialogDescription>
            Conferma di aver partecipato a questa sessione di formazione. Riceverai un'email per compilare il questionario di valutazione.
          </DialogDescription>
        </DialogHeader>

        <div className="p-4 bg-muted rounded-lg space-y-3">
          <div className="flex items-center gap-2">
            <Badge variant={isAula ? "default" : "secondary"}>
              {isAula ? "Aula" : "Clinica"}
            </Badge>
          </div>
          <div className="space-y-2 text-sm">
            <div className="flex items-center gap-2">
              <Calendar className="w-4 h-4 text-muted-foreground" />
              <span>
                {format(parseISO(trainingEvent.event_date), "EEEE d MMMM yyyy", {
                  locale: it,
                })}
              </span>
            </div>
            <div className="flex items-center gap-2">
              <Clock className="w-4 h-4 text-muted-foreground" />
              <span>
                {trainingEvent.start_time.slice(0, 5)} - {trainingEvent.end_time.slice(0, 5)}
              </span>
            </div>
            <div className="flex items-center gap-2">
              <MapPin className="w-4 h-4 text-muted-foreground" />
              <span>{trainingEvent.location}</span>
            </div>
            <div className="flex items-center gap-2">
              <User className="w-4 h-4 text-muted-foreground" />
              <span>Formatore: {trainingEvent.trainer}</span>
            </div>
          </div>
        </div>

        <DialogFooter className="gap-2 sm:gap-0">
          <Button variant="outline" onClick={() => onOpenChange(false)} disabled={isConfirming}>
            Annulla
          </Button>
          <Button onClick={handleConfirm} disabled={isConfirming}>
            {isConfirming ? (
              <>
                <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                Conferma in corso...
              </>
            ) : (
              <>
                <CheckCircle className="w-4 h-4 mr-2" />
                Conferma partecipazione
              </>
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};

function generateFeedbackEmailHtml(
  event: TrainingEvent,
  feedbackId: string,
  userName: string | null
): string {
  const eventDate = new Date(event.event_date);
  const dateFormatted = eventDate.toLocaleDateString("it-IT", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  });

  // Use current origin for the feedback URL
  const baseUrl = window.location.origin;
  const feedbackUrl = `${baseUrl}/feedback/${feedbackId}`;

  return `
    <!DOCTYPE html>
    <html>
    <head>
      <meta charset="utf-8">
      <meta name="viewport" content="width=device-width, initial-scale=1.0">
    </head>
    <body style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; margin: 0; padding: 0; background: #f5f5f5;">
      <div style="max-width: 600px; margin: 0 auto; background: white;">
        <!-- Header -->
        <div style="background: linear-gradient(135deg, #8b5cf6, #6366f1); padding: 30px; text-align: center;">
          <h1 style="color: white; margin: 0; font-size: 24px;">📝 Valuta la tua formazione</h1>
        </div>
        
        <!-- Content -->
        <div style="padding: 30px;">
          <p style="font-size: 16px; color: #333;">Ciao <strong>${userName || "collega"}</strong>,</p>
          
          <p style="color: #555;">Grazie per aver confermato la partecipazione alla formazione! Ora ti chiediamo qualche minuto per compilare un breve questionario di valutazione.</p>
          
          <p style="color: #555;">Il tuo feedback è fondamentale per migliorare le nostre sessioni formative.</p>
          
          <!-- Event Details Card -->
          <div style="background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 12px; padding: 20px; margin: 20px 0;">
            <table style="width: 100%; border-collapse: collapse;">
              <tr>
                <td style="padding: 8px 0; color: #666;">📅 Data</td>
                <td style="padding: 8px 0; color: #333; font-weight: bold;">${dateFormatted}</td>
              </tr>
              <tr>
                <td style="padding: 8px 0; color: #666;">📍 Luogo</td>
                <td style="padding: 8px 0; color: #333; font-weight: bold;">${event.location}</td>
              </tr>
              <tr>
                <td style="padding: 8px 0; color: #666;">👨‍🏫 Formatore</td>
                <td style="padding: 8px 0; color: #333; font-weight: bold;">${event.trainer}</td>
              </tr>
            </table>
          </div>
          
          <!-- CTA Button -->
          <div style="text-align: center; margin: 30px 0;">
            <a href="${feedbackUrl}" 
               style="display: inline-block; background: linear-gradient(135deg, #8b5cf6, #6366f1); color: white; padding: 15px 40px; border-radius: 8px; text-decoration: none; font-weight: bold; font-size: 16px;">
              Compila il questionario →
            </a>
          </div>
          
          <p style="color: #888; font-size: 14px;">Il questionario richiede circa 2 minuti.</p>
          
          <p style="margin-top: 30px; color: #333;">
            Grazie per il tuo contributo!<br>
            <strong>Il Team Primo Up</strong>
          </p>
        </div>
        
        <!-- Footer -->
        <div style="background: #f8fafc; padding: 20px; text-align: center; border-top: 1px solid #e2e8f0;">
          <p style="margin: 0; color: #999; font-size: 12px;">
            Questa email è stata inviata automaticamente da Primo Up Academy.
          </p>
        </div>
      </div>
    </body>
    </html>
  `;
}

export default TrainingConfirmDialog;
