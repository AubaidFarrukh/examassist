import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { 
  SiInstagram, 
  SiTiktok, 
  SiX, 
  SiYoutube 
} from "react-icons/si";

interface Platform {
  id: string;
  name: string;
  icon: React.ComponentType<{ className?: string }>;
  contentTypes: string[];
  rewards: Record<string, string>;
  color: string;
  bgColor: string;
}

const platforms: Platform[] = [
  {
    id: "instagram",
    name: "Instagram",
    icon: SiInstagram,
    contentTypes: ["Post"],
    rewards: { "Post": "£12" },
    color: "text-pink-600",
    bgColor: "bg-pink-50 hover:bg-pink-100",
  },
  {
    id: "tiktok",
    name: "TikTok",
    icon: SiTiktok,
    contentTypes: ["Short Video"],
    rewards: { "Short Video": "£15" },
    color: "text-black",
    bgColor: "bg-gray-50 hover:bg-gray-100",
  },
  {
    id: "twitter",
    name: "Twitter",
    icon: SiX,
    contentTypes: ["Tweet Thread"],
    rewards: { "Tweet Thread": "£20" },
    color: "text-blue-500",
    bgColor: "bg-blue-50 hover:bg-blue-100",
  },
  {
    id: "youtube",
    name: "YouTube",
    icon: SiYoutube,
    contentTypes: ["Educational Video"],
    rewards: { "Educational Video": "£50" },
    color: "text-red-600",
    bgColor: "bg-red-50 hover:bg-red-100",
  },
];

interface PlatformSelectorProps {
  selectedPlatform: string;
  selectedContentType: string;
  onPlatformChange: (platform: string, contentType: string) => void;
}

export default function PlatformSelector({ 
  selectedPlatform, 
  selectedContentType, 
  onPlatformChange 
}: PlatformSelectorProps) {
  const selectedPlatformData = platforms.find(p => p.id === selectedPlatform);

  return (
    <div className="space-y-4">
      <div>
        <label className="text-sm font-medium mb-3 block">Select Platform</label>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          {platforms.map((platform) => {
            const Icon = platform.icon;
            const isSelected = selectedPlatform === platform.id;
            
            return (
              <Card 
                key={platform.id}
                className={`cursor-pointer transition-all ${
                  isSelected 
                    ? `ring-2 ring-primary ${platform.bgColor}` 
                    : `${platform.bgColor} border-gray-200`
                }`}
                onClick={() => {
                  // Auto-select first content type when platform changes
                  onPlatformChange(platform.id, platform.contentTypes[0]);
                }}
              >
                <CardContent className="p-4 text-center">
                  <Icon className={`w-8 h-8 mx-auto mb-2 ${platform.color}`} />
                  <p className="text-sm font-medium">{platform.name}</p>
                </CardContent>
              </Card>
            );
          })}
        </div>
      </div>

      {selectedPlatformData && (
        <div className="bg-blue-50 p-4 rounded-lg">
          <p className="text-sm text-blue-800 mb-2">
            <strong>Selected:</strong> {selectedPlatformData.name} - {selectedContentType}
          </p>
          <p className="text-sm text-blue-600">
            <strong>Reward:</strong> {selectedPlatformData.rewards[selectedContentType]}
          </p>
        </div>
      )}
    </div>
  );
}