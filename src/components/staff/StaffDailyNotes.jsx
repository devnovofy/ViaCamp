import React, { useState } from 'react';
import { useMutation, useQueryClient, useQuery } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import { 
  Search, FileText, Save, Smile, Meh, Frown,
  Plus, Users 
} from 'lucide-react';
import { toast } from 'sonner';
import { format } from 'date-fns';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter
} from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';

export default function StaffDailyNotes({ staffMember, campers }) {
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCamper, setSelectedCamper] = useState(null);
  const [noteDialogOpen, setNoteDialogOpen] = useState(false);
  const [noteForm, setNoteForm] = useState({
    mood: 'good',
    activities_participated: '',
    behavior_notes: '',
    wellbeing_notes: '',
    ate_lunch: true,
    took_nap: false
  });

  const queryClient = useQueryClient();

  const { data: notes = [] } = useQuery({
    queryKey: ['daily-notes'],
    queryFn: () => base44.entities.Message.filter({ 
      from_staff: staffMember.email,
      type: 'daily_note' 
    })
  });

  const createNoteMutation = useMutation({
    mutationFn: async (noteData) => {
      // Using Message entity to store daily notes
      await base44.entities.Message.create({
        from_staff: staffMember.email,
        to_parent: selectedCamper.parent_email,
        subject: `Daily Note - ${selectedCamper.first_name}`,
        content: JSON.stringify(noteData),
        type: 'daily_note',
        camper_id: selectedCamper.id,
        date: format(new Date(), 'yyyy-MM-dd'),
        read: false
      });
    },
    onSuccess: () => {
      toast.success('Daily note saved');
      queryClient.invalidateQueries(['daily-notes']);
      setNoteDialogOpen(false);
      setSelectedCamper(null);
      resetForm();
    }
  });

  const resetForm = () => {
    setNoteForm({
      mood: 'good',
      activities_participated: '',
      behavior_notes: '',
      wellbeing_notes: '',
      ate_lunch: true,
      took_nap: false
    });
  };

  const openNoteDialog = (camper) => {
    setSelectedCamper(camper);
    setNoteDialogOpen(true);
  };

  const handleSubmit = () => {
    createNoteMutation.mutate(noteForm);
  };

  const filteredCampers = campers.filter(camper =>
    searchTerm === '' ||
    `${camper.first_name} ${camper.last_name}`.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const moodIcons = {
    great: { icon: Smile, color: 'text-green-600', bg: 'bg-green-100' },
    good: { icon: Smile, color: 'text-blue-600', bg: 'bg-blue-100' },
    okay: { icon: Meh, color: 'text-amber-600', bg: 'bg-amber-100' },
    difficult: { icon: Frown, color: 'text-red-600', bg: 'bg-red-100' }
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-gray-900">Daily Notes & Well-Being</h2>
        <p className="text-gray-500">Record observations and notes for each camper</p>
      </div>

      {/* Search */}
      <div className="relative">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
        <Input
          placeholder="Search campers..."
          className="pl-10"
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
        />
      </div>

      {/* Camper List */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {filteredCampers.map(camper => {
          const todaysNote = notes.find(
            n => n.camper_id === camper.id && n.date === format(new Date(), 'yyyy-MM-dd')
          );

          return (
            <Card key={camper.id} className="border-0 shadow-md hover:shadow-lg transition-shadow">
              <CardContent className="p-6">
                <div className="flex items-center justify-between mb-4">
                  <div className="flex items-center gap-3">
                    {camper.photo_url ? (
                      <img 
                        src={camper.photo_url} 
                        alt={camper.first_name}
                        className="w-12 h-12 rounded-full object-cover"
                      />
                    ) : (
                      <div className="w-12 h-12 bg-gray-200 rounded-full flex items-center justify-center">
                        <Users className="w-6 h-6 text-gray-400" />
                      </div>
                    )}
                    <div>
                      <p className="font-semibold">{camper.first_name} {camper.last_name}</p>
                      <p className="text-sm text-gray-500">Age {camper.age || 'N/A'}</p>
                    </div>
                  </div>
                  {todaysNote && (
                    <Badge className="bg-green-100 text-green-700">
                      Note Added
                    </Badge>
                  )}
                </div>
                <Button
                  onClick={() => openNoteDialog(camper)}
                  className="w-full bg-green-600 hover:bg-green-700"
                  size="sm"
                >
                  <Plus className="w-4 h-4 mr-2" />
                  {todaysNote ? 'Update Note' : 'Add Daily Note'}
                </Button>
              </CardContent>
            </Card>
          );
        })}
      </div>

      {/* Note Dialog */}
      <Dialog open={noteDialogOpen} onOpenChange={setNoteDialogOpen}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>
              Daily Note - {selectedCamper?.first_name} {selectedCamper?.last_name}
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-4">
            {/* Mood Selection */}
            <div className="space-y-2">
              <Label>How was their day?</Label>
              <div className="grid grid-cols-4 gap-2">
                {Object.entries(moodIcons).map(([mood, { icon: Icon, color, bg }]) => (
                  <button
                    key={mood}
                    onClick={() => setNoteForm({ ...noteForm, mood })}
                    className={`p-3 rounded-lg border-2 transition-all ${
                      noteForm.mood === mood
                        ? `${bg} border-current`
                        : 'border-gray-200 hover:border-gray-300'
                    }`}
                  >
                    <Icon className={`w-6 h-6 mx-auto mb-1 ${color}`} />
                    <p className="text-xs font-medium capitalize">{mood}</p>
                  </button>
                ))}
              </div>
            </div>

            {/* Activities */}
            <div className="space-y-2">
              <Label>Activities Participated</Label>
              <Input
                placeholder="e.g., Swimming, Arts & Crafts, Soccer"
                value={noteForm.activities_participated}
                onChange={(e) => setNoteForm({ ...noteForm, activities_participated: e.target.value })}
              />
            </div>

            {/* Behavior Notes */}
            <div className="space-y-2">
              <Label>Behavior & Social Notes</Label>
              <Textarea
                placeholder="How did they interact with others? Any notable behavior?"
                value={noteForm.behavior_notes}
                onChange={(e) => setNoteForm({ ...noteForm, behavior_notes: e.target.value })}
                rows={3}
              />
            </div>

            {/* Wellbeing Notes */}
            <div className="space-y-2">
              <Label>Well-Being & Health Notes</Label>
              <Textarea
                placeholder="Any injuries, complaints, or health observations?"
                value={noteForm.wellbeing_notes}
                onChange={(e) => setNoteForm({ ...noteForm, wellbeing_notes: e.target.value })}
                rows={3}
              />
            </div>

            {/* Quick Checks */}
            <div className="grid grid-cols-2 gap-4">
              <div className="flex items-center gap-2">
                <input
                  type="checkbox"
                  id="ate-lunch"
                  checked={noteForm.ate_lunch}
                  onChange={(e) => setNoteForm({ ...noteForm, ate_lunch: e.target.checked })}
                  className="w-4 h-4"
                />
                <Label htmlFor="ate-lunch" className="cursor-pointer">Ate lunch</Label>
              </div>
              <div className="flex items-center gap-2">
                <input
                  type="checkbox"
                  id="took-nap"
                  checked={noteForm.took_nap}
                  onChange={(e) => setNoteForm({ ...noteForm, took_nap: e.target.checked })}
                  className="w-4 h-4"
                />
                <Label htmlFor="took-nap" className="cursor-pointer">Took nap/rest</Label>
              </div>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setNoteDialogOpen(false)}>
              Cancel
            </Button>
            <Button
              onClick={handleSubmit}
              disabled={createNoteMutation.isPending}
              className="bg-green-600 hover:bg-green-700"
            >
              <Save className="w-4 h-4 mr-2" />
              Save Note
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}