import { motion } from "framer-motion";
import { GraduationCap } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import { useCourses } from "@/hooks/useCourses";
import CourseCard from "./CourseCard";

const CourseList = () => {
  const { data: courses, isLoading } = useCourses();

  if (isLoading) {
    return (
      <div className="space-y-4">
        {[1, 2].map((i) => (
          <Skeleton key={i} className="h-48 w-full rounded-xl" />
        ))}
      </div>
    );
  }

  if (!courses || courses.length === 0) {
    return (
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="flex flex-col items-center justify-center py-12 text-center"
      >
        <div className="p-4 bg-primary/10 rounded-full mb-4">
          <GraduationCap className="h-8 w-8 text-primary" />
        </div>
        <h3 className="font-display text-lg text-foreground mb-2">
          Corsi in arrivo!
        </h3>
        <p className="text-muted-foreground text-sm max-w-xs">
          I corsi di formazione saranno disponibili a breve. Torna presto per scoprirli.
        </p>
      </motion.div>
    );
  }

  return (
    <div className="space-y-4">
      {courses.map((course, index) => (
        <motion.div
          key={course.id}
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: index * 0.1 }}
        >
          <CourseCard course={course} />
        </motion.div>
      ))}
    </div>
  );
};

export default CourseList;
