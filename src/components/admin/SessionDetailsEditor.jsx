import React, { useState } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Badge } from '@/components/ui/badge';
import { useQuery } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';
import { Plus, Trash2 } from 'lucide-react';
import { toArray } from '@/lib/utils';

export default function SessionDetailsEditor({ session, open, onClose, onSave }) {
  const [formData, setFormData] = useState({
    description: session?.description || '',
    daily_schedule: session?.daily_schedule || [],
    required_gear: session?.required_gear || [],
    instructor_ids: session?.instructor_ids || [],
    photo_gallery: session?.photo_gallery || []
  });

  const { data: staffRaw } = useQuery({
    queryKey: ['staff-all'],
    queryFn: () => base44.entities.Staff.list(),
    enabled: open
  });
  const staff = toArray(staffRaw);

  const addScheduleDay = () => {
    setFormData({
      ...formData,
      daily_schedule: [...formData.daily_schedule, { day: '', activities: [] }]
    });
  };

  const updateScheduleDay = (dayIdx, field, value) => {
    const updated = [...formData.daily_schedule];
    updated[dayIdx] = { ...updated[dayIdx], [field]: value };
    setFormData({ ...formData, daily_schedule: updated });
  };

  const removeScheduleDay = (dayIdx) => {
    setFormData({
      ...formData,
      daily_schedule: formData.daily_schedule.filter((_, i) => i !== dayIdx)
    });
  };

  const addActivity = (dayIdx) => {
    const updated = [...formData.daily_schedule];
    updated[dayIdx].activities = [...(updated[dayIdx].activities || []), { time: '', activity: '', location: '' }];
    setFormData({ ...formData, daily_schedule: updated });
  };

  const updateActivity = (dayIdx, actIdx, field, value) => {
    const updated = [...formData.daily_schedule];
    updated[dayIdx].activities[actIdx] = { ...updated[dayIdx].activities[actIdx], [field]: value };
    setFormData({ ...formData, daily_schedule: updated });
  };

  const removeActivity = (dayIdx, actIdx) => {
    const updated = [...formData.daily_schedule];
    updated[dayIdx].activities = updated[dayIdx].activities.filter((_, i) => i !== actIdx);
    setFormData({ ...formData, daily_schedule: updated });
  };

  const addGearItem = () => {
    setFormData({
      ...formData,
      required_gear: [...formData.required_gear, '']
    });
  };

  const updateGearItem = (idx, value) => {
    const updated = [...formData.required_gear];
    updated[idx] = value;
    setFormData({ ...formData, required_gear: updated });
  };

  const removeGearItem = (idx) => {
    setFormData({
      ...formData,
      required_gear: formData.required_gear.filter((_, i) => i !== idx)
    });
  };

  const addPhoto = () => {
    setFormData({
      ...formData,
      photo_gallery: [...formData.photo_gallery, '']
    });
  };

  const updatePhoto = (idx, value) => {
    const updated = [...formData.photo_gallery];
    updated[idx] = value;
    setFormData({ ...formData, photo_gallery: updated });
  };

  const removePhoto = (idx) => {
    setFormData({
      ...formData,
      photo_gallery: formData.photo_gallery.filter((_, i) => i !== idx)
    });
  };

  const toggleInstructor = (staffId) => {
    if (formData.instructor_ids.includes(staffId)) {
      setFormData({
        ...formData,
        instructor_ids: formData.instructor_ids.filter(id => id !== staffId)
      });
    } else {
      setFormData({
        ...formData,
        instructor_ids: [...formData.instructor_ids, staffId]
      });
    }
  };

  const handleSave = () => {
    onSave(formData);
  };

  if (!session) return null;

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Edit Session Details - {session.name}</DialogTitle>
        </DialogHeader>

        <Tabs defaultValue="basic">
          <TabsList className="grid w-full grid-cols-5">
            <TabsTrigger value="basic">Basic</TabsTrigger>
            <TabsTrigger value="schedule">Schedule</TabsTrigger>
            <TabsTrigger value="gear">Gear</TabsTrigger>
            <TabsTrigger value="instructors">Instructors</TabsTrigger>
            <TabsTrigger value="photos">Photos</TabsTrigger>
          </TabsList>

          <TabsContent value="basic" className="space-y-4">
            <div className="space-y-2">
              <Label>Description</Label>
              <Textarea
                placeholder="Detailed description of this session..."
                value={formData.description}
                onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                className="h-32"
              />
            </div>
          </TabsContent>

          <TabsContent value="schedule" className="space-y-4">
            {formData.daily_schedule.map((day, dayIdx) => (
              <div key={dayIdx} className="border rounded-lg p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <Input
                    placeholder="Day (e.g., Monday, Day 1)"
                    value={day.day}
                    onChange={(e) => updateScheduleDay(dayIdx, 'day', e.target.value)}
                    className="flex-1 mr-2"
                  />
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => removeScheduleDay(dayIdx)}
                  >
                    <Trash2 className="w-4 h-4" />
                  </Button>
                </div>
                
                {day.activities?.map((activity, actIdx) => (
                  <div key={actIdx} className="flex gap-2 items-start bg-slate-50 p-2 rounded">
                    <Input
                      placeholder="Time"
                      value={activity.time}
                      onChange={(e) => updateActivity(dayIdx, actIdx, 'time', e.target.value)}
                      className="w-24"
                    />
                    <Input
                      placeholder="Activity"
                      value={activity.activity}
                      onChange={(e) => updateActivity(dayIdx, actIdx, 'activity', e.target.value)}
                      className="flex-1"
                    />
                    <Input
                      placeholder="Location"
                      value={activity.location}
                      onChange={(e) => updateActivity(dayIdx, actIdx, 'location', e.target.value)}
                      className="w-32"
                    />
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => removeActivity(dayIdx, actIdx)}
                    >
                      <Trash2 className="w-4 h-4" />
                    </Button>
                  </div>
                ))}
                
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => addActivity(dayIdx)}
                >
                  <Plus className="w-4 h-4 mr-1" />
                  Add Activity
                </Button>
              </div>
            ))}
            
            <Button onClick={addScheduleDay}>
              <Plus className="w-4 h-4 mr-2" />
              Add Day
            </Button>
          </TabsContent>

          <TabsContent value="gear" className="space-y-3">
            {formData.required_gear.map((item, idx) => (
              <div key={idx} className="flex gap-2">
                <Input
                  placeholder="Item name (e.g., Water bottle, Sunscreen)"
                  value={item}
                  onChange={(e) => updateGearItem(idx, e.target.value)}
                  className="flex-1"
                />
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => removeGearItem(idx)}
                >
                  <Trash2 className="w-4 h-4" />
                </Button>
              </div>
            ))}
            <Button onClick={addGearItem}>
              <Plus className="w-4 h-4 mr-2" />
              Add Item
            </Button>
          </TabsContent>

          <TabsContent value="instructors" className="space-y-3">
            <div className="grid grid-cols-2 gap-3">
              {staff.map(member => (
                <div
                  key={member.id}
                  className={`p-3 border-2 rounded-lg cursor-pointer transition-all ${
                    formData.instructor_ids.includes(member.id)
                      ? 'border-orange-500 bg-orange-50'
                      : 'border-gray-200 hover:border-gray-300'
                  }`}
                  onClick={() => toggleInstructor(member.id)}
                >
                  <p className="font-medium">{member.first_name} {member.last_name}</p>
                  <Badge variant="outline" className="mt-1 capitalize">{member.role}</Badge>
                </div>
              ))}
            </div>
            {staff.length === 0 && (
              <p className="text-sm text-gray-500 text-center py-8">No staff members found</p>
            )}
          </TabsContent>

          <TabsContent value="photos" className="space-y-3">
            {formData.photo_gallery.map((photo, idx) => (
              <div key={idx} className="flex gap-2">
                <Input
                  placeholder="Photo URL"
                  value={photo}
                  onChange={(e) => updatePhoto(idx, e.target.value)}
                  className="flex-1"
                />
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => removePhoto(idx)}
                >
                  <Trash2 className="w-4 h-4" />
                </Button>
              </div>
            ))}
            <Button onClick={addPhoto}>
              <Plus className="w-4 h-4 mr-2" />
              Add Photo
            </Button>
          </TabsContent>
        </Tabs>

        <DialogFooter>
          <Button variant="outline" onClick={onClose}>Cancel</Button>
          <Button onClick={handleSave} className="bg-orange-500 hover:bg-orange-600">
            Save Details
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}