/** @format */

import { useAuth } from "@/hooks/useAuth";
import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Trophy, Crown } from "lucide-react";

export default function TopEarners() {
  const { user } = useAuth();

  const { data: leaderboard = [] } = useQuery({
    queryKey: ["/api/users/leaderboard"],
  });

  const topEarners = ((leaderboard as any[]) || []).slice(0, 5);
  const currentUserInTop5 = topEarners.find((u: any) => u.id === user?.id);
  const currentUserRank =
    ((leaderboard as any[]) || []).findIndex((u: any) => u.id === user?.id) + 1;

  const getRankIcon = (rank: number) => {
    if (rank === 1) return <Crown className="text-amber-500" size={16} />;
    return null;
  };

  const getRankBadgeClass = (rank: number) => {
    switch (rank) {
      case 1:
        return "bg-amber-100 text-amber-600";
      case 2:
        return "bg-slate-100 text-slate-600";
      case 3:
        return "bg-orange-100 text-orange-600";
      default:
        return "bg-slate-50 text-slate-600";
    }
  };

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <CardTitle className="flex items-center space-x-2">
            <Trophy className="text-amber-500" size={20} />
            <span>Top Earners</span>
          </CardTitle>
        </div>
      </CardHeader>
      <CardContent>
        <div className="space-y-3">
          {topEarners.map((userItem: any, index: number) => (
            <div key={userItem.id} className="flex items-center space-x-3">
              <div
                className={`w-8 h-8 ${getRankBadgeClass(
                  index + 1
                )} rounded-lg flex items-center justify-center`}
              >
                {getRankIcon(index + 1) || <span className="text-sm font-bold">{index + 1}</span>}
              </div>
              <Avatar className="w-8 h-8">
                <AvatarImage src={userItem.profileImageUrl} />
                <AvatarFallback className="text-xs">
                  {userItem.firstName?.[0]}
                  {userItem.lastName?.[0]}
                </AvatarFallback>
              </Avatar>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium text-slate-900 truncate">
                  {userItem.firstName} {userItem.lastName}
                </p>
                <p className="text-xs text-slate-500">£{userItem.totalEarnings}</p>
              </div>
              {index === 0 && getRankIcon(1)}
            </div>
          ))}

          {/* Show current user if not in top 5 */}
          {!currentUserInTop5 && currentUserRank > 0 && (
            <>
              <div className="border-t border-slate-200 my-3"></div>
              <div className="flex items-center space-x-3 bg-blue-50 p-2 rounded-lg border-2 border-primary/20">
                <div className="w-8 h-8 bg-primary/10 rounded-lg flex items-center justify-center">
                  <span className="text-sm font-bold text-primary">{currentUserRank}</span>
                </div>
                <Avatar className="w-8 h-8">
                  <AvatarImage src={user?.profileImageUrl} />
                  <AvatarFallback className="text-xs">
                    {user?.firstName?.[0]}
                    {user?.lastName?.[0]}
                  </AvatarFallback>
                </Avatar>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-primary truncate">
                    {user?.firstName} {user?.lastName} (You)
                  </p>
                  <p className="text-xs text-primary/70">£{user?.totalEarnings}</p>
                </div>
              </div>
            </>
          )}
        </div>

        <Button
          variant="ghost"
          className="w-full mt-4 text-slate-700 hover:bg-slate-100"
          onClick={() => (window.location.href = "/leaderboard")}
        >
          View Full Leaderboard
        </Button>
      </CardContent>
    </Card>
  );
}
