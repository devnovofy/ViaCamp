import React, { useState, useEffect } from 'react';
import { base44 } from '@/api/base44Client';
import { useQuery } from '@tanstack/react-query';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { 
  ArrowLeft, Download, Users, Calendar, Search, Filter, ArrowRightLeft
} from 'lucide-react';
import { format, parseISO } from 'date-fns';
import { Link } from 'react-router-dom';
import { createPageUrl } from '@/utils';
import { toArray } from '@/lib/utils';
import TransferCamperDialog from '@/components/admin/TransferCamperDialog';

export default function SessionEnrollments() {
  const [sessionId, setSessionId] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [sessionTypeFilter, setSessionTypeFilter] = useState('all');
  const [transferDialogOpen, setTransferDialogOpen] = useState(false);
  const [selectedCamper, setSelectedCamper] = useState(null);
  const [selectedRegistration, setSelectedRegistration] = useState(null);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const id = params.get('session_id');
    if (id) setSessionId(id);
  }, []);

  const { data: session } = useQuery({
    queryKey: ['session', sessionId],
    queryFn: async () => {
      const sessions = await base44.entities.CampSession.filter({ id: sessionId });
      return sessions[0];
    },
    enabled: !!sessionId
  });

  const { data: registrationsRaw = [] } = useQuery({
    queryKey: ['registrations', sessionId],
    queryFn: () => base44.entities.Registration.filter({ session_id: sessionId }),
    enabled: !!sessionId
  });

  const { data: allCampersRaw = [] } = useQuery({
    queryKey: ['campers'],
    queryFn: () => base44.entities.Camper.list()
  });

  const registrations = toArray(registrationsRaw);
  const allCampers = toArray(allCampersRaw);

  const enrichedRegistrations = registrations.map(reg => {
    const camper = allCampers.find(c => c.id === reg.camper_id);
    return { ...reg, camper };
  }).filter(reg => reg.camper);

  const filteredRegistrations = enrichedRegistrations.filter(reg => {
    const q = (searchQuery || '').toString().toLowerCase();
    const first = (reg?.camper?.first_name ?? '').toString().toLowerCase();
    const last = (reg?.camper?.last_name ?? '').toString().toLowerCase();
    const matchesSearch = !q || first.includes(q) || last.includes(q);
    
    const matchesFilter = sessionTypeFilter === 'all' || reg.status === sessionTypeFilter;
    
    return matchesSearch && matchesFilter;
  });

  const exportToCSV = () => {
    const headers = ['First Name', 'Last Name', 'Age', 'Grade', 'Parent Email', 'Status', 'Allergies', 'Emergency Contact', 'Emergency Phone'];
    const rows = filteredRegistrations.map(reg => [
      reg.camper.first_name,
      reg.camper.last_name,
      reg.camper.date_of_birth ? new Date().getFullYear() - new Date(reg.camper.date_of_birth).getFullYear() : '',
      reg.camper.grade || '',
      reg.parent_email,
      reg.status,
      reg.camper.allergies || 'None',
      reg.camper.emergency_contact_name || '',
      reg.camper.emergency_contact_phone || ''
    ]);

    const csv = [
      headers.join(','),
      ...rows.map(row => row.map(cell => `"${cell}"`).join(','))
    ].join('\n');

    const blob = new Blob([csv], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${session?.name || 'session'}-enrollments.csv`;
    a.click();
  };

  if (!session) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <p className="text-gray-500">Loading...</p>
      </div>
    );
  }

  const statusCounts = {
    confirmed: enrichedRegistrations.filter(r => r.status === 'confirmed').length,
    pending: enrichedRegistrations.filter(r => r.status === 'pending').length,
    waitlist: enrichedRegistrations.filter(r => r.status === 'waitlist').length
  };

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-7xl mx-auto p-6">
        {/* Header */}
        <div className="mb-6">
          <Link to={createPageUrl('Admin')}>
            <Button variant="ghost" size="sm" className="mb-4">
              <ArrowLeft className="w-4 h-4 mr-2" />
              Back to Admin
            </Button>
          </Link>
          
          <div className="flex items-start justify-between">
            <div>
              <h1 className="text-3xl font-bold text-gray-900">{session.name}</h1>
              <p className="text-gray-500 mt-1">
                {format(parseISO(session.start_date), 'MMM d')} - {format(parseISO(session.end_date), 'MMM d, yyyy')}
              </p>
            </div>
            <Button 
              onClick={exportToCSV}
              className="bg-emerald-600 hover:bg-emerald-700"
            >
              <Download className="w-4 h-4 mr-2" />
              Export List
            </Button>
          </div>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-4 gap-4 mb-6">
          <Card>
            <CardContent className="p-4">
              <p className="text-sm text-gray-500">Total Enrolled</p>
              <p className="text-2xl font-bold">{enrichedRegistrations.length}</p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4">
              <p className="text-sm text-gray-500">Confirmed</p>
              <p className="text-2xl font-bold text-green-600">{statusCounts.confirmed}</p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4">
              <p className="text-sm text-gray-500">Pending</p>
              <p className="text-2xl font-bold text-amber-600">{statusCounts.pending}</p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4">
              <p className="text-sm text-gray-500">Capacity</p>
              <p className="text-2xl font-bold">{enrichedRegistrations.length} / {session.capacity}</p>
            </CardContent>
          </Card>
        </div>

        {/* Filters */}
        <Card className="mb-6">
          <CardContent className="p-4">
            <div className="flex gap-4 items-center">
              <div className="flex-1 relative">
                <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
                <Input
                  placeholder="Search by name..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="pl-10"
                />
              </div>
              <div className="flex gap-2">
                <Button
                  variant={sessionTypeFilter === 'all' ? 'default' : 'outline'}
                  size="sm"
                  onClick={() => setSessionTypeFilter('all')}
                >
                  All
                </Button>
                <Button
                  variant={sessionTypeFilter === 'confirmed' ? 'default' : 'outline'}
                  size="sm"
                  onClick={() => setSessionTypeFilter('confirmed')}
                >
                  Confirmed
                </Button>
                <Button
                  variant={sessionTypeFilter === 'pending' ? 'default' : 'outline'}
                  size="sm"
                  onClick={() => setSessionTypeFilter('pending')}
                >
                  Pending
                </Button>
                <Button
                  variant={sessionTypeFilter === 'waitlist' ? 'default' : 'outline'}
                  size="sm"
                  onClick={() => setSessionTypeFilter('waitlist')}
                >
                  Waitlist
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Enrollments List */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Users className="w-5 h-5" />
              Enrolled Campers ({filteredRegistrations.length})
            </CardTitle>
          </CardHeader>
          <CardContent>
            {filteredRegistrations.length === 0 ? (
              <div className="text-center py-12 text-gray-500">
                <Users className="w-12 h-12 mx-auto mb-3 text-gray-300" />
                <p>No campers enrolled yet</p>
              </div>
            ) : (
              <div className="space-y-3">
                {filteredRegistrations.map(reg => (
                  <div 
                    key={reg.id}
                    className="flex items-center justify-between p-4 border rounded-lg hover:bg-gray-50"
                  >
                    <div className="flex items-center gap-4">
                      <Avatar>
                        <AvatarImage src={reg.camper.photo_url} />
                        <AvatarFallback>
                          {reg.camper.first_name?.[0]}{reg.camper.last_name?.[0]}
                        </AvatarFallback>
                      </Avatar>
                      <div>
                        <p className="font-medium">
                          {reg.camper.first_name} {reg.camper.last_name}
                        </p>
                        <p className="text-sm text-gray-500">
                          Grade: {reg.camper.grade || 'N/A'} • Parent: {reg.parent_email}
                        </p>
                        {reg.camper.allergies && (
                          <p className="text-xs text-red-600 mt-1">
                            ⚠️ Allergies: {reg.camper.allergies}
                          </p>
                        )}
                      </div>
                    </div>
                    <div className="flex items-center gap-3">
                     {reg.pickup_pin && (
                       <div className="text-right mr-4">
                         <p className="text-xs text-gray-500">Pickup PIN</p>
                         <p className="font-mono font-bold text-sm">{reg.pickup_pin}</p>
                       </div>
                     )}
                     <Button
                       variant="outline"
                       size="sm"
                       onClick={() => {
                         setSelectedCamper(reg.camper);
                         setSelectedRegistration(reg);
                         setTransferDialogOpen(true);
                       }}
                       className="text-orange-600 border-orange-200 hover:bg-orange-50"
                     >
                       <ArrowRightLeft className="w-4 h-4 mr-1" />
                       Transfer
                     </Button>
                     <Badge
                       variant={
                         reg.status === 'confirmed' ? 'default' :
                         reg.status === 'pending' ? 'secondary' :
                         'outline'
                       }
                       className={
                         reg.status === 'confirmed' ? 'bg-green-100 text-green-700' :
                         reg.status === 'pending' ? 'bg-amber-100 text-amber-700' :
                         'bg-gray-100 text-gray-700'
                       }
                     >
                       {reg.status}
                     </Badge>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Transfer Dialog */}
      <TransferCamperDialog
        camper={selectedCamper}
        registration={selectedRegistration}
        open={transferDialogOpen}
        onClose={() => {
          setTransferDialogOpen(false);
          setSelectedCamper(null);
          setSelectedRegistration(null);
        }}
      />
    </div>
  );
}