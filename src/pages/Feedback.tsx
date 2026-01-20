import { useState, useEffect } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import { ArrowLeft, CheckCircle, AlertCircle, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import TrainingFeedbackForm, { FeedbackData } from "@/components/feedback/TrainingFeedbackForm";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { toast } from "sonner";

const Feedback = () => {
  const { feedbackId } = useParams<{ feedbackId: string }>();
  const navigate = useNavigate();
  const { user, profile } = useAuth();
  const [isLoading, setIsLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSubmitted, setIsSubmitted] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [feedbackData, setFeedbackData] = useState<any>(null);

  useEffect(() => {
    const loadFeedback = async () => {
      if (!feedbackId) {
        setError("ID feedback mancante");
        setIsLoading(false);
        return;
      }

      try {
        const { data, error: fetchError } = await supabase
          .from("training_feedback")
          .select(`
            *,
            training_events (
              id,
              event_date,
              start_time,
              end_time,
              location,
              trainer,
              event_type,
              clinic_name
            )
          `)
          .eq("id", feedbackId)
          .single();

        if (fetchError) throw fetchError;

        if (!data) {
          setError("Feedback non trovato");
          return;
        }

        // Check if already submitted
        if (data.feedback_completed_at) {
          setIsSubmitted(true);
        }

        // Check if user matches (only if logged in)
        if (user && data.user_id !== user.id) {
          setError("Non sei autorizzato a compilare questo feedback");
          return;
        }

        setFeedbackData(data);
      } catch (err) {
        console.error("Error loading feedback:", err);
        setError("Errore nel caricamento del feedback");
      } finally {
        setIsLoading(false);
      }
    };

    loadFeedback();
  }, [feedbackId, user]);

  const handleSubmit = async (data: FeedbackData) => {
    if (!feedbackId || !feedbackData) return;

    setIsSubmitting(true);
    try {
      // Update feedback
      const { error: updateError } = await supabase
        .from("training_feedback")
        .update({
          overall_satisfaction: data.overall_satisfaction,
          trainer_rating: data.trainer_rating,
          content_clarity: data.content_clarity,
          knowledge_before: data.knowledge_before,
          knowledge_after: data.knowledge_after,
          would_recommend: data.would_recommend,
          comments: data.comments || null,
          topics_to_deepen: data.topics_to_deepen || null,
          feedback_completed_at: new Date().toISOString(),
        })
        .eq("id", feedbackId);

      if (updateError) throw updateError;

      // Send notification to admins and area manager
      await sendFeedbackNotification(feedbackData, data);

      setIsSubmitted(true);
      toast.success("Grazie per il tuo feedback!");
    } catch (err) {
      console.error("Error submitting feedback:", err);
      toast.error("Errore nell'invio del feedback");
    } finally {
      setIsSubmitting(false);
    }
  };

  const sendFeedbackNotification = async (feedback: any, formData: FeedbackData) => {
    try {
      // Get user info
      const { data: userProfile } = await supabase
        .from("profiles")
        .select("first_name, last_name, email")
        .eq("id", feedback.user_id)
        .single();

      // Get admins
      const { data: adminRoles } = await supabase
        .from("user_roles")
        .select("user_id")
        .eq("role", "admin");

      const adminIds = adminRoles?.map((r) => r.user_id) || [];

      // Get area managers for user's clinics
      const { data: userClinics } = await supabase
        .from("user_clinic_associations")
        .select("clinic_id")
        .eq("user_id", feedback.user_id);

      const clinicIds = userClinics?.map((c) => c.clinic_id) || [];

      const { data: amAssociations } = await supabase
        .from("user_clinic_associations")
        .select("user_id")
        .in("clinic_id", clinicIds);

      const potentialAmIds = amAssociations?.map((a) => a.user_id) || [];

      const { data: amRoles } = await supabase
        .from("user_roles")
        .select("user_id")
        .eq("role", "am")
        .in("user_id", potentialAmIds);

      const amIds = amRoles?.map((r) => r.user_id) || [];

      // Get email addresses
      const allRecipientIds = [...new Set([...adminIds, ...amIds])];
      const { data: recipients } = await supabase
        .from("profiles")
        .select("email")
        .in("id", allRecipientIds)
        .not("email", "is", null);

      const recipientEmails = recipients?.map((r) => r.email).filter(Boolean) || [];

      if (recipientEmails.length === 0) return;

      const userName = userProfile
        ? `${userProfile.first_name || ""} ${userProfile.last_name || ""}`.trim()
        : "Utente";

      const trainingEvent = feedback.training_events;
      const eventDate = new Date(trainingEvent.event_date).toLocaleDateString("it-IT", {
        weekday: "long",
        day: "numeric",
        month: "long",
        year: "numeric",
      });

      // Send email to each recipient
      for (const email of recipientEmails) {
        await supabase.functions.invoke("send-email", {
          body: {
            action: "send-single",
            to: email,
            subject: `📊 Nuovo feedback formazione - ${userName}`,
            html_content: generateSummaryEmailHtml(
              userName,
              trainingEvent,
              eventDate,
              formData
            ),
          },
        });
      }
    } catch (err) {
      console.error("Error sending feedback notification:", err);
    }
  };

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="text-center">
          <Loader2 className="w-8 h-8 animate-spin mx-auto text-primary" />
          <p className="mt-2 text-muted-foreground">Caricamento...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background p-4">
        <Card className="max-w-md w-full">
          <CardContent className="pt-6 text-center">
            <AlertCircle className="w-12 h-12 mx-auto text-destructive mb-4" />
            <h2 className="text-xl font-semibold mb-2">Errore</h2>
            <p className="text-muted-foreground mb-4">{error}</p>
            <Button onClick={() => navigate("/")}>Torna alla home</Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  if (isSubmitted) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background p-4">
        <motion.div
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          className="max-w-md w-full"
        >
          <Card className="border-2 border-green-500/30 bg-gradient-to-br from-green-500/5 to-emerald-500/5">
            <CardContent className="pt-6 text-center">
              <motion.div
                initial={{ scale: 0 }}
                animate={{ scale: 1 }}
                transition={{ type: "spring", delay: 0.2 }}
              >
                <CheckCircle className="w-16 h-16 mx-auto text-green-500 mb-4" />
              </motion.div>
              <h2 className="text-2xl font-bold mb-2 text-green-700">
                Grazie per il tuo feedback!
              </h2>
              <p className="text-muted-foreground mb-6">
                La tua valutazione è stata registrata e aiuterà a migliorare le
                prossime sessioni formative.
              </p>
              <Button onClick={() => navigate("/my-clinic")}>
                <ArrowLeft className="w-4 h-4 mr-2" />
                Torna alla tua clinica
              </Button>
            </CardContent>
          </Card>
        </motion.div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <div className="sticky top-0 z-10 bg-background/95 backdrop-blur border-b">
        <div className="container max-w-2xl mx-auto px-4 py-4">
          <Button variant="ghost" size="sm" onClick={() => navigate(-1)}>
            <ArrowLeft className="w-4 h-4 mr-2" />
            Indietro
          </Button>
        </div>
      </div>

      {/* Form */}
      <div className="container max-w-2xl mx-auto px-4 py-6">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
        >
          <h1 className="text-2xl font-bold mb-2">Valutazione formazione</h1>
          <p className="text-muted-foreground mb-6">
            Aiutaci a migliorare condividendo la tua esperienza
          </p>

          {feedbackData?.training_events && (
            <TrainingFeedbackForm
              trainingEvent={feedbackData.training_events}
              onSubmit={handleSubmit}
              isSubmitting={isSubmitting}
            />
          )}
        </motion.div>
      </div>
    </div>
  );
};

