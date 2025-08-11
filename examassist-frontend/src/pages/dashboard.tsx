import { useAuth } from "@/hooks/useAuth";
import TopBar from "@/components/topbar";
import StatsCards from "@/components/stats-cards";
import ReferralCard from "@/components/referral-card";

import RecentActivity from "@/components/recent-activity";
import TopEarners from "@/components/top-earners";
import ContentHistory from "@/components/content-history";
import ReferralHistory from "@/components/referral-history";
import { useEffect } from "react";
import { useToast } from "@/hooks/use-toast";
import { isUnauthorizedError } from "@/lib/authUtils";

export default function Dashboard() {
  const { toast } = useToast();
  const { isAuthenticated, isLoading } = useAuth();

  useEffect(() => {
    if (!isLoading && !isAuthenticated) {
      toast({
        title: "Unauthorized",
        description: "You are logged out. Logging in again...",
        variant: "destructive",
      });
      setTimeout(() => {
        window.location.href = "/api/login";
      }, 500);
      return;
    }
  }, [isAuthenticated, isLoading, toast]);

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-screen">
        <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-primary"></div>
      </div>
    );
  }

  return (
    <>
      <TopBar title="Dashboard" />
      <div className="p-6 space-y-6">
        <StatsCards />
        
        <div className="grid grid-cols-1 gap-6">
          <ReferralCard />
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2">
            <RecentActivity />
          </div>
          <TopEarners />
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <ContentHistory />
          <ReferralHistory />
        </div>
      </div>
    </>
  );
}
