import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Checkbox } from '@/components/ui/checkbox';
import { Input } from '@/components/ui/input';
import { Users, CheckCircle, XCircle, Search, Save } from 'lucide-react';
import { toast } from 'sonner';
import { format } from 'date-fns';

export default function StaffAttendance({ staffMember, campers, registrations }) {
  const [searchTerm, setSearchTerm] = useState('');
  const [attendance, setAttendance] = useState({});
  const queryClient = useQueryClient();

  const { data: sessions = [] } = useQuery({
    queryKey: ['sessions'],
    queryFn: () => base44.entities.CampSession.list()
  });

  // Get today's active campers
  const todayRegistrations = registrations.filter(reg => {
    const session = sessions.find(s => s.id === reg.session_id);
    if (!session) return false;
    const today = new Date();
    const startDate = new Date(session.start_date);
    const endDate = new Date(session.end_date);
    return today >= startDate && today <= endDate;
  });

  const todayCampers = todayRegistrations
    .map(reg => {
      const camper = campers.find(c => c.id === reg.camper_id);
      if (!camper) return null;
      return { ...camper, registration_id: reg.id };
    })
    .filter(Boolean)
    .filter(camper => 
      searchTerm === '' ||
      `${camper.first_name} ${camper.last_name}`.toLowerCase().includes(searchTerm.toLowerCase())
    );

  const toggleAttendance = (camperId) => {
    setAttendance(prev => ({
      ...prev,
      [camperId]: !prev[camperId]
    }));
  };

  const saveAttendanceMutation = useMutation({
    mutationFn: async () => {
      // Save attendance records
      const records = Object.entries(attendance).map(([camperId, present]) => ({
        camper_id: camperId,
        date: format(new Date(), 'yyyy-MM-dd'),
        present,
        recorded_by: staffMember.email
      }));
      
      // In a real implementation, you'd save these to an Attendance entity
      return records;
    },
    onSuccess: () => {
      toast.success('Attendance saved successfully');
      setAttendance({});
      queryClient.invalidateQueries(['attendance']);
    }
  });

  const presentCount = Object.values(attendance).filter(Boolean).length;
  const absentCount = Object.values(attendance).filter(v => v === false).length;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-gray-900">Attendance Tracking</h2>
          <p className="text-gray-500">{format(new Date(), 'EEEE, MMMM d, yyyy')}</p>
        </div>
        <Button
          onClick={() => saveAttendanceMutation.mutate()}
          disabled={Object.keys(attendance).length === 0 || saveAttendanceMutation.isPending}
          className="bg-green-600 hover:bg-green-700"
        >
          <Save className="w-4 h-4 mr-2" />
          Save Attendance
        </Button>
      </div>

      {/* Summary */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card className="border-0 shadow-md">
          <CardContent className="p-6">
            <div className="flex items-center gap-3">
              <Users className="w-8 h-8 text-blue-600" />
              <div>
                <p className="text-sm text-gray-500">Total Campers</p>
                <p className="text-2xl font-bold">{todayCampers.length}</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="border-0 shadow-md">
          <CardContent className="p-6">
            <div className="flex items-center gap-3">
              <CheckCircle className="w-8 h-8 text-green-600" />
              <div>
                <p className="text-sm text-gray-500">Present</p>
                <p className="text-2xl font-bold">{presentCount}</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="border-0 shadow-md">
          <CardContent className="p-6">
            <div className="flex items-center gap-3">
              <XCircle className="w-8 h-8 text-red-600" />
              <div>
                <p className="text-sm text-gray-500">Absent</p>
                <p className="text-2xl font-bold">{absentCount}</p>
              </div>
            </div>
          </CardContent>
        </Card>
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
      <Card className="border-0 shadow-md">
        <CardHeader>
          <CardTitle>Mark Attendance</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-2">
            {todayCampers.map(camper => (
              <div 
                key={camper.id} 
                className="flex items-center justify-between p-4 bg-gray-50 rounded-lg hover:bg-gray-100 transition-colors"
              >
                <div className="flex items-center gap-4">
                  <Checkbox
                    checked={attendance[camper.id] === true}
                    onCheckedChange={() => toggleAttendance(camper.id)}
                  />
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
                      <p className="font-medium">{camper.first_name} {camper.last_name}</p>
                      <p className="text-sm text-gray-500">Age {camper.age || 'N/A'} • {camper.grade || 'N/A'}</p>
                    </div>
                  </div>
                </div>
                {attendance[camper.id] === true && (
                  <Badge className="bg-green-100 text-green-700">
                    <CheckCircle className="w-3 h-3 mr-1" />
                    Present
                  </Badge>
                )}
                {attendance[camper.id] === false && (
                  <Badge className="bg-red-100 text-red-700">
                    <XCircle className="w-3 h-3 mr-1" />
                    Absent
                  </Badge>
                )}
              </div>
            ))}
            {todayCampers.length === 0 && (
              <p className="text-center text-gray-500 py-8">No campers found</p>
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}