import React from 'react';
import { useQuery } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Users, CheckCircle, Clock, AlertTriangle, Calendar } from 'lucide-react';
import { format, isToday, parseISO } from 'date-fns';

export default function StaffDashboardOverview({ staffMember, campers, registrations }) {
  const { data: sessions = [] } = useQuery({
    queryKey: ['sessions'],
    queryFn: () => base44.entities.CampSession.list()
  });

  const { data: programs = [] } = useQuery({
    queryKey: ['programs'],
    queryFn: () => base44.entities.Program.list()
  });

  // Get today's registrations
  const todayRegistrations = registrations.filter(reg => {
    const session = sessions.find(s => s.id === reg.session_id);
    if (!session) return false;
    const startDate = parseISO(session.start_date);
    const endDate = parseISO(session.end_date);
    const today = new Date();
    return today >= startDate && today <= endDate;
  });

  const todayCampers = todayRegistrations
    .map(reg => campers.find(c => c.id === reg.camper_id))
    .filter(Boolean);

  // Filter by staff's assigned sessions/locations if applicable
  const assignedSessions = staffMember.location_ids?.length > 0
    ? sessions.filter(s => {
        const program = programs.find(p => p.id === s.program_id);
        return staffMember.location_ids.includes(program?.location_id);
      })
    : sessions;

  const tasksForToday = [
    { task: 'Morning Check-In', time: '8:00 AM', status: 'pending' },
    { task: 'Swimming Activity', time: '10:00 AM', status: 'pending' },
    { task: 'Lunch Supervision', time: '12:00 PM', status: 'pending' },
    { task: 'Arts & Crafts', time: '2:00 PM', status: 'pending' },
    { task: 'Afternoon Check-Out', time: '4:00 PM', status: 'pending' }
  ];

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-gray-900">Welcome back, {staffMember.first_name}!</h2>
        <p className="text-gray-500">Here's what's happening today</p>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card className="border-0 shadow-md">
          <CardContent className="p-6">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 bg-blue-100 rounded-xl flex items-center justify-center">
                <Users className="w-6 h-6 text-blue-600" />
              </div>
              <div>
                <p className="text-sm text-gray-500">Today's Campers</p>
                <p className="text-2xl font-bold">{todayCampers.length}</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="border-0 shadow-md">
          <CardContent className="p-6">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 bg-green-100 rounded-xl flex items-center justify-center">
                <CheckCircle className="w-6 h-6 text-green-600" />
              </div>
              <div>
                <p className="text-sm text-gray-500">Checked In</p>
                <p className="text-2xl font-bold">0</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="border-0 shadow-md">
          <CardContent className="p-6">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 bg-amber-100 rounded-xl flex items-center justify-center">
                <Clock className="w-6 h-6 text-amber-600" />
              </div>
              <div>
                <p className="text-sm text-gray-500">Pending Tasks</p>
                <p className="text-2xl font-bold">{tasksForToday.length}</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="border-0 shadow-md">
          <CardContent className="p-6">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 bg-red-100 rounded-xl flex items-center justify-center">
                <AlertTriangle className="w-6 h-6 text-red-600" />
              </div>
              <div>
                <p className="text-sm text-gray-500">Medical Alerts</p>
                <p className="text-2xl font-bold">
                  {todayCampers.filter(c => c.allergies || c.medications).length}
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Today's Schedule */}
        <Card className="border-0 shadow-md">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Calendar className="w-5 h-5 text-green-600" />
              Today's Schedule
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {tasksForToday.map((task, idx) => (
                <div key={idx} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                  <div className="flex items-center gap-3">
                    <div className="w-2 h-2 bg-green-600 rounded-full"></div>
                    <div>
                      <p className="font-medium">{task.task}</p>
                      <p className="text-sm text-gray-500">{task.time}</p>
                    </div>
                  </div>
                  <Badge variant="secondary">{task.status}</Badge>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        {/* Today's Campers */}
        <Card className="border-0 shadow-md">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Users className="w-5 h-5 text-green-600" />
              Today's Campers ({todayCampers.length})
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-2 max-h-96 overflow-y-auto">
              {todayCampers.map(camper => (
                <div key={camper.id} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                  <div className="flex items-center gap-3">
                    {camper.photo_url ? (
                      <img 
                        src={camper.photo_url} 
                        alt={camper.first_name}
                        className="w-10 h-10 rounded-full object-cover"
                      />
                    ) : (
                      <div className="w-10 h-10 bg-gray-200 rounded-full flex items-center justify-center">
                        <Users className="w-5 h-5 text-gray-400" />
                      </div>
                    )}
                    <div>
                      <p className="font-medium">{camper.first_name} {camper.last_name}</p>
                      <p className="text-sm text-gray-500">Age {camper.age || 'N/A'}</p>
                    </div>
                  </div>
                  {(camper.allergies || camper.medications) && (
                    <Badge className="bg-red-100 text-red-700">
                      <AlertTriangle className="w-3 h-3 mr-1" />
                      Medical
                    </Badge>
                  )}
                </div>
              ))}
              {todayCampers.length === 0 && (
                <p className="text-center text-gray-500 py-8">No campers scheduled for today</p>
              )}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}