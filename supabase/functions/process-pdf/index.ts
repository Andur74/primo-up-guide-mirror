import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

// Simple PDF text extraction using regex patterns for text streams
function sanitizeExtractedText(input: string): string {
  // Postgres TEXT cannot contain NUL (\u0000) and we should drop other control chars.
  return input
    // keep \t \n \r, remove other control chars (including NUL)
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function extractTextFromPdf(pdfBuffer: Uint8Array): string[] {
  const decoder = new TextDecoder("latin1");
  const pdfContent = decoder.decode(pdfBuffer);
  
  const pages: string[] = [];
  
  // Find all text streams in the PDF
  const streamRegex = /stream\s*([\s\S]*?)\s*endstream/g;
  let match;
  
  while ((match = streamRegex.exec(pdfContent)) !== null) {
    const streamContent = match[1];
    
    // Extract text from BT...ET blocks (text objects)
    const textBlocks = streamContent.match(/BT[\s\S]*?ET/g) || [];
    
    let pageText = "";
    for (const block of textBlocks) {
      // Extract text from Tj, TJ, ' and " operators
      const tjMatches = block.match(/\(([^)]*)\)\s*Tj/g) || [];
      const tjArrayMatches = block.match(/\[([^\]]*)\]\s*TJ/gi) || [];
      
      for (const tj of tjMatches) {
        const textMatch = tj.match(/\(([^)]*)\)/);
        if (textMatch) {
          pageText += textMatch[1] + " ";
        }
      }
      
      for (const tjArray of tjArrayMatches) {
        const arrayContent = tjArray.match(/\[([^\]]*)\]/);
        if (arrayContent) {
          const texts = arrayContent[1].match(/\(([^)]*)\)/g) || [];
          for (const t of texts) {
            const tm = t.match(/\(([^)]*)\)/);
            if (tm) {
              pageText += tm[1];
            }
          }
          pageText += " ";
        }
      }
    }
    
    // Clean up the text
    pageText = sanitizeExtractedText(
      pageText
        .replace(/\\n/g, "\n")
        .replace(/\\r/g, "")
        .replace(/\\t/g, " ")
        .replace(/\\\(/g, "(")
        .replace(/\\\)/g, ")")
        .replace(/\\\\/g, "\\")
    );
    
    if (pageText.length > 10) {
      pages.push(pageText);
    }
  }
  
  // If no text found with stream parsing, try finding raw text patterns
  if (pages.length === 0) {
    // Look for text in parentheses after Tj operator
    const allText = pdfContent.match(/\(([^)]{3,})\)\s*Tj/g) || [];
    let combinedText = "";
    for (const t of allText) {
      const m = t.match(/\(([^)]+)\)/);
      if (m) {
        combinedText += m[1] + " ";
      }
    }
    combinedText = sanitizeExtractedText(combinedText);
    if (combinedText.length > 20) pages.push(combinedText);
  }
  
  return pages;
}

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const body = await req.json();
    const { theme_id, course_id, pdf_path } = body;
    const entityType = theme_id ? "theme" : course_id ? "course" : null;
    const entityId = theme_id || course_id;

    if (!entityId || !pdf_path) {
      return new Response(
        JSON.stringify({ error: "theme_id/course_id e pdf_path sono obbligatori" }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    console.log(`Processing PDF: ${pdf_path} for ${entityType}: ${entityId}`);

    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const supabaseKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const supabase = createClient(supabaseUrl, supabaseKey);

    const bucket = entityType === "course" ? "courses" : "theme-materials";
    
    const { data: pdfData, error: downloadError } = await supabase.storage
      .from(bucket)
      .download(pdf_path);

    if (downloadError || !pdfData) {
      console.error("Error downloading PDF:", downloadError);
      return new Response(
        JSON.stringify({ error: "Impossibile scaricare il PDF", details: downloadError?.message }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    console.log("PDF downloaded, size:", pdfData.size);

    const arrayBuffer = await pdfData.arrayBuffer();
    const pdfBuffer = new Uint8Array(arrayBuffer);
    
    // Extract text from PDF
    const pages = extractTextFromPdf(pdfBuffer);
    console.log(`Extracted ${pages.length} pages with text`);

    // If no pages extracted, create a single chunk with minimal info
    if (pages.length === 0) {
      console.log("No text extracted - PDF may be image-based or encrypted");
      return new Response(
        JSON.stringify({
          success: true,
          entity_type: entityType,
          pages_processed: 0,
          chunks_created: 0,
          warning: "Nessun testo estratto - il PDF potrebbe essere basato su immagini o protetto"
        }),
        { headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Delete existing chunks
    if (entityType === "course") {
      await supabase.from("course_pdf_chunks").delete().eq("course_id", entityId);
    } else {
      await supabase.from("pdf_chunks").delete().eq("theme_id", entityId);
    }

    // Create chunks
    const chunks: any[] = pages.map((text, index) => {
      const chunk: any = {
        pdf_path,
        page_number: index + 1,
        text_content: text.substring(0, 10000), // Limit text size
      };
      if (entityType === "course") {
        chunk.course_id = entityId;
      } else {
        chunk.theme_id = entityId;
      }
      return chunk;
    });

    console.log(`Inserting ${chunks.length} chunks`);

    const tableName = entityType === "course" ? "course_pdf_chunks" : "pdf_chunks";
    const batchSize = 50;
    for (let i = 0; i < chunks.length; i += batchSize) {
      const batch = chunks.slice(i, i + batchSize);
      const { error: insertError } = await supabase.from(tableName).insert(batch);
      if (insertError) {
        console.error(`Error inserting batch:`, insertError);
        throw insertError;
      }
    }

    console.log("PDF processing completed");

    return new Response(
      JSON.stringify({
        success: true,
        entity_type: entityType,
        pages_processed: pages.length,
        chunks_created: chunks.length,
      }),
      { headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (error) {
    console.error("process-pdf error:", error);
    return new Response(
      JSON.stringify({ 
        error: error instanceof Error ? error.message : "Errore durante l'elaborazione del PDF",
        success: false 
      }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
