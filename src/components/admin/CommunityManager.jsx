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
  MapPin, Globe, Heart, Send
} from 'lucide-react';
import { format, parseISO } from 'date-fns';

export default function CommunityManager() {
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [editingPost, setEditingPost] = useState(null);
  const [formData, setFormData] = useState({
    title: '',
    content: '',
    location_id: '',
    target_all_locations: true,
    image_url: ''
  });
  const [uploading, setUploading] = useState(false);
  const queryClient = useQueryClient();

  const { data: posts = [] } = useQuery({
    queryKey: ['admin-posts'],
    queryFn: () => base44.entities.CommunityPost.list('-created_date')
  });

  const { data: locations = [] } = useQuery({
    queryKey: ['admin-locations'],
    queryFn: () => base44.entities.CampLocation.list()
  });

  const createMutation = useMutation({
    mutationFn: async (data) => {
      const user = await base44.auth.me();
      return base44.entities.CommunityPost.create({
        ...data,
        author_email: user.email,
        author_name: user.full_name || 'Camp Director',
        likes_count: 0,
        liked_by: []
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries(['admin-posts']);
      setIsDialogOpen(false);
      resetForm();
    }
  });

  const deleteMutation = useMutation({
    mutationFn: (id) => base44.entities.CommunityPost.delete(id),
    onSuccess: () => queryClient.invalidateQueries(['admin-posts'])
  });

  const resetForm = () => {
    setFormData({
      title: '',
      content: '',
      location_id: '',
      target_all_locations: true,
      image_url: ''
    });
    setEditingPost(null);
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

  const handleSubmit = () => {
    createMutation.mutate(formData);
  };

  const getLocationName = (id) => {
    return locations.find(l => l.id === id)?.name || 'All Locations';
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-gray-900">Community Posts</h1>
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

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {posts.map(post => (
          <Card key={post.id} className="border-0 shadow-md overflow-hidden">
            {post.image_url && (
              <div className="aspect-video bg-gray-100">
                <img src={post.image_url} alt="" className="w-full h-full object-cover" />
              </div>
            )}
            <CardContent className="p-4">
              <div className="flex items-start justify-between mb-2">
                <h3 className="font-semibold text-gray-900">{post.title}</h3>
                <div className="flex items-center gap-1">
                  <Button variant="ghost" size="icon" className="h-8 w-8">
                    <Edit2 className="w-4 h-4" />
                  </Button>
                  <Button 
                    variant="ghost" 
                    size="icon" 
                    className="h-8 w-8 text-red-500 hover:text-red-600"
                    onClick={() => deleteMutation.mutate(post.id)}
                  >
                    <Trash2 className="w-4 h-4" />
                  </Button>
                </div>
              </div>
              <p className="text-sm text-gray-600 line-clamp-3">{post.content}</p>
              
              <div className="flex items-center justify-between mt-4 pt-4 border-t">
                <div className="flex items-center gap-2 text-sm text-gray-500">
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
                </div>
                <div className="flex items-center gap-1 text-gray-500">
                  <Heart className="w-4 h-4" />
                  <span className="text-sm">{post.likes_count || 0}</span>
                </div>
              </div>
              
              <p className="text-xs text-gray-400 mt-2">
                Posted {format(parseISO(post.created_date), 'MMM d, yyyy')} by {post.author_name}
              </p>
            </CardContent>
          </Card>
        ))}
      </div>

      {posts.length === 0 && (
        <Card className="border-0 shadow-md">
          <CardContent className="py-12 text-center">
            <MessageSquare className="w-12 h-12 mx-auto mb-3 text-gray-300" />
            <p className="text-gray-500">No community posts yet</p>
            <Button 
              className="mt-4 bg-orange-500 hover:bg-orange-600"
              onClick={() => setIsDialogOpen(true)}
            >
              Create First Post
            </Button>
          </CardContent>
        </Card>
      )}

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
            
            {/* Image Upload */}
            <div className="space-y-2">
              <Label>Image (Optional)</Label>
              <div className="flex items-center gap-3">
                {formData.image_url ? (
                  <div className="w-20 h-20 rounded-lg overflow-hidden bg-gray-100">
                    <img src={formData.image_url} alt="" className="w-full h-full object-cover" />
                  </div>
                ) : (
                  <div 
                    className="w-20 h-20 rounded-lg border-2 border-dashed border-gray-200 flex items-center justify-center cursor-pointer hover:border-orange-400"
                    onClick={() => document.getElementById('post-image').click()}
                  >
                    <Image className="w-6 h-6 text-gray-300" />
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

            {/* Targeting */}
            <div className="space-y-3">
              <Label>Target Audience</Label>
              <div className="flex items-center gap-3">
                <Checkbox
                  checked={formData.target_all_locations}
                  onCheckedChange={(checked) => setFormData({ 
                    ...formData, 
                    target_all_locations: checked,
                    location_id: checked ? '' : formData.location_id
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
              onClick={handleSubmit}
              disabled={!formData.title || !formData.content}
              className="bg-orange-500 hover:bg-orange-600"
            >
              <Send className="w-4 h-4 mr-2" />
              Publish Post
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}