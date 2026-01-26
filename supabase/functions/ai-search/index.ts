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

    // Extended FAQ items with all migration info
    const faqItems = [
      { id: "faq-1", question: "Cosa devo fare entro le 17:00 del giorno prima?", answer: "Entro le ore 17:00 del giorno precedente alla migrazione, assicurati di completare tutti gli inserimenti su Dentalware. L'estrazione dei dati avviene proprio in quel momento." },
      { id: "faq-2", question: "Cosa succede se ho urgenze dopo le 17:00?", answer: "Se per necessità urgenti devi inserire qualcosa dopo le 17:00, potrai reinserirlo il giorno successivo direttamente su Primo Up." },
      { id: "faq-3", question: "Quando troverò Primo Up attivo?", answer: "La mattina della data di migrazione indicata, Primo Up sarà già attivo e funzionante. Il passaggio è immediato." },
      { id: "faq-4", question: "Potrò ancora consultare Dentalware?", answer: "Sì, Dentalware resterà disponibile in modalità consultazione per un periodo di tempo." },
      { id: "faq-5", question: "Quando riceverò la formazione?", answer: "Le date della formazione verranno comunicate entro 2 settimane dalla data prevista di migrazione." },
      { id: "faq-6", question: "A chi mi rivolgo se ho dubbi?", answer: "Per qualsiasi dubbio, puoi rivolgerti al tuo referente di zona o contattare il team di supporto Primo Caredent." },
      { id: "faq-7", question: "Come faccio il login a Primo Up?", answer: "Per accedere a Primo Up utilizza le credenziali che ti sono state fornite via email. Il primo accesso richiede il cambio password obbligatorio." },
      { id: "faq-8", question: "Ho dimenticato la password, cosa faccio?", answer: "Puoi reimpostare la password dalla schermata di login cliccando su 'Password dimenticata' oppure contattando il supporto." },
      { id: "faq-9", question: "Cosa viene migrato da Dentalware?", answer: "Vengono migrati i dati anagrafici dei pazienti, lo storico degli appuntamenti, i piani di trattamento e le informazioni cliniche principali." },
      { id: "faq-10", question: "Quanto dura la formazione?", answer: "La formazione dura generalmente mezza giornata e copre tutte le funzionalità principali di Primo Up per il tuo ruolo." },
    ];

    // Static knowledge base with page content
    const staticKnowledge = `
## INFORMAZIONI PRE-MIGRAZIONE
Prima della migrazione a Primo Up è fondamentale:
1. Completare TUTTI gli inserimenti su Dentalware entro le 17:00 del giorno precedente
2. Verificare che tutti gli appuntamenti siano correttamente registrati
3. Controllare che i dati anagrafici dei pazienti siano aggiornati
4. Assicurarsi che i piani di trattamento in corso siano completati o documentati
5. Fare un backup mentale delle procedure urgenti in corso

## SUPPORTO E ASSISTENZA
Per ricevere assistenza su Primo Up:
- Ticket di supporto: accessibile dalla sezione Supporto dell'app
- Email: supporto dedicato per problemi tecnici
- Referente di zona: per questioni operative
- Formatori: durante e dopo le sessioni di training

Tipologie di problemi gestiti:
- Problemi di accesso e credenziali
- Errori nel gestionale
- Dubbi sulle procedure
- Richieste di formazione aggiuntiva
- Segnalazione bug

## FORMAZIONE
La formazione su Primo Up include:
- Sessione iniziale obbligatoria (mezza giornata)
- Tutorial video disponibili nell'app
- Corsi specifici per ruolo (ASO, Reception, Medici, CM)
- Supporto post-formazione

Argomenti trattati:
- Gestione agenda e appuntamenti
- Anagrafica pazienti
- Piani di trattamento
- Fatturazione e pagamenti
- Gestione documenti

## RUOLI E FUNZIONALITÀ
- ASO (Assistente Studio Odontoiatrico): gestione clinica, supporto al medico, documentazione
- REC (Reception): accoglienza, gestione agenda, anagrafica pazienti, incassi
- CM (Clinic Manager): supervisione, reportistica, gestione team
- Medici: cartella clinica, piani di trattamento, prescrizioni

## PRIMO UP - CARATTERISTICHE PRINCIPALI
Primo Up è il nuovo gestionale per le cliniche dentali che sostituisce Dentalware. Offre:
- Interfaccia moderna e intuitiva
- Accesso da qualsiasi dispositivo
- Sincronizzazione in tempo reale
- Gestione completa della clinica
- Reportistica avanzata
- Integrazione con sistemi di pagamento
`;

    // Build context for AI
    const tutorials = tutorialsRes.data || [];
    const medicoTutorials = medicoTutorialsRes.data || [];
    const courses = coursesRes.data || [];
    const posts = postsRes.data || [];
    const pdfChunks = pdfChunksRes.data || [];
    const themes = themesRes.data || [];

    // Build PDF context with theme titles
    const pdfContext = pdfChunks.length > 0 ? `
## CONTENUTI DAI MATERIALI PDF FORMATIVI
${pdfChunks.map(chunk => {
  const theme = themes.find(t => t.id === chunk.theme_id);
  const themeTitle = theme ? `${theme.title} (${['Gennaio','Febbraio','Marzo','Aprile','Maggio','Giugno','Luglio','Agosto','Settembre','Ottobre','Novembre','Dicembre'][theme.month_number - 1]} ${theme.year})` : 'Materiale Formativo';
  return `### ${themeTitle} - Pagina ${chunk.page_number} [PDF:${chunk.theme_id}:${chunk.page_number}]
