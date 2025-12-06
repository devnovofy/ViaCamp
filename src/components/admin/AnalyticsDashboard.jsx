import React, { useState } from 'react';
import { base44 } from '@/api/base44Client';
import { useQuery } from '@tanstack/react-query';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { 
  BarChart, Bar, LineChart, Line, XAxis, YAxis, CartesianGrid, 
  Tooltip, ResponsiveContainer, PieChart, Pie, Cell
} from 'recharts';
import { 
  TrendingUp, Users, DollarSign, Calendar, 
  Download, Plus, Save, LayoutGrid
} from 'lucide-react';
import { format, parseISO, subDays, startOfMonth, endOfMonth } from 'date-fns';

const COLORS = ['#f97316', '#3b82f6', '#10b981', '#8b5cf6', '#ec4899'];

export default function AnalyticsDashboard() {
  const [savedLayout, setSavedLayout] = useState('default');

  const { data: orders = [] } = useQuery({
    queryKey: ['analytics-orders'],
    queryFn: () => base44.entities.Order.list('-created_date')
  });

  const { data: campers = [] } = useQuery({
    queryKey: ['analytics-campers'],
    queryFn: () => base44.entities.Camper.list()
  });

  const { data: sessions = [] } = useQuery({
    queryKey: ['analytics-sessions'],
    queryFn: () => base44.entities.CampSession.list()
  });

  const { data: registrations = [] } = useQuery({
    queryKey: ['analytics-registrations'],
    queryFn: () => base44.entities.Registration.list()
  });

  // Calculate metrics
  const totalRevenue = orders.reduce((sum, o) => sum + (o.total || 0), 0);
  const totalCampers = campers.length;
  const totalRegistrations = registrations.length;
  const avgRevenuePerCamper = totalCampers > 0 ? totalRevenue / totalCampers : 0;

  // Enrollment by session
  const enrollmentData = sessions.map(s => ({
    name: s.name,
    enrolled: s.enrolled_count || 0,
    capacity: s.capacity
  }));

  // Revenue over time (mock data for demo)
  const revenueData = Array.from({ length: 7 }, (_, i) => ({
    date: format(subDays(new Date(), 6 - i), 'MMM d'),
    revenue: Math.floor(Math.random() * 5000) + 1000
  }));

  // Registration status breakdown
  const statusData = [
    { name: 'Confirmed', value: registrations.filter(r => r.status === 'confirmed').length },
    { name: 'Pending', value: registrations.filter(r => r.status === 'pending').length },
    { name: 'Waitlist', value: registrations.filter(r => r.status === 'waitlist').length },
    { name: 'Cancelled', value: registrations.filter(r => r.status === 'cancelled').length }
  ].filter(d => d.value > 0);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-gray-900">Analytics</h1>
        <div className="flex items-center gap-3">
          <Select value={savedLayout} onValueChange={setSavedLayout}>
            <SelectTrigger className="w-48">
              <LayoutGrid className="w-4 h-4 mr-2" />
              <SelectValue placeholder="Select view" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="default">Default View</SelectItem>
              <SelectItem value="monday">Monday Morning</SelectItem>
              <SelectItem value="finance">Finance Focus</SelectItem>
            </SelectContent>
          </Select>
          <Button variant="outline" size="sm">
            <Save className="w-4 h-4 mr-2" />
            Save Layout
          </Button>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card className="border-0 shadow-md">
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-500">Total Revenue</p>
                <p className="text-3xl font-bold text-gray-900">${totalRevenue.toLocaleString()}</p>
              </div>
              <div className="p-3 bg-emerald-100 rounded-xl">
                <DollarSign className="w-6 h-6 text-emerald-600" />
              </div>
            </div>
            <div className="flex items-center gap-1 mt-3 text-sm text-emerald-600">
              <TrendingUp className="w-4 h-4" />
              <span>+12% from last month</span>
            </div>
          </CardContent>
        </Card>

        <Card className="border-0 shadow-md">
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-500">Total Campers</p>
                <p className="text-3xl font-bold text-gray-900">{totalCampers}</p>
              </div>
              <div className="p-3 bg-blue-100 rounded-xl">
                <Users className="w-6 h-6 text-blue-600" />
              </div>
            </div>
            <div className="flex items-center gap-1 mt-3 text-sm text-blue-600">
              <TrendingUp className="w-4 h-4" />
              <span>+8 this week</span>
            </div>
          </CardContent>
        </Card>

        <Card className="border-0 shadow-md">
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-500">Total Registrations</p>
                <p className="text-3xl font-bold text-gray-900">{totalRegistrations}</p>
              </div>
              <div className="p-3 bg-purple-100 rounded-xl">
                <Calendar className="w-6 h-6 text-purple-600" />
              </div>
            </div>
            <div className="flex items-center gap-1 mt-3 text-sm text-purple-600">
              <span>Across {sessions.length} sessions</span>
            </div>
          </CardContent>
        </Card>

        <Card className="border-0 shadow-md">
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-500">Avg Revenue/Camper</p>
                <p className="text-3xl font-bold text-gray-900">${avgRevenuePerCamper.toFixed(0)}</p>
              </div>
              <div className="p-3 bg-orange-100 rounded-xl">
                <TrendingUp className="w-6 h-6 text-orange-600" />
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Revenue Chart */}
        <Card className="border-0 shadow-md">
          <CardHeader>
            <CardTitle className="text-lg">Revenue Trend</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={revenueData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                  <XAxis dataKey="date" stroke="#9ca3af" fontSize={12} />
                  <YAxis stroke="#9ca3af" fontSize={12} />
                  <Tooltip />
                  <Line 
                    type="monotone" 
                    dataKey="revenue" 
                    stroke="#f97316" 
                    strokeWidth={3}
                    dot={{ fill: '#f97316', strokeWidth: 2 }}
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>

        {/* Enrollment by Session */}
        <Card className="border-0 shadow-md">
          <CardHeader>
            <CardTitle className="text-lg">Enrollment by Session</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={enrollmentData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                  <XAxis dataKey="name" stroke="#9ca3af" fontSize={12} />
                  <YAxis stroke="#9ca3af" fontSize={12} />
                  <Tooltip />
                  <Bar dataKey="enrolled" fill="#3b82f6" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="capacity" fill="#e5e7eb" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Second Row */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Registration Status */}
        <Card className="border-0 shadow-md">
          <CardHeader>
            <CardTitle className="text-lg">Registration Status</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="h-48">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={statusData}
                    cx="50%"
                    cy="50%"
                    innerRadius={40}
                    outerRadius={70}
                    dataKey="value"
                    label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                  >
                    {statusData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip />
                </PieChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>

        {/* Quick Export */}
        <Card className="border-0 shadow-md lg:col-span-2">
          <CardHeader>
            <CardTitle className="text-lg">Quick Reports</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-2 gap-4">
              <Button variant="outline" className="h-auto py-4 flex-col">
                <Download className="w-5 h-5 mb-2" />
                <span>Daily Manifest</span>
                <span className="text-xs text-gray-400">PDF / Excel</span>
              </Button>
              <Button variant="outline" className="h-auto py-4 flex-col">
                <Download className="w-5 h-5 mb-2" />
                <span>Financial Summary</span>
                <span className="text-xs text-gray-400">This Month</span>
              </Button>
              <Button variant="outline" className="h-auto py-4 flex-col">
                <Download className="w-5 h-5 mb-2" />
                <span>Enrollment Report</span>
                <span className="text-xs text-gray-400">All Sessions</span>
              </Button>
              <Button variant="outline" className="h-auto py-4 flex-col">
                <Download className="w-5 h-5 mb-2" />
                <span>Medical Report</span>
                <span className="text-xs text-gray-400">Allergies & Flags</span>
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}