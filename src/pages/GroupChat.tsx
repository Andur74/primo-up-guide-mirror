import { useState, useRef, useEffect } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { useSearchParams } from "react-router-dom";
import { useUserEgolessGroup } from "@/hooks/useEgolessProgram";
import { useGroupMessages, usePinnedMessage, useSendMessage, useTogglePinMessage } from "@/hooks/useGroupChat";
import { useViewAsUserData, ViewAsUser } from "@/hooks/useAdminViewAs";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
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
  Trophy,
  Eye,
  Lock,
  X,
  Brain,
  Gamepad2,
  TrendingUp
} from "lucide-react";
import { format } from "date-fns";
import { it } from "date-fns/locale";
import { cn } from "@/lib/utils";
import GroupKpiSection from "@/components/group/GroupKpiSection";
import GroupClinicsTable from "@/components/group/GroupClinicsTable";
import GroupMeetingsSection from "@/components/group/GroupMeetingsSection";
import GeneralLeaderboard from "@/components/group/GeneralLeaderboard";
import WeeklyTrendLeaderboard from "@/components/group/WeeklyTrendLeaderboard";
import QuizLeaderboard from "@/components/quiz/QuizLeaderboard";
import SimulatorLeaderboard from "@/components/group/SimulatorLeaderboard";
import AreaManagerDashboard from "@/components/am/AreaManagerDashboard";
import AdminViewAsSelector from "@/components/admin/AdminViewAsSelector";

// Admin view wrapper for AM dashboard
const AdminAMView = ({ userId, userClinics }: { userId: string; userClinics: { id: string; name: string }[] }) => {
  // For AM view, we need to pass the clinics to the dashboard
  return <AreaManagerDashboard adminViewUserId={userId} adminViewClinics={userClinics} />;
};

