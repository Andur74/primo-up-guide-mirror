import { useState } from "react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Target, Users, BookOpen, BarChart3, GraduationCap, Calendar, FileText } from "lucide-react";
import EgolessProgramTab from "./egoless/EgolessProgramTab";
import EgolessGroupsTab from "./egoless/EgolessGroupsTab";
import EgolessThemesTab from "./egoless/EgolessThemesTab";
import EgolessKpiTab from "./egoless/EgolessKpiTab";
import EgolessCompletionsTab from "./egoless/EgolessCompletionsTab";
import EgolessRoleplayTab from "./egoless/EgolessRoleplayTab";
import EgolessReportsTab from "./egoless/EgolessReportsTab";

const EgolessManager = () => {
  const [activeTab, setActiveTab] = useState("program");

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3">
        <div className="w-12 h-12 rounded-full bg-primary/10 flex items-center justify-center">
          <Target className="w-6 h-6 text-primary" />
        </div>
        <div>
          <h2 className="text-2xl font-bold">Egoless 2026</h2>
          <p className="text-sm text-muted-foreground">Gestione completa del programma formativo</p>
        </div>
      </div>

      <Tabs value={activeTab} onValueChange={setActiveTab}>
        <TabsList className="flex flex-wrap h-auto gap-1 p-1">
          <TabsTrigger value="program" className="flex items-center gap-2">
            <Target className="w-4 h-4" />
            <span className="hidden sm:inline">Programma</span>
          </TabsTrigger>
          <TabsTrigger value="groups" className="flex items-center gap-2">
            <Users className="w-4 h-4" />
            <span className="hidden sm:inline">Gruppi</span>
          </TabsTrigger>
          <TabsTrigger value="themes" className="flex items-center gap-2">
            <BookOpen className="w-4 h-4" />
            <span className="hidden sm:inline">Temi</span>
          </TabsTrigger>
          <TabsTrigger value="kpi" className="flex items-center gap-2">
            <BarChart3 className="w-4 h-4" />
            <span className="hidden sm:inline">KPI</span>
          </TabsTrigger>
          <TabsTrigger value="completions" className="flex items-center gap-2">
            <GraduationCap className="w-4 h-4" />
            <span className="hidden sm:inline">Corsi</span>
          </TabsTrigger>
          <TabsTrigger value="roleplay" className="flex items-center gap-2">
            <Calendar className="w-4 h-4" />
            <span className="hidden sm:inline">Role Play</span>
          </TabsTrigger>
          <TabsTrigger value="reports" className="flex items-center gap-2">
            <FileText className="w-4 h-4" />
            <span className="hidden sm:inline">Report</span>
          </TabsTrigger>
        </TabsList>

        <TabsContent value="program">
          <EgolessProgramTab />
        </TabsContent>

        <TabsContent value="groups">
          <EgolessGroupsTab />
        </TabsContent>

        <TabsContent value="themes">
          <EgolessThemesTab />
        </TabsContent>

        <TabsContent value="kpi">
          <EgolessKpiTab />
        </TabsContent>

        <TabsContent value="completions">
          <EgolessCompletionsTab />
        </TabsContent>

        <TabsContent value="roleplay">
          <EgolessRoleplayTab />
        </TabsContent>

        <TabsContent value="reports">
          <EgolessReportsTab />
        </TabsContent>
      </Tabs>
    </div>
  );
};

export default EgolessManager;
