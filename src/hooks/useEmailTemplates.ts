import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { toast } from '@/hooks/use-toast';

export interface EmailTemplate {
  id: string;
  template_type: string;
  name: string;
  subject: string;
  html_content: string;
  variables: string[] | null;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

// Helper to convert JSONB variables to array
const parseVariables = (variables: unknown): string[] => {
  if (!variables) return [];
  if (Array.isArray(variables)) return variables;
  if (typeof variables === 'string') {
    try {
      const parsed = JSON.parse(variables);
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  }
  return [];
};

export function useEmailTemplates() {
  const queryClient = useQueryClient();

  const { data: templates, isLoading, error } = useQuery({
    queryKey: ['email-templates'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('email_templates')
        .select('*')
        .order('name');

      if (error) throw error;
      // Parse variables for each template
      return (data || []).map(t => ({
        ...t,
        variables: parseVariables(t.variables)
      })) as EmailTemplate[];
    },
  });

  const updateTemplate = useMutation({
    mutationFn: async ({ id, subject, html_content }: { 
      id: string; 
      subject: string; 
      html_content: string;
    }) => {
      const { error } = await supabase
        .from('email_templates')
        .update({ subject, html_content, updated_at: new Date().toISOString() })
        .eq('id', id);

      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['email-templates'] });
      toast({ title: 'Template salvato', description: 'Il template è stato aggiornato con successo' });
    },
    onError: (error: Error) => {
      toast({ 
        title: 'Errore', 
        description: error.message, 
        variant: 'destructive' 
      });
    },
  });

  return {
    templates,
    isLoading,
    error,
    updateTemplate,
  };
}
