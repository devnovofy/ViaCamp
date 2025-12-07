import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { useQuery } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';
import { Calendar, Clock, MapPin, Users, Download } from 'lucide-react';
import { format, parseISO } from 'date-fns';

export default function ScheduleView({ registrations, campers }) {
  const { data: sessions = [] } = useQuery({
    queryKey: ['sessions-for-schedule'],
    queryFn: () => base44.entities.CampSession.list()
  });

  const { data: locations = [] } = useQuery({
    queryKey: ['locations-for-schedule'],
    queryFn: () => base44.entities.CampLocation.list()
  });

  const { data: programs = [] } = useQuery({
    queryKey: ['programs-for-schedule'],
    queryFn: () => base44.entities.Program.list()
  });

  const getSession = (sessionId) => sessions.find(s => s.id === sessionId);
  const getProgram = (programId) => programs.find(p => p.id === programId);
  const getLocation = (locationId) => locations.find(l => l.id === locationId);
  const getCamper = (camperId) => campers.find(c => c.id === camperId);

  const confirmedRegistrations = registrations.filter(r => r.status === 'confirmed');

  const groupedByWeek = {};
  confirmedRegistrations.forEach(reg => {
    const session = getSession(reg.session_id);
    if (session) {
      const weekKey = session.start_date;
      if (!groupedByWeek[weekKey]) {
        groupedByWeek[weekKey] = [];
      }
      groupedByWeek[weekKey].push({ ...reg, session });
    }
  });

  const sortedWeeks = Object.keys(groupedByWeek).sort();

  if (confirmedRegistrations.length === 0) {
    return (
      <Card className="border-0 shadow-md">
        <CardContent className="p-8 text-center">
          <Calendar className="w-12 h-12 text-gray-300 mx-auto mb-3" />
          <p className="text-gray-500">No confirmed sessions yet</p>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-4">
      {sortedWeeks.map(weekKey => {
        const weekRegs = groupedByWeek[weekKey];
        const firstSession = weekRegs[0].session;
        
        return (
          <Card key={weekKey} className="border-0 shadow-md">
            <CardHeader className="bg-gradient-to-r from-orange-50 to-amber-50">
              <div className="flex items-center justify-between">
                <CardTitle className="text-lg flex items-center gap-2">
                  <Calendar className="w-5 h-5 text-orange-600" />
                  {format(parseISO(firstSession.start_date), 'MMMM d')} - {format(parseISO(firstSession.end_date), 'MMMM d, yyyy')}
                </CardTitle>
                <Button variant="ghost" size="sm">
                  <Download className="w-4 h-4 mr-2" />
                  Schedule PDF
                </Button>
              </div>
            </CardHeader>
            <CardContent className="p-6">
              <div className="space-y-4">
                {weekRegs.map(reg => {
                  const camper = getCamper(reg.camper_id);
                  const session = reg.session;
                  const program = getProgram(session.program_id);
                  const location = getLocation(program?.location_id);

                  return (
                    <div key={reg.id} className="flex items-start gap-4 p-4 bg-gray-50 rounded-lg">
                      {camper?.photo_url && (
                        <img 
                          src={camper.photo_url} 
                          alt={camper.first_name}
                          className="w-12 h-12 rounded-full object-cover"
                        />
                      )}
                      <div className="flex-1">
                        <div className="flex items-center gap-2 mb-2">
                          <h4 className="font-semibold text-gray-900">
                            {camper?.first_name} {camper?.last_name}
                          </h4>
                          <Badge variant="outline" className="text-xs">
                            {session.session_type === 'full_week' ? 'Full Week' : 'Drop-In'}
                          </Badge>
                        </div>
                        
                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-sm">
                          <div className="flex items-center gap-2 text-gray-600">
                            <MapPin className="w-4 h-4 text-gray-400" />
                            {location?.name || 'Location TBD'}
                          </div>
                          <div className="flex items-center gap-2 text-gray-600">
                            <Clock className="w-4 h-4 text-gray-400" />
                            9:00 AM - 4:00 PM
                          </div>
                          <div className="flex items-center gap-2 text-gray-600">
                            <Users className="w-4 h-4 text-gray-400" />
                            {program?.name || session.name}
                          </div>
                        </div>

                        {reg.pickup_pin && (
                          <div className="mt-3 flex items-center gap-2 text-sm">
                            <Badge className="bg-slate-700 text-white">
                              Pickup PIN: {reg.pickup_pin}
                            </Badge>
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </CardContent>
          </Card>
        );
      })}
    </div>
  );
}