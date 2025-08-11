/** @format */

import { useAuth } from "@/hooks/useAuth";
import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { format } from "date-fns";

export default function ReferralHistory() {
  const { user } = useAuth();

  const { data: referrals = [] } = useQuery({
    queryKey: ["/api/referrals/user", user?.id],
    enabled: !!user?.id,
  });

  const recentReferrals = ((referrals as any[]) || []).slice(0, 4);
  const successfulReferrals = ((referrals as any[]) || []).filter(
    (r: any) => r.firstSubscriptionCompleted
  ).length;

  const getStatusBadge = (referral: any) => {
    if (referral.firstSubscriptionCompleted) {
      return <Badge className="bg-green-100 text-green-800">Subscribed</Badge>;
    }
    if (referral.signupCompleted) {
      return <Badge className="bg-blue-100 text-blue-800">Signed Up</Badge>;
    }
    return <Badge variant="outline">Invited</Badge>;
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle>Referral History</CardTitle>
        <p className="text-sm text-slate-500">Total: {successfulReferrals} successful</p>
      </CardHeader>
      <CardContent>
        {recentReferrals.length === 0 ? (
          <div className="text-center py-8 text-slate-500">
            <p>No referrals yet.</p>
          </div>
        ) : (
          <div className="space-y-4">
            {recentReferrals.map((referral: any) => (
              <div key={referral.id} className="border border-slate-200 rounded-lg p-4">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-sm font-medium text-slate-900">
                    {referral.referredEmail}
                  </span>
                  {getStatusBadge(referral)}
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-xs text-slate-500">
                    Referred: {format(new Date(referral.referralDate), "MMM d, yyyy")}
                  </span>
                  <span
                    className={`text-sm font-semibold ${
                      referral.firstSubscriptionCompleted ? "text-green-600" : "text-slate-500"
                    }`}
                  >
                    {referral.firstSubscriptionCompleted
                      ? `£${referral.referrerRewardAmount}`
                      : "Pending subscription"}
                  </span>
                </div>
              </div>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
