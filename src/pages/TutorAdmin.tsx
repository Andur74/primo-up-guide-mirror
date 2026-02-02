import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useTutorGroup } from "@/hooks/useTutorData";
import { useAuth } from "@/contexts/AuthContext";
import TutorRolePlayTab from "@/components/tutor/TutorRolePlayTab";
import TutorReportsTab from "@/components/tutor/TutorReportsTab";
import TutorPostsTab from "@/components/tutor/TutorPostsTab";
import TutorNotificationsTab from "@/components/tutor/TutorNotificationsTab";
import TutorSessionPrepTab from "@/components/tutor/TutorSessionPrepTab";
import TutorAlertsTab from "@/components/tutor/TutorAlertsTab";
import { useTutorAlerts } from "@/hooks/useTutorAlerts";
import { Calendar, FileText, Edit, Bell, ArrowLeft, ClipboardList, AlertTriangle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Link } from "react-router-dom";

const TutorAdmin = () => {
  const { profile } = useAuth();
  const { data: tutorGroup } = useTutorGroup();
  const { submittedAlerts } = useTutorAlerts();

  const alertCount = submittedAlerts.length;

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <div className="border-b bg-card">
        <div className="container mx-auto px-4 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <Link to="/">
                <Button variant="ghost" size="sm">
                  <ArrowLeft className="w-4 h-4 mr-2" />
                  Torna all'App
                </Button>
              </Link>
              <div>
                <h1 className="text-2xl font-bold">Area Tutor</h1>
                <p className="text-muted-foreground">
                  Ciao {profile?.first_name}! 
                  {tutorGroup && ` Gestisci il gruppo "${tutorGroup.name}"`}
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="container mx-auto px-4 py-6">
        <Tabs defaultValue={alertCount > 0 ? "alerts" : "prep"} className="space-y-6">
          <TabsList className="grid w-full grid-cols-6 lg:w-auto lg:inline-grid">
            <TabsTrigger value="alerts" className="gap-2 relative">
              <AlertTriangle className="w-4 h-4" />
              <span className="hidden sm:inline">Alert</span>
              {alertCount > 0 && (
                <Badge
                  variant="destructive"
                  className="absolute -top-2 -right-2 h-5 min-w-5 px-1 text-xs"
                >
                  {alertCount}
                </Badge>
              )}
            </TabsTrigger>
            <TabsTrigger value="prep" className="gap-2">
              <ClipboardList className="w-4 h-4" />
              <span className="hidden sm:inline">Prepara</span>
            </TabsTrigger>
            <TabsTrigger value="roleplay" className="gap-2">
              <Calendar className="w-4 h-4" />
              <span className="hidden sm:inline">Role Play</span>
            </TabsTrigger>
            <TabsTrigger value="reports" className="gap-2">
              <FileText className="w-4 h-4" />
              <span className="hidden sm:inline">Report</span>
            </TabsTrigger>
            <TabsTrigger value="posts" className="gap-2">
              <Edit className="w-4 h-4" />
              <span className="hidden sm:inline">Post</span>
            </TabsTrigger>
            <TabsTrigger value="notifications" className="gap-2">
              <Bell className="w-4 h-4" />
              <span className="hidden sm:inline">Notifiche</span>
            </TabsTrigger>
          </TabsList>

          <TabsContent value="alerts">
            <TutorAlertsTab />
          </TabsContent>

          <TabsContent value="prep">
            <TutorSessionPrepTab />
          </TabsContent>

          <TabsContent value="roleplay">
            <TutorRolePlayTab />
          </TabsContent>

          <TabsContent value="reports">
            <TutorReportsTab />
          </TabsContent>

          <TabsContent value="posts">
            <TutorPostsTab />
          </TabsContent>

          <TabsContent value="notifications">
            <TutorNotificationsTab />
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
};

export default TutorAdmin;
