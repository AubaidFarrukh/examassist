/** @format */

import { useAuth } from "@/hooks/useAuth";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Users, Copy, Share } from "lucide-react";
import { useState } from "react";
import { useToast } from "@/hooks/use-toast";

export default function ReferralCard() {
  const { user } = useAuth();
  const { toast } = useToast();
  const [inviteEmail, setInviteEmail] = useState("");

  const copyReferralCode = async () => {
    if (user?.referralCode) {
      await navigator.clipboard.writeText(user.referralCode);
      toast({
        title: "Copied!",
        description: "Referral code copied to clipboard",
      });
    }
  };

  const sendInvite = () => {
    if (!inviteEmail) {
      toast({
        title: "Error",
        description: "Please enter an email address",
        variant: "destructive",
      });
      return;
    }

    const subject = "Join ExamAssist AI and boost your exam prep!";
    const body = `Hi there!\n\nI've been using ExamAssist AI to improve my exam preparation and thought you might find it helpful too!\n\nUse my referral code: ${user?.referralCode}\n\nSign up here: ${window.location.origin}\n\nBest regards!`;

    window.location.href = `mailto:${inviteEmail}?subject=${encodeURIComponent(
      subject
    )}&body=${encodeURIComponent(body)}`;
    setInviteEmail("");

    toast({
      title: "Email opened!",
      description: "Your email client should now be open with the invitation",
    });
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center space-x-2">
          <Users className="text-primary" size={20} />
          <span>Refer Friends & Family</span>
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="bg-slate-50 rounded-lg p-4">
          <Label className="block text-sm font-medium text-slate-700 mb-2">
            Your Referral Code
          </Label>
          <div className="flex items-center space-x-2">
            <Input value={user?.referralCode || ""} readOnly className="flex-1 font-mono" />
            <Button onClick={copyReferralCode} variant="outline" size="icon">
              <Copy size={16} />
            </Button>
          </div>
        </div>

        <div>
          <Label className="block text-sm font-medium text-slate-700 mb-2">Refer Someone</Label>
          <div className="flex space-x-2">
            <Input
              type="email"
              placeholder="friend@example.com"
              value={inviteEmail}
              onChange={(e) => setInviteEmail(e.target.value)}
              className="flex-1"
            />
            <Button onClick={sendInvite} className="bg-green-600 hover:bg-green-700">
              <Share size={16} className="mr-2" />
              Send Invite
            </Button>
          </div>
        </div>

        <div className="text-sm text-slate-600 bg-blue-50 p-3 rounded-lg">
          <p>
            <strong>Earn £5</strong> for each friend who signs up and subscribes!
          </p>
        </div>
      </CardContent>
    </Card>
  );
}
