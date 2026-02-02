import { useState } from "react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Target, Users, BookOpen, BarChart3, FileText, Brain, Gamepad2, ClipboardCheck, HeartPulse } from "lucide-react";
import EgolessProgramTab from "./egoless/EgolessProgramTab";
import EgolessGroupsTab from "./egoless/EgolessGroupsTab";
import EgolessThemesTab from "./egoless/EgolessThemesTab";
import EgolessKpiTab from "./egoless/EgolessKpiTab";
import EgolessReportsTab from "./egoless/EgolessReportsTab";
import EgolessQuizTab from "./egoless/EgolessQuizTab";
import EgolessSimulatorTab from "./egoless/EgolessSimulatorTab";
import EgolessOkrTab from "./egoless/EgolessOkrTab";
import EgolessCoachingTab from "./egoless/EgolessCoachingTab";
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
          <TabsTrigger value="coaching" className="flex items-center gap-2">
            <HeartPulse className="w-4 h-4" />
            <span className="hidden sm:inline">Coaching</span>
          </TabsTrigger>
          <TabsTrigger value="reports" className="flex items-center gap-2">
            <FileText className="w-4 h-4" />
            <span className="hidden sm:inline">Report</span>
          </TabsTrigger>
          <TabsTrigger value="quiz" className="flex items-center gap-2">
            <Brain className="w-4 h-4" />
            <span className="hidden sm:inline">Quiz</span>
          </TabsTrigger>
          <TabsTrigger value="simulator" className="flex items-center gap-2">
            <Gamepad2 className="w-4 h-4" />
            <span className="hidden sm:inline">Simulator</span>
          </TabsTrigger>
          <TabsTrigger value="okr" className="flex items-center gap-2">
            <ClipboardCheck className="w-4 h-4" />
            <span className="hidden sm:inline">OKR</span>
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

        <TabsContent value="coaching">
          <EgolessCoachingTab />
        </TabsContent>

        <TabsContent value="reports">
          <EgolessReportsTab />
        </TabsContent>

        <TabsContent value="quiz">
          <EgolessQuizTab />
        </TabsContent>

        <TabsContent value="simulator">
          <EgolessSimulatorTab />
        </TabsContent>

        <TabsContent value="okr">
          <EgolessOkrTab />
        </TabsContent>
      </Tabs>
    </div>
  );
};

export default EgolessManager;
