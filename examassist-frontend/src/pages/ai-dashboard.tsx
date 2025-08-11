/** @format */

import { useAuth } from "@/hooks/useAuth";
import { useQuery } from "@tanstack/react-query";
import TopBar from "@/components/topbar";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Brain, TrendingUp, CheckCircle, Clock, AlertCircle } from "lucide-react";
import { isUnauthorizedError } from "@/lib/authUtils";
import { useToast } from "@/hooks/use-toast";
import { useEffect } from "react";

export default function AIDashboard() {
  const { user } = useAuth();
  const { toast } = useToast();

  // Redirect to home if not authenticated
  useEffect(() => {
    if (!user) {
      toast({
        title: "Unauthorized",
        description: "You are logged out. Logging in again...",
        variant: "destructive",
      });
      setTimeout(() => {
        window.location.href = "/api/login";
      }, 500);
      return;
    }
  }, [user, toast]);

  const { data: aiStats = {}, isLoading: statsLoading } = useQuery({
    queryKey: ["/api/admin/ai-stats"],
    enabled: !!user,
  });

  const { data: recentAnalysis = [], isLoading: analysisLoading } = useQuery({
    queryKey: ["/api/admin/recent-analysis"],
    enabled: !!user,
  });

  if (statsLoading || analysisLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin w-8 h-8 border-4 border-primary border-t-transparent rounded-full" />
      </div>
    );
  }

  const getStatusIcon = (status: string) => {
    switch (status) {
      case "AUTO_APPROVED":
        return <CheckCircle className="w-4 h-4 text-green-600" />;
      case "PENDING":
        return <Clock className="w-4 h-4 text-yellow-600" />;
      case "REJECTED":
        return <AlertCircle className="w-4 h-4 text-red-600" />;
      default:
        return <Clock className="w-4 h-4 text-gray-600" />;
    }
  };

  const getQualityColor = (score: number) => {
    if (score >= 0.8) return "text-green-600";
    if (score >= 0.6) return "text-yellow-600";
    return "text-red-600";
  };

  return (
    <>
      <TopBar title="AI Analysis Dashboard" />

      <div className="space-y-6 p-6">
        {/* AI Performance Stats */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium text-slate-500 flex items-center">
                <Brain className="w-4 h-4 mr-2" />
                Auto-Approval Rate
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-blue-600">
                {(aiStats as any)?.autoApprovalRate || 0}%
              </div>
              <p className="text-xs text-slate-500 mt-1">Last 30 days</p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium text-slate-500">
                Average Quality Score
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-green-600">
                {(aiStats as any)?.avgQualityScore
                  ? (parseFloat((aiStats as any)?.avgQualityScore) * 100).toFixed(1) + "%"
                  : "0.0%"}
              </div>
              <Progress
                value={
                  (aiStats as any)?.avgQualityScore
                    ? parseFloat((aiStats as any)?.avgQualityScore) * 100
                    : 0
                }
                className="mt-2"
              />
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium text-slate-500">Content Analyzed</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-purple-600">
                {(aiStats as any)?.totalAnalyzed || 0}
              </div>
              <p className="text-xs text-slate-500 mt-1">Total submissions</p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium text-slate-500">
                Manual Reviews Saved
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-amber-600">
                {(aiStats as any)?.manualReviewsSaved || 0}
              </div>
              <p className="text-xs text-slate-500 mt-1">Auto-approved content</p>
            </CardContent>
          </Card>
        </div>

        {/* Recent AI Analysis */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center">
              <TrendingUp className="w-5 h-5 mr-2 text-blue-600" />
              Recent AI Analysis Results
            </CardTitle>
          </CardHeader>
          <CardContent>
            {((recentAnalysis as any[]) || []).length === 0 ? (
              <div className="text-center py-8 text-slate-500">
                <Brain size={48} className="mx-auto mb-4 text-slate-300" />
                <p>No content analyzed yet</p>
              </div>
            ) : (
              <div className="space-y-4">
                {((recentAnalysis as any[]) || []).map((analysis: any) => (
                  <div key={analysis.id} className="border border-slate-200 rounded-lg p-4">
                    <div className="flex items-center justify-between mb-3">
                      <div className="flex items-center space-x-3">
                        {getStatusIcon(analysis.status)}
                        <div>
                          <p className="font-medium">
                            {analysis.platform} - {analysis.contentType}
                          </p>
                          <p className="text-sm text-slate-500">
                            Submitted by {analysis.user?.firstName} {analysis.user?.lastName}
                          </p>
                        </div>
                      </div>
                      <div className="text-right">
                        <Badge variant={analysis.autoApproved ? "default" : "secondary"}>
                          {analysis.autoApproved ? "Auto-Approved" : "Manual Review"}
                        </Badge>
                        <p
                          className={`text-sm font-medium ${getQualityColor(
                            analysis.qualityScore
                          )}`}
                        >
                          Quality: {(analysis.qualityScore * 100).toFixed(0)}%
                        </p>
                      </div>
                    </div>

                    {analysis.aiAnalysis && (
                      <div className="bg-slate-50 rounded-lg p-3 mt-3">
                        <div className="grid grid-cols-2 md:grid-cols-5 gap-4 mb-3">
                          <div className="text-center">
                            <p className="text-xs text-slate-500">Relevance</p>
                            <p className="font-medium">
                              {analysis.aiAnalysis.analysis?.relevance || 0}/10
                            </p>
                          </div>
                          <div className="text-center">
                            <p className="text-xs text-slate-500">Quality</p>
                            <p className="font-medium">
                              {analysis.aiAnalysis.analysis?.quality || 0}/10
                            </p>
                          </div>
                          <div className="text-center">
                            <p className="text-xs text-slate-500">Engagement</p>
                            <p className="font-medium">
                              {analysis.aiAnalysis.analysis?.engagement || 0}/10
                            </p>
                          </div>
                          <div className="text-center">
                            <p className="text-xs text-slate-500">Compliance</p>
                            <p className="font-medium">
                              {analysis.aiAnalysis.analysis?.compliance || 0}/10
                            </p>
                          </div>
                          <div className="text-center">
                            <p className="text-xs text-slate-500">Professional</p>
                            <p className="font-medium">
                              {analysis.aiAnalysis.analysis?.professionalism || 0}/10
                            </p>
                          </div>
                        </div>

                        <div className="border-t border-slate-200 pt-3">
                          <p className="text-sm text-slate-700 mb-2">
                            <strong>AI Feedback:</strong> {analysis.aiAnalysis.feedback}
                          </p>

                          {analysis.aiAnalysis.strengths?.length > 0 && (
                            <div className="mb-2">
                              <p className="text-xs text-green-700 font-medium">Strengths:</p>
                              <ul className="text-xs text-green-600 ml-4">
                                {analysis.aiAnalysis.strengths.map(
                                  (strength: string, index: number) => (
                                    <li key={index}>• {strength}</li>
                                  )
                                )}
                              </ul>
                            </div>
                          )}

                          {analysis.aiAnalysis.concerns?.length > 0 && (
                            <div>
                              <p className="text-xs text-red-700 font-medium">Concerns:</p>
                              <ul className="text-xs text-red-600 ml-4">
                                {analysis.aiAnalysis.concerns.map(
                                  (concern: string, index: number) => (
                                    <li key={index}>• {concern}</li>
                                  )
                                )}
                              </ul>
                            </div>
                          )}
                        </div>
                      </div>
                    )}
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
