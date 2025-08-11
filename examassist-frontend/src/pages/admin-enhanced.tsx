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
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Settings, Users, FileText, DollarSign, Coins, TrendingUp } from "lucide-react";
import { useState, useEffect } from "react";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";
import { format } from "date-fns";
import { SiTiktok, SiX, SiInstagram, SiYoutube } from "react-icons/si";

const platformIcons = {
  TikTok: SiTiktok,
  Instagram: SiInstagram,
  Twitter: SiX,
  YouTube: SiYoutube,
};

export default function Admin() {
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const [reviewingContent, setReviewingContent] = useState<any>(null);
  const [reviewStatus, setReviewStatus] = useState("");
  const [rejectionReason, setRejectionReason] = useState("");
  const [engagementBonus, setEngagementBonus] = useState("0.00");
  const [reachBonus, setReachBonus] = useState("0.00");
  const [conversionBonus, setConversionBonus] = useState("0.00");

  // Payment Configuration state
  const [paymentConfigs, setPaymentConfigs] = useState({
    TikTok: { baseReward: "15.00", maxReward: "25.00", referralReward: "25.00" },
    Instagram: { baseReward: "15.00", maxReward: "25.00", referralReward: "25.00" },
    Twitter: { baseReward: "10.00", maxReward: "15.00", referralReward: "25.00" },
    YouTube: { baseReward: "25.00", maxReward: "50.00", referralReward: "25.00" },
  });

  const { data: pendingContent = [], isLoading: contentLoading } = useQuery({
    queryKey: ["/api/content/pending"],
  });

  const { data: offers = [], isLoading: offersLoading } = useQuery({
    queryKey: ["/api/admin/offers"],
  });

  const { data: existingConfigs = [], isLoading: configsLoading } = useQuery({
    queryKey: ["/api/admin/payment-configs"],
  });

  // Load existing payment configs into state
  useEffect(() => {
    if (((existingConfigs as any[]) || []).length > 0) {
      const configMap = ((existingConfigs as any[]) || []).reduce((acc: any, config: any) => {
        acc[config.platform] = {
          baseReward: config.baseReward,
          maxReward: config.maxReward,
          referralReward: config.referralReward,
        };
        return acc;
      }, {});
      setPaymentConfigs((prev) => ({ ...prev, ...configMap }));
    }
  }, [existingConfigs]);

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

  const updatePaymentConfigMutation = useMutation({
    mutationFn: async (data: any) => {
      return apiRequest("POST", "/api/admin/payment-configs", data);
    },
    onSuccess: () => {
      toast({
        title: "Success!",
        description: "Payment configurations updated",
      });
      queryClient.invalidateQueries({ queryKey: ["/api/admin/payment-configs"] });
    },
    onError: (error) => {
      toast({
        title: "Error",
        description: error.message || "Failed to update payment config",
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
      rejectionReason: reviewStatus === "REJECTED" ? rejectionReason : "",
      engagementBonus: parseFloat(engagementBonus),
      reachBonus: parseFloat(reachBonus),
      conversionBonus: parseFloat(conversionBonus),
    });
  };

  const handlePaymentConfigUpdate = (platform: string) => {
    const config = paymentConfigs[platform as keyof typeof paymentConfigs];
    updatePaymentConfigMutation.mutate({
      platform,
      baseReward: config.baseReward,
      maxReward: config.maxReward,
      referralReward: config.referralReward,
    });
  };

  const updatePaymentConfig = (platform: string, field: string, value: string) => {
    setPaymentConfigs((prev) => ({
      ...prev,
      [platform]: {
        ...prev[platform as keyof typeof prev],
        [field]: value,
      },
    }));
  };

  return (
    <>
      <TopBar title="Admin Panel" />
      <div className="p-6">
        <div className="max-w-6xl mx-auto">
          <Tabs defaultValue="content" className="space-y-6">
            <TabsList className="grid w-full grid-cols-3">
              <TabsTrigger value="content" className="flex items-center space-x-2">
                <FileText size={16} />
                <span>Content Review</span>
              </TabsTrigger>
              <TabsTrigger value="payments" className="flex items-center space-x-2">
                <Coins size={16} />
                <span>Payment Settings</span>
              </TabsTrigger>
              <TabsTrigger value="offers" className="flex items-center space-x-2">
                <DollarSign size={16} />
                <span>Offers</span>
              </TabsTrigger>
            </TabsList>

            {/* Content Review Tab */}
            <TabsContent value="content" className="space-y-6">
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center">
                    <FileText size={20} className="mr-2" />
                    Pending Content Review
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  {contentLoading ? (
                    <div className="animate-pulse space-y-4">
                      <div className="h-4 bg-slate-200 rounded w-1/2"></div>
                      <div className="h-20 bg-slate-200 rounded"></div>
                    </div>
                  ) : ((pendingContent as any[]) || []).length === 0 ? (
                    <p className="text-center text-slate-500 py-8">
                      No pending content submissions
                    </p>
                  ) : (
                    <div className="space-y-4">
                      {((pendingContent as any[]) || []).map((content: any) => (
                        <div key={content.id} className="border border-slate-200 rounded-lg p-4">
                          <div className="flex items-start justify-between">
                            <div className="flex-1">
                              <div className="flex items-center space-x-2 mb-2">
                                <Badge variant="outline">{content.platform}</Badge>
                                <Badge variant="outline">{content.contentType}</Badge>
                                <span className="text-sm text-slate-500">
                                  by {content.user?.firstName} {content.user?.lastName}
                                </span>
                              </div>
                              <p className="text-sm text-slate-600 mb-2">{content.description}</p>
                              <div className="flex items-center space-x-4 text-sm text-slate-500">
                                <span>
                                  Submitted:{" "}
                                  {format(new Date(content.submissionDate), "MMM d, yyyy")}
                                </span>
                                <a
                                  href={content.postUrl}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="text-blue-600 hover:underline"
                                >
                                  View Post
                                </a>
                              </div>

                              {/* AI Analysis Display */}
                              {content.aiAnalysis && (
                                <div className="mt-4 p-3 bg-blue-50 rounded-lg">
                                  <h4 className="font-medium text-blue-900 mb-2">AI Analysis</h4>
                                  <div className="text-sm space-y-2">
                                    <div className="flex justify-between">
                                      <span>Quality Score:</span>
                                      <span className="font-medium">{content.qualityScore}%</span>
                                    </div>
                                    {content.autoApproved && (
                                      <div className="text-green-700 font-medium">
                                        ✓ Auto-approved by AI
                                      </div>
                                    )}
                                    <div className="text-xs text-blue-800 mt-2">
                                      {JSON.stringify(content.aiAnalysis, null, 2)}
                                    </div>
                                  </div>
                                </div>
                              )}
                            </div>
                            <Button
                              onClick={() => setReviewingContent(content)}
                              variant="outline"
                              size="sm"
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
            </TabsContent>

            {/* Payment Settings Tab */}
            <TabsContent value="payments" className="space-y-6">
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center">
                    <Coins size={20} className="mr-2" />
                    Platform Payment Configuration
                  </CardTitle>
                  <p className="text-sm text-slate-600">
                    Set payment amounts for each platform. Changes apply site-wide immediately.
                  </p>
                </CardHeader>
                <CardContent>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    {Object.entries(paymentConfigs).map(([platform, config]) => {
                      const Icon = platformIcons[platform as keyof typeof platformIcons];
                      return (
                        <Card key={platform} className="border-slate-200">
                          <CardHeader className="pb-3">
                            <CardTitle className="flex items-center text-lg">
                              <Icon size={20} className="mr-2" />
                              {platform}
                            </CardTitle>
                          </CardHeader>
                          <CardContent className="space-y-4">
                            <div>
                              <Label className="text-sm font-medium">Base Reward (£)</Label>
                              <Input
                                type="number"
                                step="0.01"
                                value={config.baseReward}
                                onChange={(e) =>
                                  updatePaymentConfig(platform, "baseReward", e.target.value)
                                }
                                className="mt-1"
                              />
                            </div>
                            <div>
                              <Label className="text-sm font-medium">Max Reward (£)</Label>
                              <Input
                                type="number"
                                step="0.01"
                                value={config.maxReward}
                                onChange={(e) =>
                                  updatePaymentConfig(platform, "maxReward", e.target.value)
                                }
                                className="mt-1"
                              />
                            </div>
                            <div>
                              <Label className="text-sm font-medium">Referral Reward (£)</Label>
                              <Input
                                type="number"
                                step="0.01"
                                value={config.referralReward}
                                onChange={(e) =>
                                  updatePaymentConfig(platform, "referralReward", e.target.value)
                                }
                                className="mt-1"
                              />
                            </div>
                            <Button
                              onClick={() => handlePaymentConfigUpdate(platform)}
                              className="w-full"
                              disabled={updatePaymentConfigMutation.isPending}
                            >
                              Update {platform} Settings
                            </Button>
                          </CardContent>
                        </Card>
                      );
                    })}
                  </div>

                  <div className="mt-6 p-4 bg-amber-50 border border-amber-200 rounded-lg">
                    <div className="flex items-center">
                      <TrendingUp size={16} className="mr-2 text-amber-600" />
                      <h4 className="font-medium text-amber-800">Payment Calculation</h4>
                    </div>
                    <div className="mt-2 text-sm text-amber-700">
                      <p>• Same day posts: 20% of base reward</p>
                      <p>• 1-2 days old: 40% of base reward</p>
                      <p>• 3-6 days old: 70% of base reward</p>
                      <p>• 7+ days old: 100% of base reward (up to max)</p>
                      <p>• AI quality score and engagement bonuses may apply</p>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </TabsContent>

            {/* Offers Tab */}
            <TabsContent value="offers" className="space-y-6">
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center">
                    <DollarSign size={20} className="mr-2" />
                    Promotional Offers
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  {offersLoading ? (
                    <div className="animate-pulse space-y-4">
                      <div className="h-4 bg-slate-200 rounded w-1/3"></div>
                      <div className="h-20 bg-slate-200 rounded"></div>
                    </div>
                  ) : (
                    <p className="text-center text-slate-500 py-8">
                      Offers management coming soon...
                    </p>
                  )}
                </CardContent>
              </Card>
            </TabsContent>
          </Tabs>
        </div>
      </div>

      {/* Review Modal */}
      {reviewingContent && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50">
          <Card className="w-full max-w-2xl max-h-[80vh] overflow-y-auto">
            <CardHeader>
              <CardTitle>Review Content Submission</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <h3 className="font-medium mb-2">Content Details</h3>
                <div className="space-y-2 text-sm">
                  <p>
                    <strong>Platform:</strong> {reviewingContent.platform}
                  </p>
                  <p>
                    <strong>Content Type:</strong> {reviewingContent.contentType}
                  </p>
                  <p>
                    <strong>Description:</strong> {reviewingContent.description}
                  </p>
                  <p>
                    <strong>URL:</strong>
                    <a
                      href={reviewingContent.postUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-blue-600 hover:underline ml-1"
                    >
                      View Post
                    </a>
                  </p>
                </div>
              </div>

              <div>
                <Label className="text-sm font-medium">Review Decision</Label>
                <Select value={reviewStatus} onValueChange={setReviewStatus}>
                  <SelectTrigger className="mt-1">
                    <SelectValue placeholder="Select review decision" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="APPROVED">Approve</SelectItem>
                    <SelectItem value="REJECTED">Reject</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              {reviewStatus === "REJECTED" && (
                <div>
                  <Label className="text-sm font-medium">Rejection Reason</Label>
                  <Textarea
                    value={rejectionReason}
                    onChange={(e) => setRejectionReason(e.target.value)}
                    placeholder="Explain why this content was rejected..."
                    className="mt-1"
                  />
                </div>
              )}

              {reviewStatus === "APPROVED" && (
                <div className="grid grid-cols-3 gap-4">
                  <div>
                    <Label className="text-sm font-medium">Engagement Bonus (£)</Label>
                    <Input
                      type="number"
                      step="0.01"
                      value={engagementBonus}
                      onChange={(e) => setEngagementBonus(e.target.value)}
                      className="mt-1"
                    />
                  </div>
                  <div>
                    <Label className="text-sm font-medium">Reach Bonus (£)</Label>
                    <Input
                      type="number"
                      step="0.01"
                      value={reachBonus}
                      onChange={(e) => setReachBonus(e.target.value)}
                      className="mt-1"
                    />
                  </div>
                  <div>
                    <Label className="text-sm font-medium">Conversion Bonus (£)</Label>
                    <Input
                      type="number"
                      step="0.01"
                      value={conversionBonus}
                      onChange={(e) => setConversionBonus(e.target.value)}
                      className="mt-1"
                    />
                  </div>
                </div>
              )}

              <div className="flex justify-end space-x-2 pt-4">
                <Button variant="outline" onClick={() => setReviewingContent(null)}>
                  Cancel
                </Button>
                <Button onClick={handleReviewSubmit} disabled={reviewContentMutation.isPending}>
                  {reviewContentMutation.isPending ? "Submitting..." : "Submit Review"}
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>
      )}
    </>
  );
}
