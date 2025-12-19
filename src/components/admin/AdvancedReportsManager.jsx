import React, { useState, useMemo } from 'react';
import { toArray, safeString } from '@/lib/utils';
import { useQuery } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { Download, DollarSign, Shield, AlertTriangle, Users, Calendar, TrendingUp, FileText } from 'lucide-react';
import { format, parseISO, isAfter, isBefore, startOfDay, isValid } from 'date-fns';

export default function AdvancedReportsManager() {
  const [selectedDate, setSelectedDate] = useState(format(new Date(), 'yyyy-MM-dd'));
  const [selectedLocation, setSelectedLocation] = useState('');

  const { data: paymentsRaw = [] } = useQuery({
    queryKey: ['payments-reports'],
    queryFn: () => base44.entities.Payment.list()
  });

  const { data: ordersRaw = [] } = useQuery({
    queryKey: ['orders-reports'],
    queryFn: () => base44.entities.Order.list()
  });

  const { data: campersRaw = [] } = useQuery({
    queryKey: ['campers-reports'],
    queryFn: () => base44.entities.Camper.list()
  });

  const { data: registrationsRaw = [] } = useQuery({
    queryKey: ['registrations-reports'],
    queryFn: () => base44.entities.Registration.list()
  });

  const { data: sessionsRaw = [] } = useQuery({
    queryKey: ['sessions-reports'],
    queryFn: () => base44.entities.CampSession.list()
  });

  const { data: programsRaw = [] } = useQuery({
    queryKey: ['programs-reports'],
    queryFn: () => base44.entities.Program.list()
  });

  const { data: locationsRaw = [] } = useQuery({
    queryKey: ['locations-reports'],
    queryFn: () => base44.entities.CampLocation.list()
  });

  const { data: usersRaw = [] } = useQuery({
    queryKey: ['users-reports'],
    queryFn: () => base44.entities.User.list()
  });

  const { data: activityLogsRaw = [] } = useQuery({
    queryKey: ['activity-logs-reports'],
    queryFn: () => base44.entities.ActivityLog.list('-created_date')
  });

  const payments = toArray(paymentsRaw);
  const orders = toArray(ordersRaw);
  const campers = toArray(campersRaw);
  const registrations = toArray(registrationsRaw);
  const sessions = toArray(sessionsRaw);
  const programs = toArray(programsRaw);
  const locations = toArray(locationsRaw);
  const users = toArray(usersRaw);
  const activityLogs = toArray(activityLogsRaw);

  // SECTION 1: FINANCIAL & TAX REPORTS

  // 1. Deferred Revenue Recognition
  const deferredRevenueData = useMemo(() => {
    return payments.map(payment => {
      const order = orders.find(o => o.parent_email === payment.parent_email);
      const serviceDate = order?.items?.[0]?.service_date || payment.created_date;
      const today = startOfDay(new Date());
      const sDate = serviceDate ? startOfDay(parseISO(serviceDate)) : today;
      
      return {
        transactionDate: payment.created_date,
        serviceDate: serviceDate,
        amount: payment.amount,
        ledgerCode: payment.payment_method === 'card' ? '1100' : '1200',
        status: isAfter(sDate, today) ? 'Deferred' : 'Earned',
        parentEmail: payment.parent_email
      };
    });
  }, [payments, orders]);

  // 2. RL-24 Tax Data
  const rl24TaxData = useMemo(() => {
    const familyData = {};
    
    orders.forEach(order => {
      if (order.payment_status === 'paid') {
        const sessionItems = order.items?.filter(item => item.type === 'session') || [];
        const eligibleAmount = sessionItems.reduce((sum, item) => {
          const session = sessions.find(s => s.id === item.item_id);
          return sum + (session?.eligible_for_rl24 ? session.price || 0 : 0);
        }, 0);

        if (eligibleAmount > 0) {
          if (!familyData[order.parent_email]) {
            const user = users.find(u => u.email === order.parent_email);
            const familyCampers = campers.filter(c => c.parent_email === order.parent_email);
            
            familyData[order.parent_email] = {
              payerName: user?.full_name || order.parent_email,
              totalEligibleAmount: 0,
              childNames: familyCampers.map(c => `${c.first_name} ${c.last_name}`).join(', '),
              sinStatus: user?.sin ? 'Present' : 'Missing',
              parentEmail: order.parent_email
            };
          }
          familyData[order.parent_email].totalEligibleAmount += eligibleAmount;
        }
      }
    });

    return Object.values(familyData);
  }, [orders, sessions, users, campers]);

  // 3. Installment Health
  const installmentHealthData = useMemo(() => {
    const failedPayments = payments.filter(p => 
      p.status === 'failed' || p.status === 'retrying'
    );

    return failedPayments.map(payment => {
      const user = users.find(u => u.email === payment.parent_email);
      return {
        parentName: user?.full_name || payment.parent_email,
        dueDate: payment.scheduled_date || payment.created_date,
        amount: payment.amount,
        failureReason: payment.failure_reason || 'Card declined',
        parentEmail: payment.parent_email
      };
    });
  }, [payments, users]);

  // SECTION 2: OPERATIONAL LOGISTICS

  // 1. Daily Safety Manifest
  const dailySafetyManifest = useMemo(() => {
    const selectedDateObj = parseISO(selectedDate);
    
    const todayRegistrations = registrations.filter(reg => {
      if (reg.status !== 'confirmed') return false;
      const session = sessions.find(s => s.id === reg.session_id);
      if (!session) return false;
      
      const startDate = session?.start_date ? parseISO(session.start_date) : null;
      const endDate = session?.end_date ? parseISO(session.end_date) : null;
      if (!startDate || !endDate || !isValid(startDate) || !isValid(endDate)) return false;
      return !isBefore(selectedDateObj, startDate) && !isAfter(selectedDateObj, endDate);
    });

    return todayRegistrations.map(reg => {
      const camper = campers.find(c => reg.camper_ids?.includes(c.id));
      const session = sessions.find(s => s.id === reg.session_id);
      const program = programs.find(p => p.id === session?.program_id);
      
      if (!selectedLocation || program?.location_id === selectedLocation) {
        return {
          childName: camper ? `${camper.first_name} ${camper.last_name}` : 'Unknown',
          pinCode: reg.pickup_pin || 'N/A',
          authorizedPickups: camper?.authorized_pickups?.map(p => p.name).join(', ') || 'None',
          medicalNotes: camper?.medical_notes || 'None',
          hasAllergy: !!(camper?.allergies),
          checkInTime: reg.check_in_time || '-',
          checkOutTime: reg.check_out_time || '-',
          location: program?.location_id
        };
      }
      return null;
    }).filter(Boolean);
  }, [registrations, campers, sessions, programs, selectedDate, selectedLocation]);

  // 2. Kitchen & Add-Ons
  const kitchenAddOnsData = useMemo(() => {
    const items = [];
    
    orders.forEach(order => {
      const nonTuitionItems = order.items?.filter(item => 
        item.type === 'merchandise' || item.type === 'addon'
      ) || [];

      nonTuitionItems.forEach(item => {
        const camper = campers.find(c => c.id === item.camper_id);
        items.push({
          date: order.created_date,
          itemName: item.name || 'Unknown Item',
          quantity: item.quantity || 1,
          camperName: camper ? `${camper.first_name} ${camper.last_name}` : 'N/A'
        });
      });
    });

    return items;
  }, [orders, campers]);

  // SECTION 3: PROGRAM PERFORMANCE

  // 1. Capacity Heatmap
  const capacityHeatmap = useMemo(() => {
    return sessions.map(session => {
      const enrolled = registrations.filter(r => 
        r.session_id === session.id && r.status === 'confirmed'
      ).length;
      
      const waitlisted = registrations.filter(r => 
        r.session_id === session.id && r.status === 'waitlisted'
      ).length;

      const program = programs.find(p => p.id === session.program_id);
      
      const week = (session?.start_date && session?.end_date && isValid(parseISO(session.start_date)) && isValid(parseISO(session.end_date)))
        ? `${format(parseISO(session.start_date), 'MMM d')} - ${format(parseISO(session.end_date), 'MMM d')}`
        : 'N/A';
      return {
        sessionName: session.name,
        programName: program?.name || 'Unknown',
        week,
        enrollmentPercent: session.capacity ? ((enrolled / session.capacity) * 100).toFixed(1) : 0,
        enrolled,
        capacity: session.capacity || 0,
        waitlistCount: waitlisted
      };
    });
  }, [sessions, registrations, programs]);

  // 2. Orphaned Siblings
  const orphanedSiblings = useMemo(() => {
    const familyGroups = {};
    
    campers.forEach(camper => {
      if (!familyGroups[camper.parent_email]) {
        familyGroups[camper.parent_email] = {
          children: [],
          registeredChildren: []
        };
      }
      familyGroups[camper.parent_email].children.push(camper);
      
      const hasActiveReg = registrations.some(r => 
        r.camper_ids?.includes(camper.id) && r.status === 'confirmed'
      );
      
      if (hasActiveReg) {
        familyGroups[camper.parent_email].registeredChildren.push(camper);
      }
    });

    const orphanedData = [];
    
    Object.entries(familyGroups).forEach(([email, data]) => {
      if (data.children.length > 1 && data.registeredChildren.length < data.children.length) {
        const unregistered = data.children.filter(c => 
          !data.registeredChildren.find(rc => rc.id === c.id)
        );
        
        const user = users.find(u => u.email === email);
        
        orphanedData.push({
          parentName: user?.full_name || email,
          email: email,
          unregisteredChildren: unregistered.map(c => `${c.first_name} ${c.last_name}`).join(', ')
        });
      }
    });

    return orphanedData;
  }, [campers, registrations, users]);

  // SECTION 4: SECURITY & AUDIT

  const staffAuditLog = useMemo(() => {
    const sensitiveActions = ['Price Override', 'Delete Registration', 'Manual Tax Adjustment', 'update', 'delete'];
    
    return activityLogs.filter(log => 
      sensitiveActions.some(action => 
        log.action_type?.toLowerCase().includes(action.toLowerCase()) ||
        log.action_description?.toLowerCase().includes(action.toLowerCase())
      )
    ).map(log => ({
      staffUser: log.user_email || 'System',
      actionType: log.action_type,
      recordType: log.entity_type || 'Unknown',
      recordId: log.entity_id || 'N/A',
      timestamp: log.created_date,
      description: log.action_description
    }));
  }, [activityLogs]);

  const exportToCSV = (data, filename) => {
    if (!data || data.length === 0) return;
    
    const headers = Object.keys(data[0]);
    const csvContent = [
      headers.join(','),
      ...data.map(row => 
        headers.map(header => {
          const value = row[header] || '';
          return `"${String(value).replace(/"/g, '""')}"`;
        }).join(',')
      )
    ].join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${filename}-${format(new Date(), 'yyyy-MM-dd')}.csv`;
    a.click();
    window.URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Advanced Reporting & Analytics</h1>
          <p className="text-sm text-gray-500 mt-1">Comprehensive reports for finance, operations, and compliance</p>
        </div>
      </div>

      <Tabs defaultValue="financial" className="space-y-6">
        <TabsList className="grid grid-cols-4 w-full">
          <TabsTrigger value="financial">Financial & Tax</TabsTrigger>
          <TabsTrigger value="operations">Operations</TabsTrigger>
          <TabsTrigger value="performance">Performance</TabsTrigger>
          <TabsTrigger value="security">Security & Audit</TabsTrigger>
        </TabsList>

        {/* SECTION 1: FINANCIAL & TAX REPORTS */}
        <TabsContent value="financial" className="space-y-6">
          {/* Deferred Revenue Recognition */}
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between">
                <div>
                  <CardTitle className="flex items-center gap-2">
                    <DollarSign className="w-5 h-5 text-green-600" />
                    Deferred Revenue Recognition
                  </CardTitle>
                  <p className="text-sm text-gray-500 mt-1">Cash collected vs. revenue earned by service date</p>
                </div>
                <Button 
                  variant="outline" 
                  size="sm"
                  onClick={() => exportToCSV(deferredRevenueData, 'deferred-revenue')}
                >
                  <Download className="w-4 h-4 mr-2" />
                  Export CSV
                </Button>
              </div>
            </CardHeader>
            <CardContent>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Transaction Date</TableHead>
                    <TableHead>Service Date</TableHead>
                    <TableHead>Amount</TableHead>
                    <TableHead>Ledger Code</TableHead>
                    <TableHead>Status</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {deferredRevenueData.map((row, idx) => (
                    <TableRow key={idx}>
                      <TableCell>{row.transactionDate && isValid(parseISO(row.transactionDate)) ? format(parseISO(row.transactionDate), 'MMM d, yyyy') : 'N/A'}</TableCell>
                      <TableCell>{row.serviceDate && isValid(parseISO(row.serviceDate)) ? format(parseISO(row.serviceDate), 'MMM d, yyyy') : 'N/A'}</TableCell>
                      <TableCell className="font-medium">${row.amount?.toFixed(2)}</TableCell>
                      <TableCell className="font-mono text-sm">{row.ledgerCode}</TableCell>
                      <TableCell>
                        <Badge className={row.status === 'Earned' ? 'bg-green-100 text-green-700' : 'bg-amber-100 text-amber-700'}>
                          {row.status}
                        </Badge>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>

          {/* RL-24 Tax Data */}
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between">
                <div>
                  <CardTitle className="flex items-center gap-2">
                    <FileText className="w-5 h-5 text-blue-600" />
                    RL-24 Tax Data (Quebec)
                  </CardTitle>
                  <p className="text-sm text-gray-500 mt-1">Eligible tuition for Quebec tax receipts</p>
                </div>
                <Button 
                  variant="outline" 
                  size="sm"
                  onClick={() => exportToCSV(rl24TaxData, 'rl24-tax-data')}
                >
                  <Download className="w-4 h-4 mr-2" />
                  Export CSV
                </Button>
              </div>
            </CardHeader>
            <CardContent>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Payer Name</TableHead>
                    <TableHead>Total Eligible Amount</TableHead>
                    <TableHead>Child Name(s)</TableHead>
                    <TableHead>SIN Status</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {rl24TaxData.map((row, idx) => (
                    <TableRow key={idx}>
                      <TableCell className="font-medium">{row.payerName}</TableCell>
                      <TableCell className="text-green-600 font-semibold">${row.totalEligibleAmount?.toFixed(2)}</TableCell>
                      <TableCell>{row.childNames}</TableCell>
                      <TableCell>
                        <Badge className={row.sinStatus === 'Present' ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'}>
                          {row.sinStatus === 'Missing' && <AlertTriangle className="w-3 h-3 mr-1" />}
                          {row.sinStatus}
                        </Badge>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>

          {/* Installment Health */}
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between">
                <div>
                  <CardTitle className="flex items-center gap-2">
                    <AlertTriangle className="w-5 h-5 text-red-600" />
                    Installment Health
                  </CardTitle>
                  <p className="text-sm text-gray-500 mt-1">Failed and retrying auto-payments</p>
                </div>
                <Button 
                  variant="outline" 
                  size="sm"
                  onClick={() => exportToCSV(installmentHealthData, 'installment-health')}
                >
                  <Download className="w-4 h-4 mr-2" />
                  Export CSV
                </Button>
              </div>
            </CardHeader>
            <CardContent>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Parent Name</TableHead>
                    <TableHead>Due Date</TableHead>
                    <TableHead>Amount</TableHead>
                    <TableHead>Failure Reason</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {installmentHealthData.map((row, idx) => (
                    <TableRow key={idx}>
                      <TableCell className="font-medium">{row.parentName}</TableCell>
                      <TableCell>{row.dueDate && isValid(parseISO(row.dueDate)) ? format(parseISO(row.dueDate), 'MMM d, yyyy') : 'N/A'}</TableCell>
                      <TableCell className="text-red-600 font-semibold">${row.amount?.toFixed(2)}</TableCell>
                      <TableCell className="text-sm text-gray-600">{row.failureReason}</TableCell>
                    </TableRow>
                  ))}
                  {installmentHealthData.length === 0 && (
                    <TableRow>
                      <TableCell colSpan={4} className="text-center text-gray-500 py-8">
                        No failed payments - all installments are healthy
                      </TableCell>
                    </TableRow>
                  )}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>

        {/* SECTION 2: OPERATIONAL LOGISTICS */}
        <TabsContent value="operations" className="space-y-6">
          {/* Daily Safety Manifest */}
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between">
                <div>
                  <CardTitle className="flex items-center gap-2">
                    <Shield className="w-5 h-5 text-green-600" />
                    Daily Safety Manifest
                  </CardTitle>
                  <p className="text-sm text-gray-500 mt-1">Check-in view for on-site children</p>
                </div>
                <div className="flex gap-3">
                  <div className="flex items-center gap-2">
                    <Label className="text-sm">Date:</Label>
                    <Input 
                      type="date" 
                      value={selectedDate}
                      onChange={(e) => setSelectedDate(e.target.value)}
                      className="w-40"
                    />
                  </div>
                  <div className="flex items-center gap-2">
                    <Label className="text-sm">Location:</Label>
                    <Select value={selectedLocation} onValueChange={setSelectedLocation}>
                      <SelectTrigger className="w-48">
                        <SelectValue placeholder="All Locations" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value={null}>All Locations</SelectItem>
                        {locations.map(loc => (
                          <SelectItem key={loc.id} value={loc.id}>{loc.name}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <Button 
                    variant="outline" 
                    size="sm"
                    onClick={() => exportToCSV(dailySafetyManifest, 'daily-safety-manifest')}
                  >
                    <Download className="w-4 h-4 mr-2" />
                    Export
                  </Button>
                </div>
              </div>
            </CardHeader>
            <CardContent>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Child Name</TableHead>
                    <TableHead>PIN Code</TableHead>
                    <TableHead>Authorized Pickups</TableHead>
                    <TableHead>Medical Notes</TableHead>
                    <TableHead>Check-In</TableHead>
                    <TableHead>Check-Out</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {dailySafetyManifest.map((row, idx) => (
                    <TableRow key={idx} className={row.hasAllergy ? 'bg-red-50' : ''}>
                      <TableCell className="font-medium">{row.childName}</TableCell>
                      <TableCell className="font-mono text-sm">{row.pinCode}</TableCell>
                      <TableCell className="text-sm">{row.authorizedPickups}</TableCell>
                      <TableCell>
                        {row.hasAllergy && <AlertTriangle className="w-4 h-4 text-red-600 inline mr-1" />}
                        <span className={row.hasAllergy ? 'text-red-700 font-medium' : 'text-gray-600'}>
                          {row.medicalNotes}
                        </span>
                      </TableCell>
                      <TableCell className="text-sm">{row.checkInTime}</TableCell>
                      <TableCell className="text-sm">{row.checkOutTime}</TableCell>
                    </TableRow>
                  ))}
                  {dailySafetyManifest.length === 0 && (
                    <TableRow>
                      <TableCell colSpan={6} className="text-center text-gray-500 py-8">
                        No children registered for this date/location
                      </TableCell>
                    </TableRow>
                  )}
                </TableBody>
              </Table>
            </CardContent>
          </Card>

          {/* Kitchen & Add-Ons */}
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between">
                <div>
                  <CardTitle className="flex items-center gap-2">
                    <Calendar className="w-5 h-5 text-orange-600" />
                    Kitchen & Add-Ons Distribution
                  </CardTitle>
                  <p className="text-sm text-gray-500 mt-1">Daily counts for lunch and merchandise</p>
                </div>
                <Button 
                  variant="outline" 
                  size="sm"
                  onClick={() => exportToCSV(kitchenAddOnsData, 'kitchen-addons')}
                >
                  <Download className="w-4 h-4 mr-2" />
                  Export CSV
                </Button>
              </div>
            </CardHeader>
            <CardContent>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Date</TableHead>
                    <TableHead>Item Name</TableHead>
                    <TableHead>Quantity</TableHead>
                    <TableHead>Camper Name</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {kitchenAddOnsData.map((row, idx) => (
                    <TableRow key={idx}>
                      <TableCell>{row.date && isValid(parseISO(row.date)) ? format(parseISO(row.date), 'MMM d, yyyy') : 'N/A'}</TableCell>
                      <TableCell className="font-medium">{row.itemName}</TableCell>
                      <TableCell className="text-center">{row.quantity}</TableCell>
                      <TableCell>{row.camperName}</TableCell>
                    </TableRow>
                  ))}
                  {kitchenAddOnsData.length === 0 && (
                    <TableRow>
                      <TableCell colSpan={4} className="text-center text-gray-500 py-8">
                        No add-ons or merchandise sold yet
                      </TableCell>
                    </TableRow>
                  )}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>

        {/* SECTION 3: PROGRAM PERFORMANCE */}
        <TabsContent value="performance" className="space-y-6">
          {/* Capacity Heatmap */}
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between">
                <div>
                  <CardTitle className="flex items-center gap-2">
                    <TrendingUp className="w-5 h-5 text-purple-600" />
                    Capacity Heatmap
                  </CardTitle>
                  <p className="text-sm text-gray-500 mt-1">Session enrollment vs capacity</p>
                </div>
                <Button 
                  variant="outline" 
                  size="sm"
                  onClick={() => exportToCSV(capacityHeatmap, 'capacity-heatmap')}
                >
                  <Download className="w-4 h-4 mr-2" />
                  Export CSV
                </Button>
              </div>
            </CardHeader>
            <CardContent>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Session Name</TableHead>
                    <TableHead>Program</TableHead>
                    <TableHead>Week</TableHead>
                    <TableHead>Enrolled / Capacity</TableHead>
                    <TableHead>Enrollment %</TableHead>
                    <TableHead>Waitlist</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {capacityHeatmap.map((row, idx) => {
                    const percentage = parseFloat(row.enrollmentPercent);
                    const colorClass = percentage >= 90 ? 'bg-red-100 text-red-700' : 
                                      percentage >= 70 ? 'bg-amber-100 text-amber-700' : 
                                      'bg-green-100 text-green-700';
                    
                    return (
                      <TableRow key={idx}>
                        <TableCell className="font-medium">{row.sessionName}</TableCell>
                        <TableCell className="text-sm text-gray-600">{row.programName}</TableCell>
                        <TableCell className="text-sm">{row.week}</TableCell>
                        <TableCell>{row.enrolled} / {row.capacity}</TableCell>
                        <TableCell>
                          <Badge className={colorClass}>
                            {row.enrollmentPercent}%
                          </Badge>
                        </TableCell>
                        <TableCell className="text-center">{row.waitlistCount}</TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </CardContent>
          </Card>

          {/* Orphaned Siblings */}
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between">
                <div>
                  <CardTitle className="flex items-center gap-2">
                    <Users className="w-5 h-5 text-blue-600" />
                    Orphaned Siblings
                  </CardTitle>
                  <p className="text-sm text-gray-500 mt-1">Marketing leads - families with unregistered children</p>
                </div>
                <Button 
                  variant="outline" 
                  size="sm"
                  onClick={() => exportToCSV(orphanedSiblings, 'orphaned-siblings')}
                >
                  <Download className="w-4 h-4 mr-2" />
                  Export CSV
                </Button>
              </div>
            </CardHeader>
            <CardContent>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Parent Name</TableHead>
                    <TableHead>Email</TableHead>
                    <TableHead>Unregistered Child(ren)</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {orphanedSiblings.map((row, idx) => (
                    <TableRow key={idx}>
                      <TableCell className="font-medium">{row.parentName}</TableCell>
                      <TableCell>{row.email}</TableCell>
                      <TableCell className="text-amber-600 font-medium">{row.unregisteredChildren}</TableCell>
                    </TableRow>
                  ))}
                  {orphanedSiblings.length === 0 && (
                    <TableRow>
                      <TableCell colSpan={3} className="text-center text-gray-500 py-8">
                        No orphaned siblings found - all families fully registered
                      </TableCell>
                    </TableRow>
                  )}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>

        {/* SECTION 4: SECURITY & AUDIT */}
        <TabsContent value="security" className="space-y-6">
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between">
                <div>
                  <CardTitle className="flex items-center gap-2">
                    <Shield className="w-5 h-5 text-red-600" />
                    Staff Audit Log
                  </CardTitle>
                  <p className="text-sm text-gray-500 mt-1">Monitor sensitive changes and actions</p>
                </div>
                <Button 
                  variant="outline" 
                  size="sm"
                  onClick={() => exportToCSV(staffAuditLog, 'staff-audit-log')}
                >
                  <Download className="w-4 h-4 mr-2" />
                  Export CSV
                </Button>
              </div>
            </CardHeader>
            <CardContent>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Staff User</TableHead>
                    <TableHead>Action Type</TableHead>
                    <TableHead>Record Type</TableHead>
                    <TableHead>Record ID</TableHead>
                    <TableHead>Timestamp</TableHead>
                    <TableHead>Description</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {staffAuditLog.slice(0, 50).map((row, idx) => (
                    <TableRow key={idx}>
                      <TableCell className="font-medium">{row.staffUser}</TableCell>
                      <TableCell>
                        <Badge variant="outline">{row.actionType}</Badge>
                      </TableCell>
                      <TableCell className="text-sm">{row.recordType}</TableCell>
                      <TableCell className="font-mono text-xs">{row.recordId}</TableCell>
                      <TableCell className="text-sm">
                        {row.timestamp && isValid(parseISO(row.timestamp)) ? format(parseISO(row.timestamp), 'MMM d, yyyy HH:mm') : 'N/A'}
                      </TableCell>
                      <TableCell className="text-sm text-gray-600 max-w-md truncate">
                        {row.description}
                      </TableCell>
                    </TableRow>
                  ))}
                  {staffAuditLog.length === 0 && (
                    <TableRow>
                      <TableCell colSpan={6} className="text-center text-gray-500 py-8">
                        No audit logs found
                      </TableCell>
                    </TableRow>
                  )}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}