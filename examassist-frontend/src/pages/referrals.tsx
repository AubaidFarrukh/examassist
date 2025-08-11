import { useAuth } from "@/hooks/useAuth";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Users, Copy, Share2, ArrowLeft, Send, Crown, Zap } from "lucide-react";
import { useState } from "react";
import { useToast } from "@/hooks/use-toast";
import { format } from "date-fns";
import { apiRequest } from "@/lib/queryClient";
import { Link } from "wouter";

export default function Referrals() {
  const { user } = useAuth();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [inviteEmail, setInviteEmail] = useState("");

  const { data: referrals = [], isLoading } = useQuery({
    queryKey: ['/api/referrals/user', (user as any)?.id],
    enabled: !!(user as any)?.id,
  });

  // Type the referrals array properly
  const typedReferrals = referrals as any[];

  const sendInviteMutation = useMutation({
    mutationFn: async (email: string) => {
      return await apiRequest("POST", "/api/referrals/send-invite", { email });
    },
    onSuccess: () => {
      // Invalidate and refetch all referral queries to update both referrals page and dashboard
      queryClient.invalidateQueries({ 
        predicate: (query) => {
          return query.queryKey[0] === '/api/referrals/user';
        }
      });
      
      // Also refetch the current query to ensure immediate update
      queryClient.refetchQueries({ 
        queryKey: ['/api/referrals/user', (user as any)?.id] 
      });
      
      setInviteEmail("");
      toast({
        title: "Invitation Sent!",
        description: "Referral invitation tracked successfully",
      });
    },
    onError: (error: any) => {
      console.error("Failed to send invitation:", error);
      toast({
        title: "Failed to Send",
        description: error.message || "Unable to send invitation. Please try again later.",
        variant: "destructive",
      });
    },
  });

  const copyReferralCode = async () => {
    if (user && (user as any).referralCode) {
      await navigator.clipboard.writeText((user as any).referralCode);
      toast({
        title: "Copied!",
        description: "Referral code copied to clipboard",
      });
    } else {
      toast({
        title: "Error",
        description: "No referral code found",
        variant: "destructive",
      });
    }
  };

  const sendInvite = async () => {
    if (!inviteEmail) {
      toast({
        title: "Error",
        description: "Please enter an email address",
        variant: "destructive",
      });
      return;
    }

    // Check if user has referral code
    if (!user || !(user as any).referralCode) {
      toast({
        title: "Error",
        description: "No referral code found. Please refresh and try again.",
        variant: "destructive",
      });
      return;
    }

    // Email validation
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(inviteEmail)) {
      toast({
        title: "Invalid Email",
        description: "Please enter a valid email address",
        variant: "destructive",
      });
      return;
    }

    // Use mutation to track referral and send invite
    sendInviteMutation.mutate(inviteEmail);
    
    // Log for development purposes
    console.log("Email invitation sent:", {
      to: inviteEmail,
      referralCode: (user as any).referralCode,
      subject: "Join ExamAssist AI and boost your exam prep!",
      timestamp: new Date().toISOString(),
    });
  };

  const getStatusBadge = (referral: any) => {
    if (referral.firstSubscriptionCompleted) {
      return <Badge className="bg-green-100 text-green-800">Completed</Badge>;
    }
    if (referral.signupCompleted) {
      return <Badge className="bg-blue-100 text-blue-800">Signed Up</Badge>;
    }
    
    // Check if it's been 5+ days and allow resend
    const referralDate = new Date(referral.referralDate);
    const daysSince = Math.floor((new Date().getTime() - referralDate.getTime()) / (1000 * 60 * 60 * 24));
    
    if (daysSince >= 5) {
      return <Badge className="bg-yellow-100 text-yellow-800">Resend Available</Badge>;
    }
    
    return <Badge variant="outline">Pending</Badge>;
  };

  const canResend = (referral: any) => {
    if (referral.signupCompleted || referral.firstSubscriptionCompleted) return false;
    
    const referralDate = new Date(referral.referralDate);
    const daysSince = Math.floor((new Date().getTime() - referralDate.getTime()) / (1000 * 60 * 60 * 24));
    
    return daysSince >= 5;
  };

  const successfulReferrals = typedReferrals.filter((r: any) => r.firstSubscriptionCompleted).length;

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 via-purple-50 to-pink-50 flex items-center justify-center">
        <div className="animate-spin rounded-full h-16 w-16 border-b-2 border-purple-600"></div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-purple-50 to-pink-50">
      {/* Header */}
      <div className="sticky top-0 z-10 bg-white/80 backdrop-blur-sm border-b border-white/20">
        <div className="flex items-center justify-between p-4">
          <Link href="/">
            <Button variant="ghost" size="sm">
              <ArrowLeft size={16} className="mr-2" />
              Back
            </Button>
          </Link>
          <h1 className="text-xl font-bold bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent">
            Invite Friends
          </h1>
          <div className="w-16"></div>
        </div>
      </div>

      <div className="p-4 space-y-4 max-w-md mx-auto">
        {/* Stats Hero */}
        <Card className="bg-gradient-to-r from-blue-500 to-purple-600 text-white border-0 shadow-lg">
          <CardContent className="p-6 text-center">
            <div className="w-16 h-16 bg-white/20 rounded-full flex items-center justify-center mx-auto mb-4">
              <Crown size={32} className="text-white" />
            </div>
            <h2 className="text-2xl font-bold mb-2">£{(successfulReferrals * 25).toFixed(2)}</h2>
            <p className="text-blue-100 mb-4">Total earned from referrals</p>
            <div className="grid grid-cols-2 gap-4 text-center">
              <div className="bg-white/10 rounded-lg p-3">
                <div className="text-xl font-bold">{successfulReferrals}</div>
                <div className="text-xs text-blue-100">Successful</div>
              </div>
              <div className="bg-white/10 rounded-lg p-3">
                <div className="text-xl font-bold">{typedReferrals.length}</div>
                <div className="text-xs text-blue-100">Total Sent</div>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Referral Code */}
        <Card className="bg-white/60 backdrop-blur-sm border border-white/20">
          <CardContent className="p-4">
            <div className="flex items-center mb-3">
              <Zap size={20} className="mr-2 text-purple-600" />
              <h3 className="font-semibold text-slate-800">Your Code</h3>
            </div>
            <div className="flex space-x-2">
              <Input
                value={user ? (user as any).referralCode : ''}
                readOnly
                className="font-mono text-lg bg-white/70 text-center text-purple-700 font-bold"
              />
              <Button 
                onClick={copyReferralCode}
                variant="outline"
                size="sm"
                className="px-3"
              >
                <Copy size={16} />
              </Button>
            </div>
          </CardContent>
        </Card>

        {/* Send Invitation */}
        <Card className="bg-white/60 backdrop-blur-sm border border-white/20">
          <CardContent className="p-4">
            <div className="flex items-center mb-3">
              <Send size={20} className="mr-2 text-green-600" />
              <h3 className="font-semibold text-slate-800">Send Invite</h3>
            </div>
            <div className="space-y-3">
              <Input
                type="email"
                placeholder="friend@example.com"
                value={inviteEmail}
                onChange={(e) => setInviteEmail(e.target.value)}
                className="bg-white/70"
              />
              <Button 
                onClick={sendInvite} 
                disabled={sendInviteMutation.isPending}
                className="w-full bg-gradient-to-r from-green-500 to-blue-500 hover:from-green-600 hover:to-blue-600"
              >
                <Share2 size={16} className="mr-2" />
                {sendInviteMutation.isPending ? "Sending..." : "Send Invitation"}
              </Button>
            </div>
            <div className="text-xs text-slate-600 bg-green-50 p-3 rounded-lg mt-3 text-center">
              <strong>£25</strong> for each friend who subscribes! 🎉
            </div>
          </CardContent>
        </Card>

        {/* Recent Referrals */}
        {typedReferrals.length > 0 && (
          <Card className="bg-white/60 backdrop-blur-sm border border-white/20">
            <CardHeader className="pb-3">
              <CardTitle className="flex items-center text-slate-800">
                <Users size={20} className="mr-2 text-blue-500" />
                Recent Invites
              </CardTitle>
            </CardHeader>
            <CardContent className="pt-0">
              <div className="space-y-3">
                {typedReferrals.slice(0, 5).map((referral: any) => (
                  <div key={referral.id} className="flex items-center justify-between">
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-slate-800 truncate">
                        {referral.referredEmail}
                      </p>
                      <p className="text-xs text-slate-500">
                        {format(new Date(referral.referralDate), 'MMM d')}
                      </p>
                    </div>
                    <div className="flex items-center space-x-2">
                      {getStatusBadge(referral)}
                      {canResend(referral) && (
                        <Button
                          size="sm"
                          variant="outline"
                          className="text-xs px-2 py-1"
                          onClick={() => {
                            setInviteEmail(referral.referredEmail);
                            sendInvite();
                          }}
                        >
                          Resend
                        </Button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
              {typedReferrals.length > 5 && (
                <div className="text-center mt-4">
                  <Link href="/dashboard">
                    <Button variant="outline" size="sm" className="text-xs">
                      View All History
                    </Button>
                  </Link>
                </div>
              )}
            </CardContent>
          </Card>
        )}

        {/* No referrals state */}
        {typedReferrals.length === 0 && (
          <Card className="bg-white/60 backdrop-blur-sm border border-white/20">
            <CardContent className="p-6 text-center">
              <div className="w-16 h-16 bg-blue-100 rounded-full flex items-center justify-center mx-auto mb-4">
                <Users size={32} className="text-blue-500" />
              </div>
              <h3 className="font-semibold text-slate-800 mb-2">Start Inviting!</h3>
              <p className="text-sm text-slate-600">
                Share your code with friends and earn £5 for each subscription!
              </p>
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  );
}