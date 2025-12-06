import React from 'react';
import { Card, CardContent, CardHeader } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Heart, MessageCircle, MapPin, Clock } from 'lucide-react';
import { formatDistanceToNow, parseISO } from 'date-fns';
import { cn } from '@/lib/utils';

export default function CommunityFeed({ posts = [], locationName, onLike, currentUserEmail }) {
  if (posts.length === 0) {
    return (
      <Card className="border-0 shadow-md">
        <CardContent className="p-8 text-center">
          <MessageCircle className="w-12 h-12 text-gray-300 mx-auto mb-3" />
          <p className="text-gray-500">No updates yet. Check back soon!</p>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-4">
      {posts.map(post => {
        const isLiked = post.liked_by?.includes(currentUserEmail);
        
        return (
          <Card key={post.id} className="border-0 shadow-md overflow-hidden">
            {post.image_url && (
              <div className="aspect-video bg-gray-100">
                <img 
                  src={post.image_url} 
                  alt="" 
                  className="w-full h-full object-cover"
                />
              </div>
            )}
            <CardHeader className="pb-2">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <Avatar className="w-10 h-10">
                    <AvatarFallback className="bg-orange-100 text-orange-600">
                      {post.author_name?.charAt(0) || 'C'}
                    </AvatarFallback>
                  </Avatar>
                  <div>
                    <p className="font-semibold text-gray-900">{post.author_name || 'Camp Director'}</p>
                    <div className="flex items-center gap-2 text-xs text-gray-400">
                      <Clock className="w-3 h-3" />
                      {formatDistanceToNow(parseISO(post.created_date), { addSuffix: true })}
                    </div>
                  </div>
                </div>
                {post.location_id && !post.target_all_locations && (
                  <Badge variant="outline" className="text-xs">
                    <MapPin className="w-3 h-3 mr-1" />
                    {locationName || 'Your Location'}
                  </Badge>
                )}
              </div>
            </CardHeader>
            <CardContent className="pt-0">
              <h3 className="font-semibold text-gray-900 mb-2">{post.title}</h3>
              <p className="text-gray-600 text-sm whitespace-pre-wrap">{post.content}</p>
              
              <div className="flex items-center gap-4 mt-4 pt-4 border-t">
                <Button
                  variant="ghost"
                  size="sm"
                  className={cn(
                    "text-gray-500 hover:text-rose-500",
                    isLiked && "text-rose-500"
                  )}
                  onClick={() => onLike(post)}
                >
                  <Heart className={cn("w-4 h-4 mr-1", isLiked && "fill-current")} />
                  {post.likes_count || 0}
                </Button>
              </div>
            </CardContent>
          </Card>
        );
      })}
    </div>
  );
}