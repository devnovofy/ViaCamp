import React, { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Badge } from '@/components/ui/badge';
import { Checkbox } from '@/components/ui/checkbox';
import { useRegistration } from './RegistrationContext';
import { base44 } from '@/api/base44Client';
import { useQuery } from '@tanstack/react-query';
import { MapPin, Calendar, ArrowRight, ArrowLeft, CheckSquare, Users, Clock } from 'lucide-react';
import { format, parseISO, startOfWeek, addDays } from 'date-fns';
import { cn } from '@/lib/utils';
import AIRecommendations from './AIRecommendations';

export default function Step3Sessions() {
  const { registrationData, updateData, nextStep, prevStep } = useRegistration();
  const [selectedLocation, setSelectedLocation] = useState(registrationData.selectedLocation || '');
  const [viewMode, setViewMode] = useState('full_week');
  const [selectedSessions, setSelectedSessions] = useState(registrationData.selectedSessions || {});
  const [activeCamperIndex, setActiveCamperIndex] = useState(0);

  const { data: locations = [] } = useQuery({
    queryKey: ['locations'],
    queryFn: async () => {
      const locs = await base44.entities.CampLocation.list();
      return locs.filter(l => l.status === 'published');
    }
  });

  const { data: allPrograms = [] } = useQuery({
    queryKey: ['programs'],
    queryFn: async () => {
      const progs = await base44.entities.Program.list();
      return progs.filter(p => p.status === 'published');
    }
  });

  const { data: sessions = [] } = useQuery({
    queryKey: ['sessions', selectedLocation],
    queryFn: async () => {
      const allSessions = await base44.entities.CampSession.filter({ is_active: true });
      return allSessions.filter(s => {
        const program = allPrograms.find(p => p.id === s.program_id);
        return program && program.status === 'published' && (!selectedLocation || program.location_id === selectedLocation);
      });
    },
    enabled: allPrograms.length > 0
  });

  const campers = registrationData.campers;
  const activeCamper = campers[activeCamperIndex];

  const filteredSessions = sessions.filter(s => 
    s.session_type === viewMode && 
    (!selectedLocation || s.location_id === selectedLocation)
  );

  const toggleSession = (sessionId) => {
    const camperId = activeCamper.id;
    const camperSessions = selectedSessions[camperId] || [];
    
    if (camperSessions.includes(sessionId)) {
      setSelectedSessions({
        ...selectedSessions,
        [camperId]: camperSessions.filter(id => id !== sessionId)
      });
    } else {
      setSelectedSessions({
        ...selectedSessions,
        [camperId]: [...camperSessions, sessionId]
      });
    }
  };

  const selectAllForCamper = () => {
    const camperId = activeCamper.id;
    const allSessionIds = filteredSessions
      .filter(s => s.enrolled_count < s.capacity)
      .map(s => s.id);
    setSelectedSessions({
      ...selectedSessions,
      [camperId]: allSessionIds
    });
  };

  const getSessionStatus = (session) => {
    if (session.enrolled_count >= session.capacity) return 'full';
    if (session.enrolled_count >= session.capacity * 0.9) return 'almost_full';
    return 'available';
  };

  const calculateSubtotal = () => {
    let total = 0;
    Object.values(selectedSessions).forEach(sessionIds => {
      sessionIds.forEach(id => {
        const session = sessions.find(s => s.id === id);
        if (session) total += session.price;
      });
    });
    return total;
  };

  const handleContinue = () => {
    updateData({ 
      selectedSessions, 
      selectedLocation,
      subtotal: calculateSubtotal()
    });
    nextStep();
  };

  const hasSelections = Object.values(selectedSessions).some(arr => arr.length > 0);

  return (
    <div className="max-w-4xl mx-auto">
      <div className="text-center mb-8">
        <h1 className="text-3xl font-bold text-gray-900 mb-2">Choose Your Sessions</h1>
        <p className="text-gray-500">Select weeks or individual days for each camper</p>
      </div>

      {/* Location Selector */}
      <Card className="border-0 shadow-lg mb-6">
        <CardContent className="p-4">
          <div className="flex items-center gap-4">
            <MapPin className="w-5 h-5 text-orange-500" />
            <div className="flex-1">
              <Label className="text-sm font-medium text-gray-700">Camp Location</Label>
              <Select value={selectedLocation} onValueChange={setSelectedLocation}>
                <SelectTrigger className="mt-1">
                  <SelectValue placeholder="Select a camp location" />
                </SelectTrigger>
                <SelectContent>
                  {locations.map(loc => (
                    <SelectItem key={loc.id} value={loc.id}>
                      {loc.name} - {loc.address}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Camper Tabs */}
      {campers.length > 1 && (
        <div className="flex gap-2 mb-4 overflow-x-auto pb-2">
          {campers.map((camper, index) => (
            <Button
              key={camper.id}
              variant={activeCamperIndex === index ? "default" : "outline"}
              size="sm"
              className={cn(
                "flex-shrink-0",
                activeCamperIndex === index && "bg-slate-800"
              )}
              onClick={() => setActiveCamperIndex(index)}
            >
              {camper.firstName || `Camper ${index + 1}`}
              {(selectedSessions[camper.id]?.length || 0) > 0 && (
                <Badge variant="secondary" className="ml-2 bg-orange-100 text-orange-700">
                  {selectedSessions[camper.id].length}
                </Badge>
              )}
            </Button>
          ))}
        </div>
      )}

      {/* AI Recommendations */}
      {activeCamper && (
        <div className="mb-6">
          <AIRecommendations
            camper={activeCamper}
            sessions={sessions}
            type="sessions"
            onSelect={(session) => toggleSession(session.id)}
          />
        </div>
      )}

      {/* View Mode Toggle */}
      <div className="flex items-center justify-between mb-6">
        <Tabs value={viewMode} onValueChange={setViewMode}>
          <TabsList>
            <TabsTrigger value="full_week" className="flex items-center gap-2">
              <Calendar className="w-4 h-4" />
              Full Weeks
            </TabsTrigger>
            <TabsTrigger value="drop_in_day" className="flex items-center gap-2">
              <Clock className="w-4 h-4" />
              Drop-In Days
            </TabsTrigger>
          </TabsList>
        </Tabs>

        <Button
          variant="outline"
          size="sm"
          onClick={selectAllForCamper}
          className="text-orange-600 border-orange-200 hover:bg-orange-50"
        >
          <CheckSquare className="w-4 h-4 mr-2" />
          Select All Summer
        </Button>
      </div>

      {/* Sessions Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 mb-6">
        {filteredSessions.map(session => {
          const status = getSessionStatus(session);
          const isSelected = (selectedSessions[activeCamper?.id] || []).includes(session.id);
          const spotsLeft = session.capacity - session.enrolled_count;

          return (
            <Card
              key={session.id}
              className={cn(
                "cursor-pointer transition-all border-2",
                status === 'full' && "opacity-60 cursor-not-allowed",
                isSelected && "border-orange-500 bg-orange-50",
                !isSelected && status !== 'full' && "border-transparent hover:border-gray-200"
              )}
              onClick={() => status !== 'full' && toggleSession(session.id)}
            >
              <CardContent className="p-4">
                <div className="flex items-start justify-between mb-3">
                  <div>
                    <h3 className="font-semibold text-gray-900">{session.name}</h3>
                    <p className="text-sm text-gray-500">
                      {format(parseISO(session.start_date), 'MMM d')} - {format(parseISO(session.end_date), 'MMM d')}
                    </p>
                  </div>
                  <Checkbox
                    checked={isSelected}
                    disabled={status === 'full'}
                    className="mt-1"
                  />
                </div>
                
                <div className="flex items-center justify-between">
                  <span className="text-lg font-bold text-gray-900">${session.price}</span>
                  <Badge
                    variant="secondary"
                    className={cn(
                      status === 'full' && "bg-red-100 text-red-700",
                      status === 'almost_full' && "bg-amber-100 text-amber-700",
                      status === 'available' && "bg-emerald-100 text-emerald-700"
                    )}
                  >
                    {status === 'full' ? (
                      'Waitlist'
                    ) : (
                      <span className="flex items-center gap-1">
                        <Users className="w-3 h-3" />
                        {spotsLeft} spots
                      </span>
                    )}
                  </Badge>
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>

      {filteredSessions.length === 0 && (
        <div className="text-center py-12 text-gray-500">
          <Calendar className="w-12 h-12 mx-auto mb-4 text-gray-300" />
          <p>No sessions available for the selected criteria</p>
        </div>
      )}

      {/* Summary Footer */}
      <Card className="border-0 shadow-lg bg-gradient-to-r from-slate-800 to-slate-900 text-white">
        <CardContent className="p-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-slate-300 text-sm">Sessions Subtotal</p>
              <p className="text-2xl font-bold">${calculateSubtotal().toFixed(2)}</p>
            </div>
            <div className="flex gap-3">
              <Button
                variant="outline"
                className="border-slate-600 text-white hover:bg-slate-700"
                onClick={prevStep}
              >
                <ArrowLeft className="w-4 h-4 mr-2" />
                Back
              </Button>
              <Button
                className="bg-orange-500 hover:bg-orange-600"
                onClick={handleContinue}
                disabled={!hasSelections}
              >
                Continue
                <ArrowRight className="w-4 h-4 ml-2" />
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

function Label({ children, className }) {
  return <label className={cn("block", className)}>{children}</label>;
}