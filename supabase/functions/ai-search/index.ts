import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

serve(async (req) => {
  // Handle CORS preflight requests
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { query } = await req.json();
    
    if (!query || query.trim().length < 2) {
      return new Response(
        JSON.stringify({ error: "Query troppo breve" }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");
    if (!LOVABLE_API_KEY) {
      throw new Error("LOVABLE_API_KEY is not configured");
    }

    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const supabaseKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const supabase = createClient(supabaseUrl, supabaseKey);

    console.log("Searching for:", query);

    // Fetch all content from database including PDF chunks
    const [tutorialsRes, medicoTutorialsRes, coursesRes, postsRes, pdfChunksRes, themesRes] = await Promise.all([
      supabase.from("videos").select("id, title, category").eq("type", "tutorial").limit(50),
      supabase.from("videos").select("id, title, category").eq("type", "medico_tutorial").limit(50),
      supabase.from("courses").select("id, title, description, url").eq("is_published", true).limit(30),
      supabase.from("posts").select("id, title, content").eq("is_published", true).limit(20),
      // Search PDF chunks using full-text search with Italian configuration
      supabase
        .from("pdf_chunks")
        .select("id, theme_id, page_number, text_content")
        .textSearch("text_content", query.split(" ").join(" & "), { type: "websearch", config: "italian" })
        .limit(10),
      // Get all themes for title lookup
      supabase.from("egoless_monthly_themes").select("id, title, month_number, year"),
    ]);

    // FAQ items for Egoless program
    const faqItems = [
      { id: "faq-1", question: "Cos'è il programma Egoless?", answer: "Egoless è un programma di formazione commerciale di 5 mesi (febbraio-giugno) dedicato ai Clinic Manager, focalizzato su tecniche di vendita etica e miglioramento delle performance." },
      { id: "faq-2", question: "Quali sono gli obiettivi del programma?", answer: "Gli obiettivi principali sono aumentare il Ticket Medio Accettato e la percentuale di PV Accettati, attraverso tecniche di comunicazione e gestione del paziente." },
      { id: "faq-3", question: "Come funzionano i quiz settimanali?", answer: "Ogni settimana viene pubblicato un quiz sul tema del mese. Hai tempo limitato per rispondere e i migliori punteggi entrano in classifica con premi mensili." },
      { id: "faq-4", question: "Cosa sono le sessioni di Role Play?", answer: "Sono incontri periodici con il tutor del tuo gruppo dove si praticano scenari di vendita reali, con feedback personalizzato." },
      { id: "faq-5", question: "Come accedo ai materiali formativi?", answer: "Dalla sezione Materiali puoi trovare tutti i PDF, corsi e risorse del tema del mese corrente e dei mesi precedenti." },
      { id: "faq-6", question: "Come funziona il simulatore?", answer: "Il simulatore AI ti permette di esercitarti in conversazioni di vendita con un paziente virtuale, ricevendo feedback immediato." },
      { id: "faq-7", question: "Come viene calcolata la classifica?", answer: "La classifica si basa sui punti ottenuti nei quiz settimanali, con bonus per velocità e precisione nelle risposte." },
      { id: "faq-8", question: "Chi è il mio tutor?", answer: "Ogni gruppo ha un tutor assegnato che gestisce le sessioni di role play e fornisce supporto durante il programma." },
    ];

    // Static knowledge base for Egoless
    const staticKnowledge = `
## PROGRAMMA EGOLESS 2026
Egoless è un programma di formazione commerciale della durata di 5 mesi (febbraio-giugno 2026) dedicato ai Clinic Manager delle cliniche Denti e Salute.

### OBIETTIVI
- Aumentare il Ticket Medio Accettato
- Migliorare la percentuale di Preventivi Accettati (PV%)
- Sviluppare competenze di vendita etica
- Migliorare la comunicazione con il paziente

### STRUTTURA MENSILE
Ogni mese ha un tema specifico con:
- Materiali formativi (PDF, corsi)
- Quiz settimanali
- Sessioni di role play con tutor
- Obiettivi KPI da raggiungere

### QUIZ E CLASSIFICHE
- Quiz settimanali sul tema del mese
- Tempo limitato per rispondere
- Classifica mensile con premi
- Punti basati su correttezza e velocità

### SIMULATORE AI
Il simulatore ti permette di:
- Esercitarti con un paziente virtuale
- Ricevere feedback immediato
- Migliorare le tecniche di comunicazione
- Prepararti per situazioni reali

### ROLE PLAY
- Sessioni periodiche con il tutor
- Pratica di scenari reali
- Feedback personalizzato
- Miglioramento continuo

### GRUPPI E TUTOR
- Ogni clinica appartiene a un gruppo
- Ogni gruppo ha un tutor assegnato
- Chat di gruppo per condividere esperienze
- Supporto durante tutto il programma
`;

    // Build context for AI
    const tutorials = tutorialsRes.data || [];
    const medicoTutorials = medicoTutorialsRes.data || [];
    const courses = coursesRes.data || [];
    const posts = postsRes.data || [];
    const pdfChunks = pdfChunksRes.data || [];
    const themes = themesRes.data || [];

    // Build PDF context with theme titles - prioritize PDF content
    const pdfContext = pdfChunks.length > 0 ? `
## CONTENUTI DAI MATERIALI PDF FORMATIVI (PRIORITÀ ALTA)
Questi contenuti provengono direttamente dai materiali formativi caricati. USA QUESTI CONTENUTI PER RISPONDERE!

${pdfChunks.map(chunk => {
  const theme = themes.find(t => t.id === chunk.theme_id);
  const themeTitle = theme ? `${theme.title} (${['Gennaio','Febbraio','Marzo','Aprile','Maggio','Giugno','Luglio','Agosto','Settembre','Ottobre','Novembre','Dicembre'][theme.month_number - 1]} ${theme.year})` : 'Materiale Formativo';
  return `### ${themeTitle} - Pagina ${chunk.page_number} [PDF:${chunk.theme_id}:${chunk.page_number}]
${chunk.text_content.substring(0, 1500)}${chunk.text_content.length > 1500 ? '...' : ''}`;
}).join('\n\n')}
` : '';

    const contentContext = `
${pdfContext}

${staticKnowledge}

## CORSI FORMATIVI DISPONIBILI
${courses.map(c => `- "${c.title}": ${c.description || 'Corso formativo'} [ID: ${c.id}]`).join('\n')}

## TUTORIAL VIDEO
${tutorials.map(t => `- "${t.title}" (categoria: ${t.category || 'Generale'}) [ID: ${t.id}]`).join('\n')}

## FAQ PROGRAMMA EGOLESS
${faqItems.map(f => `- Domanda: "${f.question}" → Risposta: ${f.answer} [ID: ${f.id}]`).join('\n')}

## NEWS E COMUNICAZIONI
${posts.map(p => `### "${p.title}" [ID: ${p.id}]
${p.content || 'Nessun contenuto'}`).join('\n\n')}
`;

    const systemPrompt = `Sei l'assistente AI di Egoless, il programma di formazione commerciale per i Clinic Manager di Denti e Salute.
Il tuo compito è aiutare gli utenti a trovare informazioni sui materiali formativi, rispondere a domande sui contenuti dei corsi e supportare il loro percorso di apprendimento.

HAI ACCESSO A TUTTE QUESTE INFORMAZIONI:
${contentContext}

ISTRUZIONI CRITICHE:
1. Rispondi SEMPRE in italiano
2. Sii conciso ma esaustivo (max 250 parole)
3. SE TROVI INFORMAZIONI NEI CONTENUTI PDF, USA QUELLI PER RISPONDERE! I PDF contengono i materiali formativi ufficiali.
4. Quando trovi la risposta in un PDF, indica sempre la pagina specifica con: [LINK:pdf:theme_id:page_number]
5. Quando suggerisci altri contenuti, usa i formati:
   - Tutorial: [LINK:tutorial:id]
   - Corso: [LINK:course:id]
   - FAQ: [LINK:faq:id]
   - Post/News: [LINK:post:id]
6. NON parlare MAI di "Primo Up", "Dentalware", "migrazione" o "gestionale" - questo è un programma di FORMAZIONE COMMERCIALE
7. Sii amichevole, motivante e professionale
8. Se la domanda riguarda tecniche di vendita, comunicazione con il paziente, emozioni, obiezioni - cerca PRIMA nei PDF formativi
9. Se non trovi risposte nei materiali, suggerisci di consultare il tutor del gruppo

FORMATO RISPOSTA:
Rispondi direttamente alla domanda usando i contenuti dei materiali formativi. Se ci sono risorse utili da consultare, elencale alla fine.`;

    console.log("Calling AI gateway...");
    console.log(`PDF chunks found: ${pdfChunks.length}`);

    const response = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${LOVABLE_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: "google/gemini-3-flash-preview",
        messages: [
          { role: "system", content: systemPrompt },
          { role: "user", content: query },
        ],
        max_tokens: 500,
        temperature: 0.3,
      }),
    });

    if (!response.ok) {
      if (response.status === 429) {
        return new Response(
          JSON.stringify({ error: "Troppe richieste, riprova tra qualche secondo." }),
          { status: 429, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }
      if (response.status === 402) {
        return new Response(
          JSON.stringify({ error: "Crediti AI esauriti." }),
          { status: 402, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }
      const errorText = await response.text();
      console.error("AI gateway error:", response.status, errorText);
      throw new Error(`AI gateway error: ${response.status}`);
    }

    const aiData = await response.json();
    const aiResponse = aiData.choices?.[0]?.message?.content || "Mi dispiace, non ho trovato una risposta.";

    console.log("AI response received:", aiResponse.substring(0, 100));

    // Parse links from AI response - including PDF links
    const linkPattern = /\[LINK:(tutorial|medico_tutorial|course|faq|post|pdf):([^\]]+)\]/g;
    const links: Array<{ type: string; id: string; title: string; page?: number }> = [];
    let match;
    
    while ((match = linkPattern.exec(aiResponse)) !== null) {
      const [, type, idPart] = match;
      
      if (type === "pdf") {
        // Format: [LINK:pdf:theme_id:page_number]
        const [themeId, pageStr] = idPart.split(":");
        const page = parseInt(pageStr) || 1;
        const theme = themes.find(t => t.id === themeId);
        const themeTitle = theme ? theme.title : "Materiale Formativo";
        
        links.push({
          type: "pdf",
          id: themeId,
          title: `${themeTitle}, pagina ${page}`,
          page,
        });
      } else {
        let title = "";
        const id = idPart;
        
        switch (type) {
          case "tutorial":
            title = tutorials.find(t => t.id === id)?.title || "Tutorial";
            break;
          case "medico_tutorial":
            title = medicoTutorials.find(t => t.id === id)?.title || "Tutorial Medico";
            break;
          case "course":
            title = courses.find(c => c.id === id)?.title || "Corso";
            break;
          case "faq":
            title = faqItems.find(f => f.id === id)?.question || "FAQ";
            break;
          case "post":
            title = posts.find(p => p.id === id)?.title || "News";
            break;
        }
        
        if (title) {
          links.push({ type, id, title });
        }
      }
    }

    // Clean response from link markers
    const cleanResponse = aiResponse.replace(linkPattern, "").trim();

    return new Response(
      JSON.stringify({
        response: cleanResponse,
        links,
      }),
      { headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (error) {
    console.error("ai-search error:", error);
    return new Response(
      JSON.stringify({ error: error instanceof Error ? error.message : "Errore sconosciuto" }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
