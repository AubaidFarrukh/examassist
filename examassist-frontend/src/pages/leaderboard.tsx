/** @format */

import { useQuery } from "@tanstack/react-query";
import { useAuth } from "@/hooks/useAuth";
import TopBar from "@/components/topbar";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Trophy, Crown, Medal, Award } from "lucide-react";

export default function Leaderboard() {
  const { user } = useAuth();

  const { data: leaderboard = [], isLoading } = useQuery({
    queryKey: ["/api/users/leaderboard"],
  });

  const getRankIcon = (rank: number) => {
    switch (rank) {
      case 1:
        return <Crown className="text-amber-500" size={20} />;
      case 2:
        return <Medal className="text-slate-400" size={20} />;
      case 3:
        return <Award className="text-amber-600" size={20} />;
      default:
        return null;
    }
  };

  const getRankBadgeClass = (rank: number) => {
    switch (rank) {
      case 1:
        return "bg-amber-100 text-amber-600 border-amber-200";
      case 2:
        return "bg-slate-100 text-slate-600 border-slate-200";
      case 3:
        return "bg-orange-100 text-orange-600 border-orange-200";
      default:
        return "bg-slate-50 text-slate-600 border-slate-200";
    }
  };

  const currentUserRank =
    ((leaderboard as any[]) || []).findIndex((u: any) => u.id === user?.id) + 1;

  if (isLoading) {
    return (
      <>
        <TopBar title="Leaderboard" />
        <div className="p-6">
          <div className="animate-pulse space-y-4">
            <div className="h-32 bg-slate-200 rounded-xl"></div>
            <div className="h-64 bg-slate-200 rounded-xl"></div>
          </div>
        </div>
      </>
    );
  }

  return (
    <>
      <TopBar title="Leaderboard" />
      <div className="p-6 space-y-6">
        {/* Your Position */}
        {currentUserRank > 0 && (
          <Card className="border-primary/20 bg-primary/5">
            <CardHeader>
              <CardTitle className="flex items-center space-x-2">
                <Trophy className="text-primary" size={20} />
                <span>Your Position</span>
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex items-center justify-between">
                <div className="flex items-center space-x-4">
                  <div
                    className={`w-10 h-10 rounded-lg flex items-center justify-center border-2 ${getRankBadgeClass(
                      currentUserRank
                    )}`}
                  >
                    <span className="font-bold text-sm">#{currentUserRank}</span>
                  </div>
                  <div className="flex items-center space-x-3">
                    <Avatar>
                      <AvatarImage src={user?.profileImageUrl} />
                      <AvatarFallback>
                        {user?.firstName?.[0]}
                        {user?.lastName?.[0]}
                      </AvatarFallback>
                    </Avatar>
                    <div>
                      <p className="font-medium text-primary">
                        {user?.firstName} {user?.lastName} (You)
                      </p>
                      <p className="text-sm text-slate-500">{user?.email}</p>
                    </div>
                  </div>
                </div>
                <div className="text-right">
                  <p className="text-2xl font-bold text-primary">£{user?.totalEarnings}</p>
                  <p className="text-sm text-slate-500">Total Earnings</p>
                </div>
              </div>
            </CardContent>
          </Card>
        )}

        {/* Top 3 */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center space-x-2">
              <Trophy className="text-amber-500" size={20} />
              <span>Top Performers</span>
            </CardTitle>
          </CardHeader>
          <CardContent>
            {((leaderboard as any[]) || []).slice(0, 3).length > 0 ? (
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {((leaderboard as any[]) || []).slice(0, 3).map((userItem: any, index: number) => (
                  <div
                    key={userItem.id}
                    className={`p-4 rounded-lg border-2 ${getRankBadgeClass(index + 1)}`}
                  >
                    <div className="text-center">
                      <div className="flex justify-center mb-2">{getRankIcon(index + 1)}</div>
                      <Avatar className="mx-auto mb-3">
                        <AvatarImage src={userItem.profileImageUrl} />
                        <AvatarFallback>
                          {userItem.firstName?.[0]}
                          {userItem.lastName?.[0]}
                        </AvatarFallback>
                      </Avatar>
                      <h3 className="font-semibold">
                        {userItem.firstName} {userItem.lastName}
                      </h3>
                      <p className="text-sm text-slate-500 mb-2">{userItem.email}</p>
                      <p className="text-xl font-bold">£{userItem.totalEarnings}</p>
                      <p className="text-xs text-slate-500">Rank #{index + 1}</p>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-center py-8 text-slate-500">
                <Trophy size={48} className="mx-auto mb-4 text-slate-300" />
                <p>No earnings data available yet.</p>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Full Leaderboard */}
        <Card>
          <CardHeader>
            <CardTitle>Complete Leaderboard</CardTitle>
          </CardHeader>
          <CardContent>
            {((leaderboard as any[]) || []).length > 0 ? (
              <div className="space-y-3">
                {((leaderboard as any[]) || []).map((userItem: any, index: number) => (
                  <div
                    key={userItem.id}
                    className={`flex items-center space-x-4 p-3 rounded-lg border transition-colors ${
                      userItem.id === user?.id
                        ? "bg-primary/5 border-primary/20"
                        : "hover:bg-slate-50 border-slate-200"
                    }`}
                  >
                    <div
                      className={`w-10 h-10 rounded-lg flex items-center justify-center border ${getRankBadgeClass(
                        index + 1
                      )}`}
                    >
                      {index < 3 ? (
                        getRankIcon(index + 1)
                      ) : (
                        <span className="font-bold text-sm">#{index + 1}</span>
                      )}
                    </div>

                    <Avatar>
                      <AvatarImage src={userItem.profileImageUrl} />
                      <AvatarFallback>
                        {userItem.firstName?.[0]}
                        {userItem.lastName?.[0]}
                      </AvatarFallback>
                    </Avatar>

                    <div className="flex-1">
                      <p
                        className={`font-medium ${
                          userItem.id === user?.id ? "text-primary" : "text-slate-900"
                        }`}
                      >
                        {userItem.firstName} {userItem.lastName}
                        {userItem.id === user?.id && " (You)"}
                      </p>
                      <p className="text-sm text-slate-500">{userItem.email}</p>
                    </div>

                    <div className="text-right">
                      <p
                        className={`text-lg font-bold ${
                          userItem.id === user?.id ? "text-primary" : "text-slate-900"
                        }`}
                      >
                        £{userItem.totalEarnings}
                      </p>
                      <p className="text-xs text-slate-500">Total Earnings</p>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-center py-8 text-slate-500">
                <Trophy size={48} className="mx-auto mb-4 text-slate-300" />
                <p>Leaderboard is empty. Start earning to appear here!</p>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </>
  );
}
