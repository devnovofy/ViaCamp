import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { base44 } from '@/api/base44Client';
import { useQuery } from '@tanstack/react-query';
import { 
  Building2, Users, DollarSign, TrendingUp, Search,
  Plus, Eye, Settings, BarChart3, CheckCircle2, 
  AlertTriangle, Clock, Crown
} from 'lucide-react';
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

export default function SuperAdmin() {
  const [searchTerm, setSearchTerm] = useState('');
  const [activeTab, setActiveTab] = useState('organizations');

  const { data: organizations = [] } = useQuery({
    queryKey: ['organizations'],
    queryFn: () => base44.entities.Organization.list('-created_date')
  });

  const { data: allCampers = [] } = useQuery({
    queryKey: ['all-platform-campers'],
    queryFn: () => base44.entities.Camper.list()
  });

  const { data: allOrders = [] } = useQuery({
    queryKey: ['all-platform-orders'],
    queryFn: () => base44.entities.Order.list()
  });

  const filteredOrgs = organizations.filter(org =>
    org.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    org.contact_email.toLowerCase().includes(searchTerm.toLowerCase())
  );

  // Platform-wide metrics
  const totalRevenue = allOrders.reduce((sum, o) => sum + (o.total || 0), 0);
  const platformMRR = organizations.reduce((sum, o) => sum + (o.monthly_fee || 0), 0);
  const activeOrgs = organizations.filter(o => o.subscription_status === 'active').length;
  const totalCampers = allCampers.length;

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
              <div className="w-10 h-10 bg-gradient-to-br from-orange-500 to-amber-500 rounded-xl flex items-center justify-center">
                <Crown className="w-6 h-6 text-white" />
              </div>
              <div>
                <h1 className="font-bold text-xl text-white">CampOS Platform</h1>
                <p className="text-xs text-slate-400">SaaS Management Console</p>
              </div>
            </div>
            <Button variant="outline" className="border-white/20 text-white hover:bg-white/10">
              <Plus className="w-4 h-4 mr-2" />
              Add Organization
            </Button>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-6 py-8">
        {/* Platform KPIs */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
          <Card className="border-0 bg-gradient-to-br from-orange-500 to-amber-500 text-white">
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
              Organizations
            </TabsTrigger>
            <TabsTrigger value="analytics" className="data-[state=active]:bg-white/10 text-white">
              Platform Analytics
            </TabsTrigger>
            <TabsTrigger value="settings" className="data-[state=active]:bg-white/10 text-white">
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
                        <TableHead className="text-right text-white/70">Actions</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {filteredOrgs.map(org => (
                        <TableRow key={org.id} className="border-white/10 hover:bg-white/5">
                          <TableCell>
                            <div className="flex items-center gap-3">
                              <div className="w-10 h-10 rounded-lg bg-gradient-to-br from-orange-500 to-amber-500 flex items-center justify-center">
                                <span className="text-white font-bold">
                                  {org.name.charAt(0)}
                                </span>
                              </div>
                              <div>
                                <p className="font-medium text-white">{org.name}</p>
                                <p className="text-sm text-white/50">{org.contact_email}</p>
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
                          <TableCell className="text-right">
                            <div className="flex items-center justify-end gap-2">
                              <Link to={`${createPageUrl('Admin')}?org=${org.id}`}>
                                <Button variant="ghost" size="sm" className="text-white hover:bg-white/10">
                                  <Eye className="w-4 h-4 mr-1" />
                                  View
                                </Button>
                              </Link>
                              <Button variant="ghost" size="sm" className="text-white hover:bg-white/10">
                                <Settings className="w-4 h-4" />
                              </Button>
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

          <TabsContent value="analytics" className="mt-6">
            <Card className="border-0 bg-white/5 backdrop-blur-lg">
              <CardContent className="p-8 text-center">
                <BarChart3 className="w-16 h-16 mx-auto mb-4 text-white/30" />
                <p className="text-white/70">Platform analytics coming soon</p>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="settings" className="mt-6">
            <Card className="border-0 bg-white/5 backdrop-blur-lg">
              <CardContent className="p-8 text-center">
                <Settings className="w-16 h-16 mx-auto mb-4 text-white/30" />
                <p className="text-white/70">Platform settings coming soon</p>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </main>
    </div>
  );
}