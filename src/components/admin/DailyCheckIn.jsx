import React, { useState, useEffect } from 'react';
import { base44 } from '@/api/base44Client';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { 
  Search, User, AlertTriangle, Clock, LogIn, 
  LogOut, Shield, Phone, CheckCircle2, XCircle
} from 'lucide-react';
import { format } from 'date-fns';
import { cn, toArray } from '@/lib/utils';

export default function DailyCheckIn() {
  const [searchPin, setSearchPin] = useState('');
  const [searchResult, setSearchResult] = useState(null);
  const [searching, setSearching] = useState(false);
  const [error, setError] = useState(null);
  const queryClient = useQueryClient();

  const { data: todayRegistrationsRaw } = useQuery({
    queryKey: ['today-registrations'],
    queryFn: () => base44.entities.Registration.filter({ status: 'confirmed' })
  });
  const { data: campersRaw } = useQuery({
    queryKey: ['all-campers'],
    queryFn: () => base44.entities.Camper.list()
  });
  const todayRegistrations = toArray(todayRegistrationsRaw);
  const campers = toArray(campersRaw);

  const checkInMutation = useMutation({
    mutationFn: async (registration) => {
      return base44.entities.Registration.update(registration.id, {
        checked_in: true,
        check_in_time: new Date().toISOString()
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries(['today-registrations']);
      setSearchResult(prev => prev ? { ...prev, registration: { ...prev.registration, checked_in: true, check_in_time: new Date().toISOString() } } : null);
    }
  });

  const checkOutMutation = useMutation({
    mutationFn: async (registration) => {
      return base44.entities.Registration.update(registration.id, {
        check_out_time: new Date().toISOString()
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries(['today-registrations']);
      setSearchResult(prev => prev ? { ...prev, registration: { ...prev.registration, check_out_time: new Date().toISOString() } } : null);
    }
  });

  const handleSearch = () => {
    setError(null);
    setSearching(true);
    
    // Find registration by PIN
    const registration = todayRegistrations.find(r => r.pickup_pin === searchPin);
    
    if (!registration) {
      setError('No camper found with this PIN. Please check and try again.');
      setSearchResult(null);
      setSearching(false);
      return;
    }

    // Find the camper
    const camper = campers.find(c => c.id === registration.camper_id);
    
    if (!camper) {
      setError('Camper record not found.');
      setSearchResult(null);
      setSearching(false);
      return;
    }

    setSearchResult({ registration, camper });
    setSearching(false);
  };

  const handleKeyPress = (e) => {
    if (e.key === 'Enter' && searchPin.length === 4) {
      handleSearch();
    }
  };

  // Stats
  const checkedInCount = todayRegistrations.filter(r => r.checked_in).length;
  const checkedOutCount = todayRegistrations.filter(r => r.check_out_time).length;
  const expectedCount = todayRegistrations.length;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Daily Check-In</h1>
          <p className="text-gray-500">{format(new Date(), 'EEEE, MMMM d, yyyy')}</p>
        </div>
        
        {/* Quick Stats */}
        <div className="flex gap-4">
          <div className="text-center px-4 py-2 bg-emerald-50 rounded-lg">
            <div className="text-2xl font-bold text-emerald-600">{checkedInCount}</div>
            <div className="text-xs text-emerald-700">Checked In</div>
          </div>
          <div className="text-center px-4 py-2 bg-blue-50 rounded-lg">
            <div className="text-2xl font-bold text-blue-600">{checkedOutCount}</div>
            <div className="text-xs text-blue-700">Checked Out</div>
          </div>
          <div className="text-center px-4 py-2 bg-slate-100 rounded-lg">
            <div className="text-2xl font-bold text-slate-600">{expectedCount}</div>
            <div className="text-xs text-slate-700">Expected</div>
          </div>
        </div>
      </div>

      {/* PIN Search */}
      <Card className="border-0 shadow-lg bg-gradient-to-br from-slate-800 to-slate-900">
        <CardContent className="p-8">
          <div className="flex items-center justify-center gap-4">
            <div className="text-white">
              <Shield className="w-10 h-10 text-emerald-400" />
            </div>
            <div className="flex-1 max-w-md">
              <div className="relative">
                <Input
                  placeholder="Enter 4-digit PIN"
                  className="text-center text-3xl tracking-[0.5em] font-mono h-16 bg-white/10 border-white/20 text-white placeholder:text-white/40"
                  maxLength={4}
                  value={searchPin}
                  onChange={(e) => setSearchPin(e.target.value.replace(/\D/g, ''))}
                  onKeyPress={handleKeyPress}
                />
              </div>
            </div>
            <Button
              size="lg"
              className="h-16 px-8 bg-emerald-500 hover:bg-emerald-600"
              onClick={handleSearch}
              disabled={searchPin.length !== 4 || searching}
            >
              <Search className="w-6 h-6" />
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Error Alert */}
      {error && (
        <Alert variant="destructive">
          <XCircle className="w-4 h-4" />
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}

      {/* Search Result */}
      {searchResult && (
        <Card className="border-0 shadow-lg overflow-hidden">
          {/* Medical Alert Banner */}
          {(searchResult.camper.allergies || searchResult.camper.medical_notes) && (
            <div className="bg-rose-500 text-white p-4">
              <div className="flex items-center gap-3">
                <AlertTriangle className="w-6 h-6" />
                <div>
                  <p className="font-bold">Medical Alert</p>
                  {searchResult.camper.allergies && (
                    <p className="text-sm">Allergies: {searchResult.camper.allergies}</p>
                  )}
                  {searchResult.camper.medical_notes && (
                    <p className="text-sm">Notes: {searchResult.camper.medical_notes}</p>
                  )}
                </div>
              </div>
            </div>
          )}

          <CardContent className="p-6">
            <div className="flex items-start gap-6">
              {/* Photo */}
              <div className="w-32 h-32 rounded-2xl overflow-hidden bg-gray-100 flex-shrink-0">
                {searchResult.camper.photo_url ? (
                  <img 
                    src={searchResult.camper.photo_url} 
                    alt={searchResult.camper.first_name}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div className="w-full h-full flex items-center justify-center">
                    <User className="w-16 h-16 text-gray-300" />
                  </div>
                )}
              </div>

              {/* Info */}
              <div className="flex-1">
                <h2 className="text-3xl font-bold text-gray-900">
                  {searchResult.camper.first_name} {searchResult.camper.last_name}
                </h2>
                <p className="text-gray-500 text-lg">
                  {searchResult.camper.grade} • Age calculated from DOB
                </p>

                {/* Status */}
                <div className="flex items-center gap-4 mt-4">
                  {searchResult.registration.checked_in ? (
                    <Badge className="bg-emerald-100 text-emerald-700 text-lg px-4 py-2">
                      <CheckCircle2 className="w-5 h-5 mr-2" />
                      Checked In at {format(new Date(searchResult.registration.check_in_time), 'h:mm a')}
                    </Badge>
                  ) : (
                    <Badge variant="secondary" className="text-lg px-4 py-2">
                      <Clock className="w-5 h-5 mr-2" />
                      Not Checked In
                    </Badge>
                  )}
                  {searchResult.registration.check_out_time && (
                    <Badge className="bg-blue-100 text-blue-700 text-lg px-4 py-2">
                      Checked Out at {format(new Date(searchResult.registration.check_out_time), 'h:mm a')}
                    </Badge>
                  )}
                </div>

                {/* Authorized Pickups */}
                {searchResult.camper.authorized_pickups?.length > 0 && (
                  <div className="mt-6">
                    <h4 className="font-semibold text-gray-700 mb-2">Authorized Pickups</h4>
                    <div className="flex flex-wrap gap-2">
                      {searchResult.camper.authorized_pickups.map((pickup, i) => (
                        <div key={i} className="flex items-center gap-2 px-3 py-2 bg-gray-100 rounded-lg">
                          <User className="w-4 h-4 text-gray-500" />
                          <span className="font-medium">{pickup.name}</span>
                          <span className="text-gray-400">•</span>
                          <span className="text-gray-500">{pickup.relation}</span>
                          <a href={`tel:${pickup.phone}`} className="text-blue-500 hover:text-blue-600">
                            <Phone className="w-4 h-4" />
                          </a>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              {/* Actions */}
              <div className="flex flex-col gap-3">
                {!searchResult.registration.checked_in ? (
                  <Button
                    size="lg"
                    className="bg-emerald-500 hover:bg-emerald-600 h-16 px-8"
                    onClick={() => checkInMutation.mutate(searchResult.registration)}
                  >
                    <LogIn className="w-6 h-6 mr-2" />
                    Check In
                  </Button>
                ) : !searchResult.registration.check_out_time ? (
                  <Button
                    size="lg"
                    className="bg-blue-500 hover:bg-blue-600 h-16 px-8"
                    onClick={() => checkOutMutation.mutate(searchResult.registration)}
                  >
                    <LogOut className="w-6 h-6 mr-2" />
                    Check Out
                  </Button>
                ) : (
                  <Badge className="bg-slate-100 text-slate-700 text-lg px-4 py-2">
                    Session Complete
                  </Badge>
                )}
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Recent Activity */}
      <Card className="border-0 shadow-md">
        <CardHeader>
          <CardTitle className="text-lg">Today's Activity</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-3">
            {todayRegistrations
              .filter(r => r.check_in_time || r.check_out_time)
              .sort((a, b) => new Date(b.check_in_time || b.check_out_time) - new Date(a.check_in_time || a.check_out_time))
              .slice(0, 10)
              .map(reg => {
                const camper = campers.find(c => c.id === reg.camper_id);
                return (
                  <div key={reg.id} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-full overflow-hidden bg-gray-200">
                        {camper?.photo_url ? (
                          <img src={camper.photo_url} alt="" className="w-full h-full object-cover" />
                        ) : (
                          <div className="w-full h-full flex items-center justify-center">
                            <User className="w-5 h-5 text-gray-400" />
                          </div>
                        )}
                      </div>
                      <div>
                        <p className="font-medium">{camper?.first_name} {camper?.last_name}</p>
                        <p className="text-sm text-gray-500">PIN: {reg.pickup_pin}</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-4">
                      {reg.check_in_time && (
                        <div className="text-right">
                          <div className="flex items-center gap-1 text-emerald-600">
                            <LogIn className="w-4 h-4" />
                            <span className="text-sm font-medium">
                              {format(new Date(reg.check_in_time), 'h:mm a')}
                            </span>
                          </div>
                        </div>
                      )}
                      {reg.check_out_time && (
                        <div className="text-right">
                          <div className="flex items-center gap-1 text-blue-600">
                            <LogOut className="w-4 h-4" />
                            <span className="text-sm font-medium">
                              {format(new Date(reg.check_out_time), 'h:mm a')}
                            </span>
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}

            {todayRegistrations.filter(r => r.check_in_time || r.check_out_time).length === 0 && (
              <p className="text-center text-gray-500 py-4">No check-ins yet today</p>
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}