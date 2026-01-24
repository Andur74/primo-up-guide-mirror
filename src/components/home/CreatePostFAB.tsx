import { useState } from "react";
import { PenSquare } from "lucide-react";
import { motion } from "framer-motion";
import CreatePostDialog from "./CreatePostDialog";

const CreatePostFAB = () => {
  const [isOpen, setIsOpen] = useState(false);

  return (
    <>
      <motion.button
        whileHover={{ scale: 1.05 }}
        whileTap={{ scale: 0.95 }}
        onClick={() => setIsOpen(true)}
        className="fixed bottom-24 right-4 z-50 h-12 w-12 rounded-full bg-primary text-primary-foreground shadow-lg flex items-center justify-center hover:shadow-xl transition-shadow"
      >
        <PenSquare className="h-5 w-5" />
      </motion.button>

      <CreatePostDialog isOpen={isOpen} onClose={() => setIsOpen(false)} />
    </>
  );
};

export default CreatePostFAB;
