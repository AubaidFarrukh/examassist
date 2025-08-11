/** @format */

import { useAuth } from "@/hooks/useAuth";
import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { format } from "date-fns";

export default function ContentHistory() {
  const { user } = useAuth();

  const { data: contentSubmissions = [] } = useQuery({
    queryKey: ["/api/content/user", user?.id],
    enabled: !!user?.id,
  });

  const recentSubmissions = ((contentSubmissions as any[]) || []).slice(0, 3);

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

  return (
    <Card>
      <CardHeader>
        <CardTitle>Content Submissions</CardTitle>
        <p className="text-sm text-slate-500">Last 30 days</p>
      </CardHeader>
      <CardContent>
        {recentSubmissions.length === 0 ? (
          <div className="text-center py-8 text-slate-500">
            <p>No content submissions yet.</p>
          </div>
        ) : (
          <div className="space-y-4">
            {recentSubmissions.map((content: any) => (
              <div key={content.id} className="border border-slate-200 rounded-lg p-4">
                <div className="flex items-center justify-between mb-2">
                  <div className="flex items-center space-x-2">
                    <span className="text-lg">{getPlatformIcon(content.platform)}</span>
                    <span className="text-sm font-medium text-slate-900">
                      {content.platform} Post
                    </span>
                  </div>
                  {getStatusBadge(content.status)}
                </div>
                <p className="text-xs text-slate-500 mb-2">{content.contentType}</p>
                <div className="flex items-center justify-between">
                  <span className="text-sm text-slate-600">
                    {format(new Date(content.submissionDate), "MMM d, yyyy")}
                  </span>
                  <span
                    className={`text-sm font-semibold ${
                      content.status === "APPROVED" ? "text-green-600" : "text-slate-500"
                    }`}
                  >
                    {content.status === "APPROVED"
                      ? `£${content.totalEarned}`
                      : content.status === "REJECTED"
                      ? "Rejected"
                      : "Under Review"}
                  </span>
                </div>
              </div>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
