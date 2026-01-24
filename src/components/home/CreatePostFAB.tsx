import { useState } from "react";
import { PenSquare } from "lucide-react";
import { Button } from "@/components/ui/button";
import CreatePostDialog from "./CreatePostDialog";

const CreatePostFAB = () => {
  const [isOpen, setIsOpen] = useState(false);

  return (
    <>
      <Button
        onClick={() => setIsOpen(true)}
        className="fixed bottom-20 right-4 z-40 h-14 w-14 rounded-full shadow-lg"
        size="icon"
      >
        <PenSquare className="h-6 w-6" />
      </Button>

      <CreatePostDialog isOpen={isOpen} onClose={() => setIsOpen(false)} />
    </>
  );
};

export default CreatePostFAB;
