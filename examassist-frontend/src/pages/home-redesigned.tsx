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
  Mail,
  GraduationCap,
  DollarSign,
  Settings,
} from "lucide-react";
import { Link } from "wouter";
import { SiTiktok, SiX, SiInstagram, SiYoutube } from "react-icons/si";

const platformData = [
  {
    name: "TikTok",
    icon: SiTiktok,
    color: "from-pink-500 to-red-500",
    textColor: "text-pink-600",
    baseReward: "£5",
    maxReward: "£15",
    description: "Dance, study tips, day-in-life",
    route: "/content?platform=TikTok",
  },
  {
    name: "Instagram",
    icon: SiInstagram,
    color: "from-purple-500 to-pink-500",
    textColor: "text-purple-600",
    baseReward: "£5",
    maxReward: "£15",
    description: "Stories, reels, study aesthetics",
    route: "/content?platform=Instagram",
  },
  {
    name: "YouTube",
    icon: SiYoutube,
    color: "from-red-500 to-orange-500",
    textColor: "text-red-600",
    baseReward: "£15",
    maxReward: "£40",
    description: "Study vlogs, tutorials, reviews",
    route: "/content?platform=YouTube",
  },
  {
    name: "Twitter",
    icon: SiX,
    color: "from-slate-700 to-slate-900",
    textColor: "text-slate-700",
    baseReward: "£0",
    maxReward: "£5",
    description: "Study tweets, tips, threads",
    route: "/content?platform=Twitter",
  },
  {
    name: "Referrals",
    icon: Mail,
    color: "from-blue-500 to-indigo-600",
    textColor: "text-blue-600",
    baseReward: "£5",
    maxReward: "£5",
    description: "Invite friends via email/social",
    route: "/referrals",
  },
];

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
      {/* Hero Section */}
      <div className="px-4 pt-8 pb-6">
        <div className="max-w-6xl mx-auto text-center">
          <div className="flex items-center justify-center mb-6">
            <div className="w-16 h-16 bg-gradient-to-r from-purple-500 to-blue-500 rounded-2xl flex items-center justify-center mr-4">
              <GraduationCap className="text-white" size={32} />
            </div>
            <div className="text-left">
              <h1 className="text-4xl md:text-5xl font-bold bg-gradient-to-r from-purple-600 to-blue-600 bg-clip-text text-transparent">
                Earn whilst you Learn
              </h1>
              <p className="text-slate-600 text-lg">Turn your study journey into real money</p>
            </div>
          </div>

          <div className="max-w-3xl mx-auto mb-8">
            <p className="text-slate-700 text-xl mb-4">
              Hey {user?.firstName || "Student"}! 👋 Ready to get paid for sharing your study
              journey?
            </p>
            <p className="text-slate-600 text-lg">
              Post about ExamAssist on social media, refer friends, and earn real cash. It's that
              simple - study smarter, earn money.
            </p>

            {/* Admin Quick Access Alert */}
            <div className="mt-6 p-4 bg-orange-50 border border-orange-200 rounded-lg">
              <div className="flex items-center justify-between">
                <div className="flex items-center">
                  <Settings className="text-orange-600 mr-2" size={20} />
                  <div>
                    <p className="text-orange-800 font-medium">Admin Access Available</p>
                    <p className="text-orange-600 text-sm">
                      Manage content, payments, and AI settings
                    </p>
                  </div>
                </div>
                <Link href="/admin">
                  <Button size="sm" className="bg-orange-600 hover:bg-orange-700 text-white">
                    Admin Panel
                  </Button>
                </Link>
              </div>
            </div>
          </div>

          {/* Current Earnings Display */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
            <div className="bg-white/80 backdrop-blur-sm rounded-xl p-4 border border-white/40 shadow-sm">
              <div className="text-3xl font-bold text-green-600">£{totalEarnings.toFixed(2)}</div>
              <div className="text-sm text-slate-600">Total Earned</div>
            </div>
            <div className="bg-white/80 backdrop-blur-sm rounded-xl p-4 border border-white/40 shadow-sm">
              <div className="text-3xl font-bold text-blue-600">{successfulReferrals}</div>
              <div className="text-sm text-slate-600">Referrals</div>
            </div>
            <div className="bg-white/80 backdrop-blur-sm rounded-xl p-4 border border-white/40 shadow-sm">
              <div className="text-3xl font-bold text-purple-600">{approvedContent}</div>
              <div className="text-sm text-slate-600">Content Posts</div>
            </div>
            <div className="bg-white/80 backdrop-blur-sm rounded-xl p-4 border border-white/40 shadow-sm">
              <div className="text-3xl font-bold text-amber-600">#{currentUserRank || "∞"}</div>
              <div className="text-sm text-slate-600">Leaderboard</div>
            </div>
          </div>
        </div>
      </div>

      {/* Earning Methods Section */}
      <div className="px-4 pb-8">
        <div className="max-w-6xl mx-auto">
          <div className="text-center mb-8">
            <h2 className="text-3xl font-bold text-slate-800 mb-3">
              Choose Your Money-Making Method
            </h2>
            <p className="text-slate-600 text-lg">
              Multiple ways to earn - pick what works for you
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {platformData.map((platform) => {
              const Icon = platform.icon;
              return (
                <Card
                  key={platform.name}
                  className="group hover:shadow-xl transition-all duration-300 hover:-translate-y-1 border-0 shadow-lg overflow-hidden"
                >
                  <div className={`h-2 bg-gradient-to-r ${platform.color}`}></div>
                  <CardContent className="p-6">
                    <div className="flex items-center justify-between mb-4">
                      <div className="flex items-center">
                        <div
                          className={`w-12 h-12 bg-gradient-to-r ${platform.color} rounded-xl flex items-center justify-center mr-3`}
                        >
                          <Icon size={24} className="text-white" />
                        </div>
                        <div>
                          <h3 className="text-xl font-bold text-slate-800">{platform.name}</h3>
                          <p className="text-sm text-slate-500">{platform.description}</p>
                        </div>
                      </div>
                    </div>

                    <div className="space-y-3 mb-6">
                      <div className="flex items-center justify-between">
                        <span className="text-slate-600">Base Reward:</span>
                        <span className={`font-bold text-lg ${platform.textColor}`}>
                          {platform.baseReward}
                        </span>
                      </div>
                      <div className="flex items-center justify-between">
                        <span className="text-slate-600">Max Reward:</span>
                        <span className={`font-bold text-lg ${platform.textColor}`}>
                          {platform.maxReward}
                        </span>
                      </div>
                      {platform.name === "Referrals" && (
                        <div className="text-sm text-slate-500 bg-blue-50 p-3 rounded-lg">
                          <strong>Per successful referral</strong>
                          <br />
                          Send invites via email, WhatsApp, or social media
                        </div>
                      )}
                      {platform.name !== "Referrals" && (
                        <div className="text-sm text-slate-500 bg-slate-50 p-3 rounded-lg">
                          <strong>Payment increases with post age</strong>
                          <br />
                          Older posts = higher rewards (up to max)
                        </div>
                      )}
                    </div>

                    <Link href={platform.route}>
                      <Button
                        className={`w-full bg-gradient-to-r ${platform.color} hover:opacity-90 text-white font-semibold group-hover:scale-105 transition-transform`}
                      >
                        {platform.name === "Referrals" ? "Start Inviting" : "Create Content"}
                        <ArrowRight size={16} className="ml-2" />
                      </Button>
                    </Link>
                  </CardContent>
                </Card>
              );
            })}
          </div>

          {/* How It Works Section */}
          <div className="mt-12 bg-white/60 backdrop-blur-sm rounded-2xl p-8 border border-white/40">
            <h3 className="text-2xl font-bold text-center text-slate-800 mb-8">How It Works</h3>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
              <div className="text-center">
                <div className="w-16 h-16 bg-gradient-to-r from-purple-500 to-blue-500 rounded-full flex items-center justify-center mx-auto mb-4">
                  <Camera className="text-white" size={24} />
                </div>
                <h4 className="text-lg font-bold text-slate-800 mb-2">1. Create & Share</h4>
                <p className="text-slate-600">
                  Post about your ExamAssist experience on social media or invite friends via email
                </p>
              </div>
              <div className="text-center">
                <div className="w-16 h-16 bg-gradient-to-r from-blue-500 to-green-500 rounded-full flex items-center justify-center mx-auto mb-4">
                  <Zap className="text-white" size={24} />
                </div>
                <h4 className="text-lg font-bold text-slate-800 mb-2">2. AI Reviews</h4>
                <p className="text-slate-600">
                  Our AI instantly checks your content quality and approves high-scoring posts
                  automatically
                </p>
              </div>
              <div className="text-center">
                <div className="w-16 h-16 bg-gradient-to-r from-green-500 to-yellow-500 rounded-full flex items-center justify-center mx-auto mb-4">
                  <DollarSign className="text-white" size={24} />
                </div>
                <h4 className="text-lg font-bold text-slate-800 mb-2">3. Get Paid</h4>
                <p className="text-slate-600">
                  Earn money instantly when content is approved or friends subscribe
                </p>
              </div>
            </div>
          </div>

          {/* Quick Actions */}
          <div className="mt-8 flex flex-col sm:flex-row gap-4 justify-center">
            <Link href="/content">
              <Button
                size="lg"
                className="bg-gradient-to-r from-purple-600 to-blue-600 hover:from-purple-700 hover:to-blue-700 text-white font-semibold"
              >
                <Camera size={20} className="mr-2" />
                Submit Content Now
              </Button>
            </Link>
            <Link href="/referrals">
              <Button
                size="lg"
                variant="outline"
                className="border-2 border-blue-600 text-blue-600 hover:bg-blue-50 font-semibold"
              >
                <Users size={20} className="mr-2" />
                Invite Friends
              </Button>
            </Link>
            <Link href="/leaderboard">
              <Button
                size="lg"
                variant="outline"
                className="border-2 border-purple-600 text-purple-600 hover:bg-purple-50 font-semibold"
              >
                <Crown size={20} className="mr-2" />
                View Leaderboard
              </Button>
            </Link>
            {/* Admin Quick Access */}
            <Link href="/admin">
              <Button
                size="lg"
                variant="outline"
                className="border-2 border-orange-600 text-orange-600 hover:bg-orange-50 font-semibold"
              >
                <Settings size={20} className="mr-2" />
                Admin Panel
              </Button>
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
