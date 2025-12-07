import React, { useState } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Card, CardContent } from '@/components/ui/card';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';
import { Plus, Trash2, Activity } from 'lucide-react';

export default function SessionActivitiesDialog({ session, open, onClose }) {
  const queryClient = useQueryClient();
  const [newActivity, setNewActivity] = useState({ name: '', description: '', max_participants: '' });

  const { data: activities = [] } = useQuery({
    queryKey: ['session-activities', session?.id],
    queryFn: () => base44.entities.SessionActivity.filter({ session_id: session.id }),
    enabled: !!session && open
  });

  const createActivityMutation = useMutation({
    mutationFn: (data) => base44.entities.SessionActivity.create(data),
    onSuccess: () => {
      queryClient.invalidateQueries(['session-activities']);
      setNewActivity({ name: '', description: '', max_participants: '' });
    }
  });

  const deleteActivityMutation = useMutation({
    mutationFn: (id) => base44.entities.SessionActivity.delete(id),
    onSuccess: () => queryClient.invalidateQueries(['session-activities'])
  });

  const handleCreate = () => {
    if (!newActivity.name || !session) return;
    
    createActivityMutation.mutate({
      name: newActivity.name,
      description: newActivity.description,
      max_participants: newActivity.max_participants ? parseInt(newActivity.max_participants) : null,
      session_id: session.id
    });
  };

  if (!session) return null;

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="max-w-2xl max-h-[80vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Activity className="w-5 h-5" />
            Session Activities - {session.name}
          </DialogTitle>
          <p className="text-sm text-gray-500">
            Parents can choose from these activities when registering
          </p>
        </DialogHeader>

        <div className="space-y-4">
          {/* Existing Activities */}
          {activities.length > 0 && (
            <div className="space-y-3">
              <h3 className="font-semibold text-sm">Available Activities</h3>
              {activities.map(activity => (
                <Card key={activity.id}>
                  <CardContent className="p-4">
                    <div className="flex items-start justify-between">
                      <div className="flex-1">
                        <h4 className="font-medium">{activity.name}</h4>
                        {activity.description && (
                          <p className="text-sm text-gray-500 mt-1">{activity.description}</p>
                        )}
                        {activity.max_participants && (
                          <p className="text-xs text-gray-400 mt-2">
                            Max: {activity.max_participants} campers
                          </p>
                        )}
                      </div>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => deleteActivityMutation.mutate(activity.id)}
                      >
                        <Trash2 className="w-4 h-4 text-red-500" />
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}

          {/* Add New Activity */}
          <div className="border-t pt-4 space-y-3">
            <h3 className="font-semibold text-sm">Add New Activity</h3>
            <div className="space-y-2">
              <Label>Activity Name *</Label>
              <Input
                placeholder="e.g., Swimming, Arts & Crafts, Soccer"
                value={newActivity.name}
                onChange={(e) => setNewActivity({ ...newActivity, name: e.target.value })}
              />
            </div>
            <div className="space-y-2">
              <Label>Description</Label>
              <Textarea
                placeholder="Brief description of this activity..."
                value={newActivity.description}
                onChange={(e) => setNewActivity({ ...newActivity, description: e.target.value })}
                className="h-20"
              />
            </div>
            <div className="space-y-2">
              <Label>Max Participants (Optional)</Label>
              <Input
                type="number"
                placeholder="Leave empty for unlimited"
                value={newActivity.max_participants}
                onChange={(e) => setNewActivity({ ...newActivity, max_participants: e.target.value })}
              />
            </div>
            <Button 
              onClick={handleCreate}
              disabled={!newActivity.name}
              className="w-full"
            >
              <Plus className="w-4 h-4 mr-2" />
              Add Activity
            </Button>
          </div>
        </div>

        <DialogFooter>
          <Button onClick={onClose}>Done</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}