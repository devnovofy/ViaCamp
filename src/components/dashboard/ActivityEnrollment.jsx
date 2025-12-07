import React, { useState } from 'react';
import { base44 } from '@/api/base44Client';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Sparkles, Users, CheckCircle2, Clock } from 'lucide-react';
import { toast } from 'sonner';

export default function ActivityEnrollment({ campers }) {
  const [selectedCamper, setSelectedCamper] = useState(campers[0]?.id || '');
  const queryClient = useQueryClient();

  const { data: activities = [] } = useQuery({
    queryKey: ['activities'],
    queryFn: () => base44.entities.SessionActivity.filter({ is_active: true })
  });

  const { data: selections = [] } = useQuery({
    queryKey: ['activity-selections', selectedCamper],
    queryFn: () => base44.entities.ActivitySelection.filter({ camper_id: selectedCamper }),
    enabled: !!selectedCamper
  });

  const { data: registrations = [] } = useQuery({
    queryKey: ['camper-registrations', selectedCamper],
    queryFn: () => base44.entities.Registration.filter({ camper_id: selectedCamper }),
    enabled: !!selectedCamper
  });

  const enrollMutation = useMutation({
    mutationFn: async (activity) => {
      const registration = registrations[0];
      if (!registration) {
        throw new Error('No active registration found');
      }
      
      await base44.entities.ActivitySelection.create({
        registration_id: registration.id,
        activity_id: activity.id,
        camper_id: selectedCamper
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries(['activity-selections']);
      toast.success('Activity enrolled successfully');
    }
  });

  const unenrollMutation = useMutation({
    mutationFn: async (activityId) => {
      const selection = selections.find(s => s.activity_id === activityId);
      if (selection) {
        await base44.entities.ActivitySelection.delete(selection.id);
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries(['activity-selections']);
      toast.success('Activity unenrolled');
    }
  });

  const selectedCamperData = campers.find(c => c.id === selectedCamper);
  const enrolledActivityIds = selections.map(s => s.activity_id);

  return (
    <div className="space-y-6">
      {/* Camper Selector */}
      <Card className="border-0 shadow-md">
        <CardContent className="p-4">
          <div className="flex items-center gap-3 flex-wrap">
            <span className="text-sm font-medium text-gray-700">Select Camper:</span>
            {campers.map(camper => (
              <Button
                key={camper.id}
                variant={selectedCamper === camper.id ? 'default' : 'outline'}
                size="sm"
                onClick={() => setSelectedCamper(camper.id)}
                className={selectedCamper === camper.id ? 'bg-green-600 hover:bg-green-700' : ''}
              >
                {camper.first_name} {camper.last_name}
              </Button>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Available Activities */}
      <div>
        <h3 className="text-lg font-semibold mb-4">Available Activities</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {activities.map(activity => {
            const isEnrolled = enrolledActivityIds.includes(activity.id);
            const isFull = activity.enrolled_count >= activity.max_participants;
            
            return (
              <Card key={activity.id} className="border-0 shadow-md">
                <CardContent className="p-6">
                  <div className="flex items-start justify-between mb-3">
                    <div className="flex items-center gap-2">
                      <Sparkles className="w-5 h-5 text-green-600" />
                      <h4 className="font-semibold text-lg">{activity.name}</h4>
                    </div>
                    {isEnrolled && (
                      <Badge className="bg-green-100 text-green-700">
                        <CheckCircle2 className="w-3 h-3 mr-1" />
                        Enrolled
                      </Badge>
                    )}
                    {!isEnrolled && isFull && (
                      <Badge variant="secondary">
                        <Clock className="w-3 h-3 mr-1" />
                        Full
                      </Badge>
                    )}
                  </div>
                  
                  {activity.description && (
                    <p className="text-sm text-gray-600 mb-4">{activity.description}</p>
                  )}
                  
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2 text-sm text-gray-500">
                      <Users className="w-4 h-4" />
                      <span>{activity.enrolled_count || 0} / {activity.max_participants || '∞'} enrolled</span>
                    </div>
                    
                    {isEnrolled ? (
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => unenrollMutation.mutate(activity.id)}
                        disabled={unenrollMutation.isPending}
                      >
                        Unenroll
                      </Button>
                    ) : (
                      <Button
                        size="sm"
                        onClick={() => enrollMutation.mutate(activity)}
                        disabled={enrollMutation.isPending || isFull || !selectedCamper}
                        className="bg-green-600 hover:bg-green-700"
                      >
                        {isFull ? 'Full' : 'Enroll'}
                      </Button>
                    )}
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
        
        {activities.length === 0 && (
          <Card className="border-0 shadow-md">
            <CardContent className="p-8 text-center">
              <Sparkles className="w-12 h-12 text-gray-300 mx-auto mb-3" />
              <p className="text-gray-500">No activities available at this time</p>
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  );
}