import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
// @ts-ignore - PDF.js for Deno
import * as pdfjsLib from "https://cdn.jsdelivr.net/npm/pdfjs-dist@4.4.168/build/pdf.min.mjs";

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
    const body = await req.json();
    
    // Support both theme_id (for themes) and course_id (for courses)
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

    // Determine bucket based on entity type
    const bucket = entityType === "course" ? "courses" : "theme-materials";
    
    // Download PDF from storage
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

    // Convert blob to ArrayBuffer
    const arrayBuffer = await pdfData.arrayBuffer();

    // Disable worker for Deno environment
    pdfjsLib.GlobalWorkerOptions.workerSrc = "";

    // Load PDF document
    const loadingTask = pdfjsLib.getDocument({ data: arrayBuffer, useWorkerFetch: false, isEvalSupported: false, useSystemFonts: true });
    const pdfDoc = await loadingTask.promise;
    const numPages = pdfDoc.numPages;

    console.log(`PDF has ${numPages} pages`);

    // Delete existing chunks for this entity (in case of re-indexing)
    if (entityType === "course") {
      const { error: deleteError } = await supabase
        .from("course_pdf_chunks")
        .delete()
        .eq("course_id", entityId);
      if (deleteError) {
        console.error("Error deleting old course chunks:", deleteError);
      }
    } else {
      const { error: deleteError } = await supabase
        .from("pdf_chunks")
        .delete()
        .eq("theme_id", entityId);
      if (deleteError) {
        console.error("Error deleting old theme chunks:", deleteError);
      }
    }

    // Extract text from each page
    const chunks: { 
      theme_id?: string; 
      course_id?: string; 
      pdf_path: string; 
      page_number: number; 
      text_content: string 
    }[] = [];

    for (let pageNum = 1; pageNum <= numPages; pageNum++) {
      try {
        const page = await pdfDoc.getPage(pageNum);
        const textContent = await page.getTextContent();
        
        // Combine text items into a single string
        const pageText = textContent.items
          .map((item: any) => item.str)
          .join(" ")
          .replace(/\s+/g, " ")
          .trim();

        if (pageText.length > 0) {
          const chunk: any = {
            pdf_path,
            page_number: pageNum,
            text_content: pageText,
          };
          if (entityType === "course") {
            chunk.course_id = entityId;
          } else {
            chunk.theme_id = entityId;
          }
          chunks.push(chunk);
        }

        console.log(`Page ${pageNum}: ${pageText.length} chars extracted`);
      } catch (pageError) {
        console.error(`Error processing page ${pageNum}:`, pageError);
      }
    }

    console.log(`Total chunks to insert: ${chunks.length}`);

    // Insert chunks in batches
    if (chunks.length > 0) {
      const tableName = entityType === "course" ? "course_pdf_chunks" : "pdf_chunks";
      const batchSize = 50;
      for (let i = 0; i < chunks.length; i += batchSize) {
        const batch = chunks.slice(i, i + batchSize);
        const { error: insertError } = await supabase.from(tableName).insert(batch);
        if (insertError) {
          console.error(`Error inserting batch ${i / batchSize}:`, insertError);
          throw insertError;
        }
      }
    }

    console.log("PDF processing completed successfully");

    return new Response(
      JSON.stringify({
        success: true,
        entity_type: entityType,
        pages_processed: numPages,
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
