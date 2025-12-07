import React, { useState } from 'react';
import { useMutation, useQueryClient, useQuery } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Search, UserCheck, UserX, Clock, AlertCircle } from 'lucide-react';
import { toast } from 'sonner';
import { format } from 'date-fns';

export default function StaffCheckInOut({ staffMember, campers, registrations }) {
  const [searchPin, setSearchPin] = useState('');
  const [foundCamper, setFoundCamper] = useState(null);
  const queryClient = useQueryClient();

  const { data: healthRecords = [] } = useQuery({
    queryKey: ['health-records'],
    queryFn: () => base44.entities.HealthRecord.list()
  });

  const handleSearch = () => {
    const reg = registrations.find(r => r.pickup_pin === searchPin);
    if (reg) {
      const camper = campers.find(c => c.id === reg.camper_id);
      if (camper) {
        const health = healthRecords.find(h => h.camper_id === camper.id);
        setFoundCamper({ ...camper, registration: reg, health });
      } else {
        toast.error('Camper not found');
        setFoundCamper(null);
      }
    } else {
      toast.error('Invalid PIN');
      setFoundCamper(null);
    }
  };

  const checkInMutation = useMutation({
    mutationFn: async (camper) => {
      // Record check-in time
      await base44.entities.Registration.update(camper.registration.id, {
        last_checkin_time: new Date().toISOString()
      });
    },
    onSuccess: () => {
      toast.success('Check-in recorded');
      queryClient.invalidateQueries(['all-registrations']);
      setSearchPin('');
      setFoundCamper(null);
    }
  });

  const checkOutMutation = useMutation({
    mutationFn: async (camper) => {
      // Record check-out time
      await base44.entities.Registration.update(camper.registration.id, {
        last_checkout_time: new Date().toISOString()
      });
    },
    onSuccess: () => {
      toast.success('Check-out recorded');
      queryClient.invalidateQueries(['all-registrations']);
      setSearchPin('');
      setFoundCamper(null);
    }
  });

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-gray-900">Check-In / Check-Out</h2>
        <p className="text-gray-500">Scan or enter camper pickup PIN</p>
      </div>

      {/* PIN Search */}
      <Card className="border-0 shadow-md">
        <CardContent className="p-6">
          <div className="flex gap-3">
            <div className="flex-1">
              <Input
                type="text"
                placeholder="Enter 4-digit PIN..."
                value={searchPin}
                onChange={(e) => setSearchPin(e.target.value)}
                className="text-2xl text-center tracking-widest"
                maxLength={4}
                onKeyPress={(e) => {
                  if (e.key === 'Enter' && searchPin.length === 4) {
                    handleSearch();
                  }
                }}
              />
            </div>
            <Button
              onClick={handleSearch}
              disabled={searchPin.length !== 4}
              className="bg-green-600 hover:bg-green-700"
              size="lg"
            >
              <Search className="w-5 h-5 mr-2" />
              Search
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Camper Details */}
      {foundCamper && (
        <Card className="border-0 shadow-lg border-green-200">
          <CardHeader className="bg-green-50">
            <CardTitle className="flex items-center gap-2">
              <UserCheck className="w-5 h-5 text-green-600" />
              Camper Found
            </CardTitle>
          </CardHeader>
          <CardContent className="p-6">
            <div className="space-y-6">
              {/* Camper Info */}
              <div className="flex items-center gap-4">
                {foundCamper.photo_url ? (
                  <img 
                    src={foundCamper.photo_url} 
                    alt={foundCamper.first_name}
                    className="w-24 h-24 rounded-xl object-cover"
                  />
                ) : (
                  <div className="w-24 h-24 bg-gray-200 rounded-xl flex items-center justify-center">
                    <UserCheck className="w-12 h-12 text-gray-400" />
                  </div>
                )}
                <div className="flex-1">
                  <h3 className="text-2xl font-bold">
                    {foundCamper.first_name} {foundCamper.last_name}
                  </h3>
                  <div className="flex gap-2 mt-2">
                    <Badge variant="outline">Age {foundCamper.age || 'N/A'}</Badge>
                    <Badge variant="outline">{foundCamper.grade || 'N/A'}</Badge>
                  </div>
                </div>
              </div>

              {/* Medical Alerts */}
              {(foundCamper.health?.allergies || foundCamper.health?.medications) && (
                <div className="p-4 bg-red-50 border border-red-200 rounded-lg">
                  <div className="flex items-center gap-2 text-red-800 font-semibold mb-2">
                    <AlertCircle className="w-5 h-5" />
                    Medical Alerts
                  </div>
                  {foundCamper.health?.allergies && (
                    <div className="mb-2">
                      <p className="text-sm font-medium text-red-700">Allergies:</p>
                      <p className="text-sm text-red-600">
                        {Object.values(foundCamper.health.allergies).flat().filter(Boolean).join(', ')}
                      </p>
                    </div>
                  )}
                  {foundCamper.health?.medications && foundCamper.health.medications.length > 0 && (
                    <div>
                      <p className="text-sm font-medium text-red-700">Medications:</p>
                      {foundCamper.health.medications.map((med, idx) => (
                        <p key={idx} className="text-sm text-red-600">
                          {med.name} - {med.dosage}
                        </p>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {/* Check-in/out status */}
              <div className="grid grid-cols-2 gap-4">
                <div className="p-3 bg-gray-50 rounded-lg">
                  <p className="text-sm text-gray-500 mb-1">Last Check-In</p>
                  <p className="font-medium">
                    {foundCamper.registration.last_checkin_time 
                      ? format(new Date(foundCamper.registration.last_checkin_time), 'h:mm a')
                      : 'Not checked in'}
                  </p>
                </div>
                <div className="p-3 bg-gray-50 rounded-lg">
                  <p className="text-sm text-gray-500 mb-1">Last Check-Out</p>
                  <p className="font-medium">
                    {foundCamper.registration.last_checkout_time 
                      ? format(new Date(foundCamper.registration.last_checkout_time), 'h:mm a')
                      : 'Not checked out'}
                  </p>
                </div>
              </div>

              {/* Action Buttons */}
              <div className="flex gap-3">
                <Button
                  onClick={() => checkInMutation.mutate(foundCamper)}
                  disabled={checkInMutation.isPending}
                  className="flex-1 bg-green-600 hover:bg-green-700"
                  size="lg"
                >
                  <UserCheck className="w-5 h-5 mr-2" />
                  Check In
                </Button>
                <Button
                  onClick={() => checkOutMutation.mutate(foundCamper)}
                  disabled={checkOutMutation.isPending}
                  className="flex-1 bg-blue-600 hover:bg-blue-700"
                  size="lg"
                >
                  <UserX className="w-5 h-5 mr-2" />
                  Check Out
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Recent Activity */}
      <Card className="border-0 shadow-md">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Clock className="w-5 h-5 text-gray-500" />
            Recent Activity
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-3">
            {registrations
              .filter(r => r.last_checkin_time || r.last_checkout_time)
              .slice(0, 5)
              .map(reg => {
                const camper = campers.find(c => c.id === reg.camper_id);
                if (!camper) return null;
                return (
                  <div key={reg.id} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 bg-gray-200 rounded-full flex items-center justify-center">
                        <UserCheck className="w-5 h-5 text-gray-400" />
                      </div>
                      <div>
                        <p className="font-medium">{camper.first_name} {camper.last_name}</p>
                        <p className="text-sm text-gray-500">
                          {reg.last_checkout_time ? 'Checked out' : 'Checked in'}
                        </p>
                      </div>
                    </div>
                    <p className="text-sm text-gray-500">
                      {reg.last_checkout_time 
                        ? format(new Date(reg.last_checkout_time), 'h:mm a')
                        : reg.last_checkin_time 
                        ? format(new Date(reg.last_checkin_time), 'h:mm a')
                        : ''}
                    </p>
                  </div>
                );
              })}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}