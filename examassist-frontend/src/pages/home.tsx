/** @format */

import { useAuth } from "@/hooks/useAuth";
import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  TrendingUp,
  Users,
  Camera,
  Share2,
  Crown,
  Zap,
  ArrowRight,
  Smartphone,
  Video,
  Instagram,
  Youtube,
} from "lucide-react";
import { Link } from "wouter";
import { SiTiktok, SiX, SiInstagram, SiYoutube } from "react-icons/si";

export default function Home() {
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
  const totalEarnings = parseFloat(user?.totalEarnings || "0");

  return (
    <div className="min-h-screen bg-gradient-to-br from-purple-50 via-blue-50 to-green-50">
      {/* Header Section */}
      <div className="px-4 pt-8 pb-6">
        <div className="max-w-4xl mx-auto text-center">
          <div className="flex items-center justify-center mb-4">
            <div className="w-14 h-14 bg-gradient-to-r from-purple-500 to-blue-500 rounded-2xl flex items-center justify-center mr-3">
              <Zap className="text-white" size={28} />
            </div>
            <div className="text-left">
              <h1 className="text-3xl font-bold bg-gradient-to-r from-purple-600 to-blue-600 bg-clip-text text-transparent">
                Earn whilst you Learn
              </h1>
              <p className="text-slate-600 text-sm">Turn your study journey into income</p>
            </div>
          </div>

          {/* Quick Stats Hero */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-6">
            <div className="bg-white/70 backdrop-blur-sm rounded-xl p-4 border border-white/20">
              <div className="text-2xl font-bold text-green-600">£{totalEarnings.toFixed(2)}</div>
              <div className="text-xs text-slate-600">Total Earned</div>
            </div>
            <div className="bg-white/70 backdrop-blur-sm rounded-xl p-4 border border-white/20">
              <div className="text-2xl font-bold text-blue-600">{successfulReferrals}</div>
              <div className="text-xs text-slate-600">Referrals</div>
            </div>
            <div className="bg-white/70 backdrop-blur-sm rounded-xl p-4 border border-white/20">
              <div className="text-2xl font-bold text-purple-600">{approvedContent}</div>
              <div className="text-xs text-slate-600">Content Posts</div>
            </div>
            <div className="bg-white/70 backdrop-blur-sm rounded-xl p-4 border border-white/20">
              <div className="text-2xl font-bold text-amber-600">#{currentUserRank || "∞"}</div>
              <div className="text-xs text-slate-600">Rank</div>
            </div>
          </div>

          <p className="text-slate-700 text-lg mb-6">
            Hey {user?.firstName || "Student"}! 👋 Ready to turn your study grind into cold hard
            cash?
          </p>
        </div>
      </div>

      {/* Main Action Cards */}
      <div className="px-4 pb-6">
        <div className="max-w-4xl mx-auto space-y-4">
          {/* Referral Action Card */}
          <Card className="overflow-hidden border-0 shadow-lg bg-gradient-to-r from-blue-500 to-purple-600 text-white">
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div className="flex-1">
                  <div className="flex items-center mb-3">
                    <Users size={24} className="mr-3" />
                    <h3 className="text-xl font-bold">Invite Your Squad</h3>
                    <Badge className="ml-3 bg-white/20 text-white border-white/30">£25 each</Badge>
                  </div>
                  <p className="text-blue-100 mb-4">
                    Share your referral code with friends. Earn £25 for every friend who subscribes!
                  </p>
                  <div className="flex items-center text-sm text-blue-100 mb-4">
                    <Share2 size={16} className="mr-2" />
                    <span>Easy share via WhatsApp, Instagram, TikTok</span>
                  </div>
                  <Link href="/referrals">
                    <Button className="bg-white text-blue-600 hover:bg-blue-50 font-semibold">
                      Start Referring <ArrowRight size={16} className="ml-2" />
                    </Button>
                  </Link>
                </div>
                <div className="hidden md:block w-20 h-20 bg-white/10 rounded-full flex items-center justify-center">
                  <Users size={40} className="text-white/70" />
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Content Creation Action Card */}
          <Card className="overflow-hidden border-0 shadow-lg bg-gradient-to-r from-pink-500 to-orange-500 text-white">
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div className="flex-1">
                  <div className="flex items-center mb-3">
                    <Camera size={24} className="mr-3" />
                    <h3 className="text-xl font-bold">Create & Get Paid</h3>
                    <Badge className="ml-3 bg-white/20 text-white border-white/30">Up to £50</Badge>
                  </div>
                  <p className="text-pink-100 mb-4">
                    Post about your study journey and earn money for quality content!
                  </p>
                  <div className="flex items-center space-x-4 mb-4">
                    <div className="flex items-center text-sm text-pink-100">
                      <SiTiktok size={16} className="mr-2" />
                      <span>TikTok: £15-£25</span>
                    </div>
                    <div className="flex items-center text-sm text-pink-100">
                      <SiYoutube size={16} className="mr-2" />
                      <span>YouTube: £25-£50</span>
                    </div>
                  </div>
                  <Link href="/content">
                    <Button className="bg-white text-pink-600 hover:bg-pink-50 font-semibold">
                      Submit Content <ArrowRight size={16} className="ml-2" />
                    </Button>
                  </Link>
                </div>
                <div className="hidden md:block w-20 h-20 bg-white/10 rounded-full flex items-center justify-center">
                  <Video size={40} className="text-white/70" />
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Quick Tips Card */}
          <Card className="bg-white/60 backdrop-blur-sm border border-white/20">
            <CardHeader className="pb-3">
              <CardTitle className="flex items-center text-slate-800">
                <Crown size={20} className="mr-2 text-amber-500" />
                Pro Tips for Max Earnings
              </CardTitle>
            </CardHeader>
            <CardContent className="pt-0">
              <div className="grid md:grid-cols-2 gap-4">
                <div className="space-y-3">
                  <div className="flex items-start">
                    <div className="w-2 h-2 bg-green-500 rounded-full mt-2 mr-3 flex-shrink-0"></div>
                    <div>
                      <p className="font-medium text-slate-800">Share authentic study moments</p>
                      <p className="text-xs text-slate-600">
                        Real study struggles = better engagement
                      </p>
                    </div>
                  </div>
                  <div className="flex items-start">
                    <div className="w-2 h-2 bg-blue-500 rounded-full mt-2 mr-3 flex-shrink-0"></div>
                    <div>
                      <p className="font-medium text-slate-800">Post consistently</p>
                      <p className="text-xs text-slate-600">
                        Regular posts = higher approval rates
                      </p>
                    </div>
                  </div>
                </div>
                <div className="space-y-3">
                  <div className="flex items-start">
                    <div className="w-2 h-2 bg-purple-500 rounded-full mt-2 mr-3 flex-shrink-0"></div>
                    <div>
                      <p className="font-medium text-slate-800">Use trending hashtags</p>
                      <p className="text-xs text-slate-600">#studywithme #examprep #studygrind</p>
                    </div>
                  </div>
                  <div className="flex items-start">
                    <div className="w-2 h-2 bg-pink-500 rounded-full mt-2 mr-3 flex-shrink-0"></div>
                    <div>
                      <p className="font-medium text-slate-800">Quality over quantity</p>
                      <p className="text-xs text-slate-600">High-quality posts earn more</p>
                    </div>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Platform Specific Guide */}
          <div className="grid md:grid-cols-2 gap-4">
            <Card className="bg-white/60 backdrop-blur-sm border border-white/20">
              <CardHeader className="pb-3">
                <CardTitle className="flex items-center text-slate-800 text-sm">
                  <Smartphone size={16} className="mr-2" />
                  Best for Short Content
                </CardTitle>
              </CardHeader>
              <CardContent className="pt-0">
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center">
                      <SiTiktok size={16} className="mr-2" />
                      <span className="text-sm font-medium">TikTok</span>
                    </div>
                    <Badge variant="outline" className="text-xs">
                      £15-£25
                    </Badge>
                  </div>
                  <div className="flex items-center justify-between">
                    <div className="flex items-center">
                      <SiInstagram size={16} className="mr-2" />
                      <span className="text-sm font-medium">Instagram</span>
                    </div>
                    <Badge variant="outline" className="text-xs">
                      £15-£25
                    </Badge>
                  </div>
                  <div className="flex items-center justify-between">
                    <div className="flex items-center">
                      <SiX size={16} className="mr-2" />
                      <span className="text-sm font-medium">Twitter</span>
                    </div>
                    <Badge variant="outline" className="text-xs">
                      £10-£15
                    </Badge>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card className="bg-white/60 backdrop-blur-sm border border-white/20">
              <CardHeader className="pb-3">
                <CardTitle className="flex items-center text-slate-800 text-sm">
                  <Video size={16} className="mr-2" />
                  Best for Long Content
                </CardTitle>
              </CardHeader>
              <CardContent className="pt-0">
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center">
                      <SiYoutube size={16} className="mr-2" />
                      <span className="text-sm font-medium">YouTube</span>
                    </div>
                    <Badge variant="outline" className="text-xs">
                      £25-£50
                    </Badge>
                  </div>
                  <p className="text-xs text-slate-600 mt-2">
                    Educational content and study vlogs earn the most!
                  </p>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Recent Activity Summary */}
          {(((referrals as any[]) || []).length > 0 ||
            ((contentSubmissions as any[]) || []).length > 0) && (
            <Card className="bg-white/60 backdrop-blur-sm border border-white/20">
              <CardHeader className="pb-3">
                <CardTitle className="flex items-center text-slate-800">
                  <TrendingUp size={20} className="mr-2 text-green-500" />
                  Your Recent Activity
                </CardTitle>
              </CardHeader>
              <CardContent className="pt-0">
                <div className="space-y-3">
                  {((referrals as any[]) || []).slice(0, 2).map((referral: any) => (
                    <div key={referral.id} className="flex items-center justify-between">
                      <div className="flex items-center">
                        <Users size={16} className="mr-2 text-blue-500" />
                        <span className="text-sm">Referred {referral.referredEmail}</span>
                      </div>
                      <Badge
                        variant={referral.firstSubscriptionCompleted ? "default" : "outline"}
                        className="text-xs"
                      >
                        {referral.firstSubscriptionCompleted ? "£25 Earned" : "Pending"}
                      </Badge>
                    </div>
                  ))}
                  {((contentSubmissions as any[]) || []).slice(0, 2).map((content: any) => (
                    <div key={content.id} className="flex items-center justify-between">
                      <div className="flex items-center">
                        <Camera size={16} className="mr-2 text-purple-500" />
                        <span className="text-sm">{content.platform} post</span>
                      </div>
                      <Badge
                        variant={
                          content.status === "APPROVED"
                            ? "default"
                            : content.status === "REJECTED"
                            ? "destructive"
                            : "outline"
                        }
                        className="text-xs"
                      >
                        {content.status === "APPROVED"
                          ? `£${content.rewardAmount} Earned`
                          : content.status}
                      </Badge>
                    </div>
                  ))}
                </div>
                <div className="flex justify-center mt-4">
                  <Link href="/dashboard">
                    <Button variant="outline" size="sm">
                      View Full Dashboard <ArrowRight size={14} className="ml-2" />
                    </Button>
                  </Link>
                </div>
              </CardContent>
            </Card>
          )}
        </div>
      </div>
    </div>
  );
}
