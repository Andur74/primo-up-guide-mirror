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

    // Tokenize query for simple relevance filtering (avoid passing the whole catalog to the model)
    const tokens = query
      .toLowerCase()
      .split(/\s+/)
      .map((t: string) => t.replace(/[^0-9a-zàèéìòù]/gi, ""))
      .filter((t: string) => t.length >= 3)
      .slice(0, 4);

    const buildOrFilter = (fields: string[]) => {
      if (tokens.length === 0) return null;
      return tokens
        .flatMap((t: string) => fields.map((f) => `${f}.ilike.%${t}%`))
        .join(",");
    };

    // Fetch relevant content from database including PDF chunks (themes and courses)
    const tutorialsQuery = (() => {
      let q = supabase
        .from("videos")
        .select("id, title, category, video_url")
        .eq("type", "tutorial");
      const orFilter = buildOrFilter(["title", "category"]);
      if (orFilter) q = q.or(orFilter);
      return q.limit(30);
    })();

    const medicoTutorialsQuery = (() => {
      let q = supabase
        .from("videos")
        .select("id, title, category, video_url")
        .eq("type", "medico_tutorial");
      const orFilter = buildOrFilter(["title", "category"]);
      if (orFilter) q = q.or(orFilter);
      return q.limit(30);
    })();

    const coursesQuery = (() => {
      let q = supabase
        .from("courses")
        .select("id, title, description, url")
        .eq("is_published", true);
      const orFilter = buildOrFilter(["title", "description"]);
      if (orFilter) q = q.or(orFilter);
      return q.limit(20);
    })();

    const postsQuery = (() => {
      let q = supabase
        .from("posts")
        .select("id, title, content")
        .eq("is_published", true);
      const orFilter = buildOrFilter(["title", "content"]);
      if (orFilter) q = q.or(orFilter);
      return q.limit(15);
    })();

    const manualCourseQuery = supabase
      .from("courses")
      .select("id, title, description, url")
      .eq("is_published", true)
      .ilike("title", "%Manuale Egoless%")
      .limit(1)
      .maybeSingle();

    const [tutorialsRes, medicoTutorialsRes, coursesRes, postsRes, manualCourseRes, pdfChunksRes, coursePdfChunksRes, themesRes] = await Promise.all([
      tutorialsQuery,
      medicoTutorialsQuery,
      coursesQuery,
      postsQuery,
      manualCourseQuery,
      // Search theme PDF chunks using full-text search with Italian configuration
      supabase
        .from("pdf_chunks")
        .select("id, theme_id, page_number, text_content")
        .textSearch("text_content", query.split(" ").join(" & "), { type: "websearch", config: "italian" })
        .limit(10),
      // Search course PDF chunks using full-text search with Italian configuration
      supabase
        .from("course_pdf_chunks")
        .select("id, course_id, page_number, text_content")
        .textSearch("text_content", query.split(" ").join(" & "), { type: "websearch", config: "italian" })
        .limit(10),
      // Get all themes for title lookup (and to know if a PDF is actually available)
      supabase.from("egoless_monthly_themes").select("id, title, month_number, year, pdf_path, materials_url"),
    ]);

    // FAQ items for Egoless program - these are static knowledge, no links needed
    const faqKnowledge = `
## DOMANDE FREQUENTI SUL PROGRAMMA EGOLESS

**Cos'è il programma Egoless?**
Egoless è un programma di formazione commerciale di 5 mesi (febbraio-giugno) dedicato ai Clinic Manager, focalizzato su tecniche di vendita etica e miglioramento delle performance.

**Quali sono gli obiettivi del programma?**
Gli obiettivi principali sono aumentare il Ticket Medio Accettato e la percentuale di PV Accettati, attraverso tecniche di comunicazione e gestione del paziente.

**Come funzionano i quiz settimanali?**
Ogni settimana viene pubblicato un quiz sul tema del mese. Hai tempo limitato per rispondere e i migliori punteggi entrano in classifica con premi mensili.

**Cosa sono le sessioni di Role Play?**
Sono incontri periodici con il tutor del tuo gruppo dove si praticano scenari di vendita reali, con feedback personalizzato.

**Come accedo ai materiali formativi?**
Dalla sezione Materiali puoi trovare tutti i PDF, corsi e risorse del tema del mese corrente e dei mesi precedenti.

**Come funziona il simulatore?**
Il simulatore AI ti permette di esercitarti in conversazioni di vendita con un paziente virtuale, ricevendo feedback immediato.

**Come viene calcolata la classifica?**
La classifica si basa sui punti ottenuti nei quiz settimanali, con bonus per velocità e precisione nelle risposte.

**Chi è il mio tutor?**
Ogni gruppo ha un tutor assegnato che gestisce le sessioni di role play e fornisce supporto durante il programma.
`;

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

    // Merge in Manuale Egoless as a "pinned" resource when available
    const courses = (coursesRes.data || []) as any[];
    if (manualCourseRes.data && !courses.some((c) => c.id === manualCourseRes.data!.id)) {
      courses.unshift(manualCourseRes.data);
    }
    const posts = postsRes.data || [];
    const pdfChunks = pdfChunksRes.data || [];
    const coursePdfChunks = coursePdfChunksRes.data || [];
    const themes = themesRes.data || [];

    // Build theme PDF context with theme titles - prioritize PDF content
    const themePdfContext = pdfChunks.length > 0 ? `
## CONTENUTI DAI MATERIALI PDF DEI TEMI MENSILI (PRIORITÀ ALTA)
Questi contenuti provengono direttamente dai materiali formativi dei temi mensili.

${pdfChunks.map(chunk => {
  const theme = themes.find(t => t.id === chunk.theme_id);
  const themeTitle = theme ? `${theme.title} (${['Gennaio','Febbraio','Marzo','Aprile','Maggio','Giugno','Luglio','Agosto','Settembre','Ottobre','Novembre','Dicembre'][theme.month_number - 1]} ${theme.year})` : 'Materiale Formativo';
  return `### ${themeTitle} - Pagina ${chunk.page_number} [PDF:${chunk.theme_id}:${chunk.page_number}]