function generateSummaryEmailHtml(
  userName: string,
  event: any,
  eventDate: string,
  feedback: FeedbackData
): string {
  const starRating = (value: number) =>
    "★".repeat(value) + "☆".repeat(5 - value);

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
        <div style="background: linear-gradient(135deg, #22c55e, #16a34a); padding: 30px; text-align: center;">
          <h1 style="color: white; margin: 0; font-size: 24px;">📊 Nuovo Feedback Formazione</h1>
        </div>
        
        <!-- Content -->
        <div style="padding: 30px;">
          <p style="font-size: 16px; color: #333;"><strong>${userName}</strong> ha compilato il questionario di valutazione.</p>
          
          <!-- Event Info -->
          <div style="background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 8px; padding: 15px; margin: 20px 0;">
            <p style="margin: 0 0 10px 0; color: #666; font-size: 14px;">Formazione del ${eventDate}</p>
            <p style="margin: 0; color: #333;"><strong>📍 ${event.location}</strong></p>
            <p style="margin: 5px 0 0 0; color: #666;">Formatore: ${event.trainer}</p>
          </div>
          
          <!-- Ratings -->
          <h3 style="margin: 25px 0 15px 0; color: #333;">Valutazioni</h3>
          <table style="width: 100%; border-collapse: collapse;">
            <tr style="border-bottom: 1px solid #e2e8f0;">
              <td style="padding: 10px 0; color: #666;">Gradimento complessivo</td>
              <td style="padding: 10px 0; color: #f59e0b; text-align: right;">${starRating(feedback.overall_satisfaction)}</td>
            </tr>
            <tr style="border-bottom: 1px solid #e2e8f0;">
              <td style="padding: 10px 0; color: #666;">Valutazione formatore</td>
              <td style="padding: 10px 0; color: #f59e0b; text-align: right;">${starRating(feedback.trainer_rating)}</td>
            </tr>
            <tr style="border-bottom: 1px solid #e2e8f0;">
              <td style="padding: 10px 0; color: #666;">Chiarezza contenuti</td>
              <td style="padding: 10px 0; color: #f59e0b; text-align: right;">${starRating(feedback.content_clarity)}</td>
            </tr>
            <tr style="border-bottom: 1px solid #e2e8f0;">
              <td style="padding: 10px 0; color: #666;">Conoscenza prima</td>
              <td style="padding: 10px 0; color: #3b82f6; text-align: right;">${starRating(feedback.knowledge_before)}</td>
            </tr>
            <tr style="border-bottom: 1px solid #e2e8f0;">
              <td style="padding: 10px 0; color: #666;">Conoscenza dopo</td>
              <td style="padding: 10px 0; color: #22c55e; text-align: right;">${starRating(feedback.knowledge_after)}</td>
            </tr>
            <tr>
              <td style="padding: 10px 0; color: #666;">Raccomanderebbe</td>
              <td style="padding: 10px 0; color: #8b5cf6; text-align: right;">${starRating(feedback.would_recommend)}</td>
            </tr>
          </table>
          
          ${feedback.comments ? `
          <h3 style="margin: 25px 0 10px 0; color: #333;">💬 Commenti</h3>
          <p style="background: #f8fafc; padding: 15px; border-radius: 8px; color: #555; margin: 0;">${feedback.comments}</p>
          ` : ""}
          
          ${feedback.topics_to_deepen ? `
          <h3 style="margin: 25px 0 10px 0; color: #333;">💡 Argomenti da approfondire</h3>
          <p style="background: #fef3c7; padding: 15px; border-radius: 8px; color: #92400e; margin: 0;">${feedback.topics_to_deepen}</p>
          ` : ""}
        </div>
        
        <!-- Footer -->
        <div style="background: #f8fafc; padding: 20px; text-align: center; border-top: 1px solid #e2e8f0;">
          <p style="margin: 0; color: #999; font-size: 12px;">
            Primo Up Academy - Feedback automatico
          </p>
        </div>
      </div>
    </body>
    </html>
  `;
}

export default Feedback;
