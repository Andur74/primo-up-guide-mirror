import { Link } from "react-router-dom";
import { useMonthlyThemes, useCurrentTheme } from "@/hooks/useEgolessProgram";
import { useCourses } from "@/hooks/useCourses";
import { useRecordCourseClick } from "@/hooks/useCourseClicks";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { ScrollArea } from "@/components/ui/scroll-area";
import { 
  BookOpen, 
  ExternalLink, 
  Calendar,
  Play,
  FileText,
  CheckCircle2,
  Clock,
  Download
} from "lucide-react";

// Helper to get public URL for theme PDF
const getThemePdfUrl = (pdfPath: string | null): string | null => {
  if (!pdfPath) return null;
  const { data } = supabase.storage.from('theme-materials').getPublicUrl(pdfPath);
  return data?.publicUrl || null;
};

const MONTH_NAMES: Record<number, string> = {
  1: "Gennaio",
  2: "Febbraio",
  3: "Marzo",
  4: "Aprile",
  5: "Maggio",
  6: "Giugno",
  7: "Luglio",
  8: "Agosto",
  9: "Settembre",
  10: "Ottobre",
  11: "Novembre",
  12: "Dicembre"
};

const Materials = () => {
  const { data: themes, isLoading: themesLoading } = useMonthlyThemes();
  const { data: currentTheme } = useCurrentTheme();
  const { data: courses } = useCourses();
  const { recordClick } = useRecordCourseClick();

  const getLinkedCourse = (courseId: string | null) => {
    if (!courseId || !courses) return null;
    return courses.find(c => c.id === courseId);
  };

  return (
    <div className="flex flex-col min-h-full">
      {/* Header */}
      <div className="bg-gradient-to-r from-primary to-secondary px-4 py-6 text-primary-foreground">
        <h1 className="text-2xl font-bold flex items-center gap-2">
          <BookOpen className="w-6 h-6" />
          Materiali e Corsi
        </h1>
        <p className="text-sm opacity-90 mt-1">
          Temi mensili e risorse formative Egoless 2026
        </p>
      </div>

      <div className="flex-1 overflow-auto pb-4">
        <div className="p-4 space-y-6">
          {/* Current Theme Highlight - Moved to top */}
          {currentTheme && (
            <section>
              <h2 className="text-sm font-semibold text-muted-foreground uppercase tracking-wider mb-3">
                Tema del Mese
              </h2>
              <Card className="border-primary/30 bg-gradient-to-br from-primary/5 to-secondary/5">
                <CardHeader className="pb-2">
                  <div className="flex items-start justify-between">
                    <div>
                      <Badge className="mb-2">
                        {MONTH_NAMES[currentTheme.month_number]} {currentTheme.year}
                      </Badge>
                      <CardTitle className="text-xl">{currentTheme.title}</CardTitle>
                    </div>
                    <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center">
                      <Calendar className="w-5 h-5 text-primary" />
                    </div>
                  </div>
                </CardHeader>
                <CardContent>
                  {currentTheme.description && (
                    <p className="text-muted-foreground mb-4">
                      {currentTheme.description}
                    </p>
                  )}
                  
                  <div className="space-y-2">
                    {/* PDF Download */}
                    {currentTheme.pdf_path && (
                      <Button asChild size="sm" className="w-full justify-start">
                        <a 
                          href={getThemePdfUrl(currentTheme.pdf_path) || '#'} 
                          target="_blank" 
                          rel="noopener noreferrer"
                          download
                        >
                          <Download className="w-4 h-4 mr-2" />
                          Scarica PDF del tema
                          <FileText className="w-3 h-3 ml-auto" />
                        </a>
                      </Button>
                    )}

                    {/* Materials Link */}
                    {currentTheme.materials_url && (
                      <Button asChild variant="outline" size="sm" className="w-full justify-start">
                        <a 
                          href={currentTheme.materials_url} 
                          target="_blank" 
                          rel="noopener noreferrer"
                        >
                          <FileText className="w-4 h-4 mr-2" />
                          Materiali di approfondimento
                          <ExternalLink className="w-3 h-3 ml-auto" />
                        </a>
                      </Button>
                    )}
                    {currentTheme.course_id && (
                      <div>
                        {(() => {
                          const course = getLinkedCourse(currentTheme.course_id);
                          if (!course) return null;
                          return (
                            <Button 
                              size="sm" 
                              className="w-full justify-start"
                              onClick={() => {
                                recordClick(course.id);
                                window.open(course.url, "_blank");
                              }}
                            >
                              <Play className="w-4 h-4 mr-2" />
                              Corso: {course.title}
                              <ExternalLink className="w-3 h-3 ml-auto" />
                            </Button>
                          );
                        })()}
                      </div>
                    )}
                  </div>
                </CardContent>
              </Card>
            </section>
          )}

          {/* Courses Section - Compact */}
          <section>
            <h2 className="text-sm font-semibold text-muted-foreground uppercase tracking-wider mb-3">
              Corsi Disponibili
            </h2>
            
            {!courses || courses.length === 0 ? (
              <Card>
                <CardContent className="py-6 text-center">
                  <Play className="w-8 h-8 text-muted-foreground mx-auto mb-2" />
                  <p className="text-sm text-muted-foreground">
                    Nessun corso disponibile al momento.
                  </p>
                </CardContent>
              </Card>
            ) : (
              <div className="space-y-2">
                {courses.filter(c => c.is_published).map(course => (
                  <Card key={course.id} className="overflow-hidden">
                    <CardContent className="py-3 px-4">
                      <div className="flex items-center gap-3">
                        <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center shrink-0">
                          <Play className="w-4 h-4 text-primary" />
                        </div>
                        <div className="flex-1 min-w-0">
                          <h3 className="font-medium text-sm text-foreground">{course.title}</h3>
                          <div className="flex items-center gap-2 mt-0.5">
                            <Badge variant="outline" className="text-[10px] shrink-0">
                              {course.category}
                            </Badge>
                          </div>
                          {course.description && (
                            <p className="text-xs text-muted-foreground line-clamp-1 mt-0.5">
                              {course.description}
                            </p>
                          )}
                        </div>
                        <Button 
                          size="sm" 
                          variant="ghost" 
                          className="shrink-0 h-8"
                          onClick={() => {
                            recordClick(course.id);
                            window.open(course.url, "_blank");
                          }}
                        >
                          <Play className="w-3 h-3 mr-1" />
                          Avvia
                        </Button>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            )}
          </section>

          {/* All Themes */}
          <section>
            <h2 className="text-sm font-semibold text-muted-foreground uppercase tracking-wider mb-3">
              Tutti i Temi
            </h2>
            
            {themesLoading ? (
              <div className="space-y-3">
                {[1, 2, 3].map(i => (
                  <Skeleton key={i} className="h-24 w-full" />
                ))}
              </div>
            ) : themes && themes.length > 0 ? (
              <div className="space-y-3">
                {themes.map(theme => {
                  const isActive = theme.is_active;
                  const isPast = !isActive && new Date().getMonth() + 1 > theme.month_number;
                  const linkedCourse = getLinkedCourse(theme.course_id);

                  return (
                    <Card 
                      key={theme.id}
                      className={isActive ? "border-primary/30" : "opacity-80"}
                    >
                      <CardContent className="py-4">
                        <div className="flex items-start gap-3">
                          <div className={`w-10 h-10 rounded-full flex items-center justify-center shrink-0 ${
                            isActive 
                              ? "bg-primary/10" 
                              : isPast 
                                ? "bg-success/10" 
                                : "bg-muted"
                          }`}>
                            {isPast ? (
                              <CheckCircle2 className="w-5 h-5 text-success" />
                            ) : isActive ? (
                              <Clock className="w-5 h-5 text-primary" />
                            ) : (
                              <Calendar className="w-5 h-5 text-muted-foreground" />
                            )}
                          </div>
                          
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center gap-2 mb-1">
                              <Badge variant={isActive ? "default" : "outline"} className="text-xs">
                                {MONTH_NAMES[theme.month_number]}
                              </Badge>
                              {isActive && (
                                <Badge variant="secondary" className="text-xs">
                                  In corso
                                </Badge>
                              )}
                            </div>
                            <h3 className="font-medium text-foreground">{theme.title}</h3>
                            {theme.description && (
                              <p className="text-sm text-muted-foreground line-clamp-2 mt-1">
                                {theme.description}
                              </p>
                            )}
                            
                            <div className="flex items-center gap-2 mt-2 flex-wrap">
                              {theme.pdf_path && (
                                <Button asChild variant="ghost" size="sm" className="h-7 text-xs">
                                  <a href={getThemePdfUrl(theme.pdf_path) || '#'} target="_blank" rel="noopener noreferrer" download>
                                    <Download className="w-3 h-3 mr-1" />
                                    PDF
                                  </a>
                                </Button>
                              )}
                              {theme.materials_url && (
                                <Button asChild variant="ghost" size="sm" className="h-7 text-xs">
                                  <a href={theme.materials_url} target="_blank" rel="noopener noreferrer">
                                    <FileText className="w-3 h-3 mr-1" />
                                    Materiali
                                  </a>
                                </Button>
                              )}
                              {linkedCourse && (
                                <Button 
                                  variant="ghost" 
                                  size="sm" 
                                  className="h-7 text-xs"
                                  onClick={() => {
                                    recordClick(linkedCourse.id);
                                    window.open(linkedCourse.url, "_blank");
                                  }}
                                >
                                  <Play className="w-3 h-3 mr-1" />
                                  Corso
                                </Button>
                              )}
                            </div>
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  );
                })}
              </div>
            ) : (
              <Card>
                <CardContent className="py-8 text-center">
                  <BookOpen className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
                  <p className="text-muted-foreground">
                    Nessun tema disponibile al momento.
                  </p>
                </CardContent>
              </Card>
            )}
          </section>
        </div>
      </div>
    </div>
  );
};

export default Materials;
