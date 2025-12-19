import React, { useState, useEffect } from 'react';
import { base44 } from '@/api/base44Client';
import { useQuery } from '@tanstack/react-query';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { 
  LayoutDashboard, Users, ClipboardCheck, Calendar, 
  LogOut, CheckCircle, AlertCircle, Clock
} from 'lucide-react';
import StaffDashboardOverview from '@/components/staff/StaffDashboardOverview';
import StaffAttendance from '@/components/staff/StaffAttendance';
import StaffCheckInOut from '@/components/staff/StaffCheckInOut';
import StaffDailyNotes from '@/components/staff/StaffDailyNotes';
import { toArray } from '@/lib/utils';

export default function StaffPortal() {
  const [activeTab, setActiveTab] = useState('dashboard');
  const [staffMember, setStaffMember] = useState(null);

  useEffect(() => {
    const loadStaff = async () => {
      try {
        const user = await base44.auth.me();
        const staff = await base44.entities.Staff.filter({ email: user.email });
        if (staff.length > 0) {
          setStaffMember(staff[0]);
        }
      } catch (e) {
        console.error('Not authenticated');
      }
    };
    loadStaff();
  }, []);

  const { data: campersRaw = [] } = useQuery({
    queryKey: ['all-campers'],
    queryFn: () => base44.entities.Camper.list()
  });

  const { data: registrationsRaw = [] } = useQuery({
    queryKey: ['all-registrations'],
    queryFn: () => base44.entities.Registration.filter({ status: 'confirmed' })
  });

  const campers = toArray(campersRaw);
  const registrations = toArray(registrationsRaw);

  const handleLogout = async () => {
    await base44.auth.logout();
  };

  if (!staffMember) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-900 to-slate-800 flex items-center justify-center">
        <Card className="w-96">
          <CardContent className="p-8 text-center">
            <AlertCircle className="w-12 h-12 text-amber-500 mx-auto mb-4" />
            <h2 className="text-xl font-bold mb-2">Access Restricted</h2>
            <p className="text-gray-600 mb-4">You need staff credentials to access this portal.</p>
            <Button onClick={handleLogout} variant="outline">
              Return to Login
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="bg-white border-b sticky top-0 z-50 shadow-sm">
        <div className="max-w-7xl mx-auto px-6 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-gradient-to-br from-green-600 to-emerald-600 rounded-xl flex items-center justify-center">
                <span className="text-white font-bold text-lg">V</span>
              </div>
              <div>
                <h1 className="font-bold text-xl text-gray-900">ViaCamp Staff Portal</h1>
                <p className="text-sm text-gray-500">
                  {staffMember.first_name} {staffMember.last_name} • {staffMember.role}
                </p>
              </div>
            </div>
            <Button onClick={handleLogout} variant="outline" size="sm">
              <LogOut className="w-4 h-4 mr-2" />
              Logout
            </Button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-6 py-8">
        <Tabs value={activeTab} onValueChange={setActiveTab}>
          <TabsList className="mb-6">
            <TabsTrigger value="dashboard" className="flex items-center gap-2">
              <LayoutDashboard className="w-4 h-4" />
              Dashboard
            </TabsTrigger>
            <TabsTrigger value="attendance" className="flex items-center gap-2">
              <ClipboardCheck className="w-4 h-4" />
              Attendance
            </TabsTrigger>
            <TabsTrigger value="checkin" className="flex items-center gap-2">
              <Users className="w-4 h-4" />
              Check-In/Out
            </TabsTrigger>
            <TabsTrigger value="notes" className="flex items-center gap-2">
              <Calendar className="w-4 h-4" />
              Daily Notes
            </TabsTrigger>
          </TabsList>

          <TabsContent value="dashboard">
            <StaffDashboardOverview 
              staffMember={staffMember}
              campers={campers}
              registrations={registrations}
            />
          </TabsContent>

          <TabsContent value="attendance">
            <StaffAttendance 
              staffMember={staffMember}
              campers={campers}
              registrations={registrations}
            />
          </TabsContent>

          <TabsContent value="checkin">
            <StaffCheckInOut 
              staffMember={staffMember}
              campers={campers}
              registrations={registrations}
            />
          </TabsContent>

          <TabsContent value="notes">
            <StaffDailyNotes 
              staffMember={staffMember}
              campers={campers}
            />
          </TabsContent>
        </Tabs>
      </main>
    </div>
  );
}