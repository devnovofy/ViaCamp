import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Checkbox } from '@/components/ui/checkbox';
import { base44 } from '@/api/base44Client';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Plus, Send, Image as ImageIcon, Trash2, MapPin, Globe } from 'lucide-react';
import { format, parseISO } from 'date-fns';
import { Badge } from '@/components/ui/badge';

export default function CommunityManagement() {
  const [newPost, setNewPost] = useState({
    title: '',
    content: '',
    location_id: '',
    target_all_locations: false,
    image_url: ''
  });
  const [uploading, setUploading] = useState(false);
  const queryClient = useQueryClient();

  const { data: posts = [] } = useQuery({
    queryKey: ['all-posts'],
    queryFn: () => base44.entities.CommunityPost.list('-created_date')
  });

  const { data: locations = [] } = useQuery({
    queryKey: ['locations'],
    queryFn: () => base44.entities.CampLocation.list()
  });

  const createPostMutation = useMutation({
    mutationFn: async () => {
      await base44.entities.CommunityPost.create({
        ...newPost,
        author_email: 'admin@camp.com',
        author_name: 'Camp Director'
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries(['all-posts']);
      setNewPost({
        title: '',
        content: '',
        location_id: '',
        target_all_locations: false,
        image_url: ''
      });
    }
  });

  const deletePostMutation = useMutation({
    mutationFn: (postId) => base44.entities.CommunityPost.delete(postId),
    onSuccess: () => queryClient.invalidateQueries(['all-posts'])
  });

  const handleImageUpload = async (file) => {
    if (!file) return;
    setUploading(true);
    try {
      const { file_url } = await base44.integrations.Core.UploadFile({ file });
      setNewPost({ ...newPost, image_url: file_url });
    } catch (error) {
      console.error('Upload failed:', error);
    }
    setUploading(false);
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
      {/* Post Editor */}
      <div className="lg:col-span-1">
        <Card className="border-0 shadow-lg sticky top-4">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Plus className="w-5 h-5" />
              Create New Post
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <Label>Post Title</Label>
              <Input
                placeholder="e.g., Rainy Day Schedule"
                value={newPost.title}
                onChange={(e) => setNewPost({ ...newPost, title: e.target.value })}
              />
            </div>

            <div className="space-y-2">
              <Label>Content</Label>
              <Textarea
                placeholder="Write your message..."
                className="h-32"
                value={newPost.content}
                onChange={(e) => setNewPost({ ...newPost, content: e.target.value })}
              />
            </div>

            <div className="space-y-2">
              <Label>Add Photo (Optional)</Label>
              <div className="border-2 border-dashed rounded-lg p-4 text-center hover:border-slate-400 transition-colors cursor-pointer"
                onClick={() => document.getElementById('post-image').click()}
              >
                {newPost.image_url ? (
                  <div className="relative">
                    <img src={newPost.image_url} alt="" className="w-full h-32 object-cover rounded" />
                    <Button
                      size="sm"
                      variant="ghost"
                      className="absolute top-1 right-1 bg-white"
                      onClick={(e) => {
                        e.stopPropagation();
                        setNewPost({ ...newPost, image_url: '' });
                      }}
                    >
                      <Trash2 className="w-4 h-4" />
                    </Button>
                  </div>
                ) : uploading ? (
                  <p className="text-gray-400">Uploading...</p>
                ) : (
                  <>
                    <ImageIcon className="w-8 h-8 text-gray-300 mx-auto mb-2" />
                    <p className="text-sm text-gray-500">Click to upload image</p>
                  </>
                )}
              </div>
              <input
                id="post-image"
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(e) => handleImageUpload(e.target.files[0])}
              />
            </div>

            <div className="space-y-3 pt-3 border-t">
              <Label>Target Audience</Label>
              
              <div className="flex items-center gap-2">
                <Checkbox
                  checked={newPost.target_all_locations}
                  onCheckedChange={(checked) => setNewPost({
                    ...newPost,
                    target_all_locations: checked,
                    location_id: checked ? '' : newPost.location_id
                  })}
                />
                <Label className="text-sm font-normal flex items-center gap-2">
                  <Globe className="w-4 h-4" />
                  Post to All Locations
                </Label>
              </div>

              {!newPost.target_all_locations && (
                <Select
                  value={newPost.location_id}
                  onValueChange={(v) => setNewPost({ ...newPost, location_id: v })}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Select specific location" />
                  </SelectTrigger>
                  <SelectContent>
                    {locations.map(loc => (
                      <SelectItem key={loc.id} value={loc.id}>
                        {loc.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              )}
            </div>

            <Button
              className="w-full bg-slate-800 hover:bg-slate-700"
              onClick={() => createPostMutation.mutate()}
              disabled={!newPost.title || !newPost.content || (!newPost.target_all_locations && !newPost.location_id)}
            >
              <Send className="w-4 h-4 mr-2" />
              Publish Post
            </Button>
          </CardContent>
        </Card>
      </div>

      {/* Posts Feed */}
      <div className="lg:col-span-2 space-y-4">
        <Card className="border-0 shadow-md">
          <CardHeader>
            <CardTitle>Published Posts</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-sm text-gray-500 mb-4">
              Posts are visible to parents based on their camp location. "All Locations" posts are visible to everyone.
            </p>
          </CardContent>
        </Card>

        {posts.map(post => {
          const location = locations.find(l => l.id === post.location_id);
          
          return (
            <Card key={post.id} className="border-0 shadow-md">
              {post.image_url && (
                <div className="aspect-video bg-gray-100">
                  <img src={post.image_url} alt="" className="w-full h-full object-cover" />
                </div>
              )}
              <CardContent className="p-6">
                <div className="flex items-start justify-between mb-3">
                  <div>
                    <h3 className="font-semibold text-lg text-gray-900">{post.title}</h3>
                    <p className="text-sm text-gray-500">
                      {format(parseISO(post.created_date), 'MMM d, yyyy • h:mm a')}
                    </p>
                  </div>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="text-red-500 hover:text-red-600 hover:bg-red-50"
                    onClick={() => deletePostMutation.mutate(post.id)}
                  >
                    <Trash2 className="w-4 h-4" />
                  </Button>
                </div>

                <p className="text-gray-700 whitespace-pre-wrap mb-4">{post.content}</p>

                <div className="flex items-center gap-3">
                  {post.target_all_locations ? (
                    <Badge variant="outline" className="text-slate-600 border-slate-300">
                      <Globe className="w-3 h-3 mr-1" />
                      All Locations
                    </Badge>
                  ) : (
                    <Badge variant="outline" className="text-blue-600 border-blue-300">
                      <MapPin className="w-3 h-3 mr-1" />
                      {location?.name || 'Specific Location'}
                    </Badge>
                  )}
                  
                  <span className="text-sm text-gray-500">
                    {post.likes_count || 0} like(s)
                  </span>
                </div>
              </CardContent>
            </Card>
          );
        })}

        {posts.length === 0 && (
          <div className="text-center py-12 text-gray-500">
            <Send className="w-12 h-12 mx-auto mb-3 text-gray-300" />
            <p>No posts yet. Create your first community update!</p>
          </div>
        )}
      </div>
    </div>
  );
}