import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { base44 } from '@/api/base44Client';
import { useQuery } from '@tanstack/react-query';
import { Download, TrendingUp, Users, DollarSign, Calendar, FileText } from 'lucide-react';
import { BarChart, Bar, LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';

export default function AnalyticsReports() {
  const { data: campers = [] } = useQuery({
    queryKey: ['all-campers'],
    queryFn: () => base44.entities.Camper.list()
  });

  const { data: registrations = [] } = useQuery({
    queryKey: ['all-registrations'],
    queryFn: () => base44.entities.Registration.list()
  });

  const { data: orders = [] } = useQuery({
    queryKey: ['all-orders'],
    queryFn: () => base44.entities.Order.list()
  });

  const { data: sessions = [] } = useQuery({
    queryKey: ['sessions'],
    queryFn: () => base44.entities.CampSession.list()
  });

  // Calculate metrics
  const totalRevenue = orders.reduce((sum, o) => sum + (o.total || 0), 0);
  const totalCampers = campers.length;
  const totalRegistrations = registrations.length;
  const avgRevenuePerCamper = totalCampers > 0 ? totalRevenue / totalCampers : 0;

  // Enrollment by week
  const enrollmentByWeek = sessions.map(session => ({
    name: session.name,
    enrolled: session.enrolled_count || 0,
    capacity: session.capacity
  }));

  // Revenue trend (mock data - would be real in production)
  const revenueTrend = [
    { month: 'Jan', revenue: 0 },
    { month: 'Feb', revenue: 2500 },
    { month: 'Mar', revenue: 12000 },
    { month: 'Apr', revenue: totalRevenue },
  ];

  return (
    <div className="space-y-6">
      {/* Key Metrics */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card className="border-0 shadow-md">
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-500">Total Revenue</p>
                <p className="text-3xl font-bold text-emerald-600">${totalRevenue.toFixed(0)}</p>
              </div>
              <DollarSign className="w-10 h-10 text-emerald-500" />
            </div>
          </CardContent>
        </Card>

        <Card className="border-0 shadow-md">
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-500">Total Campers</p>
                <p className="text-3xl font-bold text-slate-600">{totalCampers}</p>
              </div>
              <Users className="w-10 h-10 text-slate-500" />
            </div>
          </CardContent>
        </Card>

        <Card className="border-0 shadow-md">
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-500">Registrations</p>
                <p className="text-3xl font-bold text-blue-600">{totalRegistrations}</p>
              </div>
              <Calendar className="w-10 h-10 text-blue-500" />
            </div>
          </CardContent>
        </Card>

        <Card className="border-0 shadow-md">
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-500">Avg per Camper</p>
                <p className="text-3xl font-bold text-orange-600">${avgRevenuePerCamper.toFixed(0)}</p>
              </div>
              <TrendingUp className="w-10 h-10 text-orange-500" />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card className="border-0 shadow-lg">
          <CardHeader>
            <CardTitle>Enrollment by Session</CardTitle>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={300}>
              <BarChart data={enrollmentByWeek}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="name" />
                <YAxis />
                <Tooltip />
                <Legend />
                <Bar dataKey="enrolled" fill="#0f172a" name="Enrolled" />
                <Bar dataKey="capacity" fill="#e2e8f0" name="Capacity" />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        <Card className="border-0 shadow-lg">
          <CardHeader>
            <CardTitle>Revenue Trend</CardTitle>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={300}>
              <LineChart data={revenueTrend}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="month" />
                <YAxis />
                <Tooltip />
                <Legend />
                <Line type="monotone" dataKey="revenue" stroke="#10b981" strokeWidth={2} name="Revenue ($)" />
              </LineChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      </div>

      {/* Export Reports */}
      <Card className="border-0 shadow-lg">
        <CardHeader>
          <CardTitle>Export Reports</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <Button variant="outline" className="justify-start h-auto p-4">
              <div className="flex items-center gap-3">
                <Download className="w-5 h-5 text-slate-600" />
                <div className="text-left">
                  <p className="font-medium">Daily Manifest</p>
                  <p className="text-xs text-gray-500">Check-in lists with medical alerts</p>
                </div>
              </div>
            </Button>

            <Button variant="outline" className="justify-start h-auto p-4">
              <div className="flex items-center gap-3">
                <FileText className="w-5 h-5 text-blue-600" />
                <div className="text-left">
                  <p className="font-medium">Financial Summary</p>
                  <p className="text-xs text-gray-500">Revenue, refunds, outstanding balance</p>
                </div>
              </div>
            </Button>

            <Button variant="outline" className="justify-start h-auto p-4">
              <div className="flex items-center gap-3">
                <Users className="w-5 h-5 text-emerald-600" />
                <div className="text-left">
                  <p className="font-medium">Marketing Report</p>
                  <p className="text-xs text-gray-500">Enrollment trends and demographics</p>
                </div>
              </div>
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}