const GroupChat = () => {
  const { user, role, isAdmin, isHQ } = useAuth();
  const [searchParams] = useSearchParams();
  
  // Admin "View As" state
  const [viewAsUser, setViewAsUser] = useState<ViewAsUser | null>(null);
  const { data: viewAsUserData, isLoading: viewAsLoading } = useViewAsUserData(viewAsUser?.id || null);
  
  // Check if user is Area Manager (or viewing as AM)
  const isAreaManager = role === 'am';
  const isViewingAsAM = viewAsUserData?.role === 'am';
  
  // Only fetch group data if NOT an AM (AMs don't belong to groups)
  const { data: userGroup, isLoading: groupLoading } = useUserEgolessGroup();
  const { data: messages, isLoading: messagesLoading } = useGroupMessages(
    isAdmin && viewAsUser ? viewAsUserData?.egolessGroup?.id : userGroup?.id
  );
  const { data: pinnedMessage } = usePinnedMessage(
    isAdmin && viewAsUser ? viewAsUserData?.egolessGroup?.id : userGroup?.id
  );
  const sendMessage = useSendMessage();
  const togglePin = useTogglePinMessage();

  // Get tab and subtab from URL or default to "performance"
  const tabFromUrl = searchParams.get("tab");
  const subTabFromUrl = searchParams.get("subtab");
  // HQ users only see performance and chat tabs
  const validTabs = isHQ ? ["performance", "chat"] : ["performance", "clinics", "meetings", "chat"];
  const validSubTabs = ["kpi", "ranking", "quiz", "simulator"];
  const initialTab = tabFromUrl && validTabs.includes(tabFromUrl) ? tabFromUrl : "performance";
  const initialSubTab = subTabFromUrl && validSubTabs.includes(subTabFromUrl) ? subTabFromUrl : "kpi";
  
  const [activeTab, setActiveTab] = useState(initialTab);
  const [activeSubTab, setActiveSubTab] = useState(initialSubTab);
  const [newMessage, setNewMessage] = useState("");
  const messagesEndRef = useRef<HTMLDivElement>(null);

  // Determine group and tutor status based on view mode
  const effectiveGroup = isAdmin && viewAsUser ? viewAsUserData?.egolessGroup : userGroup;
  const isTutor = effectiveGroup 
    ? (isAdmin && viewAsUser ? viewAsUserData?.isTutor : userGroup?.tutor_id === user?.id)
    : false;
  
  // In admin view mode, chat is private
  const isAdminViewMode = isAdmin && viewAsUser !== null;

  // Auto scroll to bottom on new messages
  useEffect(() => {
    if (activeTab === "chat" && !isAdminViewMode) {
      messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
    }
  }, [messages, activeTab, isAdminViewMode]);

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newMessage.trim() || !userGroup?.id || isAdminViewMode) return;

    await sendMessage.mutateAsync({
      groupId: userGroup.id,
      content: newMessage.trim()
    });

    setNewMessage("");
  };

  const handleTogglePin = async (messageId: string, currentlyPinned: boolean) => {
    if (!userGroup?.id || isAdminViewMode) return;

    await togglePin.mutateAsync({
      messageId,
      isPinned: !currentlyPinned,
      groupId: userGroup.id
    });
  };

  const getInitials = (firstName?: string | null, lastName?: string | null) => {
    return `${firstName?.charAt(0) || ''}${lastName?.charAt(0) || ''}`.toUpperCase() || '??';
  };

  const handleSelectViewAsUser = (selectedUser: ViewAsUser) => {
    setViewAsUser(selectedUser);
    setActiveTab("kpi"); // Reset to KPI tab when switching users
  };

  const handleClearViewAs = () => {
    setViewAsUser(null);
  };

  // Admin mode: show user selector if no user selected
  if (isAdmin && !viewAsUser) {
    return (
      <div className="flex flex-col h-full">
        <div className="border-b border-border bg-card px-4 py-3">
          <h1 className="text-lg font-semibold text-foreground">Vista Utenti</h1>
          <p className="text-xs text-muted-foreground">
            Seleziona un utente per visualizzare la sua dashboard
          </p>
        </div>
        <div className="flex-1 p-4 overflow-auto">
          <AdminViewAsSelector
            onSelectUser={handleSelectViewAsUser}
            selectedUserId={null}
            onClearSelection={handleClearViewAs}
          />
        </div>
      </div>
    );
  }

  // Admin viewing as a user - show loading state
  if (isAdmin && viewAsUser && viewAsLoading) {
    return (
      <div className="flex flex-col h-full p-4">
        <Skeleton className="h-12 w-full mb-4" />
        <Skeleton className="flex-1 w-full" />
      </div>
    );
  }

  // Admin viewing as AM
  if (isAdmin && viewAsUser && isViewingAsAM) {
    return (
      <div className="flex flex-col h-full">
        {/* Admin View Banner */}
        <div className="bg-primary/10 border-b border-primary/20 px-4 py-2">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Eye className="w-4 h-4 text-primary" />
              <span className="text-sm font-medium text-primary">
                Visualizzando come: {viewAsUser.first_name} {viewAsUser.last_name}
              </span>
              <Badge className="text-[10px]">Area Manager</Badge>
            </div>
            <Button variant="ghost" size="sm" onClick={handleClearViewAs}>
              <X className="w-4 h-4 mr-1" />
              Esci
            </Button>
          </div>
        </div>
        
        <AdminAMView 
          userId={viewAsUser.id} 
          userClinics={viewAsUser.clinics} 
        />
      </div>
    );
  }

  // Show AM dashboard if user is Area Manager (non-admin)
  if (isAreaManager && !isAdmin) {
    return <AreaManagerDashboard />;
  }

  // Loading state
  if (groupLoading || (isAdmin && viewAsUser && viewAsLoading)) {
    return (
      <div className="flex flex-col h-full p-4">
        <Skeleton className="h-12 w-full mb-4" />
        <Skeleton className="flex-1 w-full" />
      </div>
    );
  }

  // HQ users: show simplified view with only rankings and chat (no group required)
  if (isHQ) {
    return (
      <div className="flex flex-col h-full">
        {/* Header */}
        <div className="border-b border-border bg-card px-4 py-3">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-lg font-semibold text-foreground">
                Classifiche Aziendali
              </h1>
              <p className="text-xs text-muted-foreground">
                Egoless 2026 • Vista Sede Centrale
              </p>
            </div>
          </div>
        </div>

        {/* Tabs for HQ - only Performance and Chat */}
        <Tabs value={activeTab} onValueChange={setActiveTab} className="flex-1 flex flex-col">
          <div className="border-b border-border px-4">
            <TabsList className="h-10 bg-transparent p-0 gap-6">
              <TabsTrigger 
                value="performance" 
                className="h-10 px-0 pb-3 pt-2 data-[state=active]:border-b-2 data-[state=active]:border-primary rounded-none bg-transparent data-[state=active]:bg-transparent data-[state=active]:shadow-none"
              >
                <Target className="w-4 h-4 mr-1.5" />
                Classifiche
              </TabsTrigger>
              <TabsTrigger 
                value="chat" 
                className="h-10 px-0 pb-3 pt-2 data-[state=active]:border-b-2 data-[state=active]:border-primary rounded-none bg-transparent data-[state=active]:bg-transparent data-[state=active]:shadow-none"
              >
                <MessageCircle className="w-4 h-4 mr-1.5" />
                Chat Aziendale
              </TabsTrigger>
            </TabsList>
          </div>

          {/* Performance Tab for HQ - only rankings, no KPI */}
          <TabsContent value="performance" className="flex-1 m-0 overflow-auto data-[state=inactive]:hidden">
            <div className="p-4 space-y-4">
              <Tabs defaultValue="ranking" className="w-full">
                <TabsList className="w-full grid grid-cols-3 h-9 mb-4">
                  <TabsTrigger value="ranking" className="text-xs">
                    <Trophy className="w-3 h-3 mr-1" />
                    Cliniche
                  </TabsTrigger>
                  <TabsTrigger value="quiz" className="text-xs">
                    <Brain className="w-3 h-3 mr-1" />
                    Quiz
                  </TabsTrigger>
                  <TabsTrigger value="simulator" className="text-xs">
                    <Gamepad2 className="w-3 h-3 mr-1" />
                    Simulator
                  </TabsTrigger>
                </TabsList>

                <TabsContent value="ranking" className="m-0">
                  <GeneralLeaderboard />
                </TabsContent>

                <TabsContent value="quiz" className="m-0">
                  <QuizLeaderboard showTitle={false} />
                </TabsContent>

                <TabsContent value="simulator" className="m-0">
                  <SimulatorLeaderboard showTitle={false} />
                </TabsContent>
              </Tabs>
            </div>
          </TabsContent>

          {/* Chat Tab for HQ - Show info about accessing general chat */}
          <TabsContent value="chat" className="flex-1 flex flex-col m-0 data-[state=inactive]:hidden">
            <div className="flex-1 flex flex-col items-center justify-center p-8 text-center">
              <Card className="max-w-md">
                <CardContent className="pt-6">
                  <MessageCircle className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
                  <h3 className="text-lg font-semibold text-foreground mb-2">
                    Chat Aziendale
                  </h3>
                  <p className="text-sm text-muted-foreground">
                    Come utente HQ, puoi visualizzare le classifiche e partecipare a quiz e simulazioni.
                    Per comunicazioni, utilizza la messaggistica interna.
                  </p>
                  <Button 
                    variant="outline" 
                    className="mt-4"
                    onClick={() => window.location.href = '/messages'}
                  >
                    Vai alla Messaggistica
                  </Button>
                </CardContent>
              </Card>
            </div>
          </TabsContent>
        </Tabs>
      </div>
    );
  }

  // No group assigned (for non-admin users, or admin viewing user without group)
  if (!effectiveGroup) {
    return (
      <div className="flex flex-col h-full">
        {isAdminViewMode && (
          <div className="bg-primary/10 border-b border-primary/20 px-4 py-2">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Eye className="w-4 h-4 text-primary" />
                <span className="text-sm font-medium text-primary">
                  Visualizzando come: {viewAsUser?.first_name} {viewAsUser?.last_name}
                </span>
              </div>
              <Button variant="ghost" size="sm" onClick={handleClearViewAs}>
                <X className="w-4 h-4 mr-1" />
                Esci
              </Button>
            </div>
          </div>
        )}
        <div className="flex flex-col items-center justify-center flex-1 p-4 text-center">
          <Users className="w-16 h-16 text-muted-foreground mb-4" />
          <h2 className="text-xl font-semibold text-foreground mb-2">
            Nessun gruppo assegnato
          </h2>
          <p className="text-muted-foreground">
            {isAdminViewMode 
              ? "Questo utente non è ancora stato assegnato a un gruppo Egoless."
              : "Non sei ancora stato assegnato a un gruppo Egoless. Contatta l'amministratore per maggiori informazioni."
            }
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col h-full">
      {/* Admin View Banner */}
      {isAdminViewMode && (
        <div className="bg-primary/10 border-b border-primary/20 px-4 py-2">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Eye className="w-4 h-4 text-primary" />
              <span className="text-sm font-medium text-primary">
                Visualizzando come: {viewAsUser?.first_name} {viewAsUser?.last_name}
              </span>
              <Badge className="text-[10px]">
                {viewAsUserData?.isTutor ? 'Tutor' : 'Clinic Manager'}
              </Badge>
            </div>
            <Button variant="ghost" size="sm" onClick={handleClearViewAs}>
              <X className="w-4 h-4 mr-1" />
              Esci
            </Button>
          </div>
        </div>
      )}

      {/* Header */}
      <div className="border-b border-border bg-card px-4 py-3">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-lg font-semibold text-foreground">
              {isAreaManager ? "La mia Area" : "Gruppo e Classifiche"}
            </h1>
            <p className="text-xs text-muted-foreground">
              {effectiveGroup.name} • Egoless 2026
            </p>
          </div>
        </div>

        {/* Pinned Message - show only on chat tab and not in admin view */}
        {activeTab === "chat" && pinnedMessage && !isAdminViewMode && (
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

      {/* Tabs - Consolidated to 4 main tabs */}
      <Tabs value={activeTab} onValueChange={setActiveTab} className="flex-1 flex flex-col">
        <div className="border-b border-border px-4">
          <TabsList className="h-10 bg-transparent p-0 gap-6">
            <TabsTrigger 
              value="performance" 
              className="h-10 px-0 pb-3 pt-2 data-[state=active]:border-b-2 data-[state=active]:border-primary rounded-none bg-transparent data-[state=active]:bg-transparent data-[state=active]:shadow-none"
            >
              <Target className="w-4 h-4 mr-1.5" />
              Performance
            </TabsTrigger>
            <TabsTrigger 
              value="clinics" 
              className="h-10 px-0 pb-3 pt-2 data-[state=active]:border-b-2 data-[state=active]:border-primary rounded-none bg-transparent data-[state=active]:bg-transparent data-[state=active]:shadow-none"
            >
              <Building2 className="w-4 h-4 mr-1.5" />
              Cliniche
            </TabsTrigger>
            <TabsTrigger 
              value="meetings" 
              className="h-10 px-0 pb-3 pt-2 data-[state=active]:border-b-2 data-[state=active]:border-primary rounded-none bg-transparent data-[state=active]:bg-transparent data-[state=active]:shadow-none"
            >
              <Calendar className="w-4 h-4 mr-1.5" />
              Incontri
            </TabsTrigger>
            <TabsTrigger 
              value="chat" 
              className="h-10 px-0 pb-3 pt-2 data-[state=active]:border-b-2 data-[state=active]:border-primary rounded-none bg-transparent data-[state=active]:bg-transparent data-[state=active]:shadow-none"
            >
              <MessageCircle className="w-4 h-4 mr-1.5" />
              Chat
              {isAdminViewMode && <Lock className="w-3 h-3 ml-1 text-muted-foreground" />}
            </TabsTrigger>
          </TabsList>
        </div>

        {/* Performance Tab (merged KPI + Rankings) */}
        <TabsContent value="performance" className="flex-1 m-0 overflow-auto data-[state=inactive]:hidden">
          <div className="p-4 space-y-4">
            {/* Sub-tabs for KPI and Rankings */}
            <Tabs value={activeSubTab} onValueChange={setActiveSubTab} className="w-full">
              <TabsList className="w-full grid grid-cols-5 h-9 mb-4">
                <TabsTrigger value="kpi" className="text-xs">
                  <Target className="w-3 h-3 mr-1" />
                  KPI
                </TabsTrigger>
                <TabsTrigger value="ranking" className="text-xs">
                  <Trophy className="w-3 h-3 mr-1" />
                  Classifica
                </TabsTrigger>
                <TabsTrigger value="trend" className="text-xs">
                  <TrendingUp className="w-3 h-3 mr-1" />
                  Trend
                </TabsTrigger>
                <TabsTrigger value="quiz" className="text-xs">
                  <Brain className="w-3 h-3 mr-1" />
                  Quiz
                </TabsTrigger>
                <TabsTrigger value="simulator" className="text-xs">
                  <Gamepad2 className="w-3 h-3 mr-1" />
                  Simulator
                </TabsTrigger>
              </TabsList>

              <TabsContent value="kpi" className="m-0">
                <GroupKpiSection groupId={effectiveGroup.id} />
              </TabsContent>

              <TabsContent value="ranking" className="m-0">
                <GeneralLeaderboard />
              </TabsContent>

              <TabsContent value="trend" className="m-0">
                <WeeklyTrendLeaderboard />
              </TabsContent>

              <TabsContent value="quiz" className="m-0">
                <QuizLeaderboard showTitle={false} />
              </TabsContent>

              <TabsContent value="simulator" className="m-0">
                <SimulatorLeaderboard showTitle={false} />
              </TabsContent>
            </Tabs>
          </div>
        </TabsContent>

        {/* Clinics Tab */}
        <TabsContent value="clinics" className="flex-1 m-0 p-4 overflow-auto data-[state=inactive]:hidden">
          <GroupClinicsTable groupId={effectiveGroup.id} />
        </TabsContent>

        {/* Meetings Tab */}
        <TabsContent value="meetings" className="flex-1 m-0 p-4 overflow-auto data-[state=inactive]:hidden">
          <GroupMeetingsSection groupId={effectiveGroup.id} />
        </TabsContent>

        {/* Chat Tab */}
        <TabsContent value="chat" className="flex-1 flex flex-col m-0 data-[state=inactive]:hidden">
          {isAdminViewMode ? (
            // Admin viewing chat - show privacy notice
            <div className="flex-1 flex flex-col items-center justify-center p-8 text-center">
              <Card className="max-w-md">
                <CardContent className="pt-6">
                  <Lock className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
                  <h3 className="text-lg font-semibold text-foreground mb-2">
                    Chat Privata
                  </h3>
                  <p className="text-sm text-muted-foreground">
                    I messaggi del gruppo sono privati e non sono visibili agli amministratori.
                    Puoi visualizzare KPI, cliniche, incontri e classifiche di questo utente.
                  </p>
                </CardContent>
              </Card>
            </div>
          ) : (
            <>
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
            </>
          )}
        </TabsContent>
      </Tabs>
    </div>
  );
};

export default GroupChat;
