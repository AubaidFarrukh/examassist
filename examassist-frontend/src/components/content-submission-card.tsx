import { useAuth } from "@/hooks/useAuth";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Camera } from "lucide-react";
import { useState } from "react";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";
import { isUnauthorizedError } from "@/lib/authUtils";

export default function ContentSubmissionCard() {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  
  const [platform, setPlatform] = useState("");
  const [contentType, setContentType] = useState("");
  const [postUrl, setPostUrl] = useState("");

  const submitContentMutation = useMutation({
    mutationFn: async (data: any) => {
      return apiRequest("POST", "/api/content/submit", data);
    },
    onSuccess: () => {
      toast({
        title: "Success!",
        description: "Content submitted for review",
      });
      // Reset form
      setPlatform("");
      setContentType("");
      setPostUrl("");
      // Refresh content list
      queryClient.invalidateQueries({ queryKey: ['/api/content/user'] });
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

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!platform || !contentType || !postUrl) {
      toast({
        title: "Error",
        description: "Please fill in all fields",
        variant: "destructive",
      });
      return;
    }

    submitContentMutation.mutate({
      platform,
      contentType,
      postUrl,
    });
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center space-x-2">
          <Camera className="text-amber-500" size={20} />
          <span>Submit Content</span>
        </CardTitle>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <Label htmlFor="platform">Platform</Label>
            <Select value={platform} onValueChange={setPlatform}>
              <SelectTrigger>
                <SelectValue placeholder="Select platform" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="Instagram">Instagram</SelectItem>
                <SelectItem value="TikTok">TikTok</SelectItem>
                <SelectItem value="Twitter">Twitter</SelectItem>
                <SelectItem value="YouTube">YouTube</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div>
            <Label htmlFor="contentType">Content Type</Label>
            <Select value={contentType} onValueChange={setContentType}>
              <SelectTrigger>
                <SelectValue placeholder="Select content type" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="Short-Form">Short-Form (£15)</SelectItem>
                <SelectItem value="Long-Form">Long-Form (£25)</SelectItem>
                <SelectItem value="Educational-Video">Educational-Video (£50)</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div>
            <Label htmlFor="postUrl">Post URL</Label>
            <Input
              id="postUrl"
              type="url"
              placeholder="https://instagram.com/p/..."
              value={postUrl}
              onChange={(e) => setPostUrl(e.target.value)}
            />
          </div>

          <Button 
            type="submit" 
            className="w-full bg-amber-500 hover:bg-amber-600"
            disabled={submitContentMutation.isPending}
          >
            {submitContentMutation.isPending ? "Submitting..." : "Submit for Review"}
          </Button>
        </form>

        <div className="mt-4 text-xs text-slate-500 bg-amber-50 p-3 rounded-lg">
          <p><strong>Limit:</strong> 5 submissions per day</p>
          <p>Content will be reviewed within 24 hours</p>
        </div>
      </CardContent>
    </Card>
  );
}
