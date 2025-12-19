import React, { useState } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { useQuery } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';
import { Plus, Trash2, Clock, MapPin, User, Camera, Package } from 'lucide-react';
import { format, parseISO, isValid } from 'date-fns';
import { toArray } from '@/lib/utils';

export default function SessionDetailsDialog({ session, open, onClose }) {
  const [activeTab, setActiveTab] = useState('overview');

  const { data: staffRaw } = useQuery({
    queryKey: ['staff-for-session'],
    queryFn: () => base44.entities.Staff.list(),
    enabled: open
  });
  const staff = toArray(staffRaw);

  if (!session) return null;

  const assignedStaff = staff.filter(s => session.instructor_ids?.includes(s.id));

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="text-2xl">{session.name}</DialogTitle>
          <p className="text-sm text-gray-500">
            {(() => {
              const s = session.start_date ? parseISO(session.start_date) : null;
              const e = session.end_date ? parseISO(session.end_date) : null;
              const sTxt = s && isValid(s) ? format(s, 'MMM d') : 'N/A';
              const eTxt = e && isValid(e) ? format(e, 'MMM d, yyyy') : 'N/A';
              return `${sTxt} - ${eTxt}`;
            })()}
          </p>
        </DialogHeader>

        <Tabs value={activeTab} onValueChange={setActiveTab}>
          <TabsList className="grid w-full grid-cols-4">
            <TabsTrigger value="overview">Overview</TabsTrigger>
            <TabsTrigger value="schedule">Daily Schedule</TabsTrigger>
            <TabsTrigger value="gear">Gear List</TabsTrigger>
            <TabsTrigger value="gallery">Gallery</TabsTrigger>
          </TabsList>

          {/* OVERVIEW TAB */}
          <TabsContent value="overview" className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <Card>
                <CardContent className="p-4">
                  <p className="text-sm text-gray-500">Price</p>
                  <p className="text-2xl font-bold">${session.price}</p>
                </CardContent>
              </Card>
              <Card>
                <CardContent className="p-4">
                  <p className="text-sm text-gray-500">Capacity</p>
                  <p className="text-2xl font-bold">{session.enrolled_count || 0} / {session.capacity}</p>
                </CardContent>
              </Card>
            </div>

            {session.description && (
              <Card>
                <CardContent className="p-4">
                  <h3 className="font-semibold mb-2">Description</h3>
                  <p className="text-sm text-gray-700">{session.description}</p>
                </CardContent>
              </Card>
            )}

            {assignedStaff.length > 0 && (
              <Card>
                <CardContent className="p-4">
                  <h3 className="font-semibold mb-3 flex items-center gap-2">
                    <User className="w-4 h-4" />
                    Instructors
                  </h3>
                  <div className="grid grid-cols-2 gap-3">
                    {assignedStaff.map(instructor => (
                      <div key={instructor.id} className="flex items-center gap-3 p-3 bg-slate-50 rounded-lg">
                        <div className="w-10 h-10 rounded-full bg-orange-100 flex items-center justify-center">
                          <User className="w-5 h-5 text-orange-600" />
                        </div>
                        <div>
                          <p className="font-medium text-sm">{instructor.first_name} {instructor.last_name}</p>
                          <Badge variant="outline" className="text-xs capitalize">{instructor.role}</Badge>
                        </div>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            )}
          </TabsContent>

          {/* SCHEDULE TAB */}
          <TabsContent value="schedule" className="space-y-3">
            {session.daily_schedule?.length > 0 ? (
              session.daily_schedule.map((day, idx) => (
                <Card key={idx}>
                  <CardContent className="p-4">
                    <h3 className="font-semibold mb-3">{day.day}</h3>
                    <div className="space-y-2">
                      {day.activities?.map((activity, actIdx) => (
                        <div key={actIdx} className="flex items-start gap-3 py-2 border-l-2 border-orange-500 pl-3">
                          <Clock className="w-4 h-4 text-gray-400 mt-0.5" />
                          <div className="flex-1">
                            <div className="flex items-center gap-2">
                              <span className="font-medium text-sm">{activity.time}</span>
                              <span className="text-sm text-gray-700">{activity.activity}</span>
                            </div>
                            {activity.location && (
                              <div className="flex items-center gap-1 text-xs text-gray-500 mt-1">
                                <MapPin className="w-3 h-3" />
                                {activity.location}
                              </div>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  </CardContent>
                </Card>
              ))
            ) : (
              <div className="text-center py-12 text-gray-500">
                <Clock className="w-12 h-12 mx-auto mb-3 text-gray-300" />
                <p>No daily schedule available</p>
              </div>
            )}
          </TabsContent>

          {/* GEAR LIST TAB */}
          <TabsContent value="gear">
            <Card>
              <CardContent className="p-4">
                <h3 className="font-semibold mb-3 flex items-center gap-2">
                  <Package className="w-4 h-4" />
                  Required Items
                </h3>
                {session.required_gear?.length > 0 ? (
                  <ul className="space-y-2">
                    {session.required_gear.map((item, idx) => (
                      <li key={idx} className="flex items-center gap-2 text-sm">
                        <div className="w-2 h-2 rounded-full bg-orange-500" />
                        {item}
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="text-sm text-gray-500">No gear list specified</p>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          {/* GALLERY TAB */}
          <TabsContent value="gallery">
            {session.photo_gallery?.length > 0 ? (
              <div className="grid grid-cols-3 gap-3">
                {session.photo_gallery.map((photo, idx) => (
                  <div key={idx} className="aspect-square rounded-lg overflow-hidden bg-gray-100">
                    <img 
                      src={photo} 
                      alt={`Session photo ${idx + 1}`}
                      className="w-full h-full object-cover"
                    />
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-center py-12 text-gray-500">
                <Camera className="w-12 h-12 mx-auto mb-3 text-gray-300" />
                <p>No photos available</p>
              </div>
            )}
          </TabsContent>
        </Tabs>
      </DialogContent>
    </Dialog>
  );
}