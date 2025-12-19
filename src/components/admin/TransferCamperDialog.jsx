import React, { useState, useEffect } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Checkbox } from '@/components/ui/checkbox';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';
import { AlertTriangle, ArrowRight, Users, Calendar, MapPin, Activity, DollarSign } from 'lucide-react';
import { toast } from 'sonner';
import { toArray } from '@/lib/utils';

export default function TransferCamperDialog({ camper, registration, open, onClose }) {
  const queryClient = useQueryClient();
  const [selectedLocation, setSelectedLocation] = useState('');
  const [selectedProgram, setSelectedProgram] = useState('');
  const [selectedSession, setSelectedSession] = useState('');
  const [selectedActivities, setSelectedActivities] = useState([]);
  const [overrideCapacity, setOverrideCapacity] = useState(false);
  const [transferring, setTransferring] = useState(false);

  const { data: locationsRaw } = useQuery({
    queryKey: ['locations-transfer'],
    queryFn: () => base44.entities.CampLocation.list()
  });

  const { data: allProgramsRaw } = useQuery({
    queryKey: ['programs-transfer'],
    queryFn: () => base44.entities.Program.list()
  });

  const { data: allSessionsRaw } = useQuery({
    queryKey: ['sessions-transfer'],
    queryFn: () => base44.entities.CampSession.list()
  });

  const { data: allActivitiesRaw } = useQuery({
    queryKey: ['activities-transfer'],
    queryFn: () => base44.entities.SessionActivity.list()
  });

  const { data: currentActivitySelectionsRaw } = useQuery({
    queryKey: ['current-selections', registration?.id],
    queryFn: () => base44.entities.ActivitySelection.filter({ registration_id: registration?.id }),
    enabled: !!registration
  });
  const locations = toArray(locationsRaw);
  const allPrograms = toArray(allProgramsRaw);
  const allSessions = toArray(allSessionsRaw);
  const allActivities = toArray(allActivitiesRaw);
  const currentActivitySelections = toArray(currentActivitySelectionsRaw);

  // Filter programs by selected location
  const programs = allPrograms.filter(p => p.location_id === selectedLocation);

  // Filter sessions by selected program
  const sessions = allSessions.filter(s => s.program_id === selectedProgram);

  // Filter activities by selected session
  const activities = allActivities.filter(a => a.session_id === selectedSession);

  // Get current session and location details
  const currentSession = allSessions.find(s => s.id === registration?.session_id);
  const currentProgram = allPrograms.find(p => p.id === currentSession?.program_id);
  const currentLocation = locations.find(l => l.id === currentProgram?.location_id);

  const newSession = allSessions.find(s => s.id === selectedSession);
  const newLocation = locations.find(l => l.id === selectedLocation);
  const newProgram = allPrograms.find(p => p.id === selectedProgram);

  // Calculate price difference
  const calculatePriceDifference = () => {
    const oldPrice = currentSession?.price || 0;
    const newPrice = newSession?.price || 0;
    return newPrice - oldPrice;
  };

  const priceDiff = calculatePriceDifference();

  // Check capacity warnings
  const getCapacityWarning = (item, type) => {
    if (!item) return null;
    
    const enrolled = item.enrolled_count || 0;
    const capacity = item.capacity || item.max_participants;
    
    if (!capacity) return null;
    
    if (enrolled >= capacity) {
      return { type, full: true, enrolled, capacity };
    }
    
    return { type, full: false, enrolled, capacity };
  };

  const sessionWarning = getCapacityWarning(newSession, 'session');
  const hasCapacityIssue = sessionWarning?.full || 
    activities.some(a => selectedActivities.includes(a.id) && getCapacityWarning(a, 'activity')?.full);

  const handleTransfer = async () => {
    if (!selectedSession) {
      toast.error('Please select a new session');
      return;
    }

    if (hasCapacityIssue && !overrideCapacity) {
      toast.error('Capacity exceeded. Enable override to proceed.');
      return;
    }

    setTransferring(true);

    try {
      // 1. Update old session enrollment count
      if (currentSession) {
        await base44.entities.CampSession.update(currentSession.id, {
          enrolled_count: Math.max(0, (currentSession.enrolled_count || 0) - 1)
        });
      }

      // 2. Update new session enrollment count
      if (newSession) {
        await base44.entities.CampSession.update(newSession.id, {
          enrolled_count: (newSession.enrolled_count || 0) + 1
        });
      }

      // 3. Delete old activity selections
      await Promise.all(
        currentActivitySelections.map(sel => 
          base44.entities.ActivitySelection.delete(sel.id)
        )
      );

      // 4. Update old activities enrollment count
      const oldActivities = allActivities.filter(a => 
        currentActivitySelections.some(sel => sel.activity_id === a.id)
      );
      await Promise.all(
        oldActivities.map(activity =>
          base44.entities.SessionActivity.update(activity.id, {
            enrolled_count: Math.max(0, (activity.enrolled_count || 0) - 1)
          })
        )
      );

      // 5. Create new activity selections
      await Promise.all(
        selectedActivities.map(activityId =>
          base44.entities.ActivitySelection.create({
            registration_id: registration.id,
            activity_id: activityId,
            camper_id: camper.id
          })
        )
      );

      // 6. Update new activities enrollment count
      const newActivities = allActivities.filter(a => selectedActivities.includes(a.id));
      await Promise.all(
        newActivities.map(activity =>
          base44.entities.SessionActivity.update(activity.id, {
            enrolled_count: (activity.enrolled_count || 0) + 1
          })
        )
      );

      // 7. Update registration
      await base44.entities.Registration.update(registration.id, {
        session_id: selectedSession,
        location_id: selectedLocation
      });

      // 8. Create financial adjustment if needed
      if (priceDiff !== 0) {
        await base44.entities.Payment.create({
          parent_email: camper.parent_email,
          amount: Math.abs(priceDiff),
          payment_date: new Date().toISOString().split('T')[0],
          status: 'pending_approval',
          method: priceDiff > 0 ? 'adjustment_charge' : 'adjustment_refund',
          notes: `Transfer adjustment: ${camper.first_name} ${camper.last_name} from ${currentSession?.name} to ${newSession?.name}`
        });
      }

      toast.success('Camper transferred successfully');
      queryClient.invalidateQueries();
      onClose();
    } catch (error) {
      console.error('Transfer failed:', error);
      toast.error('Transfer failed. Please try again.');
    } finally {
      setTransferring(false);
    }
  };

  if (!camper || !registration) return null;

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Transfer Camper</DialogTitle>
          <p className="text-sm text-gray-500">
            Transfer {camper.first_name} {camper.last_name} to a new location, program, session, or activities
          </p>
        </DialogHeader>

        <div className="space-y-6">
          {/* Current Enrollment */}
          <Card className="bg-gray-50 border-gray-200">
            <CardContent className="p-4">
              <h3 className="font-semibold text-sm mb-3">Current Enrollment</h3>
              <div className="space-y-2 text-sm">
                <div className="flex items-center gap-2">
                  <MapPin className="w-4 h-4 text-gray-500" />
                  <span className="text-gray-600">Location:</span>
                  <span className="font-medium">{currentLocation?.name}</span>
                </div>
                <div className="flex items-center gap-2">
                  <Calendar className="w-4 h-4 text-gray-500" />
                  <span className="text-gray-600">Program:</span>
                  <span className="font-medium">{currentProgram?.name}</span>
                </div>
                <div className="flex items-center gap-2">
                  <Calendar className="w-4 h-4 text-gray-500" />
                  <span className="text-gray-600">Session:</span>
                  <span className="font-medium">{currentSession?.name}</span>
                </div>
                {currentActivitySelections.length > 0 && (
                  <div className="flex items-center gap-2">
                    <Activity className="w-4 h-4 text-gray-500" />
                    <span className="text-gray-600">Activities:</span>
                    <span className="font-medium">
                      {currentActivitySelections.length} selected
                    </span>
                  </div>
                )}
              </div>
            </CardContent>
          </Card>

          <div className="flex items-center justify-center">
            <ArrowRight className="w-6 h-6 text-orange-500" />
          </div>

          {/* New Selection */}
          <div className="space-y-4">
            <h3 className="font-semibold">Transfer To</h3>

            {/* Location */}
            <div className="space-y-2">
              <Label>Location *</Label>
              <Select value={selectedLocation} onValueChange={(v) => {
                setSelectedLocation(v);
                setSelectedProgram('');
                setSelectedSession('');
                setSelectedActivities([]);
              }}>
                <SelectTrigger>
                  <SelectValue placeholder="Select location" />
                </SelectTrigger>
                <SelectContent>
                  {locations.map(loc => (
                    <SelectItem key={loc.id} value={loc.id}>{loc.name}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {/* Program */}
            {selectedLocation && (
              <div className="space-y-2">
                <Label>Program *</Label>
                <Select value={selectedProgram} onValueChange={(v) => {
                  setSelectedProgram(v);
                  setSelectedSession('');
                  setSelectedActivities([]);
                }}>
                  <SelectTrigger>
                    <SelectValue placeholder="Select program" />
                  </SelectTrigger>
                  <SelectContent>
                    {programs.map(prog => (
                      <SelectItem key={prog.id} value={prog.id}>{prog.name}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            )}

            {/* Session */}
            {selectedProgram && (
              <div className="space-y-2">
                <Label>Session *</Label>
                <Select value={selectedSession} onValueChange={(v) => {
                  setSelectedSession(v);
                  setSelectedActivities([]);
                }}>
                  <SelectTrigger>
                    <SelectValue placeholder="Select session" />
                  </SelectTrigger>
                  <SelectContent>
                    {sessions.map(sess => {
                      const warning = getCapacityWarning(sess, 'session');
                      return (
                        <SelectItem key={sess.id} value={sess.id}>
                          <div className="flex items-center justify-between w-full">
                            <span>{sess.name}</span>
                            {warning && (
                              <Badge variant={warning.full ? "destructive" : "secondary"} className="ml-2 text-xs">
                                {warning.enrolled}/{warning.capacity}
                              </Badge>
                            )}
                          </div>
                        </SelectItem>
                      );
                    })}
                  </SelectContent>
                </Select>
                {sessionWarning?.full && (
                  <div className="flex items-center gap-2 text-sm text-red-600">
                    <AlertTriangle className="w-4 h-4" />
                    <span>Session is at full capacity</span>
                  </div>
                )}
              </div>
            )}

            {/* Activities */}
            {selectedSession && activities.length > 0 && (
              <div className="space-y-2">
                <Label>Activities (Optional)</Label>
                <div className="space-y-2 border rounded-lg p-3">
                  {activities.map(activity => {
                    const warning = getCapacityWarning(activity, 'activity');
                    const isSelected = selectedActivities.includes(activity.id);
                    
                    return (
                      <div key={activity.id} className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <Checkbox
                            checked={isSelected}
                            onCheckedChange={(checked) => {
                              if (checked) {
                                setSelectedActivities([...selectedActivities, activity.id]);
                              } else {
                                setSelectedActivities(selectedActivities.filter(id => id !== activity.id));
                              }
                            }}
                          />
                          <span className="text-sm">{activity.name}</span>
                        </div>
                        {warning && (
                          <div className="flex items-center gap-2">
                            <Badge variant={warning.full ? "destructive" : "secondary"} className="text-xs">
                              {warning.enrolled}/{warning.capacity}
                            </Badge>
                            {warning.full && <AlertTriangle className="w-4 h-4 text-red-500" />}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </div>

          {/* Capacity Override */}
          {hasCapacityIssue && (
            <Card className="border-amber-200 bg-amber-50">
              <CardContent className="p-4">
                <div className="flex items-start gap-3">
                  <AlertTriangle className="w-5 h-5 text-amber-600 mt-0.5" />
                  <div className="flex-1">
                    <p className="font-medium text-amber-900">Capacity Warning</p>
                    <p className="text-sm text-amber-700 mt-1">
                      One or more selections are at full capacity
                    </p>
                    <div className="flex items-center gap-2 mt-3">
                      <Checkbox
                        checked={overrideCapacity}
                        onCheckedChange={setOverrideCapacity}
                      />
                      <span className="text-sm font-medium">Override capacity limits</span>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          )}

          {/* Financial Summary */}
          {selectedSession && priceDiff !== 0 && (
            <Card className="border-blue-200 bg-blue-50">
              <CardContent className="p-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <DollarSign className="w-5 h-5 text-blue-600" />
                    <span className="font-medium text-blue-900">Financial Adjustment</span>
                  </div>
                  <div className="text-right">
                    <p className={`text-lg font-bold ${priceDiff > 0 ? 'text-red-600' : 'text-green-600'}`}>
                      {priceDiff > 0 ? '+' : ''}{priceDiff.toFixed(2)} CAD
                    </p>
                    <p className="text-xs text-blue-700">
                      {priceDiff > 0 ? 'Additional payment required' : 'Refund pending'}
                    </p>
                  </div>
                </div>
              </CardContent>
            </Card>
          )}
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={onClose} disabled={transferring}>
            Cancel
          </Button>
          <Button
            onClick={handleTransfer}
            disabled={!selectedSession || transferring || (hasCapacityIssue && !overrideCapacity)}
            className="bg-orange-500 hover:bg-orange-600"
          >
            {transferring ? 'Transferring...' : 'Confirm Transfer'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}