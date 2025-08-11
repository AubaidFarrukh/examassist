/** @format */

import { useAuth } from "@/hooks/useAuth";
import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Check, UserPlus, Clock, DollarSign } from "lucide-react";
import { format, formatDistanceToNow } from "date-fns";

export default function RecentActivity() {
  const { user } = useAuth();

  const { data: contentSubmissions = [] } = useQuery({
    queryKey: ["/api/content/user", user?.id],
    enabled: !!user?.id,
  });

  const { data: referrals = [] } = useQuery({
    queryKey: ["/api/referrals/user", user?.id],
    enabled: !!user?.id,
  });

  // Combine and sort activities
  const activities = [
    ...((contentSubmissions as any[]) || []).map((content: any) => ({
      id: `content-${content.id}`,
      type: "content",
      title:
        content.status === "APPROVED"
          ? "Content Approved"
          : content.status === "REJECTED"
          ? "Content Rejected"
          : "Content Under Review",
      description:
        content.status === "APPROVED"
          ? `${content.platform} post earned £${content.totalEarned}`
          : content.status === "REJECTED"
          ? `${content.platform} post was rejected`
          : `${content.platform} video submitted`,
      date: content.reviewDate || content.submissionDate,
      icon: content.status === "APPROVED" ? Check : content.status === "REJECTED" ? "X" : Clock,
      iconColor:
        content.status === "APPROVED"
          ? "text-green-600"
          : content.status === "REJECTED"
          ? "text-red-600"
          : "text-amber-600",
      bgColor:
        content.status === "APPROVED"
          ? "bg-green-50"
          : content.status === "REJECTED"
          ? "bg-red-50"
          : "bg-amber-50",
    })),
    ...((referrals as any[]) || []).map((referral: any) => ({
      id: `referral-${referral.id}`,
      type: "referral",
      title: referral.firstSubscriptionCompleted ? "Referral Earned" : "New Referral",
      description: referral.firstSubscriptionCompleted
        ? `${referral.referredEmail} subscribed - £${referral.referrerRewardAmount}`
        : `${referral.referredEmail} signed up`,
      date: referral.referralDate,
      icon: referral.firstSubscriptionCompleted ? DollarSign : UserPlus,
      iconColor: referral.firstSubscriptionCompleted ? "text-green-600" : "text-blue-600",
      bgColor: referral.firstSubscriptionCompleted ? "bg-green-50" : "bg-blue-50",
    })),
  ]
    .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
    .slice(0, 10);

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <CardTitle>Recent Activity</CardTitle>
          <Button variant="ghost" size="sm" className="text-primary hover:text-blue-600">
            View All
          </Button>
        </div>
      </CardHeader>
      <CardContent>
        {activities.length === 0 ? (
          <div className="text-center py-8 text-slate-500">
            <Clock size={48} className="mx-auto mb-4 text-slate-300" />
            <p>No recent activity. Start referring friends or submitting content!</p>
          </div>
        ) : (
          <div className="space-y-4">
            {activities.map((activity) => {
              const Icon = activity.icon;
              return (
                <div
                  key={activity.id}
                  className="flex items-center space-x-4 p-3 hover:bg-slate-50 rounded-lg transition-colors"
                >
                  <div
                    className={`w-10 h-10 ${activity.bgColor} rounded-lg flex items-center justify-center`}
                  >
                    {typeof Icon === "string" ? (
                      <span className={`text-lg ${activity.iconColor}`}>✗</span>
                    ) : (
                      <Icon className={activity.iconColor} size={20} />
                    )}
                  </div>
                  <div className="flex-1">
                    <p className="text-sm font-medium text-slate-900">{activity.title}</p>
                    <p className="text-xs text-slate-500">{activity.description}</p>
                  </div>
                  <div className="text-xs text-slate-500">
                    {formatDistanceToNow(new Date(activity.date), { addSuffix: true })}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
