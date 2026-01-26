import { Link } from "react-router-dom";
import { useMonthlyThemes, useCurrentTheme } from "@/hooks/useEgolessProgram";
import { useCourses } from "@/hooks/useCourses";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { ScrollArea } from "@/components/ui/scroll-area";
import { GlobalSearchTrigger } from "@/components/search/GlobalSearch";
import { 
  BookOpen, 
  ExternalLink, 
  Calendar,
  Play,
  FileText,
  CheckCircle2,
  Clock
} from "lucide-react";
import { format } from "date-fns";
import { it } from "date-fns/locale";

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

  const getLinkedCourse = (courseId: string | null) => {
    if (!courseId || !courses) return null;
    return courses.find(c => c.id === courseId);
  };

  return (
    <div className="flex flex-col h-full">
      {/* Header */}
      <div className="bg-gradient-to-r from-primary to-secondary px-4 py-6 text-primary-foreground">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold flex items-center gap-2">
              <BookOpen className="w-6 h-6" />
              Materiali e Corsi
            </h1>
            <p className="text-sm opacity-90 mt-1">
              Temi mensili e risorse formative Egoless 2026
            </p>
          </div>
          <div className="bg-white rounded-full p-1 shadow-sm">
            <GlobalSearchTrigger />
          </div>
        </div>
      </div>

      <ScrollArea className="flex-1">
        <div className="p-4 space-y-6">
          {/* Courses Section */}
          <section>
            <h2 className="text-sm font-semibold text-muted-foreground uppercase tracking-wider mb-3">
              Corsi Disponibili
            </h2>
            
            {!courses || courses.length === 0 ? (
              <Card>
                <CardContent className="py-8 text-center">
                  <Play className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
                  <p className="text-muted-foreground">
                    Nessun corso disponibile al momento.
                  </p>
                </CardContent>
              </Card>
            ) : (
              <div className="space-y-3">
                {courses.filter(c => c.is_published).map(course => (
                  <Card key={course.id}>
                    <CardContent className="py-4">
                      <div className="flex items-start gap-3">
                        <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center shrink-0">
                          <Play className="w-5 h-5 text-primary" />
                        </div>
                        <div className="flex-1 min-w-0">
                          <Badge variant="outline" className="text-xs mb-1">
                            {course.category}
                          </Badge>
                          <h3 className="font-medium text-foreground">{course.title}</h3>
                          {course.description && (
                            <p className="text-sm text-muted-foreground line-clamp-2 mt-1">
                              {course.description}
                            </p>
                          )}
                          <Button asChild className="mt-3" size="sm">
                            <a href={course.url} target="_blank" rel="noopener noreferrer">
                              <Play className="w-4 h-4 mr-2" />
                              Avvia corso
                              <ExternalLink className="w-3 h-3 ml-2" />
                            </a>
                          </Button>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            )}
          </section>

          {/* Current Theme Highlight */}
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
                  
                  <div className="space-y-3">
                    {/* Materials Link */}
                    {currentTheme.materials_url && (
                      <Button asChild variant="outline" className="w-full justify-start">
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

                    {/* Linked Course */}
                    {currentTheme.course_id && (
                      <div>
                        {(() => {
                          const course = getLinkedCourse(currentTheme.course_id);
                          if (!course) return null;
                          return (
                            <Button asChild className="w-full justify-start">
                              <a 
                                href={course.url} 
                                target="_blank" 
                                rel="noopener noreferrer"
                              >
                                <Play className="w-4 h-4 mr-2" />
                                Corso: {course.title}
                                <ExternalLink className="w-3 h-3 ml-auto" />
                              </a>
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
                            
                            <div className="flex items-center gap-2 mt-2">
                              {theme.materials_url && (
                                <Button asChild variant="ghost" size="sm" className="h-7 text-xs">
                                  <a href={theme.materials_url} target="_blank" rel="noopener noreferrer">
                                    <FileText className="w-3 h-3 mr-1" />
                                    Materiali
                                  </a>
                                </Button>
                              )}
                              {linkedCourse && (
                                <Button asChild variant="ghost" size="sm" className="h-7 text-xs">
                                  <a href={linkedCourse.url} target="_blank" rel="noopener noreferrer">
                                    <Play className="w-3 h-3 mr-1" />
                                    Corso
                                  </a>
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
      </ScrollArea>
    </div>
  );
};

export default Materials;