${chunk.text_content.substring(0, 1500)}${chunk.text_content.length > 1500 ? '...' : ''}`;
}).join('\n\n')}
` : '';

    // Build course PDF context
    const coursePdfContext = coursePdfChunks.length > 0 ? `
## CONTENUTI DAI PDF DEI CORSI FORMATIVI (PRIORITÀ ALTA)
Questi contenuti provengono direttamente dai PDF dei corsi formativi.

${coursePdfChunks.map(chunk => {
  const course = courses.find((c: any) => c.id === chunk.course_id);
  const courseTitle = course ? course.title : 'Corso Formativo';
  return `### ${courseTitle} - Pagina ${chunk.page_number} [COURSEPDF:${chunk.course_id}:${chunk.page_number}]
${chunk.text_content.substring(0, 1500)}${chunk.text_content.length > 1500 ? '...' : ''}`;
}).join('\n\n')}
` : '';

    const contentContext = `
${themePdfContext}

${coursePdfContext}
${staticKnowledge}

${faqKnowledge}

## CORSI FORMATIVI DISPONIBILI
${courses.map(c => `- "${c.title}": ${c.description || 'Corso formativo'} [LINK:course:${c.id}]`).join('\n')}

## TUTORIAL VIDEO
${tutorials.map(t => `- "${t.title}" (categoria: ${t.category || 'Generale'}) [LINK:tutorial:${t.id}]`).join('\n')}

## NEWS E COMUNICAZIONI
${posts.map(p => `### "${p.title}" [LINK:post:${p.id}]
${p.content || 'Nessun contenuto'}`).join('\n\n')}
`;

    const hasIndexedThemePdf = pdfChunks.length > 0;
    const hasIndexedCoursePdf = coursePdfChunks.length > 0;
    const hasIndexedPdf = hasIndexedThemePdf || hasIndexedCoursePdf;

    const systemPrompt = `Sei l'assistente AI di Egoless, il programma di formazione commerciale per i Clinic Manager di Denti e Salute.
Il tuo compito è aiutare gli utenti a trovare informazioni sui materiali formativi, rispondere a domande sui contenuti dei corsi e supportare il loro percorso di apprendimento.

HAI ACCESSO A TUTTE QUESTE INFORMAZIONI:
${contentContext}

ISTRUZIONI CRITICHE:
1. Rispondi SEMPRE in italiano
2. Sii conciso ma esaustivo (max 250 parole)
3. SE TROVI INFORMAZIONI NEI CONTENUTI PDF (temi o corsi), USA QUELLI PER RISPONDERE! I PDF contengono i materiali formativi ufficiali.
4. Per PDF dei temi mensili, usa: [LINK:pdf:theme_id:page_number]
5. Per PDF dei corsi, usa: [LINK:coursepdf:course_id:page_number]
6. Se NON ci sono contenuti PDF nel contesto, NON citare pagine e NON usare link PDF.
7. Quando suggerisci altri contenuti, usa SOLO questi formati con ID validi già presenti nel contesto:
   - Tutorial: [LINK:tutorial:uuid_reale]
   - Corso: [LINK:course:uuid_reale]
   - Post/News: [LINK:post:uuid_reale]
8. NON creare link a FAQ - le FAQ sono solo per tua conoscenza, non sono navigabili
9. NON inventare ID o link - usa SOLO gli ID che trovi nel contesto sopra
10. NON parlare MAI di "Primo Up", "Dentalware", "migrazione" o "gestionale" - questo è un programma di FORMAZIONE COMMERCIALE
11. Sii amichevole, motivante e professionale
12. Se la domanda riguarda tecniche di vendita, comunicazione con il paziente, emozioni, obiezioni - cerca PRIMA nei PDF formativi
13. Se non trovi risposte nei materiali, suggerisci di consultare il tutor del gruppo
14. Suggerisci AL MASSIMO 2 contenuti correlati e SOLO se chiaramente pertinenti alla domanda. Se non sei sicuro, NON suggerire link.
15. Evita contenuti generici: non proporre corsi che non contengono parole della domanda nel titolo, a meno che non sia il "Manuale Egoless".

STATO PDF:
- PDF temi indicizzati: ${hasIndexedThemePdf ? 'SÌ' : 'NO'}
- PDF corsi indicizzati: ${hasIndexedCoursePdf ? 'SÌ' : 'NO'}

FORMATO RISPOSTA:
Rispondi direttamente alla domanda usando i contenuti dei materiali formativi. Se ci sono risorse utili da consultare, elencale alla fine con i link corretti.`;

    console.log("Calling AI gateway...");
    console.log(`Theme PDF chunks found: ${pdfChunks.length}, Course PDF chunks found: ${coursePdfChunks.length}`);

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

    // Parse links from AI response - including PDF links (theme and course)
    // Only accept valid link types (no faq)
    const linkPattern = /\[LINK:(tutorial|medico_tutorial|course|post|pdf|coursepdf):([^\]]+)\]/g;
    const links: Array<{ type: string; id: string; title: string; page?: number; url?: string; video_url?: string; category?: string | null }> = [];
    let match;
    
    while ((match = linkPattern.exec(aiResponse)) !== null) {
      const [, type, idPart] = match;
      
      if (type === "pdf") {
        // Format: [LINK:pdf:theme_id:page_number]
        const parts = idPart.split(":");
        const themeId = parts[0];
        const page = parseInt(parts[1]) || 1;
        const theme = themes.find((t: any) => t.id === themeId);

        // Only add PDF link if theme exists AND a PDF is actually available
        const materialsUrl = (theme as any)?.materials_url as string | null | undefined;
        const pdfPath = (theme as any)?.pdf_path as string | null | undefined;
        const hasPdf = Boolean(pdfPath) || (typeof materialsUrl === 'string' && materialsUrl.toLowerCase().includes('.pdf'));

        if (theme && hasPdf && hasIndexedThemePdf) {
          links.push({
            type: "pdf",
            id: themeId,
            title: `${theme.title}, pagina ${page}`,
            page,
          });
        }
      } else if (type === "coursepdf") {
        // Format: [LINK:coursepdf:course_id:page_number]
        const parts = idPart.split(":");
        const courseId = parts[0];
        const page = parseInt(parts[1]) || 1;
        const course = courses.find((c: any) => c.id === courseId);

        if (course && hasIndexedCoursePdf) {
          links.push({
            type: "coursepdf",
            id: courseId,
            title: `${course.title}, pagina ${page}`,
            page,
          });
        }
      } else {
        let title = "";
        let valid = false;
        const id = idPart;
        
        switch (type) {
          case "tutorial":
            const tutorial = tutorials.find(t => t.id === id);
            if (tutorial) {
              title = tutorial.title;
              valid = true;
              // Pass video_url + category to the client so click can open immediately
              links.push({ type, id, title, video_url: (tutorial as any).video_url, category: (tutorial as any).category ?? null });
            }
            break;
          case "medico_tutorial":
            const medicoTut = medicoTutorials.find(t => t.id === id);
            if (medicoTut) {
              title = medicoTut.title;
              valid = true;
              links.push({ type, id, title, video_url: (medicoTut as any).video_url, category: (medicoTut as any).category ?? null });
            }
            break;
          case "course":
            const course = courses.find(c => c.id === id);
            if (course) {
              title = course.title;
              valid = true;
              links.push({ type, id, title, url: (course as any).url });
            }
            break;
          case "post":
            const post = posts.find(p => p.id === id);
            if (post) {
              title = post.title;
              valid = true;
            }
            break;
        }

        // For tutorial/course we already pushed the enriched link above.
        // For post, add a simple link.
        if (type === "post" && valid && title) {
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
