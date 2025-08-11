/** @format */

import { useState } from "react";
import { useAuth } from "@/hooks/useAuth";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import TopBar from "@/components/topbar";
import {
  Mail,
  Copy,
  Users,
  CheckCircle,
  Clock,
  Share2,
  ArrowLeft,
  Send,
  DollarSign,
} from "lucide-react";
import { Link } from "wouter";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";
import { format } from "date-fns";
import { SiWhatsapp, SiInstagram, SiTiktok, SiFacebook } from "react-icons/si";

export default function Referrals() {
  const { user } = useAuth();
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const [email, setEmail] = useState("");

  const { data: referrals = [], isLoading: referralsLoading } = useQuery({
    queryKey: ["/api/referrals/user", user?.id],
    enabled: !!user?.id,
  });

  const sendInviteMutation = useMutation({
    mutationFn: async (data: { email: string }) => {
      return apiRequest("POST", "/api/referrals/send-invite", data);
    },
    onSuccess: () => {
      toast({
        title: "Invitation Sent!",
        description: "Your referral invitation has been sent successfully.",
      });
      setEmail("");
      queryClient.invalidateQueries({ queryKey: ["/api/referrals/user", user?.id] });
    },
    onError: (error) => {
      toast({
        title: "Error",
        description: error.message || "Failed to send invitation",
        variant: "destructive",
      });
    },
  });

  const handleSendInvite = (e: React.FormEvent) => {
    e.preventDefault();
    if (!email) {
      toast({
        title: "Error",
        description: "Please enter an email address",
        variant: "destructive",
      });
      return;
    }
    sendInviteMutation.mutate({ email });
  };

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text);
    toast({
      title: "Copied!",
      description: "Referral link copied to clipboard",
    });
  };

  const shareViaWhatsApp = () => {
    const referralUrl = `https://${window.location.hostname}?ref=${user?.referralCode}`;
    const message = `Hey! I'm earning money with ExamAssist AI while studying. Join me and get paid £5 for every friend you refer! Sign up here: ${referralUrl}`;
    window.open(`https://wa.me/?text=${encodeURIComponent(message)}`, "_blank");
  };

  const shareViaInstagram = () => {
    const message = `Making money while studying with @examassist.ai 💰📚 Join me and earn £25 per referral! Link in bio ✨`;
    toast({
      title: "Instagram Share",
      description: "Copy this message and share on your Instagram story!",
    });
    copyToClipboard(message);
  };

  const shareViaTikTok = () => {
    const message = `POV: You're getting paid to study 💰📚 #ExamAssistAI #StudyAndEarn #PaidToStudy Use my code: ${user?.referralCode}`;
    toast({
      title: "TikTok Share",
      description: "Copy this caption for your TikTok video!",
    });
    copyToClipboard(message);
  };

  const shareViaFacebook = () => {
    const referralUrl = `https://${window.location.hostname}?ref=${user?.referralCode}`;
    const message = `I'm earning real money while studying with ExamAssist AI! 📚💰 Join me and earn £5 for every friend you refer. It's completely free to start!`;
    window.open(
      `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(
        referralUrl
      )}&quote=${encodeURIComponent(message)}`,
      "_blank"
    );
  };

  const referralUrl = `https://${window.location.hostname}?ref=${user?.referralCode}`;
  const successfulReferrals = ((referrals as any[]) || []).filter(
    (r: any) => r.firstSubscriptionCompleted
  ).length;
  const pendingReferrals = ((referrals as any[]) || []).filter(
    (r: any) => !r.firstSubscriptionCompleted
  ).length;
  const totalEarnings = successfulReferrals * 5;

  return (
    <>
      <TopBar title="Earn £5 per Friend" />
      <div className="p-4 max-w-4xl mx-auto space-y-6">
        <Link href="/">
          <Button variant="ghost" className="mb-4">
            <ArrowLeft size={16} className="mr-2" />
            Back to Home
          </Button>
        </Link>

        <Card className="border-0 shadow-lg bg-gradient-to-r from-green-500 to-blue-600 text-white">
          <CardContent className="p-6">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <div className="text-center">
                <div className="text-3xl font-bold">£{totalEarnings}</div>
                <div className="text-green-100">Total Earned</div>
              </div>
              <div className="text-center">
                <div className="text-3xl font-bold">{successfulReferrals}</div>
                <div className="text-green-100">Successful Referrals</div>
              </div>
              <div className="text-center">
                <div className="text-3xl font-bold">{pendingReferrals}</div>
                <div className="text-green-100">Pending Referrals</div>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center">
              <Users size={20} className="mr-2" />
              Invite Friends & Earn £5 Each
            </CardTitle>
            <p className="text-slate-600">
              Choose your preferred method to invite friends and start earning
            </p>
          </CardHeader>
          <CardContent className="space-y-6">
            <div>
              <h3 className="text-lg font-semibold mb-4 flex items-center">
                <Mail size={18} className="mr-2 text-blue-600" />
                Email Invitation
              </h3>
              <form onSubmit={handleSendInvite} className="flex gap-2">
                <Input
                  type="email"
                  placeholder="friend@example.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="flex-1"
                />
                <Button
                  type="submit"
                  disabled={sendInviteMutation.isPending}
                  className="bg-blue-600 hover:bg-blue-700"
                >
                  <Send size={16} className="mr-2" />
                  {sendInviteMutation.isPending ? "Sending..." : "Send Invite"}
                </Button>
              </form>
              <p className="text-sm text-slate-500 mt-2">
                Send a personalized invitation email with your referral link
              </p>
            </div>

            <Separator />

            <div>
              <h3 className="text-lg font-semibold mb-4 flex items-center">
                <Share2 size={18} className="mr-2 text-purple-600" />
                Social Media Sharing
              </h3>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                <Button
                  onClick={shareViaWhatsApp}
                  className="bg-green-500 hover:bg-green-600 text-white flex items-center justify-center p-4 h-auto flex-col space-y-2"
                >
                  <SiWhatsapp size={24} />
                  <span className="text-sm">WhatsApp</span>
                </Button>
                <Button
                  onClick={shareViaInstagram}
                  className="bg-gradient-to-r from-purple-500 to-pink-500 hover:opacity-90 text-white flex items-center justify-center p-4 h-auto flex-col space-y-2"
                >
                  <SiInstagram size={24} />
                  <span className="text-sm">Instagram</span>
                </Button>
                <Button
                  onClick={shareViaTikTok}
                  className="bg-black hover:bg-gray-800 text-white flex items-center justify-center p-4 h-auto flex-col space-y-2"
                >
                  <SiTiktok size={24} />
                  <span className="text-sm">TikTok</span>
                </Button>
                <Button
                  onClick={shareViaFacebook}
                  className="bg-blue-600 hover:bg-blue-700 text-white flex items-center justify-center p-4 h-auto flex-col space-y-2"
                >
                  <SiFacebook size={24} />
                  <span className="text-sm">Facebook</span>
                </Button>
              </div>
              <p className="text-sm text-slate-500 mt-3">
                Share pre-written content optimized for each platform
              </p>
            </div>

            <Separator />

            <div>
              <h3 className="text-lg font-semibold mb-4 flex items-center">
                <Copy size={18} className="mr-2 text-orange-600" />
                Share Your Link
              </h3>
              <div className="space-y-3">
                <div>
                  <Label className="text-sm font-medium">Your Referral Code</Label>
                  <div className="flex gap-2 mt-1">
                    <Input value={user?.referralCode || ""} readOnly className="flex-1 font-mono" />
                    <Button
                      onClick={() => copyToClipboard(user?.referralCode || "")}
                      variant="outline"
                      size="sm"
                    >
                      <Copy size={16} />
                    </Button>
                  </div>
                </div>
                <div>
                  <Label className="text-sm font-medium">Your Referral Link</Label>
                  <div className="flex gap-2 mt-1">
                    <Input value={referralUrl} readOnly className="flex-1 font-mono text-xs" />
                    <Button
                      onClick={() => copyToClipboard(referralUrl)}
                      variant="outline"
                      size="sm"
                    >
                      <Copy size={16} />
                    </Button>
                  </div>
                </div>
              </div>
              <p className="text-sm text-slate-500 mt-3">
                Copy and share your link anywhere - Discord, group chats, forums
              </p>
            </div>
          </CardContent>
        </Card>

        {/* How It Works */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center">
              <DollarSign size={20} className="mr-2" />
              How Referral Rewards Work
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              <div className="flex items-start space-x-3">
                <div className="w-8 h-8 bg-blue-100 rounded-full flex items-center justify-center flex-shrink-0 mt-1">
                  <span className="text-blue-600 font-bold text-sm">1</span>
                </div>
                <div>
                  <h4 className="font-medium">Share Your Link</h4>
                  <p className="text-slate-600 text-sm">
                    Send your referral link via email, social media, or anywhere
                  </p>
                </div>
              </div>
              <div className="flex items-start space-x-3">
                <div className="w-8 h-8 bg-blue-100 rounded-full flex items-center justify-center flex-shrink-0 mt-1">
                  <span className="text-blue-600 font-bold text-sm">2</span>
                </div>
                <div>
                  <h4 className="font-medium">Friend Signs Up</h4>
                  <p className="text-slate-600 text-sm">
                    Your friend creates an account using your referral link
                  </p>
                </div>
              </div>
              <div className="flex items-start space-x-3">
                <div className="w-8 h-8 bg-green-100 rounded-full flex items-center justify-center flex-shrink-0 mt-1">
                  <span className="text-green-600 font-bold text-sm">3</span>
                </div>
                <div>
                  <h4 className="font-medium">Earn £5</h4>
                  <p className="text-slate-600 text-sm">
                    Get £5 instantly when your friend subscribes to ExamAssist
                  </p>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Referral History */}
        <Card>
          <CardHeader>
            <CardTitle>Your Referrals</CardTitle>
          </CardHeader>
          <CardContent>
            {referralsLoading ? (
              <div className="space-y-3">
                {[1, 2, 3].map((i) => (
                  <div key={i} className="animate-pulse flex items-center space-x-3 p-3">
                    <div className="w-10 h-10 bg-slate-200 rounded-full"></div>
                    <div className="flex-1 space-y-2">
                      <div className="h-4 bg-slate-200 rounded w-1/3"></div>
                      <div className="h-3 bg-slate-200 rounded w-1/2"></div>
                    </div>
                  </div>
                ))}
              </div>
            ) : ((referrals as any[]) || []).length === 0 ? (
              <div className="text-center py-8 text-slate-500">
                <Users size={48} className="mx-auto mb-3 text-slate-300" />
                <p>No referrals yet. Start inviting friends to earn money!</p>
              </div>
            ) : (
              <div className="space-y-3">
                {((referrals as any[]) || []).map((referral: any) => (
                  <div
                    key={referral.id}
                    className="flex items-center justify-between p-4 border border-slate-200 rounded-lg"
                  >
                    <div className="flex items-center space-x-3">
                      <div className="w-10 h-10 bg-slate-100 rounded-full flex items-center justify-center">
                        <Mail size={16} className="text-slate-600" />
                      </div>
                      <div>
                        <p className="font-medium">{referral.referredEmail}</p>
                        <p className="text-sm text-slate-500">
                          Invited {format(new Date(referral.referralDate), "MMM d, yyyy")}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center space-x-3">
                      {referral.firstSubscriptionCompleted ? (
                        <>
                          <Badge className="bg-green-100 text-green-800">
                            <CheckCircle size={12} className="mr-1" />
                            Completed
                          </Badge>
                          <span className="font-bold text-green-600">£5</span>
                        </>
                      ) : referral.signupCompleted ? (
                        <Badge variant="outline" className="border-orange-300 text-orange-600">
                          <Clock size={12} className="mr-1" />
                          Signed Up
                        </Badge>
                      ) : (
                        <Badge variant="outline" className="border-slate-300 text-slate-600">
                          <Clock size={12} className="mr-1" />
                          Pending
                        </Badge>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </>
  );
}
