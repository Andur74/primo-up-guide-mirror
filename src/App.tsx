import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import { AuthProvider } from "@/contexts/AuthContext";
import ProtectedRoute from "@/components/auth/ProtectedRoute";
import AdminRoute from "@/components/auth/AdminRoute";
import AppErrorBoundary from "@/components/system/AppErrorBoundary";
import AppLayout from "./components/layout/AppLayout";
import Home from "./pages/Home";
import MyClinic from "./pages/MyClinic";
import Guide from "./pages/Guide";
import Support from "./pages/Support";
import Install from "./pages/Install";
import Admin from "./pages/Admin";
import Feed from "./pages/Feed";
import Index from "./pages/Index";
import FAQPage from "./pages/FAQ";
import Auth from "./pages/Auth";
import Messages from "./pages/Messages";
import NotFound from "./pages/NotFound";
import Feedback from "./pages/Feedback";
import Survey from "./pages/Survey";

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
              
              {/* PWA Mobile App Routes - Protected */}
              <Route element={<ProtectedRoute><AppLayout /></ProtectedRoute>}>
                <Route path="/" element={<Home />} />
                <Route path="/my-clinic" element={<MyClinic />} />
                <Route path="/guide" element={<Guide />} />
                <Route path="/support" element={<Support />} />
                <Route path="/messages" element={<Messages />} />
                <Route path="/install" element={<Install />} />
              </Route>
              
              {/* Admin Route - Protected + Admin Only */}
              <Route path="/admin" element={<AdminRoute><Admin /></AdminRoute>} />
              
              {/* Standalone Routes */}
              <Route path="/feed" element={<ProtectedRoute><Feed /></ProtectedRoute>} />
              <Route path="/feedback/:feedbackId" element={<Feedback />} />
              <Route path="/survey/:surveyId" element={<ProtectedRoute><Survey /></ProtectedRoute>} />
              <Route path="/faq" element={<FAQPage />} />
              <Route path="/website" element={<Index />} />
              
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
