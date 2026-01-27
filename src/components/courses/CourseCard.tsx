import { motion } from "framer-motion";
import { GraduationCap, ExternalLink } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import type { Course } from "@/hooks/useCourses";

interface CourseCardProps {
  course: Course;
}

const CourseCard = ({ course }: CourseCardProps) => {
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      whileTap={{ scale: 0.98 }}
      className="bg-card rounded-xl shadow-md border border-border/50 overflow-hidden"
    >
      {/* Thumbnail o placeholder */}
      <div className="relative h-32 bg-gradient-to-br from-primary/20 to-primary/5 flex items-center justify-center">
        {course.thumbnail_url ? (
          <img
            src={course.thumbnail_url}
            alt={course.title}
            className="w-full h-full object-cover"
          />
        ) : (
          <GraduationCap className="h-12 w-12 text-primary/40" />
        )}
        <Badge 
          variant="secondary" 
          className="absolute top-2 right-2 text-xs flex items-center gap-1"
        >
          <ExternalLink className="h-3 w-3" />
          Corso esterno
        </Badge>
      </div>

      {/* Content */}
      <div className="p-4 space-y-3">
        <div>
          <Badge variant="outline" className="mb-2 text-xs">
            {course.category}
          </Badge>
          <h3 className="font-display text-base text-foreground line-clamp-2">
            {course.title}
          </h3>
          {course.description && (
            <p className="text-muted-foreground text-sm mt-1 line-clamp-2">
              {course.description}
            </p>
          )}
        </div>

        {/* Native anchor tag for reliable mobile behavior */}
        <a
          href={course.url}
          target="_blank"
          rel="noopener noreferrer"
          className="flex items-center justify-center gap-2 w-full h-9 px-4 bg-primary text-primary-foreground rounded-md text-sm font-medium hover:bg-primary/90 transition-colors"
        >
          <GraduationCap className="h-4 w-4" />
          Inizia il corso
        </a>
      </div>
    </motion.div>
  );
};

export default CourseCard;
