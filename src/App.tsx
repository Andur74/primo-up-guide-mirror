import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import { AuthProvider } from "@/contexts/AuthContext";
import ProtectedRoute from "@/components/auth/ProtectedRoute";
import AdminRoute from "@/components/auth/AdminRoute";
import TutorRoute from "@/components/auth/TutorRoute";
import AppErrorBoundary from "@/components/system/AppErrorBoundary";
import AppLayout from "./components/layout/AppLayout";
import EgolessHome from "./pages/EgolessHome";
import GroupChat from "./pages/GroupChat";
import Leaderboard from "./pages/Leaderboard";
import Materials from "./pages/Materials";
import Guide from "./pages/Guide";
import RolePlay from "./pages/RolePlay";
import Install from "./pages/Install";
import Admin from "./pages/Admin";
import TutorAdmin from "./pages/TutorAdmin";
import Feed from "./pages/Feed";
import FAQPage from "./pages/FAQ";
import Auth from "./pages/Auth";
import Messages from "./pages/Messages";
import NotFound from "./pages/NotFound";
import Feedback from "./pages/Feedback";
import Survey from "./pages/Survey";
import QuizPage from "./pages/QuizPage";
import RoleplaySurvey from "./pages/RoleplaySurvey";
import Simulator from "./pages/Simulator";

const queryClient = new QueryClient();

const App = () => (
  <QueryClientProvider client={queryClient}>
    <TooltipProvider>
      <AppErrorBoundary>
        <Toaster />
        <Sonner />
        <BrowserRouter>
          <AuthProvider>
            <Routes>
              {/* Auth Route */}
              <Route path="/auth" element={<Auth />} />
              
              {/* Egoless 2026 App Routes - Protected */}
              <Route element={<ProtectedRoute><AppLayout /></ProtectedRoute>}>
                <Route path="/" element={<EgolessHome />} />
                <Route path="/group" element={<GroupChat />} />
                <Route path="/leaderboard" element={<Leaderboard />} />
                <Route path="/materials" element={<Materials />} />
                <Route path="/guide" element={<Guide />} />
                <Route path="/roleplay" element={<RolePlay />} />
                <Route path="/quiz/:quizId" element={<QuizPage />} />
                <Route path="/quiz/:quizId/results" element={<QuizPage />} />
                <Route path="/simulator" element={<Simulator />} />
                <Route path="/simulator/:sessionId" element={<Simulator />} />
                
                <Route path="/messages" element={<Messages />} />
                <Route path="/install" element={<Install />} />
              </Route>
              
              {/* Admin Route - Protected + Admin Only */}
              <Route path="/admin" element={<AdminRoute><Admin /></AdminRoute>} />
              
              {/* Tutor Route - Protected + Tutor/Admin Only */}
              <Route path="/tutor-admin" element={<TutorRoute><TutorAdmin /></TutorRoute>} />
              
              {/* Standalone Routes */}
              <Route path="/feed" element={<ProtectedRoute><Feed /></ProtectedRoute>} />
              <Route path="/feedback/:feedbackId" element={<Feedback />} />
              <Route path="/survey/:surveyId" element={<ProtectedRoute><Survey /></ProtectedRoute>} />
              <Route path="/roleplay-survey/:sessionId" element={<ProtectedRoute><RoleplaySurvey /></ProtectedRoute>} />
              <Route path="/faq" element={<FAQPage />} />
              
              {/* ADD ALL CUSTOM ROUTES ABOVE THE CATCH-ALL "*" ROUTE */}
              <Route path="*" element={<NotFound />} />
            </Routes>
          </AuthProvider>
        </BrowserRouter>
      </AppErrorBoundary>
    </TooltipProvider>
  </QueryClientProvider>
);

export default App;
