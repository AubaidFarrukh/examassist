/** @format */

import { useAuth } from "@/hooks/useAuth";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import TopBar from "@/components/topbar";
import { apiRequest } from "@/lib/queryClient";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Camera, Calendar, DollarSign, ExternalLink, Brain } from "lucide-react";
import { cn } from "@/lib/utils";
import { useState } from "react";
import { useToast } from "@/hooks/use-toast";
import { format } from "date-fns";
import { isUnauthorizedError } from "@/lib/authUtils";

import { SiInstagram, SiTiktok, SiX, SiYoutube, SiFacebook } from "react-icons/si";

export default function Content() {
  const { user } = useAuth();
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const [selectedPlatform, setSelectedPlatform] = useState("");
  const [generatedContent, setGeneratedContent] = useState("");
  const [postUrl, setPostUrl] = useState("");
  const [showDefaultContent, setShowDefaultContent] = useState(true);
  const [currentStep, setCurrentStep] = useState(1); // Track workflow step

  const platforms = [
    {
      name: "Instagram",
      icon: SiInstagram,
      color: "bg-gradient-to-r from-purple-500 to-pink-500",
      earnings: "£20",
      url: "https://www.instagram.com/",
    },
    {
      name: "TikTok",
      icon: SiTiktok,
      color: "bg-black",
      earnings: "£30",
      url: "https://www.tiktok.com/",
    },
    {
      name: "Twitter",
      icon: SiX,
      color: "bg-black",
      earnings: "£5",
      url: "https://twitter.com/",
    },
    {
      name: "YouTube",
      icon: SiYoutube,
      color: "bg-red-600",
      earnings: "£50",
      url: "https://www.youtube.com/",
    },
    {
      name: "Facebook",
      icon: SiFacebook,
      color: "bg-blue-600",
      earnings: "£5",
      url: "https://www.facebook.com/",
    },
  ];

  const generateContentMutation = useMutation({
    mutationFn: async (data: any) => {
      const response = await fetch("/api/content/generate", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(data),
        credentials: "include",
      });

      if (!response.ok) {
        throw new Error(`HTTP ${response.status}: ${response.statusText}`);
      }

      return response.json();
    },
    onSuccess: (response) => {
      const data = response as any;
      console.log("Frontend received response:", response); // Debug log
      console.log("Content from response:", data.content); // Debug log

      if (data && data.content) {
        setGeneratedContent(data.content);
        setShowDefaultContent(false);
        setCurrentStep(2); // Move to step 2: Post to Platform
        toast({
          title: "Content Generated!",
          description: `Ready-to-post content created for ${selectedPlatform}`,
        });
        // Scroll to generated content
        setTimeout(() => {
          const element = document.getElementById("generated-content");
          if (element) {
            element.scrollIntoView({ behavior: "smooth", block: "center" });
          }
        }, 100);
      } else {
        toast({
          title: "Error",
          description: "No content received from server",
          variant: "destructive",
        });
      }
    },
    onError: (error) => {
      if (isUnauthorizedError(error)) {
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
      toast({
        title: "Error",
        description: error.message || "Failed to generate content",
        variant: "destructive",
      });
    },
  });

  const { data: contentSubmissions = [], isLoading } = useQuery({
    queryKey: ["/api/content/user", (user as any)?.id || ""],
    enabled: !!(user as any)?.id,
  });

  const typedContentSubmissions = contentSubmissions as any[];

  const generateDefaultContent = async () => {
    if (!selectedPlatform) {
      toast({
        title: "Platform Required",
        description: "Please select a platform first",
        variant: "destructive",
      });
      return;
    }

    generateContentMutation.mutate({
      platform: selectedPlatform,
      contentType: "default",
    });
  };

  const handlePlatformSelect = (platform: string) => {
    setSelectedPlatform(platform);
    setCurrentStep(1); // Reset to step 1 when changing platform
    setGeneratedContent("");
    setShowDefaultContent(true);
  };

  const handlePostToSocial = () => {
    setCurrentStep(3); // Move to step 3: Submit URL for rewards
  };

  const generateCustomContent = async (customTopic: string) => {
    if (!selectedPlatform || !customTopic) {
      toast({
        title: "Missing Information",
        description: "Please select a platform and enter a custom topic",
        variant: "destructive",
      });
      return;
    }

    generateContentMutation.mutate({
      platform: selectedPlatform,
      contentType: "custom",
      customTopic: customTopic,
    });
  };

  // Custom content generation component
  const CustomContentOptions = ({ onGenerate }: { onGenerate: (topic: string) => void }) => {
    const [customTopic, setCustomTopic] = useState("");

    const topics = [
      "How ExamAssist AI improved my study routine",
      "Making money while studying with AI",
      "Best AI features for exam preparation",
      "Why I switched to AI-powered studying",
      "ExamAssist AI vs traditional revision methods",
    ];

    return (
      <div className="space-y-3">
        <div className="grid grid-cols-1 gap-2">
          {topics.map((topic, index) => (
            <Button
              key={index}
              variant="outline"
              size="sm"
              onClick={() => onGenerate(topic)}
              disabled={generateContentMutation.isPending}
              className="text-left justify-start h-auto p-3 text-xs"
            >
              {topic}
            </Button>
          ))}
        </div>
        <div className="flex gap-2">
          <Input
            placeholder="Or enter your own topic..."
            value={customTopic}
            onChange={(e) => setCustomTopic(e.target.value)}
            className="text-sm"
          />
          <Button
            onClick={() => {
              if (customTopic.trim()) {
                onGenerate(customTopic.trim());
                setCustomTopic("");
              }
            }}
            disabled={!customTopic.trim() || generateContentMutation.isPending}
            size="sm"
          >
            Generate
          </Button>
        </div>
      </div>
    );
  };

  const submitContentMutation = useMutation({
    mutationFn: async (data: any) => {
      return apiRequest("POST", "/api/content/submit", data);
    },
    onSuccess: (response) => {
      const data = response as any;
      toast({
        title: data.aiAnalysis?.autoApprove ? "Content Auto-Approved! 🎉" : "Content Submitted",
        description: data.message || "Your content has been processed by our AI system",
        variant: data.aiAnalysis?.autoApprove ? "default" : "default",
      });

      // Show AI analysis feedback if available
      if (data.aiAnalysis?.feedback) {
        setTimeout(() => {
          toast({
            title: "AI Analysis",
            description: data.aiAnalysis.feedback,
          });
        }, 1000);
      }

      // Reset URL form
      setPostUrl("");
      // Refresh content list
      queryClient.invalidateQueries({ queryKey: ["/api/content/user"] });
    },
    onError: (error) => {
      if (isUnauthorizedError(error)) {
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
      toast({
        title: "Error",
        description: error.message || "Failed to submit content",
        variant: "destructive",
      });
    },
  });

  const handleUrlSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    if (!postUrl) {
      toast({
        title: "Missing Information",
        description: "Please enter a post URL",
        variant: "destructive",
      });
      return;
    }

    // Auto-detect platform from URL
    let detectedPlatform = selectedPlatform; // Use selected platform
    if (postUrl.includes("instagram.com")) detectedPlatform = "Instagram";
    else if (postUrl.includes("tiktok.com")) detectedPlatform = "TikTok";
    else if (postUrl.includes("twitter.com") || postUrl.includes("x.com"))
      detectedPlatform = "Twitter";
    else if (postUrl.includes("youtube.com")) detectedPlatform = "YouTube";
    else if (postUrl.includes("facebook.com")) detectedPlatform = "Facebook";

    // Determine content type based on platform
    let contentType = "Short-Form"; // Default
    if (detectedPlatform === "YouTube") contentType = "Educational-Video";
    else if (detectedPlatform === "Instagram" || detectedPlatform === "TikTok")
      contentType = "Short-Form";
    else if (detectedPlatform === "Twitter") contentType = "Long-Form"; // Twitter threads tend to be longer

    submitContentMutation.mutate({
      platform: detectedPlatform || selectedPlatform,
      contentType: contentType,
      postUrl: postUrl,
      description: "Content submitted for analysis",
    });

    // Reset form
    setPostUrl("");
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
    switch (platform.toLowerCase()) {
      case "instagram":
        return <SiInstagram className="w-5 h-5 text-pink-600" />;
      case "tiktok":
        return <SiTiktok className="w-5 h-5 text-black" />;
      case "twitter":
        return <SiX className="w-5 h-5 text-blue-500" />;
      case "youtube":
        return <SiYoutube className="w-5 h-5 text-red-600" />;
      default:
        return <Camera className="w-5 h-5 text-gray-600" />;
    }
  };

  const getRewardAmount = (contentType: string) => {
    const rewardMap: Record<string, string> = {
      // New reward structure
      "Short-Form": "£5",
      "Long-Form": "£10",
      "Educational-Video": "£50",
      // Legacy compatibility
      Story: "£5",
      Reel: "£5",
      Post: "£5",
      "Short Video": "£5",
      "Single Tweet": "£5",
      Short: "£5",
      "Tweet Thread": "£10",
      "Long-Form Video": "£10",
      "Educational Video": "£50",
    };
    return rewardMap[contentType] || "£5";
  };

  if (isLoading) {
    return (
      <>
        <TopBar title="Content" />
        <div className="p-6">
          <div className="animate-pulse space-y-4">
            <div className="h-32 bg-slate-200 rounded-xl"></div>
            <div className="h-64 bg-slate-200 rounded-xl"></div>
          </div>
        </div>
      </>
    );
  }

  const approvedContent = typedContentSubmissions.filter((c: any) => c.status === "APPROVED");
  const totalEarned = approvedContent.reduce(
    (sum: number, c: any) => sum + parseFloat(c.totalEarned || 0),
    0
  );

  return (
    <>
      <TopBar title="Content" />
      <div className="p-6 space-y-6">
        {/* Content Stats */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium text-slate-500">
                Total Submissions
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{typedContentSubmissions.length}</div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium text-slate-500">Approved</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-green-600">{approvedContent.length}</div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium text-slate-500">Pending Review</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-amber-600">
                {typedContentSubmissions.filter((c: any) => c.status === "PENDING").length}
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium text-slate-500">Total Earned</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-green-600">£{totalEarned.toFixed(2)}</div>
            </CardContent>
          </Card>
        </div>

        {/* Integrated Content Creation & Submission */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center justify-between">
              <div className="flex items-center space-x-2">
                <Brain className="text-blue-600" size={20} />
                <span>Create & Submit Content</span>
              </div>
              <div className="text-right">
                <div className="text-2xl font-bold text-green-600">
                  Earn{" "}
                  {selectedPlatform
                    ? platforms.find((p) => p.name === selectedPlatform)?.earnings
                    : "£5-£50"}
                </div>
                <div className="text-xs text-slate-500">per approved post</div>
              </div>
            </CardTitle>
            <p className="text-sm text-slate-600 mt-2">
              Simple 4-step process: Choose platform → Generate content → Post to social media →
              Submit URL for rewards
            </p>
          </CardHeader>
          <CardContent className="space-y-6">
            {/* Step 1: Platform Selection */}
            <div className="border-l-4 border-blue-500 pl-4">
              <h3 className="text-lg font-semibold text-slate-900 mb-2">
                Step 1: Choose Your Platform
              </h3>
              <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
                {platforms.map((platform) => {
                  const Icon = platform.icon;
                  return (
                    <button
                      key={platform.name}
                      type="button"
                      onClick={() => handlePlatformSelect(platform.name)}
                      className={cn(
                        "flex flex-col items-center p-4 rounded-lg border-2 transition-all",
                        selectedPlatform === platform.name
                          ? "border-blue-500 bg-blue-50"
                          : "border-slate-200 hover:border-slate-300"
                      )}
                    >
                      <div
                        className={cn(
                          "w-8 h-8 rounded flex items-center justify-center text-white mb-2",
                          platform.color
                        )}
                      >
                        <Icon size={20} />
                      </div>
                      <span className="text-xs font-medium">{platform.name}</span>
                      <div className="text-lg font-bold text-green-600">{platform.earnings}</div>
                      <span className="text-xs text-slate-500">per post</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {selectedPlatform && currentStep >= 1 && (
              <>
                {/* Step 2: Content Generation */}
                <div
                  className={cn(
                    "border-l-4 pl-4",
                    currentStep === 1 ? "border-green-500" : "border-slate-300"
                  )}
                >
                  <h3 className="text-lg font-semibold text-slate-900 mb-3">
                    Step 2: Generate Content for {selectedPlatform}
                    <span className="ml-2 text-sm font-normal text-green-600">
                      (Earn {platforms.find((p) => p.name === selectedPlatform)?.earnings})
                    </span>
                  </h3>

                  <div className="grid md:grid-cols-2 gap-4">
                    {/* Quick Start Option */}
                    <div className="bg-green-50 p-4 rounded-lg border border-green-200">
                      <h4 className="font-medium text-green-800 mb-2">Quick Start</h4>
                      <p className="text-sm text-green-700 mb-3">
                        Ready-to-post content optimized for {selectedPlatform}
                      </p>
                      <Button
                        onClick={generateDefaultContent}
                        className="w-full bg-green-600 hover:bg-green-700"
                        disabled={generateContentMutation.isPending}
                      >
                        {generateContentMutation.isPending
                          ? "Generating..."
                          : "Get Default Content"}
                      </Button>
                    </div>

                    {/* Custom Content Option */}
                    <div className="bg-blue-50 p-4 rounded-lg border border-blue-200">
                      <h4 className="font-medium text-blue-800 mb-2">Custom Content</h4>
                      <p className="text-sm text-blue-700 mb-3">
                        Personalized content based on your topic
                      </p>
                      <CustomContentOptions onGenerate={generateCustomContent} />
                    </div>
                  </div>

                  {/* Generated Content Display */}
                  {generatedContent && generatedContent.trim() && (
                    <div
                      id="generated-content"
                      className="mt-4 p-6 bg-white border-2 border-blue-200 rounded-lg shadow-sm"
                    >
                      <div className="flex justify-between items-center mb-4">
                        <div>
                          <h4 className="text-lg font-semibold text-slate-900">
                            Your {selectedPlatform} Content
                          </h4>
                          <p className="text-sm text-slate-600">
                            Copy this content and post it on {selectedPlatform}
                          </p>
                        </div>
                        <Button
                          onClick={() => {
                            navigator.clipboard.writeText(generatedContent).then(() => {
                              toast({
                                title: "Copied!",
                                description: "Content copied to clipboard",
                              });
                            });
                          }}
                          className="bg-blue-600 hover:bg-blue-700"
                        >
                          📋 Copy Content
                        </Button>
                      </div>

                      <div className="bg-slate-50 border border-slate-200 rounded-lg p-4 mb-4">
                        <pre className="whitespace-pre-wrap text-sm text-slate-900 leading-relaxed font-sans">
                          {generatedContent}
                        </pre>
                      </div>

                      {currentStep === 1 && (
                        <Button
                          onClick={handlePostToSocial}
                          className="w-full bg-green-600 hover:bg-green-700"
                          size="lg"
                        >
                          Next: Post to {selectedPlatform} →
                        </Button>
                      )}
                    </div>
                  )}
                </div>

                {/* Step 3: Post to Platform */}
                {currentStep >= 2 && (
                  <div
                    className={cn(
                      "border-l-4 pl-4",
                      currentStep === 2 ? "border-purple-500" : "border-slate-300"
                    )}
                  >
                    <h3 className="text-lg font-semibold text-slate-900 mb-3">
                      Step 3: Post to {selectedPlatform}
                      <span className="ml-2 text-sm font-normal text-purple-600">
                        (Required to earn{" "}
                        {platforms.find((p) => p.name === selectedPlatform)?.earnings})
                      </span>
                    </h3>
                    <div className="bg-purple-50 p-6 rounded-lg border border-purple-200">
                      <div className="flex items-center justify-between mb-4">
                        <div>
                          <h4 className="font-semibold text-purple-800 mb-2">
                            Ready to post your content?
                          </h4>
                          <p className="text-sm text-purple-700">
                            Click the button below to open {selectedPlatform} in a new window and
                            post your content.
                          </p>
                        </div>
                        <div className="text-right">
                          <div className="text-2xl font-bold text-green-600">
                            {platforms.find((p) => p.name === selectedPlatform)?.earnings}
                          </div>
                          <div className="text-xs text-slate-500">potential reward</div>
                        </div>
                      </div>

                      <div className="flex gap-3">
                        <Button
                          onClick={() => {
                            const platform = platforms.find((p) => p.name === selectedPlatform);
                            if (platform) {
                              window.open(platform.url, "_blank");
                              setCurrentStep(3); // Move to step 4: Submit URL
                            }
                          }}
                          className="flex-1 bg-purple-600 hover:bg-purple-700"
                          size="lg"
                        >
                          <ExternalLink className="w-4 h-4 mr-2" />
                          Open {selectedPlatform}
                        </Button>
                        <Button onClick={() => setCurrentStep(3)} variant="outline" size="lg">
                          I'll post later →
                        </Button>
                      </div>

                      <div className="mt-4 text-xs text-purple-600 bg-purple-100 p-3 rounded">
                        💡 <strong>Tip:</strong> Copy your content first, then click "Open{" "}
                        {selectedPlatform}" to post it. Come back here to submit the URL for your
                        reward!
                      </div>
                    </div>
                  </div>
                )}

                {/* Step 4: Submit for Rewards */}
                {currentStep >= 3 && (
                  <div className="border-l-4 border-amber-500 pl-4">
                    <h3 className="text-lg font-semibold text-slate-900 mb-3">
                      Step 4: Submit for Rewards
                      <span className="ml-2 text-sm font-normal text-amber-600">
                        (Get {platforms.find((p) => p.name === selectedPlatform)?.earnings} for
                        approved posts)
                      </span>
                    </h3>
                    <p className="text-sm text-slate-600 mb-4">
                      After posting your content, paste the URL below to earn rewards
                    </p>
                    <div className="bg-blue-50 border border-blue-200 rounded-lg p-3 mb-4">
                      <p className="text-xs text-blue-800">
                        🔍 <strong>Smart Date Detection:</strong> We automatically extract the
                        posting date from your URL for accurate payment calculation. No manual date
                        entry needed!
                      </p>
                    </div>

                    <form
                      onSubmit={handleUrlSubmit}
                      className="space-y-4 bg-amber-50 p-4 rounded-lg"
                    >
                      <div>
                        <Label htmlFor="postUrl">Post URL from {selectedPlatform}</Label>
                        <Input
                          id="postUrl"
                          type="url"
                          placeholder={`Paste your ${selectedPlatform} post URL here...`}
                          value={postUrl}
                          onChange={(e) => setPostUrl(e.target.value)}
                        />
                      </div>

                      <Button
                        type="submit"
                        className="w-full bg-amber-600 hover:bg-amber-700"
                        disabled={submitContentMutation.isPending}
                      >
                        {submitContentMutation.isPending
                          ? "Submitting..."
                          : `Submit for ${
                              platforms.find((p) => p.name === selectedPlatform)?.earnings
                            } Reward`}
                      </Button>
                    </form>

                    <div className="mt-4 text-xs text-slate-500 bg-amber-50 p-3 rounded-lg">
                      <p>
                        <strong>Review Process:</strong> All submissions go through AI analysis
                        followed by manual review
                      </p>
                      <p>
                        <strong>Daily Limit:</strong> 5 submissions per day
                      </p>
                      <p>
                        <strong>Date Detection:</strong> Post dates are automatically extracted from
                        URLs for payment calculation
                      </p>
                    </div>
                  </div>
                )}
              </>
            )}
          </CardContent>
        </Card>

        {/* Content History */}
        <Card>
          <CardHeader>
            <CardTitle>Content Submissions</CardTitle>
          </CardHeader>
          <CardContent>
            {typedContentSubmissions.length === 0 ? (
              <div className="text-center py-8 text-slate-500">
                <Camera size={48} className="mx-auto mb-4 text-slate-300" />
                <p>No content submissions yet. Start creating to earn money!</p>
              </div>
            ) : (
              <div className="space-y-4">
                {typedContentSubmissions.map((submission: any) => (
                  <div key={submission.id} className="border border-slate-200 rounded-lg p-4">
                    <div className="flex items-center justify-between mb-2">
                      <div className="flex items-center space-x-2">
                        <span className="text-lg">{getPlatformIcon(submission.platform)}</span>
                        <span className="font-medium">
                          {submission.platform} - {submission.contentType}
                        </span>
                      </div>
                      {getStatusBadge(submission.status)}
                    </div>

                    <div className="text-sm text-slate-600 mb-2">
                      <a
                        href={submission.postUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-blue-600 hover:underline truncate block"
                      >
                        {submission.postUrl}
                      </a>
                    </div>

                    {/* AI Analysis Results */}
                    {submission.aiAnalysis && (
                      <div className="bg-blue-50 border border-blue-200 rounded-lg p-3 mb-3">
                        <div className="flex items-center justify-between mb-2">
                          <h4 className="text-sm font-medium text-blue-900">AI Analysis Results</h4>
                          <div className="text-xs text-blue-700">
                            Quality Score: {(submission.qualityScore * 100).toFixed(0)}%
                          </div>
                        </div>

                        {submission.aiAnalysis.analysis && (
                          <div className="grid grid-cols-2 md:grid-cols-5 gap-2 mb-2">
                            <div className="text-center">
                              <div className="text-xs text-blue-600">Relevance</div>
                              <div className="text-sm font-medium">
                                {submission.aiAnalysis.analysis.relevance}/10
                              </div>
                            </div>
                            <div className="text-center">
                              <div className="text-xs text-blue-600">Quality</div>
                              <div className="text-sm font-medium">
                                {submission.aiAnalysis.analysis.quality}/10
                              </div>
                            </div>
                            <div className="text-center">
                              <div className="text-xs text-blue-600">Engagement</div>
                              <div className="text-sm font-medium">
                                {submission.aiAnalysis.analysis.engagement}/10
                              </div>
                            </div>
                            <div className="text-center">
                              <div className="text-xs text-blue-600">Compliance</div>
                              <div className="text-sm font-medium">
                                {submission.aiAnalysis.analysis.compliance}/10
                              </div>
                            </div>
                            <div className="text-center">
                              <div className="text-xs text-blue-600">Professional</div>
                              <div className="text-sm font-medium">
                                {submission.aiAnalysis.analysis.professionalism}/10
                              </div>
                            </div>
                          </div>
                        )}

                        <p className="text-xs text-blue-800">{submission.aiAnalysis.feedback}</p>

                        {submission.autoApproved && (
                          <div className="mt-2 text-xs text-green-700 bg-green-100 px-2 py-1 rounded">
                            ✓ Automatically approved by AI
                          </div>
                        )}
                      </div>
                    )}

                    {submission.rejectionReason && (
                      <div className="text-sm text-red-600 bg-red-50 p-2 rounded mb-2">
                        <strong>Rejection reason:</strong> {submission.rejectionReason}
                      </div>
                    )}

                    <div className="flex items-center justify-between text-sm">
                      <div className="flex items-center space-x-4">
                        <span className="text-slate-500">
                          <Calendar size={14} className="inline mr-1" />
                          {format(new Date(submission.submissionDate), "MMM d, yyyy")}
                        </span>
                      </div>
                      <span
                        className={`font-semibold ${
                          submission.status === "APPROVED" ? "text-green-600" : "text-slate-500"
                        }`}
                      >
                        {submission.status === "APPROVED"
                          ? `£${submission.totalEarned}`
                          : getRewardAmount(submission.contentType)}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        {/* AI Analysis Explanation */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center space-x-2">
              <span>🤖</span>
              <span>How AI Analysis Works</span>
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
              <h4 className="font-medium text-blue-900 mb-2">Quality Assessment (5 Criteria)</h4>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-3 text-sm">
                <div className="text-center p-2 bg-white rounded border">
                  <div className="font-medium text-blue-700">Relevance</div>
                  <div className="text-xs text-blue-600 mt-1">
                    Educational content about studying, exams, or academic success
                  </div>
                  <div className="text-xs text-slate-500 mt-1">Weight: 25%</div>
                </div>
                <div className="text-center p-2 bg-white rounded border">
                  <div className="font-medium text-blue-700">Quality</div>
                  <div className="text-xs text-blue-600 mt-1">
                    Accuracy, usefulness, and overall content quality
                  </div>
                  <div className="text-xs text-slate-500 mt-1">Weight: 25%</div>
                </div>
                <div className="text-center p-2 bg-white rounded border">
                  <div className="font-medium text-blue-700">Engagement</div>
                  <div className="text-xs text-blue-600 mt-1">
                    Potential to engage and help the target audience
                  </div>
                  <div className="text-xs text-slate-500 mt-1">Weight: 20%</div>
                </div>
                <div className="text-center p-2 bg-white rounded border">
                  <div className="font-medium text-blue-700">Compliance</div>
                  <div className="text-xs text-blue-600 mt-1">
                    Adherence to platform guidelines and standards
                  </div>
                  <div className="text-xs text-slate-500 mt-1">Weight: 15%</div>
                </div>
                <div className="text-center p-2 bg-white rounded border">
                  <div className="font-medium text-blue-700">Professional</div>
                  <div className="text-xs text-blue-600 mt-1">
                    Professional presentation and brand alignment
                  </div>
                  <div className="text-xs text-slate-500 mt-1">Weight: 15%</div>
                </div>
              </div>
            </div>

            <div className="bg-amber-50 border border-amber-200 rounded-lg p-4">
              <h4 className="font-medium text-amber-900 mb-2">
                Payment Calculation Based on Post Age
              </h4>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-3 text-sm">
                <div className="text-center p-2 bg-white rounded border">
                  <div className="font-medium text-red-700">Same Day</div>
                  <div className="text-xs text-red-600 mt-1">Posted today</div>
                  <div className="text-lg font-bold text-red-600">20%</div>
                </div>
                <div className="text-center p-2 bg-white rounded border">
                  <div className="font-medium text-orange-700">1-2 Days</div>
                  <div className="text-xs text-orange-600 mt-1">Recently posted</div>
                  <div className="text-lg font-bold text-orange-600">40%</div>
                </div>
                <div className="text-center p-2 bg-white rounded border">
                  <div className="font-medium text-yellow-700">3-6 Days</div>
                  <div className="text-xs text-yellow-600 mt-1">Gaining traction</div>
                  <div className="text-lg font-bold text-yellow-600">70%</div>
                </div>
                <div className="text-center p-2 bg-white rounded border">
                  <div className="font-medium text-green-700">7+ Days</div>
                  <div className="text-xs text-green-600 mt-1">Proven performance</div>
                  <div className="text-lg font-bold text-green-600">100%</div>
                </div>
              </div>
              <p className="text-xs text-amber-700 mt-3">
                💡 <strong>Why?</strong> Content needs time to show real engagement and impact. Full
                rewards are given to posts that have demonstrated genuine reach and effectiveness.
              </p>
            </div>

            <div className="bg-green-50 border border-green-200 rounded-lg p-4">
              <h4 className="font-medium text-green-900 mb-2">Auto-Approval Criteria</h4>
              <div className="text-sm text-green-800">
                <p className="mb-2">
                  <strong>Content is automatically approved when:</strong>
                </p>
                <ul className="space-y-1 ml-4">
                  <li>• All AI scores are 7+ out of 10</li>
                  <li>• Clearly educational or study-related content</li>
                  <li>• Professional presentation</li>
                  <li>• No concerning content detected</li>
                  <li>• Overall quality score ≥ 70%</li>
                </ul>
                <p className="mt-2 text-xs">Otherwise, content goes through manual admin review.</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </>
  );
}
