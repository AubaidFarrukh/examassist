/** @format */

import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import TopBar from "@/components/topbar";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Settings, Users, FileText, DollarSign } from "lucide-react";
import { useState } from "react";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";
import { format } from "date-fns";

export default function Admin() {
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const [reviewingContent, setReviewingContent] = useState<any>(null);
  const [reviewStatus, setReviewStatus] = useState("");
  const [rejectionReason, setRejectionReason] = useState("");
  const [engagementBonus, setEngagementBonus] = useState("0.00");
  const [reachBonus, setReachBonus] = useState("0.00");
  const [conversionBonus, setConversionBonus] = useState("0.00");

  const { data: pendingContent = [], isLoading: contentLoading } = useQuery({
    queryKey: ["/api/content/pending"],
  });

  const { data: offers = [], isLoading: offersLoading } = useQuery({
    queryKey: ["/api/admin/offers"],
  });

  const reviewContentMutation = useMutation({
    mutationFn: async (data: any) => {
      return apiRequest("PUT", `/api/content/review/${data.submissionId}`, data);
    },
    onSuccess: () => {
      toast({
        title: "Success!",
        description: "Content review completed",
      });
      setReviewingContent(null);
      setReviewStatus("");
      setRejectionReason("");
      setEngagementBonus("0.00");
      setReachBonus("0.00");
      setConversionBonus("0.00");
      queryClient.invalidateQueries({ queryKey: ["/api/content/pending"] });
    },
    onError: (error) => {
      toast({
        title: "Error",
        description: error.message || "Failed to review content",
        variant: "destructive",
      });
    },
  });

  const handleReviewSubmit = () => {
    if (!reviewingContent || !reviewStatus) {
      toast({
        title: "Error",
        description: "Please select a review status",
        variant: "destructive",
      });
      return;
    }

    if (reviewStatus === "REJECTED" && !rejectionReason) {
      toast({
        title: "Error",
        description: "Please provide a rejection reason",
        variant: "destructive",
      });
      return;
    }

    reviewContentMutation.mutate({
      submissionId: reviewingContent.id,
      status: reviewStatus,
      rejectionReason: reviewStatus === "REJECTED" ? rejectionReason : undefined,
      engagementBonus: reviewStatus === "APPROVED" ? engagementBonus : "0.00",
      reachBonus: reviewStatus === "APPROVED" ? reachBonus : "0.00",
      conversionBonus: reviewStatus === "APPROVED" ? conversionBonus : "0.00",
    });
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case "APPROVED":
        return <Badge className="bg-green-100 text-green-800">Approved</Badge>;
      case "REJECTED":
        return <Badge className="bg-red-100 text-red-800">Rejected</Badge>;
      default:
        return <Badge className="bg-amber-100 text-amber-800">Pending</Badge>;
    }
  };

  const getPlatformIcon = (platform: string) => {
    const iconMap: Record<string, string> = {
      Instagram: "📷",
      TikTok: "🎵",
      Twitter: "🐦",
      YouTube: "📺",
    };
    return iconMap[platform] || "📱";
  };

  if (contentLoading || offersLoading) {
    return (
      <>
        <TopBar title="Admin Panel" />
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
      <TopBar title="Admin Panel" />
      <div className="p-6 space-y-6">
        {/* Admin Stats */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium text-slate-500">Pending Reviews</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-amber-600">
                {((pendingContent as any[]) || []).length}
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium text-slate-500">Active Offers</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-green-600">
                {((offers as any[]) || []).filter((o: any) => o.isActive).length}
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium text-slate-500">Total Offers</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{((offers as any[]) || []).length}</div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium text-slate-500">System Status</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-green-600">✓</div>
            </CardContent>
          </Card>
        </div>

        {/* Content Review */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center space-x-2">
              <FileText className="text-amber-500" size={20} />
              <span>Pending Content Reviews ({((pendingContent as any[]) || []).length})</span>
            </CardTitle>
          </CardHeader>
          <CardContent>
            {((pendingContent as any[]) || []).length === 0 ? (
              <div className="text-center py-8 text-slate-500">
                <FileText size={48} className="mx-auto mb-4 text-slate-300" />
                <p>No pending content reviews.</p>
              </div>
            ) : (
              <div className="space-y-4">
                {((pendingContent as any[]) || []).map((content: any) => (
                  <div key={content.id} className="border border-slate-200 rounded-lg p-4">
                    <div className="flex items-center justify-between mb-2">
                      <div className="flex items-center space-x-2">
                        <span className="text-lg">{getPlatformIcon(content.platform)}</span>
                        <span className="font-medium">
                          {content.platform} - {content.contentType}
                        </span>
                      </div>
                      {getStatusBadge(content.status)}
                    </div>

                    <div className="text-sm text-slate-600 mb-2">
                      <p>
                        <strong>User:</strong> {content.userId}
                      </p>
                      <p>
                        <strong>Submitted:</strong>{" "}
                        {format(new Date(content.submissionDate), "MMM d, yyyy HH:mm")}
                      </p>
                      <p>
                        <strong>Base Reward:</strong> £{content.baseReward}
                      </p>
                      <a
                        href={content.postUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-blue-600 hover:underline"
                      >
                        View Content →
                      </a>
                    </div>

                    <div className="flex space-x-2">
                      <Button
                        size="sm"
                        onClick={() => setReviewingContent(content)}
                        className="bg-blue-600 hover:bg-blue-700"
                      >
                        Review
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Review Modal */}
        {reviewingContent && (
          <Card className="border-blue-200 bg-blue-50">
            <CardHeader>
              <CardTitle>Review Content</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              {/* Content Details */}
              <div className="bg-slate-50 p-3 rounded-lg mb-4">
                <div className="text-sm space-y-1">
                  <p>
                    <strong>Platform:</strong> {reviewingContent.platform}
                  </p>
                  <p>
                    <strong>Content Type:</strong> {reviewingContent.contentType}
                  </p>
                  <p>
                    <strong>User ID:</strong> {reviewingContent.userId}
                  </p>
                  <p>
                    <strong>Base Reward:</strong> £{reviewingContent.baseReward}
                  </p>
                  <a
                    href={reviewingContent.postUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-blue-600 hover:underline inline-block"
                  >
                    View Post →
                  </a>
                </div>
              </div>

              {/* AI Analysis Results */}
              {reviewingContent.aiAnalysis && (
                <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 mb-4">
                  <div className="flex items-center justify-between mb-3">
                    <h4 className="text-sm font-medium text-blue-900">AI Analysis Results</h4>
                    <div className="text-sm text-blue-700 font-medium">
                      Quality Score: {(reviewingContent.qualityScore * 100).toFixed(0)}%
                    </div>
                  </div>

                  {reviewingContent.aiAnalysis.analysis && (
                    <div className="grid grid-cols-5 gap-3 mb-3">
                      <div className="text-center">
                        <div className="text-xs text-blue-600 mb-1">Relevance</div>
                        <div className="text-lg font-bold text-blue-800">
                          {reviewingContent.aiAnalysis.analysis.relevance}/10
                        </div>
                      </div>
                      <div className="text-center">
                        <div className="text-xs text-blue-600 mb-1">Quality</div>
                        <div className="text-lg font-bold text-blue-800">
                          {reviewingContent.aiAnalysis.analysis.quality}/10
                        </div>
                      </div>
                      <div className="text-center">
                        <div className="text-xs text-blue-600 mb-1">Engagement</div>
                        <div className="text-lg font-bold text-blue-800">
                          {reviewingContent.aiAnalysis.analysis.engagement}/10
                        </div>
                      </div>
                      <div className="text-center">
                        <div className="text-xs text-blue-600 mb-1">Compliance</div>
                        <div className="text-lg font-bold text-blue-800">
                          {reviewingContent.aiAnalysis.analysis.compliance}/10
                        </div>
                      </div>
                      <div className="text-center">
                        <div className="text-xs text-blue-600 mb-1">Professional</div>
                        <div className="text-lg font-bold text-blue-800">
                          {reviewingContent.aiAnalysis.analysis.professionalism}/10
                        </div>
                      </div>
                    </div>
                  )}

                  <div className="mb-3">
                    <div className="text-sm font-medium text-blue-900 mb-1">AI Feedback:</div>
                    <p className="text-sm text-blue-800">{reviewingContent.aiAnalysis.feedback}</p>
                  </div>

                  {reviewingContent.aiAnalysis.concerns &&
                    reviewingContent.aiAnalysis.concerns.length > 0 && (
                      <div className="mb-3">
                        <div className="text-sm font-medium text-red-700 mb-1">AI Concerns:</div>
                        <ul className="text-sm text-red-600 space-y-1">
                          {reviewingContent.aiAnalysis.concerns.map(
                            (concern: string, idx: number) => (
                              <li key={idx} className="flex items-start">
                                <span className="text-red-500 mr-1">•</span>
                                <span>{concern}</span>
                              </li>
                            )
                          )}
                        </ul>
                      </div>
                    )}

                  {reviewingContent.aiAnalysis.strengths &&
                    reviewingContent.aiAnalysis.strengths.length > 0 && (
                      <div className="mb-3">
                        <div className="text-sm font-medium text-green-700 mb-1">AI Strengths:</div>
                        <ul className="text-sm text-green-600 space-y-1">
                          {reviewingContent.aiAnalysis.strengths.map(
                            (strength: string, idx: number) => (
                              <li key={idx} className="flex items-start">
                                <span className="text-green-500 mr-1">•</span>
                                <span>{strength}</span>
                              </li>
                            )
                          )}
                        </ul>
                      </div>
                    )}

                  {reviewingContent.autoApproved && (
                    <div className="text-sm text-green-700 bg-green-100 px-3 py-2 rounded">
                      ✓ AI Recommendation: Auto-approve (high quality content)
                    </div>
                  )}
                </div>
              )}

              <div>
                <Label>Status</Label>
                <Select value={reviewStatus} onValueChange={setReviewStatus}>
                  <SelectTrigger>
                    <SelectValue placeholder="Select review status" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="APPROVED">Approve</SelectItem>
                    <SelectItem value="REJECTED">Reject</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              {reviewStatus === "REJECTED" && (
                <div>
                  <Label>Rejection Reason</Label>
                  <Textarea
                    value={rejectionReason}
                    onChange={(e) => setRejectionReason(e.target.value)}
                    placeholder="Explain why this content was rejected..."
                  />
                </div>
              )}

              {reviewStatus === "APPROVED" && (
                <div className="grid grid-cols-3 gap-4">
                  <div>
                    <Label>Engagement Bonus (£)</Label>
                    <Input
                      type="number"
                      step="0.01"
                      value={engagementBonus}
                      onChange={(e) => setEngagementBonus(e.target.value)}
                    />
                  </div>
                  <div>
                    <Label>Reach Bonus (£)</Label>
                    <Input
                      type="number"
                      step="0.01"
                      value={reachBonus}
                      onChange={(e) => setReachBonus(e.target.value)}
                    />
                  </div>
                  <div>
                    <Label>Conversion Bonus (£)</Label>
                    <Input
                      type="number"
                      step="0.01"
                      value={conversionBonus}
                      onChange={(e) => setConversionBonus(e.target.value)}
                    />
                  </div>
                </div>
              )}

              <div className="flex space-x-2">
                <Button
                  onClick={handleReviewSubmit}
                  disabled={reviewContentMutation.isPending}
                  className="bg-green-600 hover:bg-green-700"
                >
                  {reviewContentMutation.isPending ? "Processing..." : "Submit Review"}
                </Button>
                <Button variant="outline" onClick={() => setReviewingContent(null)}>
                  Cancel
                </Button>
              </div>
            </CardContent>
          </Card>
        )}

        {/* Offers Management */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center space-x-2">
              <DollarSign className="text-green-500" size={20} />
              <span>Offers Management</span>
            </CardTitle>
          </CardHeader>
          <CardContent>
            {((offers as any[]) || []).length === 0 ? (
              <div className="text-center py-8 text-slate-500">
                <DollarSign size={48} className="mx-auto mb-4 text-slate-300" />
                <p>No offers configured yet.</p>
              </div>
            ) : (
              <div className="space-y-4">
                {((offers as any[]) || []).map((offer: any) => (
                  <div key={offer.id} className="border border-slate-200 rounded-lg p-4">
                    <div className="flex items-center justify-between">
                      <div>
                        <h3 className="font-medium">{offer.name}</h3>
                        <p className="text-sm text-slate-500">{offer.type}</p>
                      </div>
                      <div className="text-right">
                        <p className="text-lg font-bold">£{offer.value}</p>
                        <Badge
                          className={
                            offer.isActive
                              ? "bg-green-100 text-green-800"
                              : "bg-red-100 text-red-800"
                          }
                        >
                          {offer.isActive ? "Active" : "Inactive"}
                        </Badge>
                      </div>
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
