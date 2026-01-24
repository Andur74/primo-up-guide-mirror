import { useState } from "react";
import { formatDistanceToNow } from "date-fns";
import { it } from "date-fns/locale";
import { Send, Trash2, Loader2 } from "lucide-react";
import { usePostComments } from "@/hooks/usePostComments";
import { useAuth } from "@/contexts/AuthContext";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ScrollArea } from "@/components/ui/scroll-area";
import { cn } from "@/lib/utils";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";

interface PostCommentsProps {
  postId: string;
  isOpen: boolean;
  onClose: () => void;
  postTitle?: string;
}

const PostComments = ({ postId, isOpen, onClose, postTitle }: PostCommentsProps) => {
  const { user } = useAuth();
  const { comments, isLoading, addComment, deleteComment, canDelete } = usePostComments(postId);
  const [newComment, setNewComment] = useState("");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newComment.trim()) return;

    try {
      await addComment.mutateAsync(newComment.trim());
      setNewComment("");
    } catch (error) {
      console.error("Error adding comment:", error);
    }
  };

  const handleDelete = async (commentId: string) => {
    try {
      await deleteComment.mutateAsync(commentId);
    } catch (error) {
      console.error("Error deleting comment:", error);
    }
  };

  const getInitials = (firstName?: string | null, lastName?: string | null) => {
    const first = firstName?.[0] || "";
    const last = lastName?.[0] || "";
    return (first + last).toUpperCase() || "?";
  };

  return (
    <Sheet open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <SheetContent side="bottom" className="h-[80vh] max-h-[600px] rounded-t-2xl flex flex-col">
        <SheetHeader className="pb-2 border-b flex-shrink-0">
          <SheetTitle className="text-base">
            Commenti {postTitle && <span className="text-muted-foreground font-normal">• {postTitle}</span>}
          </SheetTitle>
        </SheetHeader>

        <div className="flex flex-col flex-1 min-h-0 overflow-hidden">
          <ScrollArea className="flex-1 py-3 min-h-0">
            {isLoading ? (
              <div className="flex items-center justify-center py-8">
                <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
              </div>
            ) : comments.length === 0 ? (
              <div className="text-center py-8 text-muted-foreground text-sm">
                Nessun commento ancora. Sii il primo! 💬
              </div>
            ) : (
              <div className="space-y-3 pr-4">
                {comments.map((comment) => (
                  <div key={comment.id} className="flex gap-2 group">
                    <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center text-primary text-xs font-semibold flex-shrink-0">
                      {getInitials(comment.author?.first_name, comment.author?.last_name)}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-baseline gap-2">
                        <span className="font-medium text-sm">
                          {comment.author?.first_name || "Utente"} {comment.author?.last_name || ""}
                        </span>
                        <span className="text-[10px] text-muted-foreground">
                          {formatDistanceToNow(new Date(comment.created_at), { addSuffix: true, locale: it })}
                        </span>
                      </div>
                      <p className="text-sm text-foreground/90 break-words">{comment.content}</p>
                    </div>
                    {canDelete(comment) && (
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-6 w-6 opacity-0 group-hover:opacity-100 transition-opacity"
                        onClick={() => handleDelete(comment.id)}
                        disabled={deleteComment.isPending}
                      >
                        <Trash2 className="h-3 w-3 text-destructive" />
                      </Button>
                    )}
                  </div>
                ))}
              </div>
            )}
          </ScrollArea>

          {/* Input area - sempre visibile in basso */}
          <div className="flex-shrink-0 pt-3 border-t bg-background safe-area-bottom">
            <form onSubmit={handleSubmit} className="flex gap-2">
              <Input
                placeholder="Scrivi un commento..."
                value={newComment}
                onChange={(e) => setNewComment(e.target.value)}
                className="flex-1"
                disabled={addComment.isPending}
              />
              <Button 
                type="submit" 
                size="icon"
                disabled={!newComment.trim() || addComment.isPending}
              >
                {addComment.isPending ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Send className="h-4 w-4" />
                )}
              </Button>
            </form>
          </div>
        </div>
      </SheetContent>
    </Sheet>
  );
};

export default PostComments;
