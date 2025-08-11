/** @format */

import { useAuth } from "@/hooks/useAuth";
import { useQuery } from "@tanstack/react-query";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { DollarSign, Users, Camera, Trophy, CreditCard } from "lucide-react";
import { Link } from "wouter";

export default function StatsCards() {
  const { user } = useAuth();

  const { data: referrals = [] } = useQuery({
    queryKey: ["/api/referrals/user", user?.id],
    enabled: !!user?.id,
  });

  const { data: contentSubmissions = [] } = useQuery({
    queryKey: ["/api/content/user", user?.id],
    enabled: !!user?.id,
  });

  const { data: leaderboard = [] } = useQuery({
    queryKey: ["/api/users/leaderboard"],
  });

  const successfulReferrals = ((referrals as any[]) || []).filter(
    (r: any) => r.firstSubscriptionCompleted
  ).length;
  const approvedContent = ((contentSubmissions as any[]) || []).filter(
    (c: any) => c.status === "APPROVED"
  ).length;
  const currentUserRank =
    ((leaderboard as any[]) || []).findIndex((u: any) => u.id === user?.id) + 1;

  const stats = [
    {
      title: "Account Balance",
      value: `£${user?.accountBalance || "0.00"}`,
      icon: CreditCard,
      iconColor: "text-blue-600",
      bgColor: "bg-blue-50",
      showButton: true,
      buttonText: "Fund Account",
      buttonLink: "/payment",
    },
    {
      title: "Total Earnings",
      value: `£${user?.totalEarnings || "0.00"}`,
      icon: DollarSign,
      iconColor: "text-green-600",
      bgColor: "bg-green-50",
      change: "+12.5%",
      changeText: "vs last month",
    },
    {
      title: "Successful Referrals",
      value: successfulReferrals.toString(),
      icon: Users,
      iconColor: "text-blue-600",
      bgColor: "bg-blue-50",
      change: "+3",
      changeText: "this month",
    },
    {
      title: "Content Approved",
      value: approvedContent.toString(),
      icon: Camera,
      iconColor: "text-amber-600",
      bgColor: "bg-amber-50",
      change: "92%",
      changeText: "approval rate",
    },
    {
      title: "Leaderboard Rank",
      value: currentUserRank > 0 ? `#${currentUserRank}` : "N/A",
      icon: Trophy,
      iconColor: "text-amber-600",
      bgColor: "bg-amber-50",
      change: "↑ 3",
      changeText: "positions",
    },
  ];

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
      {stats.map((stat) => {
        const Icon = stat.icon;
        return (
          <Card key={stat.title}>
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div className="flex-1">
                  <p className="text-slate-500 text-sm font-medium">{stat.title}</p>
                  <p className="text-2xl font-bold text-slate-900">{stat.value}</p>
                  {stat.showButton && (
                    <Link href={stat.buttonLink}>
                      <Button size="sm" className="mt-2">
                        {stat.buttonText}
                      </Button>
                    </Link>
                  )}
                </div>
                <div
                  className={`w-12 h-12 ${stat.bgColor} rounded-lg flex items-center justify-center`}
                >
                  <Icon className={stat.iconColor} size={24} />
                </div>
              </div>
              {stat.change && stat.changeText && (
                <div className="mt-4 flex items-center text-sm">
                  <span className="text-green-600 font-medium">{stat.change}</span>
                  <span className="text-slate-500 ml-1">{stat.changeText}</span>
                </div>
              )}
            </CardContent>
          </Card>
        );
      })}
    </div>
  );
}
