/** @format */

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { GraduationCap, Users, Camera, Trophy, PoundSterling } from "lucide-react";

export default function Landing() {
  const handleLogin = () => {
    const backendUrl = import.meta.env.VITE_API_URL;
    window.location.href = `${backendUrl}/api/auth/login`;
  };
  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-slate-100">
      <div className="container mx-auto px-4 py-16">
        {/* Header */}
        <div className="text-center mb-16">
          <div className="flex items-center justify-center space-x-3 mb-6">
            <div className="w-16 h-16 bg-primary rounded-xl flex items-center justify-center">
              <GraduationCap className="text-white text-2xl" size={32} />
            </div>
            <div>
              <h1 className="text-4xl font-bold text-slate-900">ExamAssist AI</h1>
              <p className="text-xl text-slate-600">Referral System</p>
            </div>
          </div>
          <p className="text-lg text-slate-600 max-w-2xl mx-auto">
            Earn money by referring friends and creating engaging content about your study journey.
            Join our community and start earning today!
          </p>
        </div>

        {/* Features */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8 mb-16">
          <Card className="text-center">
            <CardHeader>
              <Users className="mx-auto text-primary mb-4" size={48} />
              <CardTitle>Refer Friends & Family</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-slate-600 mb-4">
                Earn £25 for each friend who signs up and subscribes to ExamAssist AI.
              </p>
              <div className="bg-primary/10 p-3 rounded-lg">
                <span className="text-primary font-semibold">£25 per referral</span>
              </div>
            </CardContent>
          </Card>

          <Card className="text-center">
            <CardHeader>
              <Camera className="mx-auto text-amber-500 mb-4" size={48} />
              <CardTitle>Create Content</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-slate-600 mb-4">
                Share your study journey on social media and earn money for approved content.
              </p>
              <div className="space-y-2">
                <div className="bg-amber-50 p-2 rounded text-sm">
                  <span className="font-semibold">Short-Form:</span> £15
                </div>
                <div className="bg-amber-50 p-2 rounded text-sm">
                  <span className="font-semibold">Long-Form:</span> £25
                </div>
                <div className="bg-amber-50 p-2 rounded text-sm">
                  <span className="font-semibold">Educational:</span> £50
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="text-center">
            <CardHeader>
              <Trophy className="mx-auto text-amber-600 mb-4" size={48} />
              <CardTitle>Leaderboard</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-slate-600 mb-4">
                Compete with other users and climb the leaderboard to become a top earner.
              </p>
              <div className="bg-amber-100 p-3 rounded-lg">
                <span className="text-amber-700 font-semibold">Top Earner Rewards</span>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* CTA */}
        <div className="text-center">
          <Card className="max-w-md mx-auto">
            <CardHeader>
              <CardTitle className="flex items-center justify-center space-x-2">
                <PoundSterling className="text-green-600" size={24} />
                <span>Ready to Start Earning?</span>
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-slate-600 mb-6">
                Join thousands of students already earning money with ExamAssist AI.
              </p>
              <Button onClick={handleLogin} size="lg" className="w-full">
                Sign In to Get Started
              </Button>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
