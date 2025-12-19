import React, { useState } from 'react';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { base44 } from '@/api/base44Client';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Checkbox } from '@/components/ui/checkbox';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter
} from '@/components/ui/dialog';
import { 
  Plus, Edit2, Trash2, MessageSquare, Image, 
  MapPin, Globe, Heart, Send, MessageCircle, AlertTriangle, Megaphone
} from 'lucide-react';
import { format, parseISO } from 'date-fns';
import { toArray } from '@/lib/utils';

export default function CommunityManager() {
  const [activeTab, setActiveTab] = useState('posts');
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [isAnnouncementOpen, setIsAnnouncementOpen] = useState(false);
  const [replyingTo, setReplyingTo] = useState(null);
  const [replyText, setReplyText] = useState('');
  const [formData, setFormData] = useState({
    title: '',
    content: '',
    location_id: '',
    target_all_locations: true,
    image_url: ''
  });
  const [announcementData, setAnnouncementData] = useState({
    title: '',
    content: '',
    type: 'general',
    location_id: '',
    target_all_locations: true
  });
  const [uploading, setUploading] = useState(false);
  const queryClient = useQueryClient();

  const { data: postsRaw } = useQuery({
    queryKey: ['admin-posts'],
    queryFn: () => base44.entities.CommunityPost.list('-created_date')
  });

  const { data: announcementsRaw } = useQuery({
    queryKey: ['admin-announcements'],
    queryFn: () => base44.entities.Announcement.filter({ is_active: true }, '-created_date')
  });

  const { data: locationsRaw } = useQuery({
    queryKey: ['admin-locations'],
    queryFn: () => base44.entities.CampLocation.list()
  });
  const posts = toArray(postsRaw);
  const announcements = toArray(announcementsRaw);
  const locations = toArray(locationsRaw);

  const createMutation = useMutation({
    mutationFn: async (data) => {
      const user = await base44.auth.me();
      return base44.entities.CommunityPost.create({
        ...data,
        author_email: user.email,
        author_name: user.full_name || 'Camp Director',
        likes_count: 0,
        liked_by: [],
        replies: []
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries(['admin-posts']);
      setIsDialogOpen(false);
      resetForm();
    }
  });

  const createAnnouncementMutation = useMutation({
    mutationFn: (data) => base44.entities.Announcement.create(data),
    onSuccess: () => {
      queryClient.invalidateQueries(['admin-announcements']);
      setIsAnnouncementOpen(false);
      setAnnouncementData({
        title: '',
        content: '',
        type: 'general',
        location_id: '',
        target_all_locations: true
      });
    }
  });

  const replyMutation = useMutation({
    mutationFn: async ({ postId, reply }) => {
      const post = posts.find(p => p.id === postId);
      const user = await base44.auth.me();
      const newReply = {
        author_email: user.email,
        author_name: user.full_name || 'Admin',
        content: reply,
        created_date: new Date().toISOString()
      };
      return base44.entities.CommunityPost.update(postId, {
        replies: [...(post.replies || []), newReply]
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries(['admin-posts']);
      setReplyingTo(null);
      setReplyText('');
    }
  });

  const deleteMutation = useMutation({
    mutationFn: (id) => base44.entities.CommunityPost.delete(id),
    onSuccess: () => queryClient.invalidateQueries(['admin-posts'])
  });

  const deleteAnnouncementMutation = useMutation({
    mutationFn: (id) => base44.entities.Announcement.update(id, { is_active: false }),
    onSuccess: () => queryClient.invalidateQueries(['admin-announcements'])
  });

  const resetForm = () => {
    setFormData({
      title: '',
      content: '',
      location_id: '',
      target_all_locations: true,
      image_url: ''
    });
  };

  const handleImageUpload = async (file) => {
    if (!file) return;
    setUploading(true);
    try {
      const { file_url } = await base44.integrations.Core.UploadFile({ file });
      setFormData({ ...formData, image_url: file_url });
    } catch (error) {
      console.error('Upload failed:', error);
    }
    setUploading(false);
  };

  const getLocationName = (id) => {
    return locations.find(l => l.id === id)?.name || 'All Locations';
  };

  const getAnnouncementIcon = (type) => {
    switch (type) {
      case 'emergency': return <AlertTriangle className="w-5 h-5 text-red-500" />;
      case 'weather_alert': return <AlertTriangle className="w-5 h-5 text-amber-500" />;
      case 'schedule_change': return <MessageSquare className="w-5 h-5 text-blue-500" />;
      default: return <Megaphone className="w-5 h-5 text-gray-500" />;
    }
  };

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold text-gray-900">Community Management</h1>

      <Tabs value={activeTab} onValueChange={setActiveTab}>
        <TabsList>
          <TabsTrigger value="posts">Community Posts</TabsTrigger>
          <TabsTrigger value="announcements">Announcements</TabsTrigger>
        </TabsList>

        {/* POSTS TAB */}
        <TabsContent value="posts" className="space-y-6">
          <div className="flex justify-end">
            <Button 
              className="bg-orange-500 hover:bg-orange-600"
              onClick={() => {
                resetForm();
                setIsDialogOpen(true);
              }}
            >
              <Plus className="w-4 h-4 mr-2" />
              New Post
            </Button>
          </div>

          <div className="space-y-4">
            {posts.map(post => (
              <Card key={post.id} className="border-0 shadow-md">
                {post.image_url && (
                  <div className="aspect-video bg-gray-100">
                    <img src={post.image_url} alt="" className="w-full h-full object-cover" />
                  </div>
                )}
                <CardContent className="p-6">
                  <div className="flex items-start justify-between mb-3">
                    <div className="flex-1">
                      <h3 className="font-semibold text-lg text-gray-900">{post.title}</h3>
                      <p className="text-sm text-gray-500">
                        by {post.author_name} • {format(parseISO(post.created_date), 'MMM d, yyyy')}
                      </p>
                    </div>
                    <Button 
                      variant="ghost" 
                      size="icon" 
                      className="text-red-500 hover:text-red-600"
                      onClick={() => deleteMutation.mutate(post.id)}
                    >
                      <Trash2 className="w-4 h-4" />
                    </Button>
                  </div>
                  
                  <p className="text-gray-700 mb-4">{post.content}</p>
                  
                  <div className="flex items-center gap-4 text-sm text-gray-500 mb-4">
                    {post.target_all_locations ? (
                      <span className="flex items-center gap-1">
                        <Globe className="w-4 h-4" />
                        All Locations
                      </span>
                    ) : (
                      <span className="flex items-center gap-1">
                        <MapPin className="w-4 h-4" />
                        {getLocationName(post.location_id)}
                      </span>
                    )}
                    <span className="flex items-center gap-1">
                      <Heart className="w-4 h-4" />
                      {post.likes_count || 0} likes
                    </span>
                    <span className="flex items-center gap-1">
                      <MessageCircle className="w-4 h-4" />
                      {post.replies?.length || 0} replies
                    </span>
                  </div>

                  {/* Replies */}
                  {post.replies && post.replies.length > 0 && (
                    <div className="mt-4 pt-4 border-t space-y-3">
                      {post.replies.map((reply, idx) => (
                        <div key={idx} className="bg-gray-50 rounded-lg p-3">
                          <p className="text-sm font-medium text-gray-900">{reply.author_name}</p>
                          <p className="text-sm text-gray-700 mt-1">{reply.content}</p>
                          <p className="text-xs text-gray-400 mt-1">
                            {format(parseISO(reply.created_date), 'MMM d, h:mm a')}
                          </p>
                        </div>
                      ))}
                    </div>
                  )}

                  {/* Reply Input */}
                  {replyingTo === post.id ? (
                    <div className="mt-4 pt-4 border-t">
                      <div className="flex gap-2">
                        <Input
                          placeholder="Write a reply..."
                          value={replyText}
                          onChange={(e) => setReplyText(e.target.value)}
                          onKeyPress={(e) => e.key === 'Enter' && replyMutation.mutate({ postId: post.id, reply: replyText })}
                        />
                        <Button
                          size="sm"
                          onClick={() => replyMutation.mutate({ postId: post.id, reply: replyText })}
                          disabled={!replyText.trim()}
                          className="bg-orange-500 hover:bg-orange-600"
                        >
                          <Send className="w-4 h-4" />
                        </Button>
                        <Button size="sm" variant="outline" onClick={() => setReplyingTo(null)}>
                          Cancel
                        </Button>
                      </div>
                    </div>
                  ) : (
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => setReplyingTo(post.id)}
                      className="mt-2"
                    >
                      <MessageCircle className="w-4 h-4 mr-2" />
                      Reply
                    </Button>
                  )}
                </CardContent>
              </Card>
            ))}
          </div>

          {posts.length === 0 && (
            <Card className="border-0 shadow-md">
              <CardContent className="py-12 text-center">
                <MessageSquare className="w-12 h-12 mx-auto mb-3 text-gray-300" />
                <p className="text-gray-500">No community posts yet</p>
              </CardContent>
            </Card>
          )}
        </TabsContent>

        {/* ANNOUNCEMENTS TAB */}
        <TabsContent value="announcements" className="space-y-6">
          <div className="flex justify-end">
            <Button 
              className="bg-red-500 hover:bg-red-600"
              onClick={() => setIsAnnouncementOpen(true)}
            >
              <Megaphone className="w-4 h-4 mr-2" />
              New Announcement
            </Button>
          </div>

          <div className="space-y-4">
            {announcements.map(ann => (
              <Card key={ann.id} className="border-l-4 border-red-500 shadow-md">
                <CardContent className="p-6">
                  <div className="flex items-start justify-between">
                    <div className="flex gap-4 flex-1">
                      {getAnnouncementIcon(ann.type)}
                      <div className="flex-1">
                        <h3 className="font-semibold text-lg text-gray-900">{ann.title}</h3>
                        <p className="text-sm text-gray-600 mt-1">{ann.content}</p>
                        <div className="flex items-center gap-4 mt-3 text-sm text-gray-500">
                          <span className="capitalize">{ann.type.replace('_', ' ')}</span>
                          <span>•</span>
                          <span>
                            {ann.target_all_locations ? 'All Locations' : getLocationName(ann.location_id)}
                          </span>
                        </div>
                      </div>
                    </div>
                    <Button 
                      variant="ghost" 
                      size="icon" 
                      className="text-red-500 hover:text-red-600"
                      onClick={() => deleteAnnouncementMutation.mutate(ann.id)}
                    >
                      <Trash2 className="w-4 h-4" />
                    </Button>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>

          {announcements.length === 0 && (
            <Card className="border-0 shadow-md">
              <CardContent className="py-12 text-center">
                <Megaphone className="w-12 h-12 mx-auto mb-3 text-gray-300" />
                <p className="text-gray-500">No active announcements</p>
              </CardContent>
            </Card>
          )}
        </TabsContent>
      </Tabs>

      {/* Create Post Dialog */}
      <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>Create Community Post</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label>Title</Label>
              <Input
                placeholder="Post title"
                value={formData.title}
                onChange={(e) => setFormData({ ...formData, title: e.target.value })}
              />
            </div>
            <div className="space-y-2">
              <Label>Content</Label>
              <Textarea
                placeholder="Write your update here..."
                className="h-32"
                value={formData.content}
                onChange={(e) => setFormData({ ...formData, content: e.target.value })}
              />
            </div>
            
            <div className="space-y-2">
              <Label>Image (Optional)</Label>
              <div className="flex items-center gap-3">
                {formData.image_url && (
                  <div className="w-20 h-20 rounded-lg overflow-hidden bg-gray-100">
                    <img src={formData.image_url} alt="" className="w-full h-full object-cover" />
                  </div>
                )}
                <input
                  id="post-image"
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={(e) => handleImageUpload(e.target.files[0])}
                />
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => document.getElementById('post-image').click()}
                  disabled={uploading}
                >
                  {uploading ? 'Uploading...' : 'Upload Image'}
                </Button>
              </div>
            </div>

            <div className="space-y-3">
              <Label>Target Audience</Label>
              <div className="flex items-center gap-3">
                <Checkbox
                  checked={formData.target_all_locations}
                  onCheckedChange={(checked) => setFormData({ 
                    ...formData, 
                    target_all_locations: checked
                  })}
                />
                <Label className="font-normal">Post to all locations</Label>
              </div>
              
              {!formData.target_all_locations && (
                <Select
                  value={formData.location_id}
                  onValueChange={(v) => setFormData({ ...formData, location_id: v })}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Select a location" />
                  </SelectTrigger>
                  <SelectContent>
                    {locations.map(loc => (
                      <SelectItem key={loc.id} value={loc.id}>{loc.name}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              )}
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsDialogOpen(false)}>
              Cancel
            </Button>
            <Button 
              onClick={() => createMutation.mutate(formData)}
              disabled={!formData.title || !formData.content}
              className="bg-orange-500 hover:bg-orange-600"
            >
              <Send className="w-4 h-4 mr-2" />
              Publish
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Create Announcement Dialog */}
      <Dialog open={isAnnouncementOpen} onOpenChange={setIsAnnouncementOpen}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>Create Announcement</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label>Title</Label>
              <Input
                placeholder="Announcement title"
                value={announcementData.title}
                onChange={(e) => setAnnouncementData({ ...announcementData, title: e.target.value })}
              />
            </div>
            <div className="space-y-2">
              <Label>Content</Label>
              <Textarea
                placeholder="Important announcement details..."
                className="h-32"
                value={announcementData.content}
                onChange={(e) => setAnnouncementData({ ...announcementData, content: e.target.value })}
              />
            </div>
            <div className="space-y-2">
              <Label>Type</Label>
              <Select
                value={announcementData.type}
                onValueChange={(v) => setAnnouncementData({ ...announcementData, type: v })}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="general">General</SelectItem>
                  <SelectItem value="schedule_change">Schedule Change</SelectItem>
                  <SelectItem value="weather_alert">Weather Alert</SelectItem>
                  <SelectItem value="emergency">Emergency</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-3">
              <div className="flex items-center gap-3">
                <Checkbox
                  checked={announcementData.target_all_locations}
                  onCheckedChange={(checked) => setAnnouncementData({ 
                    ...announcementData, 
                    target_all_locations: checked
                  })}
                />
                <Label className="font-normal">Send to all locations</Label>
              </div>
              
              {!announcementData.target_all_locations && (
                <Select
                  value={announcementData.location_id}
                  onValueChange={(v) => setAnnouncementData({ ...announcementData, location_id: v })}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Select a location" />
                  </SelectTrigger>
                  <SelectContent>
                    {locations.map(loc => (
                      <SelectItem key={loc.id} value={loc.id}>{loc.name}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              )}
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsAnnouncementOpen(false)}>
              Cancel
            </Button>
            <Button 
              onClick={() => createAnnouncementMutation.mutate(announcementData)}
              disabled={!announcementData.title || !announcementData.content}
              className="bg-red-500 hover:bg-red-600"
            >
              <Megaphone className="w-4 h-4 mr-2" />
              Publish
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}