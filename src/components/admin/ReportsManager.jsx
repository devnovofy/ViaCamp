import React, { useState } from 'react';
import { base44 } from '@/api/base44Client';
import { toArray, safeString } from '@/lib/utils';
import { useQuery } from '@tanstack/react-query';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { 
  Table, TableBody, TableCell, TableHead, 
  TableHeader, TableRow 
} from '@/components/ui/table';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { 
  FileText, Download, Users, TrendingUp, DollarSign,
  Calendar, MapPin, Filter, BarChart3, PieChart, Shield, AlertTriangle
} from 'lucide-react';
import { format, parseISO, startOfMonth, endOfMonth, isWithinInterval, isAfter, isBefore, startOfDay, isValid } from 'date-fns';
import AdvancedReportsManager from './AdvancedReportsManager';

export default function ReportsManager() {
  const [activeTab, setActiveTab] = useState('demographics');
  const [dateFilter, setDateFilter] = useState({
    start: format(startOfMonth(new Date()), 'yyyy-MM-dd'),
    end: format(endOfMonth(new Date()), 'yyyy-MM-dd')
  });
  const [locationFilter, setLocationFilter] = useState('all');

  const { data: campersRaw = [] } = useQuery({
    queryKey: ['report-campers'],
    queryFn: () => base44.entities.Camper.list()
  });

  const { data: sessionsRaw = [] } = useQuery({
    queryKey: ['report-sessions'],
    queryFn: () => base44.entities.CampSession.list()
  });

  const { data: registrationsRaw = [] } = useQuery({
    queryKey: ['report-registrations'],
    queryFn: () => base44.entities.Registration.list()
  });

  const { data: ordersRaw = [] } = useQuery({
    queryKey: ['report-orders'],
    queryFn: () => base44.entities.Order.list()
  });

  const { data: staffRaw = [] } = useQuery({
    queryKey: ['report-staff'],
    queryFn: () => base44.entities.Staff.list()
  });

  const { data: locationsRaw = [] } = useQuery({
    queryKey: ['report-locations'],
    queryFn: () => base44.entities.CampLocation.list()
  });

  const campers = toArray(campersRaw);
  const sessions = toArray(sessionsRaw);
  const registrations = toArray(registrationsRaw);
  const orders = toArray(ordersRaw);
  const staff = toArray(staffRaw);
  const locations = toArray(locationsRaw);

  // Filter data by date range
  const filteredOrders = orders.filter(order => {
    if (!order.created_date) return false;
    const orderDate = parseISO(order.created_date);
    if (!isValid(orderDate)) return false;
    return isWithinInterval(orderDate, {
      start: new Date(dateFilter.start),
      end: new Date(dateFilter.end)
    });
  });

  const filteredRegistrations = registrations.filter(reg => {
    if (!reg.created_date) return false;
    if (locationFilter !== 'all' && reg.location_id !== locationFilter) return false;
    const regDate = parseISO(reg.created_date);
    if (!isValid(regDate)) return false;
    return isWithinInterval(regDate, {
      start: new Date(dateFilter.start),
      end: new Date(dateFilter.end)
    });
  });

  // Demographics Report
  const getDemographicsData = () => {
    const ageGroups = { '5-7': 0, '8-10': 0, '11-13': 0, '14+': 0 };
    const genderBreakdown = { male: 0, female: 0, other: 0, prefer_not_to_say: 0 };
    
    campers.forEach(camper => {
      if (camper.date_of_birth) {
        const age = new Date().getFullYear() - new Date(camper.date_of_birth).getFullYear();
        if (age >= 5 && age <= 7) ageGroups['5-7']++;
        else if (age >= 8 && age <= 10) ageGroups['8-10']++;
        else if (age >= 11 && age <= 13) ageGroups['11-13']++;
        else if (age >= 14) ageGroups['14+']++;
      }
      if (camper.gender && genderBreakdown[camper.gender] !== undefined) genderBreakdown[camper.gender]++;
    });

    return { ageGroups, genderBreakdown };
  };

  // Session Popularity Report
  const getSessionPopularityData = () => {
    const sessionStats = sessions.map(session => {
      const sessionRegs = filteredRegistrations.filter(r => r.session_id === session.id);
      const revenue = filteredOrders.reduce((sum, order) => {
        const sessionItems = order.items?.filter(item => item.type === 'session' && item.item_id === session.id) || [];
        return sum + sessionItems.reduce((s, i) => s + (i.price * i.quantity), 0);
      }, 0);
      
      return {
        ...session,
        registrations: sessionRegs.length,
        revenue,
        capacityUsed: session.capacity ? (sessionRegs.length / session.capacity * 100).toFixed(0) : 0
      };
    }).sort((a, b) => b.registrations - a.registrations);

    return sessionStats;
  };

  // Revenue Breakdown Report
  const getRevenueBreakdownData = () => {
    const totalRevenue = filteredOrders.reduce((sum, o) => sum + (o.total || 0), 0);
    const sessionRevenue = filteredOrders.reduce((sum, order) => {
      const sessionItems = order.items?.filter(item => item.type === 'session') || [];
      return sum + sessionItems.reduce((s, i) => s + (i.price * i.quantity), 0);
    }, 0);
    const merchandiseRevenue = filteredOrders.reduce((sum, order) => {
      const merchItems = order.items?.filter(item => item.type === 'merchandise') || [];
      return sum + merchItems.reduce((s, i) => s + (i.price * i.quantity), 0);
    }, 0);

    const paymentMethods = {
      card: filteredOrders.filter(o => o.payment_method === 'card').length,
      split_billing: filteredOrders.filter(o => o.payment_method === 'split_billing').length
    };

    const paymentStatuses = {
      paid: filteredOrders.filter(o => o.payment_status === 'paid').length,
      pending: filteredOrders.filter(o => o.payment_status === 'pending').length,
      partial: filteredOrders.filter(o => o.payment_status === 'partial').length,
      failed: filteredOrders.filter(o => o.payment_status === 'failed').length
    };

    return {
      totalRevenue,
      sessionRevenue,
      merchandiseRevenue,
      paymentMethods,
      paymentStatuses,
      avgOrderValue: filteredOrders.length ? (totalRevenue / filteredOrders.length).toFixed(2) : 0
    };
  };

  // Staff Performance Report
  const getStaffPerformanceData = () => {
    return staff.map(member => {
      const memberRegs = filteredRegistrations.filter(r => r.location_id && member.location_ids?.includes(r.location_id));
      const locationNames = member.location_ids?.map(id => locations.find(l => l.id === id)?.name).filter(Boolean).join(', ') || 'All Locations';
      
      return {
        ...member,
        registrationsManaged: memberRegs.length,
        locationNames
      };
    }).sort((a, b) => b.registrationsManaged - a.registrationsManaged);
  };

  // Export Functions
  const exportToCSV = (data, filename) => {
    const csv = [
      Object.keys(data[0]).join(','),
      ...data.map(row => Object.values(row).join(','))
    ].join('\n');
    
    const blob = new Blob([csv], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${filename}_${format(new Date(), 'yyyy-MM-dd')}.csv`;
    a.click();
  };

  const demographics = getDemographicsData();
  const sessionPopularity = getSessionPopularityData();
  const revenueBreakdown = getRevenueBreakdownData();
  const staffPerformance = getStaffPerformanceData();

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-gray-900">Reports & Analytics</h1>
      </div>

      {/* Filters */}
      <Card className="border-0 shadow-md">
        <CardContent className="p-6">
          <div className="grid grid-cols-4 gap-4">
            <div className="space-y-2">
              <Label className="flex items-center gap-2">
                <Calendar className="w-4 h-4" />
                Start Date
              </Label>
              <Input
                type="date"
                value={dateFilter.start}
                onChange={(e) => setDateFilter({ ...dateFilter, start: e.target.value })}
              />
            </div>
            <div className="space-y-2">
              <Label className="flex items-center gap-2">
                <Calendar className="w-4 h-4" />
                End Date
              </Label>
              <Input
                type="date"
                value={dateFilter.end}
                onChange={(e) => setDateFilter({ ...dateFilter, end: e.target.value })}
              />
            </div>
            <div className="space-y-2">
              <Label className="flex items-center gap-2">
                <MapPin className="w-4 h-4" />
                Location
              </Label>
              <Select value={locationFilter} onValueChange={setLocationFilter}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Locations</SelectItem>
                  {locations.map(loc => (
                    <SelectItem key={loc.id} value={loc.id}>{loc.name}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="flex items-end">
              <Button variant="outline" className="w-full">
                <Filter className="w-4 h-4 mr-2" />
                Reset Filters
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>

      <Tabs value={activeTab} onValueChange={setActiveTab}>
        <TabsList className="grid w-full grid-cols-5">
          <TabsTrigger value="demographics" className="flex items-center gap-2">
            <Users className="w-4 h-4" />
            Demographics
          </TabsTrigger>
          <TabsTrigger value="sessions" className="flex items-center gap-2">
            <TrendingUp className="w-4 h-4" />
            Session Popularity
          </TabsTrigger>
          <TabsTrigger value="revenue" className="flex items-center gap-2">
            <DollarSign className="w-4 h-4" />
            Revenue
          </TabsTrigger>
          <TabsTrigger value="staff" className="flex items-center gap-2">
            <Users className="w-4 h-4" />
            Staff Performance
          </TabsTrigger>
          <TabsTrigger value="advanced" className="flex items-center gap-2">
            <BarChart3 className="w-4 h-4" />
            Advanced Reports
          </TabsTrigger>
        </TabsList>

        {/* Demographics Report */}
        <TabsContent value="demographics" className="space-y-4">
          <div className="flex justify-end">
            <Button onClick={() => exportToCSV(campers, 'camper_demographics')} variant="outline">
              <Download className="w-4 h-4 mr-2" />
              Export CSV
            </Button>
          </div>

          <div className="grid grid-cols-2 gap-6">
            <Card className="border-0 shadow-md">
              <CardHeader>
                <CardTitle className="text-lg">Age Distribution</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  {Object.entries(demographics.ageGroups).map(([range, count]) => (
                    <div key={range}>
                      <div className="flex items-center justify-between mb-1">
                        <span className="text-sm font-medium">{range} years</span>
                        <span className="text-sm text-gray-600">{count} campers</span>
                      </div>
                      <div className="w-full bg-gray-200 rounded-full h-2">
                        <div 
                          className="bg-orange-500 h-2 rounded-full"
                          style={{ width: `${campers.length ? (count / campers.length * 100) : 0}%` }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>

            <Card className="border-0 shadow-md">
              <CardHeader>
                <CardTitle className="text-lg">Gender Breakdown</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  {Object.entries(demographics.genderBreakdown).map(([gender, count]) => (
                    <div key={gender} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                      <span className="capitalize font-medium">{gender.replace('_', ' ')}</span>
                      <Badge>{count} campers</Badge>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </div>

          <Card className="border-0 shadow-md">
            <CardHeader>
              <CardTitle className="text-lg">Summary Statistics</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-4 gap-4">
                <div className="text-center p-4 bg-blue-50 rounded-lg">
                  <p className="text-3xl font-bold text-blue-600">{campers.length}</p>
                  <p className="text-sm text-blue-600 mt-1">Total Campers</p>
                </div>
                <div className="text-center p-4 bg-emerald-50 rounded-lg">
                  <p className="text-3xl font-bold text-emerald-600">
                    {campers.filter(c => c.medical_form_complete).length}
                  </p>
                  <p className="text-sm text-emerald-600 mt-1">Medical Forms Complete</p>
                </div>
                <div className="text-center p-4 bg-amber-50 rounded-lg">
                  <p className="text-3xl font-bold text-amber-600">
                    {new Set(campers.map(c => c.parent_email)).size}
                  </p>
                  <p className="text-sm text-amber-600 mt-1">Unique Families</p>
                </div>
                <div className="text-center p-4 bg-purple-50 rounded-lg">
                  <p className="text-3xl font-bold text-purple-600">
                    {(campers.reduce((sum, c) => sum + (c.allergies ? 1 : 0), 0) / campers.length * 100).toFixed(0)}%
                  </p>
                  <p className="text-sm text-purple-600 mt-1">With Allergies</p>
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Session Popularity Report */}
        <TabsContent value="sessions" className="space-y-4">
          <div className="flex justify-end">
            <Button onClick={() => exportToCSV(sessionPopularity, 'session_popularity')} variant="outline">
              <Download className="w-4 h-4 mr-2" />
              Export CSV
            </Button>
          </div>

          <Card className="border-0 shadow-md">
            <CardContent className="p-0">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Session Name</TableHead>
                    <TableHead>Type</TableHead>
                    <TableHead>Dates</TableHead>
                    <TableHead>Registrations</TableHead>
                    <TableHead>Capacity Used</TableHead>
                    <TableHead>Revenue</TableHead>
                    <TableHead>Status</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {sessionPopularity.map(session => (
                    <TableRow key={session.id}>
                      <TableCell className="font-medium">{session.name}</TableCell>
                      <TableCell>
                        <Badge variant="outline" className="capitalize">
                          {session.session_type?.replace('_', ' ')}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-sm text-gray-600">
                        {session.start_date && session.end_date && isValid(parseISO(session.start_date)) && isValid(parseISO(session.end_date))
                          ? `${format(parseISO(session.start_date), 'MMM d')} - ${format(parseISO(session.end_date), 'MMM d')}`
                          : 'N/A'}
                      </TableCell>
                      <TableCell>
                        <span className="font-semibold">{session.registrations}</span> / {session.capacity}
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center gap-2">
                          <div className="w-24 bg-gray-200 rounded-full h-2">
                            <div 
                              className={`h-2 rounded-full ${
                                session.capacityUsed >= 90 ? 'bg-red-500' :
                                session.capacityUsed >= 70 ? 'bg-amber-500' :
                                'bg-emerald-500'
                              }`}
                              style={{ width: `${session.capacityUsed}%` }}
                            />
                          </div>
                          <span className="text-sm">{session.capacityUsed}%</span>
                        </div>
                      </TableCell>
                      <TableCell className="font-semibold">${session.revenue.toFixed(2)}</TableCell>
                      <TableCell>
                        <Badge variant={session.is_active ? 'default' : 'secondary'}>
                          {session.is_active ? 'Active' : 'Inactive'}
                        </Badge>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Revenue Report */}
        <TabsContent value="revenue" className="space-y-4">
          <div className="flex justify-end">
            <Button onClick={() => exportToCSV(filteredOrders, 'revenue_breakdown')} variant="outline">
              <Download className="w-4 h-4 mr-2" />
              Export CSV
            </Button>
          </div>

          <div className="grid grid-cols-3 gap-6">
            <Card className="border-0 shadow-md bg-gradient-to-br from-orange-500 to-amber-500 text-white">
              <CardContent className="p-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-white/80 text-sm">Total Revenue</p>
                    <p className="text-3xl font-bold">${revenueBreakdown.totalRevenue.toLocaleString()}</p>
                  </div>
                  <DollarSign className="w-12 h-12 text-white/20" />
                </div>
              </CardContent>
            </Card>

            <Card className="border-0 shadow-md">
              <CardContent className="p-6">
                <div>
                  <p className="text-gray-500 text-sm">Session Revenue</p>
                  <p className="text-3xl font-bold text-gray-900">${revenueBreakdown.sessionRevenue.toLocaleString()}</p>
                  <p className="text-sm text-gray-400 mt-1">
                    {revenueBreakdown.totalRevenue ? ((revenueBreakdown.sessionRevenue / revenueBreakdown.totalRevenue) * 100).toFixed(0) : 0}% of total
                  </p>
                </div>
              </CardContent>
            </Card>

            <Card className="border-0 shadow-md">
              <CardContent className="p-6">
                <div>
                  <p className="text-gray-500 text-sm">Merchandise Revenue</p>
                  <p className="text-3xl font-bold text-gray-900">${revenueBreakdown.merchandiseRevenue.toLocaleString()}</p>
                  <p className="text-sm text-gray-400 mt-1">
                    {revenueBreakdown.totalRevenue ? ((revenueBreakdown.merchandiseRevenue / revenueBreakdown.totalRevenue) * 100).toFixed(0) : 0}% of total
                  </p>
                </div>
              </CardContent>
            </Card>
          </div>

          <div className="grid grid-cols-2 gap-6">
            <Card className="border-0 shadow-md">
              <CardHeader>
                <CardTitle className="text-lg">Payment Methods</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  <div className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                    <span className="font-medium">Card Payments</span>
                    <Badge>{revenueBreakdown.paymentMethods.card} orders</Badge>
                  </div>
                  <div className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                    <span className="font-medium">Split Billing</span>
                    <Badge>{revenueBreakdown.paymentMethods.split_billing} orders</Badge>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card className="border-0 shadow-md">
              <CardHeader>
                <CardTitle className="text-lg">Payment Status</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  {Object.entries(revenueBreakdown.paymentStatuses).map(([status, count]) => (
                    <div key={status} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                      <span className="capitalize font-medium">{status}</span>
                      <Badge variant={status === 'paid' ? 'default' : 'secondary'}>{count} orders</Badge>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </div>

          <Card className="border-0 shadow-md">
            <CardHeader>
              <CardTitle className="text-lg">Key Metrics</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-4 gap-4">
                <div className="text-center p-4 bg-blue-50 rounded-lg">
                  <p className="text-2xl font-bold text-blue-600">${revenueBreakdown.avgOrderValue}</p>
                  <p className="text-sm text-blue-600 mt-1">Avg Order Value</p>
                </div>
                <div className="text-center p-4 bg-emerald-50 rounded-lg">
                  <p className="text-2xl font-bold text-emerald-600">{filteredOrders.length}</p>
                  <p className="text-sm text-emerald-600 mt-1">Total Orders</p>
                </div>
                <div className="text-center p-4 bg-amber-50 rounded-lg">
                  <p className="text-2xl font-bold text-amber-600">{filteredRegistrations.length}</p>
                  <p className="text-sm text-amber-600 mt-1">Registrations</p>
                </div>
                <div className="text-center p-4 bg-purple-50 rounded-lg">
                  <p className="text-2xl font-bold text-purple-600">
                    ${filteredRegistrations.length ? (revenueBreakdown.totalRevenue / filteredRegistrations.length).toFixed(2) : 0}
                  </p>
                  <p className="text-sm text-purple-600 mt-1">Revenue per Camper</p>
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Staff Performance Report */}
        <TabsContent value="staff" className="space-y-4">
          <div className="flex justify-end">
            <Button onClick={() => exportToCSV(staffPerformance, 'staff_performance')} variant="outline">
              <Download className="w-4 h-4 mr-2" />
              Export CSV
            </Button>
          </div>

          <Card className="border-0 shadow-md">
            <CardContent className="p-0">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Staff Member</TableHead>
                    <TableHead>Role</TableHead>
                    <TableHead>Location Access</TableHead>
                    <TableHead>Registrations Managed</TableHead>
                    <TableHead>Status</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {staffPerformance.map(member => (
                    <TableRow key={member.id}>
                      <TableCell className="font-medium">
                        {member.first_name} {member.last_name}
                      </TableCell>
                      <TableCell>
                        <Badge variant="outline" className="capitalize">
                          {safeString(member.role).replace('_', ' ')}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-sm text-gray-600">
                        {member.locationNames}
                      </TableCell>
                      <TableCell>
                        <span className="font-semibold text-lg">{member.registrationsManaged}</span>
                      </TableCell>
                      <TableCell>
                        <Badge variant={member.is_active ? 'default' : 'secondary'}>
                          {member.is_active ? 'Active' : 'Inactive'}
                        </Badge>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>

              {staff.length === 0 && (
                <div className="text-center py-12 text-gray-500">
                  <Users className="w-12 h-12 mx-auto mb-3 text-gray-300" />
                  <p>No staff members to report on</p>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* Advanced Reports */}
        <TabsContent value="advanced">
          <AdvancedReportsManager />
        </TabsContent>
      </Tabs>
    </div>
  );
}