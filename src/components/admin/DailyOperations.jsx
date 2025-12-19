import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { base44 } from '@/api/base44Client';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Search, UserCheck, UserX, AlertTriangle, CheckCircle2, Clock, Download } from 'lucide-react';
import { format } from 'date-fns';
import { toArray } from '@/lib/utils';

export default function DailyOperations() {
  const [pinInput, setPinInput] = useState('');
  const [searchResult, setSearchResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const queryClient = useQueryClient();

  const searchByPin = async () => {
    if (pinInput.length !== 4) return;
    
    setLoading(true);
    try {
      const registrations = await base44.entities.Registration.filter({ pickup_pin: pinInput });
      const regs = toArray(registrations);
      if (regs.length > 0) {
        const reg = regs[0];
        const camperRes = await base44.entities.Camper.filter({ id: reg.camper_id });
        const camperArr = toArray(camperRes);
        setSearchResult({ registration: reg, camper: camperArr[0] });
      } else {
        setSearchResult({ error: 'No camper found with this PIN' });
      }
    } catch (error) {
      setSearchResult({ error: 'Search failed' });
    }
    setLoading(false);
  };

  const checkInMutation = useMutation({
    mutationFn: async (registration) => {
      await base44.entities.Registration.update(registration.id, {
        checked_in: true,
        check_in_time: new Date().toISOString()
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries(['registrations']);
      setPinInput('');
      setSearchResult(null);
    }
  });

  const checkOutMutation = useMutation({
    mutationFn: async (registration) => {
      await base44.entities.Registration.update(registration.id, {
        checked_in: false,
        check_out_time: new Date().toISOString()
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries(['registrations']);
      setPinInput('');
      setSearchResult(null);
    }
  });

  const { data: todayRegistrations = [] } = useQuery({
    queryKey: ['today-registrations'],
    queryFn: () => base44.entities.Registration.filter({ status: 'confirmed' })
  });

  const checkedInCount = todayRegistrations.filter(r => r.checked_in).length;
  const totalCount = todayRegistrations.length;

  return (
    <div className="space-y-6">
      {/* Stats Overview */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card className="border-0 shadow-md">
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-500">Checked In Today</p>
                <p className="text-3xl font-bold text-emerald-600">{checkedInCount}</p>
              </div>
              <UserCheck className="w-10 h-10 text-emerald-500" />
            </div>
          </CardContent>
        </Card>

        <Card className="border-0 shadow-md">
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-500">Expected Today</p>
                <p className="text-3xl font-bold text-slate-600">{totalCount}</p>
              </div>
              <Clock className="w-10 h-10 text-slate-500" />
            </div>
          </CardContent>
        </Card>

        <Card className="border-0 shadow-md">
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-500">Still Out</p>
                <p className="text-3xl font-bold text-amber-600">{totalCount - checkedInCount}</p>
              </div>
              <UserX className="w-10 h-10 text-amber-500" />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* PIN Search */}
      <Card className="border-0 shadow-lg">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Search className="w-5 h-5" />
            Check-In/Check-Out by PIN
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex gap-3">
            <Input
              placeholder="Enter 4-digit PIN"
              value={pinInput}
              onChange={(e) => setPinInput(e.target.value.replace(/\D/g, '').slice(0, 4))}
              className="text-2xl text-center tracking-widest font-mono"
              maxLength={4}
              onKeyPress={(e) => e.key === 'Enter' && searchByPin()}
            />
            <Button 
              onClick={searchByPin}
              disabled={pinInput.length !== 4 || loading}
              className="bg-slate-800 hover:bg-slate-700 px-8"
            >
              Search
            </Button>
          </div>

          {searchResult?.error && (
            <Alert variant="destructive">
              <AlertTriangle className="w-4 h-4" />
              <AlertDescription>{searchResult.error}</AlertDescription>
            </Alert>
          )}

          {searchResult?.camper && (
            <div className="border-2 border-slate-200 rounded-xl p-6 bg-gradient-to-r from-slate-50 to-white">
              <div className="flex items-start gap-4">
                <div className="w-20 h-20 rounded-xl overflow-hidden bg-gray-100 flex-shrink-0">
                  {searchResult.camper.photo_url ? (
                    <img 
                      src={searchResult.camper.photo_url} 
                      alt={searchResult.camper.first_name}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center">
                      <UserCheck className="w-10 h-10 text-gray-300" />
                    </div>
                  )}
                </div>

                <div className="flex-1">
                  <h3 className="text-2xl font-bold text-gray-900">
                    {searchResult.camper.first_name} {searchResult.camper.last_name}
                  </h3>
                  <div className="flex items-center gap-3 mt-2">
                    <Badge variant={searchResult.registration.checked_in ? "default" : "secondary"}>
                      {searchResult.registration.checked_in ? 'Checked In' : 'Not Checked In'}
                    </Badge>
                    {searchResult.registration.check_in_time && (
                      <span className="text-sm text-gray-500">
                        {format(new Date(searchResult.registration.check_in_time), 'h:mm a')}
                      </span>
                    )}
                  </div>

                  {/* Medical Alert */}
                  {(searchResult.camper.allergies || searchResult.camper.medical_notes) && (
                    <Alert className="mt-4 bg-rose-50 border-rose-200">
                      <AlertTriangle className="w-4 h-4 text-rose-600" />
                      <AlertDescription>
                        <p className="font-semibold text-rose-800 mb-1">Medical Information:</p>
                        {searchResult.camper.allergies && (
                          <p className="text-sm text-rose-700">
                            <strong>Allergies:</strong> {searchResult.camper.allergies}
                          </p>
                        )}
                        {searchResult.camper.medical_notes && (
                          <p className="text-sm text-rose-700 mt-1">
                            <strong>Notes:</strong> {searchResult.camper.medical_notes}
                          </p>
                        )}
                      </AlertDescription>
                    </Alert>
                  )}

                  {/* Authorized Pickups */}
                  {searchResult.camper.authorized_pickups?.length > 0 && (
                    <div className="mt-4 p-3 bg-emerald-50 rounded-lg border border-emerald-200">
                      <p className="text-sm font-semibold text-emerald-800 mb-2">Authorized Pickups:</p>
                      {searchResult.camper.authorized_pickups.map((pickup, i) => (
                        <p key={i} className="text-sm text-emerald-700">
                          • {pickup.name} ({pickup.relation}) - {pickup.phone}
                        </p>
                      ))}
                    </div>
                  )}

                  {/* Action Buttons */}
                  <div className="flex gap-3 mt-6">
                    {!searchResult.registration.checked_in ? (
                      <Button
                        className="bg-emerald-600 hover:bg-emerald-700"
                        onClick={() => checkInMutation.mutate(searchResult.registration)}
                      >
                        <CheckCircle2 className="w-4 h-4 mr-2" />
                        Check In
                      </Button>
                    ) : (
                      <Button
                        variant="outline"
                        className="border-slate-300"
                        onClick={() => checkOutMutation.mutate(searchResult.registration)}
                      >
                        <UserX className="w-4 h-4 mr-2" />
                        Check Out
                      </Button>
                    )}
                  </div>
                </div>
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Daily Manifest Export */}
      <Card className="border-0 shadow-md">
        <CardHeader>
          <CardTitle>Daily Manifest</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex items-center justify-between">
            <p className="text-gray-600">
              Export today's attendance list with medical alerts and emergency contacts
            </p>
            <Button variant="outline">
              <Download className="w-4 h-4 mr-2" />
              Export PDF
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}