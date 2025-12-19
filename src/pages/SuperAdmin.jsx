import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { base44 } from '@/api/base44Client';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { 
  Building2, Users, DollarSign, TrendingUp, Search,
  Plus, Eye, Settings, BarChart3, CheckCircle2, 
  AlertTriangle, Clock, Crown, Activity, Zap, Mail,
  Ban, CheckCircle, ArrowUpCircle, ArrowDownCircle, Calendar,
  FileText, Megaphone, UserCog, Receipt, Layout
} from 'lucide-react';
import { Label } from '@/components/ui/label';
import { toast } from 'sonner';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { Link } from 'react-router-dom';
import { createPageUrl } from '@/utils';
import { toArray } from '@/lib/utils';

export default function SuperAdmin() {
  const [searchTerm, setSearchTerm] = useState('');
  const [activeTab, setActiveTab] = useState('organizations');

  const { data: organizationsRaw = [] } = useQuery({
    queryKey: ['organizations'],
    queryFn: () => base44.entities.Organization.list('-created_date')
  });

  const { data: allCampersRaw = [] } = useQuery({
    queryKey: ['all-platform-campers'],
    queryFn: () => base44.entities.Camper.list()
  });

  const { data: allOrdersRaw = [] } = useQuery({
    queryKey: ['all-platform-orders'],
    queryFn: () => base44.entities.Order.list()
  });

  const { data: integrationUsageRaw = [] } = useQuery({
    queryKey: ['integration-usage'],
    queryFn: () => base44.entities.IntegrationUsage.list('-created_date')
  });

  const { data: globalSettingsRaw = [] } = useQuery({
    queryKey: ['global-settings'],
    queryFn: () => base44.entities.GlobalSettings.list()
  });

  const { data: activityLogsRaw = [] } = useQuery({
    queryKey: ['activity-logs'],
    queryFn: () => base44.entities.ActivityLog.list('-created_date', 100)
  });

  const { data: announcementsRaw = [] } = useQuery({
    queryKey: ['announcements'],
    queryFn: () => base44.entities.PlatformAnnouncement.list('-created_date')
  });

  const { data: invoicesRaw = [] } = useQuery({
    queryKey: ['platform-invoices'],
    queryFn: () => base44.entities.PlatformInvoice.list('-created_date')
  });

  const { data: configTemplatesRaw = [] } = useQuery({
    queryKey: ['config-templates'],
    queryFn: () => base44.entities.ConfigTemplate.list()
  });

  // Normalize all query results to arrays to prevent runtime crashes
  const organizations = toArray(organizationsRaw);
  const allCampers = toArray(allCampersRaw);
  const allOrders = toArray(allOrdersRaw);
  const integrationUsage = toArray(integrationUsageRaw);
  const globalSettings = toArray(globalSettingsRaw);
  const activityLogs = toArray(activityLogsRaw);
  const announcements = toArray(announcementsRaw);
  const invoices = toArray(invoicesRaw);
  const configTemplates = toArray(configTemplatesRaw);

  const queryClient = useQueryClient();

  const updateSettingMutation = useMutation({
    mutationFn: ({ id, value }) => base44.entities.GlobalSettings.update(id, { setting_value: value }),
    onSuccess: () => {
      queryClient.invalidateQueries(['global-settings']);
      toast.success('Setting updated');
    }
  });

  const updateOrgStatusMutation = useMutation({
    mutationFn: ({ orgId, status }) => base44.entities.Organization.update(orgId, { subscription_status: status }),
    onSuccess: () => {
      queryClient.invalidateQueries(['organizations']);
      toast.success('Organization status updated');
    }
  });

  const updateOrgPlanMutation = useMutation({
    mutationFn: ({ orgId, plan, fee, maxCampers }) => 
      base44.entities.Organization.update(orgId, { 
        subscription_plan: plan,
        monthly_fee: fee,
        max_campers: maxCampers
      }),
    onSuccess: () => {
      queryClient.invalidateQueries(['organizations']);
      toast.success('Organization plan updated');
    }
  });

  const sendEmailMutation = useMutation({
    mutationFn: async ({ email, subject, body }) => {
      await base44.integrations.Core.SendEmail({ to: email, subject, body });
    },
    onSuccess: () => {
      toast.success('Email sent successfully');
    }
  });

  const createAnnouncementMutation = useMutation({
    mutationFn: (data) => base44.entities.PlatformAnnouncement.create(data),
    onSuccess: () => {
      queryClient.invalidateQueries(['announcements']);
      toast.success('Announcement created');
    }
  });

  const createInvoiceMutation = useMutation({
    mutationFn: (data) => base44.entities.PlatformInvoice.create(data),
    onSuccess: () => {
      queryClient.invalidateQueries(['platform-invoices']);
      toast.success('Invoice created');
    }
  });

  const createConfigTemplateMutation = useMutation({
    mutationFn: (data) => base44.entities.ConfigTemplate.create(data),
    onSuccess: () => {
      queryClient.invalidateQueries(['config-templates']);
      toast.success('Template created');
    }
  });

  const filteredOrgs = organizations.filter(org => {
    const q = (searchTerm || '').toString().toLowerCase();
    const name = (org?.name ?? '').toString().toLowerCase();
    const email = (org?.contact_email ?? '').toString().toLowerCase();
    return name.includes(q) || email.includes(q);
  });

  // Platform-wide metrics
  const totalRevenue = allOrders.reduce((sum, o) => sum + (o.total || 0), 0);
  const platformMRR = organizations.reduce((sum, o) => sum + (o.monthly_fee || 0), 0);
  const activeOrgs = organizations.filter(o => o.subscription_status === 'active').length;
  const totalCampers = allCampers.length;

  // Calculate integration usage by organization
  const usageByOrg = integrationUsage.reduce((acc, usage) => {
    if (!acc[usage.organization_id]) {
      acc[usage.organization_id] = 0;
    }
    acc[usage.organization_id] += usage.credits_consumed || 1;
    return acc;
  }, {});

  const topOrgsByUsage = Object.entries(usageByOrg)
    .map(([orgId, credits]) => ({
      org: organizations.find(o => o.id === orgId),
      credits
    }))
    .filter(item => item.org)
    .sort((a, b) => b.credits - a.credits)
    .slice(0, 10);

  const getStatusBadge = (status) => {
    const styles = {
      trial: 'bg-blue-100 text-blue-700',
      active: 'bg-emerald-100 text-emerald-700',
      suspended: 'bg-amber-100 text-amber-700',
      cancelled: 'bg-red-100 text-red-700'
    };
    return <Badge className={styles[status]}>{status}</Badge>;
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900">
      {/* Header */}
      <header className="border-b border-white/10 bg-black/20 backdrop-blur-lg sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-6 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <img 
                src="https://qtrypzzcjebvfcihiynt.supabase.co/storage/v1/object/public/base44-prod/public/693488b3965a7d2955516e70/dcae7fad9_InitialLogos.png" 
                alt="ViaCamp Logo" 
                className="h-10 w-auto"
              />
              <div>
                <h1 className="font-bold text-xl text-white">ViaCamp Platform</h1>
                <p className="text-xs text-slate-400">SaaS Management Console</p>
              </div>
            </div>
            <Link to={createPageUrl('NewCampRegistration')}>
              <Button variant="outline" className="border-white/20 text-white hover:bg-white/10">
                <Plus className="w-4 h-4 mr-2" />
                New Camp Registration
              </Button>
            </Link>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-6 py-8">
        {/* Platform KPIs */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
          <Card className="border-0 bg-gradient-to-br from-green-600 to-emerald-600 text-white">
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-white/80 text-sm">Monthly Recurring Revenue</p>
                  <p className="text-3xl font-bold">${platformMRR.toLocaleString()}</p>
                </div>
                <DollarSign className="w-10 h-10 text-white/30" />
              </div>
              <p className="text-sm text-white/70 mt-2">Platform MRR</p>
            </CardContent>
          </Card>

          <Card className="border-0 bg-white/5 backdrop-blur-lg text-white">
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-white/70 text-sm">Total Organizations</p>
                  <p className="text-3xl font-bold">{organizations.length}</p>
                </div>
                <Building2 className="w-10 h-10 text-white/20" />
              </div>
              <p className="text-sm text-emerald-400 mt-2">
                {activeOrgs} active
              </p>
            </CardContent>
          </Card>

          <Card className="border-0 bg-white/5 backdrop-blur-lg text-white">
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-white/70 text-sm">Platform Campers</p>
                  <p className="text-3xl font-bold">{totalCampers.toLocaleString()}</p>
                </div>
                <Users className="w-10 h-10 text-white/20" />
              </div>
            </CardContent>
          </Card>

          <Card className="border-0 bg-white/5 backdrop-blur-lg text-white">
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-white/70 text-sm">Client Revenue</p>
                  <p className="text-3xl font-bold">${(totalRevenue/1000).toFixed(0)}k</p>
                </div>
                <TrendingUp className="w-10 h-10 text-white/20" />
              </div>
            </CardContent>
          </Card>
        </div>

        <Tabs value={activeTab} onValueChange={setActiveTab}>
          <TabsList className="bg-white/5 border border-white/10">
            <TabsTrigger value="organizations" className="data-[state=active]:bg-white/10 text-white">
              <Building2 className="w-4 h-4 mr-2" />
              Organizations
            </TabsTrigger>
            <TabsTrigger value="usage" className="data-[state=active]:bg-white/10 text-white">
              <Activity className="w-4 h-4 mr-2" />
              Integration Usage
            </TabsTrigger>
            <TabsTrigger value="analytics" className="data-[state=active]:bg-white/10 text-white">
              <BarChart3 className="w-4 h-4 mr-2" />
              Platform Analytics
            </TabsTrigger>
            <TabsTrigger value="activity" className="data-[state=active]:bg-white/10 text-white">
              <FileText className="w-4 h-4 mr-2" />
              Activity Logs
            </TabsTrigger>
            <TabsTrigger value="announcements" className="data-[state=active]:bg-white/10 text-white">
              <Megaphone className="w-4 h-4 mr-2" />
              Announcements
            </TabsTrigger>
            <TabsTrigger value="billing" className="data-[state=active]:bg-white/10 text-white">
              <Receipt className="w-4 h-4 mr-2" />
              Billing
            </TabsTrigger>
            <TabsTrigger value="templates" className="data-[state=active]:bg-white/10 text-white">
              <Layout className="w-4 h-4 mr-2" />
              Templates
            </TabsTrigger>
            <TabsTrigger value="settings" className="data-[state=active]:bg-white/10 text-white">
              <Settings className="w-4 h-4 mr-2" />
              Settings
            </TabsTrigger>
          </TabsList>

          <TabsContent value="organizations" className="mt-6">
            <Card className="border-0 bg-white/5 backdrop-blur-lg">
              <CardHeader>
                <div className="flex items-center justify-between">
                  <CardTitle className="text-white">Client Organizations</CardTitle>
                  <div className="relative w-80">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-white/40" />
                    <Input
                      placeholder="Search organizations..."
                      className="pl-10 bg-white/5 border-white/10 text-white placeholder:text-white/40"
                      value={searchTerm}
                      onChange={(e) => setSearchTerm(e.target.value)}
                    />
                  </div>
                </div>
              </CardHeader>
              <CardContent>
                <div className="border border-white/10 rounded-lg overflow-hidden">
                  <Table>
                    <TableHeader>
                      <TableRow className="border-white/10 hover:bg-white/5">
                        <TableHead className="text-white/70">Organization</TableHead>
                        <TableHead className="text-white/70">Plan</TableHead>
                        <TableHead className="text-white/70">Status</TableHead>
                        <TableHead className="text-white/70">Campers</TableHead>
                        <TableHead className="text-white/70">Revenue YTD</TableHead>
                        <TableHead className="text-white/70">MRR</TableHead>
                        <TableHead className="text-white/70">Go Live</TableHead>
                        <TableHead className="text-right text-white/70">Actions</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {filteredOrgs.map(org => (
                        <TableRow key={org.id} className="border-white/10 hover:bg-white/5">
                          <TableCell>
                            <div className="flex items-center gap-3">
                              <div className="w-10 h-10 rounded-lg bg-gradient-to-br from-green-500 to-emerald-500 flex items-center justify-center">
                                <span className="text-white font-bold">
                                  {(org?.name?.charAt?.(0)) || '?'}
                                </span>
                              </div>
                              <div>
                                <p className="font-medium text-white">{org?.name || 'Unnamed Org'}</p>
                                <p className="text-sm text-white/50">{org?.contact_email || ''}</p>
                              </div>
                            </div>
                          </TableCell>
                          <TableCell>
                            <span className="text-white capitalize">{org.subscription_plan}</span>
                          </TableCell>
                          <TableCell>
                            {getStatusBadge(org.subscription_status)}
                          </TableCell>
                          <TableCell className="text-white">
                            {org.current_camper_count || 0} / {org.max_campers || '∞'}
                          </TableCell>
                          <TableCell className="text-white font-medium">
                            ${org.total_revenue_ytd?.toLocaleString() || 0}
                          </TableCell>
                          <TableCell className="text-white font-medium">
                            ${org.monthly_fee || 0}
                          </TableCell>
                          <TableCell className="text-white/70 text-sm">
                            {org.go_live_date ? new Date(org.go_live_date).toLocaleDateString() : 
                              <span className="text-amber-400 flex items-center gap-1">
                                <Clock className="w-3 h-3" />
                                Not live
                              </span>
                            }
                          </TableCell>
                          <TableCell className="text-right">
                            <div className="flex items-center justify-end gap-1">
                              <Link to={`${createPageUrl('Admin')}?org=${org.id}`}>
                                <Button variant="ghost" size="sm" className="text-white hover:bg-white/10">
                                  <Eye className="w-4 h-4" />
                                </Button>
                              </Link>
                              <Button 
                                variant="ghost" 
                                size="sm" 
                                className="text-white hover:bg-white/10"
                                onClick={() => {
                                  const subject = `Hello from ViaCamp Support`;
                                  const body = `Hi ${org.name} team,\n\nWe're reaching out to see how we can help you get the most out of ViaCamp.\n\nBest regards,\nViaCamp Support Team`;
                                  sendEmailMutation.mutate({ email: org.contact_email, subject, body });
                                }}
                              >
                                <Mail className="w-4 h-4" />
                              </Button>
                              {org.subscription_status === 'active' ? (
                                <Button 
                                  variant="ghost" 
                                  size="sm" 
                                  className="text-amber-400 hover:bg-white/10"
                                  onClick={() => {
                                    if (confirm(`Suspend ${org.name}?`)) {
                                      updateOrgStatusMutation.mutate({ orgId: org.id, status: 'suspended' });
                                    }
                                  }}
                                >
                                  <Ban className="w-4 h-4" />
                                </Button>
                              ) : org.subscription_status === 'suspended' ? (
                                <Button 
                                  variant="ghost" 
                                  size="sm" 
                                  className="text-green-400 hover:bg-white/10"
                                  onClick={() => {
                                    updateOrgStatusMutation.mutate({ orgId: org.id, status: 'active' });
                                  }}
                                >
                                  <CheckCircle className="w-4 h-4" />
                                </Button>
                              ) : null}
                              <select 
                                className="bg-white/5 border border-white/10 text-white text-xs rounded px-2 py-1 hover:bg-white/10"
                                value={org.subscription_plan}
                                onChange={(e) => {
                                  const plan = e.target.value;
                                  const fees = { starter: 99, professional: 249, enterprise: 499 };
                                  const limits = { starter: 100, professional: 500, enterprise: 999999 };
                                  if (confirm(`Change ${org.name} to ${plan} plan?`)) {
                                    updateOrgPlanMutation.mutate({ 
                                      orgId: org.id, 
                                      plan, 
                                      fee: fees[plan], 
                                      maxCampers: limits[plan] 
                                    });
                                  }
                                }}
                              >
                                <option value="starter">Starter</option>
                                <option value="professional">Pro</option>
                                <option value="enterprise">Enterprise</option>
                              </select>
                            </div>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>

                {filteredOrgs.length === 0 && (
                  <div className="text-center py-12 text-white/50">
                    <Building2 className="w-12 h-12 mx-auto mb-3 text-white/20" />
                    <p>No organizations found</p>
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="usage" className="mt-6">
            <Card className="border-0 bg-white/5 backdrop-blur-lg">
              <CardHeader>
                <CardTitle className="text-white flex items-center gap-2">
                  <Activity className="w-5 h-5" />
                  Integration Credit Usage
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-6">
                  <div className="grid grid-cols-3 gap-4">
                    <Card className="bg-gradient-to-br from-green-600 to-emerald-600 text-white border-0">
                      <CardContent className="p-4">
                        <p className="text-sm text-white/80">Total Credits Used</p>
                        <p className="text-3xl font-bold">{integrationUsage.reduce((sum, u) => sum + (u.credits_consumed || 1), 0).toLocaleString()}</p>
                      </CardContent>
                    </Card>
                    <Card className="bg-gradient-to-br from-blue-500 to-indigo-500 text-white border-0">
                      <CardContent className="p-4">
                        <p className="text-sm text-white/80">Active Organizations</p>
                        <p className="text-3xl font-bold">{Object.keys(usageByOrg).length}</p>
                      </CardContent>
                    </Card>
                    <Card className="bg-gradient-to-br from-green-500 to-emerald-500 text-white border-0">
                      <CardContent className="p-4">
                        <p className="text-sm text-white/80">Avg Credits/Org</p>
                        <p className="text-3xl font-bold">
                          {Object.keys(usageByOrg).length > 0 
                            ? Math.round(integrationUsage.reduce((sum, u) => sum + (u.credits_consumed || 1), 0) / Object.keys(usageByOrg).length)
                            : 0}
                        </p>
                      </CardContent>
                    </Card>
                  </div>

                  <div>
                    <h3 className="text-lg font-semibold mb-4 text-white">Top Organizations by Usage</h3>
                    <div className="space-y-3">
                      {topOrgsByUsage.length > 0 ? topOrgsByUsage.map((item, idx) => (
                        <div key={item.org.id} className="flex items-center justify-between p-4 bg-white/5 rounded-lg border border-white/10">
                          <div className="flex items-center gap-3">
                            <div className="w-8 h-8 rounded-full bg-green-600 flex items-center justify-center">
                              <span className="text-sm font-bold text-white">#{idx + 1}</span>
                            </div>
                            <div>
                              <p className="font-medium text-white">{item.org.name}</p>
                              <p className="text-sm text-white/50">{item.org.subscription_plan}</p>
                            </div>
                          </div>
                          <div className="text-right">
                            <p className="text-2xl font-bold text-green-400">{item.credits.toLocaleString()}</p>
                            <p className="text-xs text-white/50">credits used</p>
                          </div>
                        </div>
                      )) : (
                        <p className="text-center py-8 text-white/50">No usage data yet</p>
                      )}
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="analytics" className="mt-6">
            <Card className="border-0 bg-white/5 backdrop-blur-lg">
              <CardHeader>
                <CardTitle className="text-white flex items-center gap-2">
                  <BarChart3 className="w-5 h-5" />
                  Platform Analytics
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-2 gap-6">
                  <div>
                    <h3 className="font-semibold mb-4 text-white">Revenue Breakdown</h3>
                    <div className="space-y-3">
                      {['starter', 'professional', 'enterprise'].map(plan => {
                        const planOrgs = organizations.filter(o => o.subscription_plan === plan);
                        const planRevenue = planOrgs.reduce((sum, o) => sum + (o.monthly_fee || 0), 0);
                        return (
                          <div key={plan} className="flex items-center justify-between p-3 bg-white/5 rounded-lg border border-white/10">
                            <span className="font-medium capitalize text-white">{plan}</span>
                            <div className="text-right">
                              <p className="font-bold text-white">${planRevenue.toLocaleString()}/mo</p>
                              <p className="text-xs text-white/50">{planOrgs.length} orgs</p>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                  <div>
                    <h3 className="font-semibold mb-4 text-white">Status Overview</h3>
                    <div className="space-y-3">
                      {['trial', 'active', 'suspended', 'cancelled'].map(status => {
                        const statusOrgs = organizations.filter(o => o.subscription_status === status);
                        return (
                          <div key={status} className="flex items-center justify-between p-3 bg-white/5 rounded-lg border border-white/10">
                            <span className="font-medium capitalize text-white">{status}</span>
                            <span className="text-2xl font-bold text-white">{statusOrgs.length}</span>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="activity" className="mt-6">
            <Card className="border-0 bg-white/5 backdrop-blur-lg">
              <CardHeader>
                <CardTitle className="text-white flex items-center gap-2">
                  <FileText className="w-5 h-5" />
                  Activity Logs
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-2">
                  {activityLogs.length > 0 ? activityLogs.map(log => {
                    const org = organizations.find(o => o.id === log.organization_id);
                    return (
                      <div key={log.id} className="flex items-center justify-between p-3 bg-white/5 rounded-lg border border-white/10">
                        <div className="flex-1">
                          <div className="flex items-center gap-2">
                            <Badge className={
                              log.action_type === 'login' ? 'bg-blue-100 text-blue-700' :
                              log.action_type === 'payment' ? 'bg-green-100 text-green-700' :
                              log.action_type === 'delete' ? 'bg-red-100 text-red-700' :
                              'bg-gray-100 text-gray-700'
                            }>
                              {log.action_type}
                            </Badge>
                            <span className="text-white font-medium">{org?.name || 'Unknown Org'}</span>
                          </div>
                          <p className="text-sm text-white/70 mt-1">{log.action_description}</p>
                          <p className="text-xs text-white/50 mt-1">
                            {log.user_email} • {new Date(log.created_date).toLocaleString()}
                          </p>
                        </div>
                      </div>
                    );
                  }) : (
                    <p className="text-center py-8 text-white/50">No activity logs yet</p>
                  )}
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="announcements" className="mt-6">
            <Card className="border-0 bg-white/5 backdrop-blur-lg">
              <CardHeader>
                <div className="flex items-center justify-between">
                  <CardTitle className="text-white flex items-center gap-2">
                    <Megaphone className="w-5 h-5" />
                    Platform Announcements
                  </CardTitle>
                  <Button 
                    onClick={() => {
                      const title = prompt('Announcement Title:');
                      const message = prompt('Announcement Message:');
                      if (title && message) {
                        createAnnouncementMutation.mutate({ title, message, type: 'info', target_audience: 'all' });
                      }
                    }}
                    className="bg-emerald-600 hover:bg-emerald-700"
                  >
                    <Plus className="w-4 h-4 mr-2" />
                    New Announcement
                  </Button>
                </div>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  {announcements.length > 0 ? announcements.map(announcement => (
                    <div key={announcement.id} className="p-4 bg-white/5 rounded-lg border border-white/10">
                      <div className="flex items-start justify-between">
                        <div className="flex-1">
                          <div className="flex items-center gap-2 mb-2">
                            <h3 className="font-semibold text-white">{announcement.title}</h3>
                            <Badge className={
                              announcement.type === 'critical' ? 'bg-red-100 text-red-700' :
                              announcement.type === 'warning' ? 'bg-amber-100 text-amber-700' :
                              announcement.type === 'success' ? 'bg-green-100 text-green-700' :
                              'bg-blue-100 text-blue-700'
                            }>
                              {announcement.type}
                            </Badge>
                            <Badge className="bg-purple-100 text-purple-700">
                              {announcement.target_audience}
                            </Badge>
                          </div>
                          <p className="text-sm text-white/70">{announcement.message}</p>
                          {announcement.expires_at && (
                            <p className="text-xs text-white/50 mt-2">
                              Expires: {new Date(announcement.expires_at).toLocaleDateString()}
                            </p>
                          )}
                        </div>
                        <Button 
                          variant="ghost" 
                          size="sm"
                          onClick={() => {
                            if (confirm('Delete this announcement?')) {
                              base44.entities.PlatformAnnouncement.delete(announcement.id).then(() => {
                                queryClient.invalidateQueries(['announcements']);
                                toast.success('Announcement deleted');
                              });
                            }
                          }}
                          className="text-red-400 hover:bg-white/10"
                        >
                          Delete
                        </Button>
                      </div>
                    </div>
                  )) : (
                    <p className="text-center py-8 text-white/50">No announcements yet</p>
                  )}
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="billing" className="mt-6">
            <Card className="border-0 bg-white/5 backdrop-blur-lg">
              <CardHeader>
                <div className="flex items-center justify-between">
                  <CardTitle className="text-white flex items-center gap-2">
                    <Receipt className="w-5 h-5" />
                    Platform Billing & Invoices
                  </CardTitle>
                  <Button 
                    onClick={() => {
                      const orgId = prompt('Organization ID:');
                      const amount = prompt('Invoice Amount:');
                      if (orgId && amount) {
                        const invoiceNumber = `INV-${Date.now()}`;
                        createInvoiceMutation.mutate({
                          organization_id: orgId,
                          invoice_number: invoiceNumber,
                          amount: parseFloat(amount),
                          status: 'pending',
                          billing_period_start: new Date().toISOString().split('T')[0],
                          billing_period_end: new Date(Date.now() + 30*24*60*60*1000).toISOString().split('T')[0],
                          due_date: new Date(Date.now() + 14*24*60*60*1000).toISOString().split('T')[0]
                        });
                      }
                    }}
                    className="bg-emerald-600 hover:bg-emerald-700"
                  >
                    <Plus className="w-4 h-4 mr-2" />
                    Create Invoice
                  </Button>
                </div>
              </CardHeader>
              <CardContent>
                <Table>
                  <TableHeader>
                    <TableRow className="border-white/10">
                      <TableHead className="text-white/70">Invoice #</TableHead>
                      <TableHead className="text-white/70">Organization</TableHead>
                      <TableHead className="text-white/70">Amount</TableHead>
                      <TableHead className="text-white/70">Status</TableHead>
                      <TableHead className="text-white/70">Due Date</TableHead>
                      <TableHead className="text-white/70">Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {invoices.map(invoice => {
                      const org = organizations.find(o => o.id === invoice.organization_id);
                      return (
                        <TableRow key={invoice.id} className="border-white/10">
                          <TableCell className="text-white font-mono">{invoice.invoice_number}</TableCell>
                          <TableCell className="text-white">{org?.name || 'Unknown'}</TableCell>
                          <TableCell className="text-white font-bold">${invoice.amount.toLocaleString()}</TableCell>
                          <TableCell>
                            <Badge className={
                              invoice.status === 'paid' ? 'bg-green-100 text-green-700' :
                              invoice.status === 'overdue' ? 'bg-red-100 text-red-700' :
                              'bg-amber-100 text-amber-700'
                            }>
                              {invoice.status}
                            </Badge>
                          </TableCell>
                          <TableCell className="text-white/70">
                            {invoice.due_date ? new Date(invoice.due_date).toLocaleDateString() : '-'}
                          </TableCell>
                          <TableCell>
                            {invoice.status === 'pending' && (
                              <Button 
                                variant="ghost" 
                                size="sm"
                                onClick={() => {
                                  base44.entities.PlatformInvoice.update(invoice.id, { 
                                    status: 'paid',
                                    paid_date: new Date().toISOString()
                                  }).then(() => {
                                    queryClient.invalidateQueries(['platform-invoices']);
                                    toast.success('Invoice marked as paid');
                                  });
                                }}
                                className="text-green-400 hover:bg-white/10"
                              >
                                Mark Paid
                              </Button>
                            )}
                          </TableCell>
                        </TableRow>
                      );
                    })}
                  </TableBody>
                </Table>
                {invoices.length === 0 && (
                  <p className="text-center py-8 text-white/50">No invoices yet</p>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="templates" className="mt-6">
            <Card className="border-0 bg-white/5 backdrop-blur-lg">
              <CardHeader>
                <div className="flex items-center justify-between">
                  <CardTitle className="text-white flex items-center gap-2">
                    <Layout className="w-5 h-5" />
                    Configuration Templates
                  </CardTitle>
                  <Button 
                    onClick={() => {
                      const name = prompt('Template Name:');
                      const plan = prompt('Plan (starter/professional/enterprise):');
                      if (name && plan) {
                        createConfigTemplateMutation.mutate({
                          name,
                          plan,
                          description: 'Default configuration',
                          default_settings: {
                            timezone: 'America/Toronto',
                            currency: 'CAD',
                            primary_color: '#10b981',
                            secondary_color: '#1e3a5f',
                            accent_color: '#f97316'
                          },
                          enabled_features: ['registrations', 'payments', 'health_records']
                        });
                      }
                    }}
                    className="bg-emerald-600 hover:bg-emerald-700"
                  >
                    <Plus className="w-4 h-4 mr-2" />
                    New Template
                  </Button>
                </div>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  {configTemplates.map(template => (
                    <Card key={template.id} className="bg-white/5 border-white/10">
                      <CardContent className="p-4">
                        <div className="flex items-start justify-between mb-3">
                          <div>
                            <h3 className="font-semibold text-white">{template.name}</h3>
                            <Badge className="mt-1 bg-emerald-100 text-emerald-700 capitalize">
                              {template.plan}
                            </Badge>
                          </div>
                        </div>
                        <p className="text-sm text-white/70 mb-3">{template.description}</p>
                        <div className="space-y-1 text-xs text-white/50">
                          <p>Features: {template.enabled_features?.length || 0}</p>
                          <p>Timezone: {template.default_settings?.timezone || 'N/A'}</p>
                          <p>Currency: {template.default_settings?.currency || 'N/A'}</p>
                        </div>
                      </CardContent>
                    </Card>
                  ))}
                  {configTemplates.length === 0 && (
                    <p className="col-span-3 text-center py-8 text-white/50">No templates yet</p>
                  )}
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="settings" className="mt-6">
            <Card className="border-0 bg-white/5 backdrop-blur-lg">
              <CardHeader>
                <CardTitle className="text-white flex items-center gap-2">
                  <Settings className="w-5 h-5" />
                  Platform Settings
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-6">
                  <div>
                    <h3 className="text-lg font-semibold mb-4 text-white">Package Pricing</h3>
                    <div className="space-y-4">
                      {['starter', 'professional', 'enterprise'].map(plan => {
                        const setting = globalSettings.find(s => s.setting_key === `${plan}_price`);
                        return (
                          <div key={plan} className="flex items-center justify-between p-4 bg-white/5 rounded-lg border border-white/10">
                            <Label className="capitalize font-medium text-white">{plan} Plan Monthly Fee</Label>
                            <div className="flex items-center gap-2">
                              <Input
                                type="number"
                                className="w-32 bg-white/5 border-white/10 text-white"
                                defaultValue={setting?.setting_value || (plan === 'starter' ? 99 : plan === 'professional' ? 249 : 499)}
                                onBlur={(e) => {
                                  if (setting) {
                                    updateSettingMutation.mutate({ id: setting.id, value: e.target.value });
                                  }
                                }}
                              />
                              <span className="text-white/70">/month</span>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  <div>
                    <h3 className="text-lg font-semibold mb-4 text-white">Feature Limits</h3>
                    <div className="space-y-4">
                      {[
                        { key: 'starter_max_campers', label: 'Starter Max Campers', default: 100 },
                        { key: 'professional_max_campers', label: 'Professional Max Campers', default: 500 },
                        { key: 'trial_period_days', label: 'Trial Period (Days)', default: 14 }
                      ].map(item => {
                        const setting = globalSettings.find(s => s.setting_key === item.key);
                        return (
                          <div key={item.key} className="flex items-center justify-between p-4 bg-white/5 rounded-lg border border-white/10">
                            <Label className="font-medium text-white">{item.label}</Label>
                            <Input
                              type="number"
                              className="w-32 bg-white/5 border-white/10 text-white"
                              defaultValue={setting?.setting_value || item.default}
                              onBlur={(e) => {
                                if (setting) {
                                  updateSettingMutation.mutate({ id: setting.id, value: e.target.value });
                                }
                              }}
                            />
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </main>
    </div>
  );
}