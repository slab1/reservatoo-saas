
import { useState } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import { 
  MessageSquare, 
  Share2, 
  Heart, 
  Eye,
  Calendar,
  Image,
  Video,
  Bookmark,
  TrendingUp,
  Users,
  Plus,
  Link as LinkIcon
} from "lucide-react";
import { 
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

export function SocialMediaManager({ restaurantId }: { restaurantId: string }) {
  const [isCreatePostOpen, setIsCreatePostOpen] = useState(false);
  const [postData, setPostData] = useState({
    content: "",
    platform: "instagram",
    schedule_time: "",
    image_url: "",
  });

  const { toast } = useToast();

  // Mock data for social media posts
  const socialPosts = [
    {
      id: "1",
      content: "Fresh pasta made daily! 🍝 Come taste the difference at our Italian kitchen.",
      platform: "instagram",
      status: "published",
      likes: 142,
      comments: 23,
      shares: 8,
      reach: 1250,
      created_at: "2024-01-15",
      image_url: "/placeholder.svg",
    },
    {
      id: "2",
      content: "Weekend special: 20% off all wine pairings! 🍷",
      platform: "facebook",
      status: "scheduled",
      likes: 89,
      comments: 12,
      shares: 15,
      reach: 890,
      created_at: "2024-01-14",
    },
    {
      id: "3",
      content: "Behind the scenes: Our chef preparing tonight's special!",
      platform: "tiktok",
      status: "published",
      likes: 324,
      comments: 45,
      shares: 67,
      reach: 3200,
      created_at: "2024-01-13",
      image_url: "/placeholder.svg",
    },
  ];

  const socialStats = {
    instagram: { followers: 2450, engagement: "4.2%" },
    facebook: { followers: 1890, engagement: "3.8%" },
    tiktok: { followers: 890, engagement: "6.1%" },
    twitter: { followers: 567, engagement: "2.9%" },
  };

  const handleCreatePost = () => {
    // In a real app, this would save to the database
    toast({ title: "Post created successfully!" });
    setIsCreatePostOpen(false);
    setPostData({
      content: "",
      platform: "instagram",
      schedule_time: "",
      image_url: "",
    });
  };

  const getPlatformIcon = (platform: string) => {
    switch (platform) {
      case "instagram": return "📷";
      case "facebook": return "📘";
      case "tiktok": return "🎵";
      case "twitter": return "🐦";
      default: return "📱";
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case "published": return "bg-green-100 text-green-800";
      case "scheduled": return "bg-blue-100 text-blue-800";
      case "draft": return "bg-gray-100 text-gray-800";
      default: return "bg-gray-100 text-gray-800";
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-2xl font-bold flex items-center gap-2">
            <MessageSquare className="h-6 w-6" />
            Social Media Management
          </h2>
          <p className="text-muted-foreground">
            Manage your social media presence and engage with customers
          </p>
        </div>
        
        <Dialog open={isCreatePostOpen} onOpenChange={setIsCreatePostOpen}>
          <DialogTrigger asChild>
            <Button>
              <Plus className="h-4 w-4 mr-2" />
              Create Post
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-2xl">
            <DialogHeader>
              <DialogTitle>Create Social Media Post</DialogTitle>
              <DialogDescription>
                Create engaging content for your social media platforms
              </DialogDescription>
            </DialogHeader>
            
            <div className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="platform">Platform</Label>
                <Select
                  value={postData.platform}
                  onValueChange={(value) => setPostData(prev => ({ ...prev, platform: value }))}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="instagram">📷 Instagram</SelectItem>
                    <SelectItem value="facebook">📘 Facebook</SelectItem>
                    <SelectItem value="tiktok">🎵 TikTok</SelectItem>
                    <SelectItem value="twitter">🐦 Twitter</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label htmlFor="content">Post Content</Label>
                <Textarea
                  id="content"
                  value={postData.content}
                  onChange={(e) => setPostData(prev => ({ ...prev, content: e.target.value }))}
                  placeholder="What's happening at your restaurant today?"
                  rows={4}
                />
                <p className="text-sm text-muted-foreground">
                  {postData.content.length}/280 characters
                </p>
              </div>

              <div className="space-y-2">
                <Label htmlFor="image_url">Image URL (Optional)</Label>
                <Input
                  id="image_url"
                  value={postData.image_url}
                  onChange={(e) => setPostData(prev => ({ ...prev, image_url: e.target.value }))}
                  placeholder="https://example.com/image.jpg"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="schedule_time">Schedule Time (Optional)</Label>
                <Input
                  id="schedule_time"
                  type="datetime-local"
                  value={postData.schedule_time}
                  onChange={(e) => setPostData(prev => ({ ...prev, schedule_time: e.target.value }))}
                />
              </div>
            </div>

            <DialogFooter>
              <Button variant="outline" onClick={() => setIsCreatePostOpen(false)}>
                Save as Draft
              </Button>
              <Button onClick={handleCreatePost}>
                {postData.schedule_time ? "Schedule Post" : "Post Now"}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>

      {/* Social Media Stats */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {Object.entries(socialStats).map(([platform, stats]) => (
          <Card key={platform}>
            <CardContent className="p-6">
              <div className="flex items-center justify-between mb-2">
                <span className="text-2xl">{getPlatformIcon(platform)}</span>
                <Badge variant="outline" className="capitalize">{platform}</Badge>
              </div>
              <div className="space-y-1">
                <p className="text-2xl font-bold">{stats.followers.toLocaleString()}</p>
                <p className="text-sm text-muted-foreground">Followers</p>
                <p className="text-sm text-green-600 font-medium">
                  {stats.engagement} engagement
                </p>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Recent Posts */}
      <Card>
        <CardHeader>
          <CardTitle>Recent Posts</CardTitle>
          <CardDescription>Your latest social media activity</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-6">
            {socialPosts.map((post) => (
              <div key={post.id} className="border rounded-lg p-4">
                <div className="flex items-start justify-between mb-3">
                  <div className="flex items-center gap-2">
                    <span className="text-lg">{getPlatformIcon(post.platform)}</span>
                    <Badge className={getStatusColor(post.status)}>
                      {post.status}
                    </Badge>
                    <span className="text-sm text-muted-foreground">
                      {new Date(post.created_at).toLocaleDateString()}
                    </span>
                  </div>
                  <Button variant="ghost" size="sm">
                    <LinkIcon className="h-4 w-4" />
                  </Button>
                </div>
                
                <p className="mb-3 text-sm">{post.content}</p>
                
                {post.image_url && (
                  <div className="mb-3">
                    <img
                      src={post.image_url}
                      alt="Post content"
                      className="w-full h-32 object-cover rounded-lg"
                    />
                  </div>
                )}
                
                <div className="grid grid-cols-4 gap-4 text-center">
                  <div className="flex items-center justify-center gap-1">
                    <Heart className="h-4 w-4 text-red-500" />
                    <span className="text-sm">{post.likes}</span>
                  </div>
                  <div className="flex items-center justify-center gap-1">
                    <MessageSquare className="h-4 w-4 text-blue-500" />
                    <span className="text-sm">{post.comments}</span>
                  </div>
                  <div className="flex items-center justify-center gap-1">
                    <Share2 className="h-4 w-4 text-green-500" />
                    <span className="text-sm">{post.shares}</span>
                  </div>
                  <div className="flex items-center justify-center gap-1">
                    <Eye className="h-4 w-4 text-purple-500" />
                    <span className="text-sm">{post.reach}</span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Content Ideas */}
      <Card>
        <CardHeader>
          <CardTitle>Content Ideas</CardTitle>
          <CardDescription>Boost engagement with these proven content types</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            <div className="border rounded-lg p-4">
              <div className="flex items-center gap-2 mb-2">
                <Image className="h-5 w-5 text-blue-600" />
                <h4 className="font-semibold">Behind the Scenes</h4>
              </div>
              <p className="text-sm text-muted-foreground">
                Show your kitchen, staff at work, or food preparation process
              </p>
            </div>
            
            <div className="border rounded-lg p-4">
              <div className="flex items-center gap-2 mb-2">
                <Users className="h-5 w-5 text-green-600" />
                <h4 className="font-semibold">Customer Spotlights</h4>
              </div>
              <p className="text-sm text-muted-foreground">
                Feature happy customers and their favorite dishes
              </p>
            </div>
            
            <div className="border rounded-lg p-4">
              <div className="flex items-center gap-2 mb-2">
                <Calendar className="h-5 w-5 text-purple-600" />
                <h4 className="font-semibold">Daily Specials</h4>
              </div>
              <p className="text-sm text-muted-foreground">
                Highlight today's special menu items and limited offers
              </p>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
