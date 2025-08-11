/** @format */

import { Switch, Route } from "wouter";
import { queryClient } from "./lib/queryClient";
import { QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { useAuth } from "@/hooks/useAuth";
import Landing from "@/pages/landing";
import Home from "@/pages/home-redesigned";
import Dashboard from "@/pages/dashboard";
import Referrals from "@/pages/referrals-integrated";
import Content from "@/pages/content";
import Leaderboard from "@/pages/leaderboard";
import Admin from "@/pages/admin-enhanced";
import AIDashboard from "@/pages/ai-dashboard";
import Payment from "@/pages/payment";
import NotFound from "@/pages/not-found";
import Sidebar from "@/components/sidebar";
import { useState, useEffect } from "react";
import { apiRequest } from "./lib/queryClient";

function Router() {
  const { isAuthenticated, isLoading, user } = useAuth();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [debugInfo, setDebugInfo] = useState("");

  useEffect(() => {
    const testApiConnection = async () => {
      try {
        const response = await apiRequest("GET", "/api/auth/user");
      } catch (error) {
        const errorMessage = error instanceof Error ? error.message : "Unknown error";
        const debugMessage = `API Error: ${errorMessage}`;
        setDebugInfo(debugMessage);
        console.error("API Debug:", debugMessage);
      }
    };

    testApiConnection();
  }, []);

  console.log("Router Debug:", {
    isAuthenticated,
    isLoading,
    user,
    currentPath: window.location.pathname,
    debugInfo, // Now debugInfo is being used
  });

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-center">
          <div className="text-xl font-semibold mb-2">Loading...</div>
          <div className="text-sm text-gray-600">Checking authentication status</div>
          {/* Show debug info in development */}
          {import.meta.env.DEV && debugInfo && (
            <div className="mt-4 p-2 bg-gray-100 rounded text-xs text-gray-700 max-w-lg">
              {debugInfo}
            </div>
          )}
        </div>
      </div>
    );
  }

  if (!isAuthenticated) {
    return (
      <div>
        <Switch>
          <Route path="/" component={Landing} />
          <Route path="/landing" component={Landing} />
          <Route component={NotFound} />
        </Switch>
      </div>
    );
  }

  console.log(isAuthenticated, "isAuthenticated");

  return (
    <div className="min-h-screen flex bg-slate-50">
      <Sidebar isOpen={sidebarOpen} onToggle={() => setSidebarOpen(!sidebarOpen)} />
      <main className="flex-1 lg:ml-64 ml-0 transition-all duration-200">
        <div className="lg:hidden fixed top-4 left-4 z-50">
          <button
            onClick={() => setSidebarOpen(!sidebarOpen)}
            className="p-2 rounded-lg bg-white shadow-lg border border-slate-200"
            aria-label="Toggle sidebar"
          >
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M4 6h16M4 12h16M4 18h16"
              />
            </svg>
          </button>
        </div>

        <Switch>
          <Route path="/" component={Home} />
          <Route path="/dashboard" component={Dashboard} />
          <Route path="/referrals" component={Referrals} />
          <Route path="/content" component={Content} />
          <Route path="/leaderboard" component={Leaderboard} />
          <Route path="/admin" component={Admin} />
          <Route path="/ai-dashboard" component={AIDashboard} />
          <Route path="/payment" component={Payment} />
          <Route component={NotFound} />
        </Switch>
      </main>
      {sidebarOpen && (
        <div
          className="lg:hidden fixed inset-0 bg-black/50 z-20"
          onClick={() => setSidebarOpen(false)}
        />
      )}
    </div>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <Toaster />
        <Router />
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;
