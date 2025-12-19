import React, { useState } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';
import { Plus, Trash2, Activity, ChevronDown, ChevronRight, Users, Download } from 'lucide-react';
import { cn, toArray } from '@/lib/utils';

export default function SessionActivitiesDialog({ session, open, onClose }) {
  const queryClient = useQueryClient();
  const [newActivity, setNewActivity] = useState({ name: '', description: '', max_participants: '' });
  const [expandedActivities, setExpandedActivities] = useState(new Set());

  const { data: activitiesRaw } = useQuery({
    queryKey: ['session-activities', session?.id],
    queryFn: () => base44.entities.SessionActivity.filter({ session_id: session.id }),
    enabled: !!session && open
  });

  const { data: activitySelectionsRaw } = useQuery({
    queryKey: ['activity-selections', session?.id],
    queryFn: () => base44.entities.ActivitySelection.list(),
    enabled: !!session && open
  });

  const { data: campersRaw } = useQuery({
    queryKey: ['all-campers-activities'],
    queryFn: () => base44.entities.Camper.list(),
    enabled: !!session && open
  });

  const { data: registrationsRaw } = useQuery({
    queryKey: ['registrations-activities', session?.id],
    queryFn: () => base44.entities.Registration.filter({ session_id: session?.id }),
    enabled: !!session && open
  });
  const activities = toArray(activitiesRaw);
  const activitySelections = toArray(activitySelectionsRaw);
  const campers = toArray(campersRaw);
  const registrations = toArray(registrationsRaw);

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

  const toggleActivity = (activityId) => {
    setExpandedActivities(prev => {
      const newSet = new Set(prev);
      if (newSet.has(activityId)) {
        newSet.delete(activityId);
      } else {
        newSet.add(activityId);
      }
      return newSet;
    });
  };

  const getActivityEnrollments = (activityId) => {
    const selections = activitySelections.filter(s => s.activity_id === activityId);
    return selections.map(selection => {
      const camper = campers.find(c => c.id === selection.camper_id);
      const registration = registrations.find(r => r.id === selection.registration_id);
      return { ...selection, camper, registration };
    }).filter(e => e.camper);
  };

  const exportActivityList = (activity) => {
    const enrollments = getActivityEnrollments(activity.id);
    
    const csvContent = [
      ['Activity', 'Camper Name', 'Age', 'Parent Email', 'Emergency Contact', 'Medical Notes'].join(','),
      ...enrollments.map(e => [
        activity.name,
        `${e.camper.first_name} ${e.camper.last_name}`,
        e.camper.date_of_birth ? new Date().getFullYear() - new Date(e.camper.date_of_birth).getFullYear() : 'N/A',
        e.camper.parent_email || '',
        e.camper.emergency_contact_phone || '',
        (e.camper.allergies || '').replace(/,/g, ';') || 'None'
      ].join(','))
    ].join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${activity.name.replace(/\s+/g, '_')}_enrollments.csv`;
    a.click();
    window.URL.revokeObjectURL(url);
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
              {activities.map(activity => {
                const enrollments = getActivityEnrollments(activity.id);
                const isExpanded = expandedActivities.has(activity.id);
                
                return (
                  <Card key={activity.id}>
                    <CardContent className="p-0">
                      {/* Activity Header */}
                      <div className="p-4 flex items-start justify-between">
                        <div className="flex items-start gap-3 flex-1">
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => toggleActivity(activity.id)}
                            className="p-1 h-auto"
                          >
                            {isExpanded ? (
                              <ChevronDown className="w-4 h-4" />
                            ) : (
                              <ChevronRight className="w-4 h-4" />
                            )}
                          </Button>
                          <div className="flex-1">
                            <div className="flex items-center gap-2">
                              <h4 className="font-medium">{activity.name}</h4>
                              <Badge variant="secondary" className="text-xs">
                                <Users className="w-3 h-3 mr-1" />
                                {enrollments.length}
                                {activity.max_participants && ` / ${activity.max_participants}`}
                              </Badge>
                            </div>
                            {activity.description && (
                              <p className="text-sm text-gray-500 mt-1">{activity.description}</p>
                            )}
                          </div>
                        </div>
                        <div className="flex gap-1">
                          {enrollments.length > 0 && (
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => exportActivityList(activity)}
                              title="Export enrollment list"
                            >
                              <Download className="w-4 h-4 text-blue-600" />
                            </Button>
                          )}
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => deleteActivityMutation.mutate(activity.id)}
                          >
                            <Trash2 className="w-4 h-4 text-red-500" />
                          </Button>
                        </div>
                      </div>

                      {/* Enrolled Campers */}
                      {isExpanded && (
                        <div className="border-t bg-gray-50 p-4">
                          {enrollments.length === 0 ? (
                            <p className="text-sm text-gray-500 text-center py-4">
                              No campers enrolled yet
                            </p>
                          ) : (
                            <div className="space-y-2">
                              <h5 className="text-sm font-medium text-gray-700 mb-3">
                                Enrolled Campers ({enrollments.length})
                              </h5>
                              {enrollments.map(enrollment => (
                                <div
                                  key={enrollment.id}
                                  className="flex items-center justify-between p-3 bg-white rounded border"
                                >
                                  <div className="flex items-center gap-3">
                                    {enrollment.camper.photo_url ? (
                                      <img
                                        src={enrollment.camper.photo_url}
                                        alt={enrollment.camper.first_name}
                                        className="w-10 h-10 rounded-full object-cover"
                                      />
                                    ) : (
                                      <div className="w-10 h-10 rounded-full bg-orange-100 flex items-center justify-center">
                                        <span className="text-orange-600 font-medium">
                                          {enrollment.camper.first_name?.[0]}
                                        </span>
                                      </div>
                                    )}
                                    <div>
                                      <p className="font-medium text-sm">
                                        {enrollment.camper.first_name} {enrollment.camper.last_name}
                                      </p>
                                      <p className="text-xs text-gray-500">
                                        {enrollment.camper.parent_email}
                                      </p>
                                    </div>
                                  </div>
                                  {enrollment.camper.allergies && (
                                    <Badge variant="outline" className="bg-red-50 text-red-700 border-red-200 text-xs">
                                      Allergies
                                    </Badge>
                                  )}
                                </div>
                              ))}
                            </div>
                          )}
                        </div>
                      )}
                    </CardContent>
                  </Card>
                );
              })}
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