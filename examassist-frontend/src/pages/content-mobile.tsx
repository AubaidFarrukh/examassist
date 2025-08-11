/** @format */

import { useAuth } from "@/hooks/useAuth";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Camera,
  ArrowLeft,
  Upload,
  Calendar,
  Star,
  CheckCircle,
  XCircle,
  Clock,
  Zap,
} from "lucide-react";
import { useState, useEffect } from "react";
import { useToast } from "@/hooks/use-toast";
import { format } from "date-fns";
import { apiRequest } from "@/lib/queryClient";
import { Link } from "wouter";
import { SiTiktok, SiX, SiInstagram, SiYoutube } from "react-icons/si";

const platformOptions = [
  {
    value: "TikTok",
    label: "TikTok",
    icon: SiTiktok,
    reward: "£15-£25",
    color: "from-pink-500 to-red-500",
    bgColor: "bg-pink-50",
    textColor: "text-pink-600",
  },
  {
    value: "Instagram",
    label: "Instagram",
    icon: SiInstagram,
    reward: "£15-£25",
    color: "from-purple-500 to-pink-500",
    bgColor: "bg-purple-50",
    textColor: "text-purple-600",
  },
  {
    value: "Twitter",
    label: "Twitter",
    icon: SiX,
    reward: "£10-£15",
    color: "from-blue-400 to-blue-600",
    bgColor: "bg-blue-50",
    textColor: "text-blue-600",
  },
  {
    value: "YouTube",
    label: "YouTube",
    icon: SiYoutube,
    reward: "£25-£50",
    color: "from-red-500 to-red-600",
    bgColor: "bg-red-50",
    textColor: "text-red-600",
  },
];

