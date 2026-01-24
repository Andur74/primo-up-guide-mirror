import { useState, useRef, useEffect } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { useSearchParams } from "react-router-dom";
import { useUserEgolessGroup } from "@/hooks/useEgolessProgram";
import { useGroupMessages, usePinnedMessage, useSendMessage, useTogglePinMessage } from "@/hooks/useGroupChat";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { 
  Send, 
  Pin, 
  Users, 
  MessageCircle,
  Loader2,
  PinOff,
  Target,
  Building2,
  Calendar,
  Trophy
} from "lucide-react";
import { format } from "date-fns";
import { it } from "date-fns/locale";
import { cn } from "@/lib/utils";
import GroupKpiSection from "@/components/group/GroupKpiSection";
import GroupClinicsTable from "@/components/group/GroupClinicsTable";
import GroupMeetingsSection from "@/components/group/GroupMeetingsSection";
import GeneralLeaderboard from "@/components/group/GeneralLeaderboard";
import AreaManagerDashboard from "@/components/am/AreaManagerDashboard";

const GroupChat = () => {
  const { user, role } = useAuth();
  const [searchParams] = useSearchParams();
  
  // Check if user is Area Manager
  const isAreaManager = role === 'am';
  
  // Only fetch group data if NOT an AM (AMs don't belong to groups)
  const { data: userGroup, isLoading: groupLoading } = useUserEgolessGroup();
  const { data: messages, isLoading: messagesLoading } = useGroupMessages(userGroup?.id);
  const { data: pinnedMessage } = usePinnedMessage(userGroup?.id);
  const sendMessage = useSendMessage();
  const togglePin = useTogglePinMessage();

  // Get tab from URL or default to "kpi"
  const tabFromUrl = searchParams.get("tab");
  const validTabs = ["kpi", "clinics", "meetings", "chat", "ranking"];
  const initialTab = tabFromUrl && validTabs.includes(tabFromUrl) ? tabFromUrl : "kpi";
  
  const [activeTab, setActiveTab] = useState(initialTab);
  const [newMessage, setNewMessage] = useState("");
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const isTutor = userGroup?.tutor_id === user?.id;

  // Auto scroll to bottom on new messages
  useEffect(() => {
    if (activeTab === "chat") {
      messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
    }
  }, [messages, activeTab]);

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newMessage.trim() || !userGroup?.id) return;

    await sendMessage.mutateAsync({
      groupId: userGroup.id,
      content: newMessage.trim()
    });

    setNewMessage("");
  };

  const handleTogglePin = async (messageId: string, currentlyPinned: boolean) => {
    if (!userGroup?.id) return;

    await togglePin.mutateAsync({
      messageId,
      isPinned: !currentlyPinned,
      groupId: userGroup.id
    });
  };

  const getInitials = (firstName?: string | null, lastName?: string | null) => {
    return `${firstName?.charAt(0) || ''}${lastName?.charAt(0) || ''}`.toUpperCase() || '??';
  };

  // Show AM dashboard if user is Area Manager
  if (isAreaManager) {
    return <AreaManagerDashboard />;
  }

  if (groupLoading) {
    return (
      <div className="flex flex-col h-full p-4">
        <Skeleton className="h-12 w-full mb-4" />
        <Skeleton className="flex-1 w-full" />
      </div>
    );
  }

  if (!userGroup) {
    return (
      <div className="flex flex-col items-center justify-center h-full p-4 text-center">
        <Users className="w-16 h-16 text-muted-foreground mb-4" />
        <h2 className="text-xl font-semibold text-foreground mb-2">
          Nessun gruppo assegnato
        </h2>
        <p className="text-muted-foreground">
          Non sei ancora stato assegnato a un gruppo Egoless.
          Contatta l'amministratore per maggiori informazioni.
        </p>
      </div>
    );
  }

  return (
    <div className="flex flex-col h-full">
      {/* Header */}
      <div className="border-b border-border bg-card px-4 py-3">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-lg font-semibold text-foreground">Gruppo e Classifiche</h1>
            <p className="text-xs text-muted-foreground">
              {userGroup.name} • Egoless 2026
            </p>
          </div>
        </div>

        {/* Pinned Message - show only on chat tab */}
        {activeTab === "chat" && pinnedMessage && (
          <div className="mt-3 p-3 bg-primary/5 border border-primary/20 rounded-lg">
            <div className="flex items-start gap-2">
              <Pin className="w-4 h-4 text-primary mt-0.5 shrink-0" />
              <div className="flex-1 min-w-0">
                <p className="text-xs text-primary font-medium mb-1">
                  Messaggio in evidenza
                </p>
                <p className="text-sm text-foreground line-clamp-2">
                  {pinnedMessage.content}
                </p>
                <p className="text-xs text-muted-foreground mt-1">
                  — {pinnedMessage.sender?.first_name} {pinnedMessage.sender?.last_name}
                </p>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Tabs - KPI first */}
      <Tabs value={activeTab} onValueChange={setActiveTab} className="flex-1 flex flex-col">
        <div className="border-b border-border px-4">
          <TabsList className="h-10 bg-transparent p-0 gap-4">
            <TabsTrigger 
              value="kpi" 
              className="h-10 px-0 pb-3 pt-2 data-[state=active]:border-b-2 data-[state=active]:border-primary rounded-none bg-transparent data-[state=active]:bg-transparent data-[state=active]:shadow-none"
            >
              <Target className="w-4 h-4 mr-2" />
              KPI
            </TabsTrigger>
            <TabsTrigger 
              value="clinics" 
              className="h-10 px-0 pb-3 pt-2 data-[state=active]:border-b-2 data-[state=active]:border-primary rounded-none bg-transparent data-[state=active]:bg-transparent data-[state=active]:shadow-none"
            >
              <Building2 className="w-4 h-4 mr-2" />
              Cliniche
            </TabsTrigger>
            <TabsTrigger 
              value="meetings" 
              className="h-10 px-0 pb-3 pt-2 data-[state=active]:border-b-2 data-[state=active]:border-primary rounded-none bg-transparent data-[state=active]:bg-transparent data-[state=active]:shadow-none"
            >
              <Calendar className="w-4 h-4 mr-2" />
              Incontri
            </TabsTrigger>
            <TabsTrigger 
              value="chat" 
              className="h-10 px-0 pb-3 pt-2 data-[state=active]:border-b-2 data-[state=active]:border-primary rounded-none bg-transparent data-[state=active]:bg-transparent data-[state=active]:shadow-none"
            >
              <MessageCircle className="w-4 h-4 mr-2" />
              Chat
            </TabsTrigger>
            <TabsTrigger 
              value="ranking" 
              className="h-10 px-0 pb-3 pt-2 data-[state=active]:border-b-2 data-[state=active]:border-primary rounded-none bg-transparent data-[state=active]:bg-transparent data-[state=active]:shadow-none"
            >
              <Trophy className="w-4 h-4 mr-2" />
              Classifica
            </TabsTrigger>
          </TabsList>
        </div>

        {/* KPI Tab (now first) */}
        <TabsContent value="kpi" className="flex-1 m-0 p-4 overflow-auto data-[state=inactive]:hidden">
          <GroupKpiSection groupId={userGroup.id} />
        </TabsContent>

        {/* Clinics Tab */}
        <TabsContent value="clinics" className="flex-1 m-0 p-4 overflow-auto data-[state=inactive]:hidden">
          <GroupClinicsTable groupId={userGroup.id} />
        </TabsContent>

        {/* Meetings Tab */}
        <TabsContent value="meetings" className="flex-1 m-0 p-4 overflow-auto data-[state=inactive]:hidden">
          <GroupMeetingsSection groupId={userGroup.id} />
        </TabsContent>

        {/* General Ranking Tab */}
        <TabsContent value="ranking" className="flex-1 m-0 overflow-auto data-[state=inactive]:hidden">
          <GeneralLeaderboard />
        </TabsContent>

        {/* Chat Tab */}
        <TabsContent value="chat" className="flex-1 flex flex-col m-0 data-[state=inactive]:hidden">
          {/* Messages Area */}
          <ScrollArea className="flex-1 px-4 py-3">
            {messagesLoading ? (
              <div className="space-y-4">
                {[1, 2, 3].map(i => (
                  <div key={i} className="flex gap-3">
                    <Skeleton className="w-10 h-10 rounded-full" />
                    <div className="space-y-2">
                      <Skeleton className="h-4 w-24" />
                      <Skeleton className="h-12 w-48" />
                    </div>
                  </div>
                ))}
              </div>
            ) : messages && messages.length > 0 ? (
              <div className="space-y-4">
                {messages.map((message) => {
                  const isOwn = message.sender_id === user?.id;
                  const sender = message.sender;

                  return (
                    <div
                      key={message.id}
                      className={cn(
                        "flex gap-3",
                        isOwn && "flex-row-reverse"
                      )}
                    >
                      {!isOwn && (
                        <Avatar className="w-8 h-8">
                          <AvatarFallback className="text-xs bg-primary/10 text-primary">
                            {getInitials(sender?.first_name, sender?.last_name)}
                          </AvatarFallback>
                        </Avatar>
                      )}

                      <div className={cn(
                        "max-w-[75%]",
                        isOwn && "text-right"
                      )}>
                        {!isOwn && (
                          <p className="text-xs text-muted-foreground mb-1">
                            {sender?.first_name} {sender?.last_name}
                          </p>
                        )}
                        <div className={cn(
                          "rounded-2xl px-4 py-2 inline-block text-left",
                          isOwn 
                            ? "bg-primary text-primary-foreground rounded-tr-sm" 
                            : "bg-muted rounded-tl-sm",
                          message.is_pinned && "ring-2 ring-primary/30"
                        )}>
                          <p className="text-sm whitespace-pre-wrap break-words">
                            {message.content}
                          </p>
                        </div>
                        <div className={cn(
                          "flex items-center gap-2 mt-1",
                          isOwn && "justify-end"
                        )}>
                          <p className="text-xs text-muted-foreground">
                            {format(new Date(message.created_at), "HH:mm", { locale: it })}
                          </p>
                          {message.is_pinned && (
                            <Pin className="w-3 h-3 text-primary" />
                          )}
                          {isTutor && !isOwn && (
                            <Button
                              variant="ghost"
                              size="sm"
                              className="h-6 w-6 p-0"
                              onClick={() => handleTogglePin(message.id, message.is_pinned)}
                            >
                              {message.is_pinned ? (
                                <PinOff className="w-3 h-3 text-muted-foreground" />
                              ) : (
                                <Pin className="w-3 h-3 text-muted-foreground" />
                              )}
                            </Button>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })}
                <div ref={messagesEndRef} />
              </div>
            ) : (
              <div className="flex flex-col items-center justify-center h-full text-center py-12">
                <MessageCircle className="w-12 h-12 text-muted-foreground mb-4" />
                <h3 className="text-lg font-medium text-foreground mb-1">
                  Nessun messaggio ancora
                </h3>
                <p className="text-sm text-muted-foreground">
                  Inizia la conversazione con il tuo gruppo!
                </p>
              </div>
            )}
          </ScrollArea>

          {/* Message Input */}
          <form 
            onSubmit={handleSendMessage}
            className="border-t border-border bg-card p-4"
          >
            <div className="flex gap-2">
              <Input
                value={newMessage}
                onChange={(e) => setNewMessage(e.target.value)}
                placeholder="Scrivi un messaggio..."
                className="flex-1"
                disabled={sendMessage.isPending}
              />
              <Button 
                type="submit" 
                size="icon"
                disabled={!newMessage.trim() || sendMessage.isPending}
              >
                {sendMessage.isPending ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Send className="w-4 h-4" />
                )}
              </Button>
            </div>
            {isTutor && (
              <p className="text-xs text-muted-foreground mt-2">
                💡 Come tutor, puoi pinnare i messaggi importanti
              </p>
            )}
          </form>
        </TabsContent>
      </Tabs>
    </div>
  );
};

export default GroupChat;