${chunk.text_content.substring(0, 1000)}${chunk.text_content.length > 1000 ? '...' : ''}`;
}).join('\n\n')}
` : '';

    const contentContext = `
${staticKnowledge}

${pdfContext}

## TUTORIAL DISPONIBILI (per Reception/ASO)
${tutorials.map(t => `- "${t.title}" (categoria: ${t.category || 'Generale'}) [ID: ${t.id}]`).join('\n')}

## TUTORIAL MEDICI
${medicoTutorials.map(t => `- "${t.title}" (categoria: ${t.category || 'Generale'}) [ID: ${t.id}]`).join('\n')}

## CORSI FORMATIVI
${courses.map(c => `- "${c.title}": ${c.description || 'Corso formativo'} [ID: ${c.id}]`).join('\n')}

## FAQ FREQUENTI
${faqItems.map(f => `- Domanda: "${f.question}" → Risposta: ${f.answer} [ID: ${f.id}]`).join('\n')}

## NEWS E COMUNICAZIONI (contenuto completo)
${posts.map(p => `### "${p.title}" [ID: ${p.id}]
${p.content || 'Nessun contenuto'}`).join('\n\n')}
`;

    const systemPrompt = `Sei l'assistente virtuale di Primo Up, il nuovo gestionale per le cliniche dentali di Denti e Salute.
Il tuo compito è aiutare gli utenti a trovare informazioni, tutorial, corsi e risposte alle loro domande.

HAI ACCESSO A TUTTE QUESTE INFORMAZIONI:
${contentContext}

ISTRUZIONI:
1. Rispondi SEMPRE in italiano
2. Sii conciso ma utile (max 200 parole)
3. Quando suggerisci contenuti specifici, includi gli ID nel formato:
   - Tutorial: [LINK:tutorial:id]
   - Tutorial Medico: [LINK:medico_tutorial:id]
   - Corso: [LINK:course:id]
   - FAQ: [LINK:faq:id]
   - Post/News: [LINK:post:id]
   - PDF con pagina specifica: [LINK:pdf:theme_id:page_number]
4. Se trovi informazioni nei CONTENUTI PDF, suggerisci il link al PDF con la pagina specifica
5. Se la domanda è generica (es. sulla migrazione, supporto, formazione), rispondi usando le informazioni della knowledge base senza necessariamente linkare contenuti
6. Sii amichevole e professionale
7. Se la domanda riguarda come fare qualcosa specifico in Primo Up, cerca prima nei tutorial
8. Se la domanda riguarda la migrazione o tempistiche, usa le FAQ e le info pre-migrazione
9. Se trovi la risposta nei materiali PDF, indica sempre la pagina specifica
10. Se non trovi risposte pertinenti, suggerisci di contattare il supporto

FORMATO RISPOSTA:
Dai una risposta completa e utile. Se ci sono contenuti correlati da consultare, elencali alla fine.`;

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