export default function Content() {
  const { user } = useAuth();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [url, setUrl] = useState("");
  const [description, setDescription] = useState("");
  const [platform, setPlatform] = useState("");
  const [postDate, setPostDate] = useState("");

  const { data: contentSubmissions = [], isLoading } = useQuery({
    queryKey: ["/api/content/user", (user as any)?.id],
    enabled: !!(user as any)?.id,
  });

  const submitContentMutation = useMutation({
    mutationFn: async (data: any) => {
      return await apiRequest("POST", "/api/content/submit", data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/content/user"] });
      setUrl("");
      setDescription("");
      setPlatform("");
      setPostDate("");
      toast({
        title: "Content Submitted!",
        description: "Your content is being reviewed by our AI system",
      });
    },
    onError: (error: any) => {
      toast({
        title: "Submission Failed",
        description: error.message || "Unable to submit content. Please try again.",
        variant: "destructive",
      });
    },
  });

  const handleSubmit = async () => {
    if (!url || !description || !platform || !postDate) {
      toast({
        title: "Missing Information",
        description: "Please fill in all fields",
        variant: "destructive",
      });
      return;
    }

    // Validate post date is not in the future
    const selectedDate = new Date(postDate);
    const today = new Date();
    today.setHours(23, 59, 59, 999); // End of today

    if (selectedDate > today) {
      toast({
        title: "Invalid Date",
        description: "Post date cannot be in the future",
        variant: "destructive",
      });
      return;
    }

    submitContentMutation.mutate({
      url,
      description,
      platform,
      postDate: selectedDate.toISOString(),
    });
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case "APPROVED":
        return <CheckCircle size={16} className="text-green-600" />;
      case "REJECTED":
        return <XCircle size={16} className="text-red-600" />;
      default:
        return <Clock size={16} className="text-yellow-600" />;
    }
  };

  const getStatusBadge = (submission: any) => {
    switch (submission.status) {
      case "APPROVED":
        return (
          <Badge className="bg-green-100 text-green-800">
            Approved - £{submission.rewardAmount}
          </Badge>
        );
      case "REJECTED":
        return <Badge className="bg-red-100 text-red-800">Rejected</Badge>;
      default:
        return <Badge className="bg-yellow-100 text-yellow-800">Under Review</Badge>;
    }
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-purple-50 via-pink-50 to-orange-50 flex items-center justify-center">
        <div className="animate-spin rounded-full h-16 w-16 border-b-2 border-purple-600"></div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-purple-50 via-pink-50 to-orange-50">
      {/* Header */}
      <div className="sticky top-0 z-10 bg-white/80 backdrop-blur-sm border-b border-white/20">
        <div className="flex items-center justify-between p-4">
          <Link href="/">
            <Button variant="ghost" size="sm">
              <ArrowLeft size={16} className="mr-2" />
              Back
            </Button>
          </Link>
          <h1 className="text-xl font-bold bg-gradient-to-r from-purple-600 to-pink-600 bg-clip-text text-transparent">
            Submit Content
          </h1>
          <div className="w-16"></div>
        </div>
      </div>

      <div className="p-4 space-y-4 max-w-md mx-auto">
        {/* Platform Selection */}
        <Card className="bg-white/60 backdrop-blur-sm border border-white/20">
          <CardHeader className="pb-3">
            <CardTitle className="flex items-center text-slate-800">
              <Camera size={20} className="mr-2 text-purple-600" />
              Choose Platform
            </CardTitle>
          </CardHeader>
          <CardContent className="pt-0">
            <div className="grid grid-cols-2 gap-3">
              {platformOptions.map((option) => {
                const Icon = option.icon;
                return (
                  <button
                    key={option.value}
                    onClick={() => setPlatform(option.value)}
                    className={`p-4 rounded-xl border-2 transition-all ${
                      platform === option.value
                        ? `border-purple-500 bg-gradient-to-r ${option.color} text-white shadow-lg`
                        : `border-white/30 ${option.bgColor} hover:border-purple-300`
                    }`}
                  >
                    <div className="text-center">
                      <Icon
                        size={24}
                        className={`mx-auto mb-2 ${
                          platform === option.value ? "text-white" : option.textColor
                        }`}
                      />
                      <div
                        className={`text-sm font-medium ${
                          platform === option.value ? "text-white" : "text-slate-800"
                        }`}
                      >
                        {option.label}
                      </div>
                      <div
                        className={`text-xs ${
                          platform === option.value ? "text-white/80" : "text-slate-500"
                        }`}
                      >
                        {option.reward}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          </CardContent>
        </Card>

        {/* Content Details */}
        <Card className="bg-white/60 backdrop-blur-sm border border-white/20">
          <CardHeader className="pb-3">
            <CardTitle className="flex items-center text-slate-800">
              <Upload size={20} className="mr-2 text-green-600" />
              Content Details
            </CardTitle>
          </CardHeader>
          <CardContent className="pt-0 space-y-4">
            <div>
              <Label className="text-sm font-medium text-slate-700 mb-2 block">Post URL *</Label>
              <Input
                type="url"
                placeholder="https://..."
                value={url}
                onChange={(e) => setUrl(e.target.value)}
                className="bg-white/70"
              />
            </div>

            <div>
              <Label className="text-sm font-medium text-slate-700 mb-2 block">Post Date *</Label>
              <Input
                type="date"
                value={postDate}
                onChange={(e) => setPostDate(e.target.value)}
                max={format(new Date(), "yyyy-MM-dd")}
                className="bg-white/70"
              />
            </div>

            <div>
              <Label className="text-sm font-medium text-slate-700 mb-2 block">Description *</Label>
              <Textarea
                placeholder="Describe your study content and journey..."
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                className="bg-white/70 min-h-[80px]"
              />
            </div>
          </CardContent>
        </Card>

        {/* AI Analysis Info */}
        <Card className="bg-gradient-to-r from-blue-500 to-purple-600 text-white border-0 shadow-lg">
          <CardContent className="p-4">
            <div className="flex items-center mb-3">
              <Zap size={20} className="mr-2" />
              <h3 className="font-semibold">AI Review Process</h3>
            </div>
            <div className="space-y-2 text-sm text-blue-100">
              <div className="flex items-center">
                <Star size={14} className="mr-2 flex-shrink-0" />
                <span>Quality score ≥70% = Instant approval</span>
              </div>
              <div className="flex items-center">
                <Star size={14} className="mr-2 flex-shrink-0" />
                <span>Educational content earns more</span>
              </div>
              <div className="flex items-center">
                <Star size={14} className="mr-2 flex-shrink-0" />
                <span>Payment increases with post age</span>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Submit Button */}
        <Button
          onClick={handleSubmit}
          disabled={
            submitContentMutation.isPending || !platform || !url || !description || !postDate
          }
          className="w-full bg-gradient-to-r from-purple-500 to-pink-500 hover:from-purple-600 hover:to-pink-600 py-3"
        >
          <Upload size={16} className="mr-2" />
          {submitContentMutation.isPending ? "Submitting..." : "Submit for Review"}
        </Button>

        {/* Recent Submissions */}
        {((contentSubmissions as any[]) || []).length > 0 && (
          <Card className="bg-white/60 backdrop-blur-sm border border-white/20">
            <CardHeader className="pb-3">
              <CardTitle className="flex items-center text-slate-800">
                <Calendar size={20} className="mr-2 text-green-500" />
                Recent Submissions
              </CardTitle>
            </CardHeader>
            <CardContent className="pt-0">
              <div className="space-y-3">
                {((contentSubmissions as any[]) || []).slice(0, 5).map((submission: any) => (
                  <div key={submission.id} className="flex items-center justify-between">
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center mb-1">
                        {getStatusIcon(submission.status)}
                        <span className="text-sm font-medium text-slate-800 ml-2 truncate">
                          {submission.platform} Post
                        </span>
                      </div>
                      <p className="text-xs text-slate-500">
                        {format(new Date(submission.submissionDate), "MMM d")}
                      </p>
                    </div>
                    <div className="ml-2">{getStatusBadge(submission)}</div>
                  </div>
                ))}
              </div>
              {((contentSubmissions as any[]) || []).length > 5 && (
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

        {/* No submissions state */}
        {((contentSubmissions as any[]) || []).length === 0 && (
          <Card className="bg-white/60 backdrop-blur-sm border border-white/20">
            <CardContent className="p-6 text-center">
              <div className="w-16 h-16 bg-purple-100 rounded-full flex items-center justify-center mx-auto mb-4">
                <Camera size={32} className="text-purple-500" />
              </div>
              <h3 className="font-semibold text-slate-800 mb-2">Start Creating!</h3>
              <p className="text-sm text-slate-600">
                Share your study journey and earn money for quality content!
              </p>
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  );
}
