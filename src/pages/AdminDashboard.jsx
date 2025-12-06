import React, { useState } from 'react';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Calendar, Users, DollarSign, MessageSquare, BarChart3, Settings, ClipboardCheck } from 'lucide-react';
import ActivitiesManagement from '@/components/admin/ActivitiesManagement';
import ClientsManagement from '@/components/admin/ClientsManagement';
import StaffManagement from '@/components/admin/StaffManagement';
import DiscountsManagement from '@/components/admin/DiscountsManagement';
import CommunityManagement from '@/components/admin/CommunityManagement';
import AnalyticsReports from '@/components/admin/AnalyticsReports';
import DailyOperations from '@/components/admin/DailyOperations';
import SystemSettings from '@/components/admin/SystemSettings';

export default function AdminDashboard() {
  const [activeTab, setActiveTab] = useState('operations');

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="bg-white border-b sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-gradient-to-br from-slate-800 to-slate-600 rounded-xl flex items-center justify-center">
                <span className="text-white font-bold text-lg">A</span>
              </div>
              <div>
                <h1 className="font-bold text-xl text-gray-900">Admin Dashboard</h1>
                <p className="text-xs text-gray-500">Operational Control Center</p>
              </div>
            </div>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 py-6">
        <Tabs value={activeTab} onValueChange={setActiveTab}>
          <TabsList className="mb-6 flex-wrap h-auto">
            <TabsTrigger value="operations" className="flex items-center gap-2">
              <ClipboardCheck className="w-4 h-4" />
              Daily Operations
            </TabsTrigger>
            <TabsTrigger value="activities" className="flex items-center gap-2">
              <Calendar className="w-4 h-4" />
              Activities & Store
            </TabsTrigger>
            <TabsTrigger value="clients" className="flex items-center gap-2">
              <Users className="w-4 h-4" />
              Clients
            </TabsTrigger>
            <TabsTrigger value="staff" className="flex items-center gap-2">
              <Users className="w-4 h-4" />
              Staff
            </TabsTrigger>
            <TabsTrigger value="discounts" className="flex items-center gap-2">
              <DollarSign className="w-4 h-4" />
              Discounts & Fees
            </TabsTrigger>
            <TabsTrigger value="community" className="flex items-center gap-2">
              <MessageSquare className="w-4 h-4" />
              Community Posts
            </TabsTrigger>
            <TabsTrigger value="analytics" className="flex items-center gap-2">
              <BarChart3 className="w-4 h-4" />
              Analytics & Reports
            </TabsTrigger>
            <TabsTrigger value="settings" className="flex items-center gap-2">
              <Settings className="w-4 h-4" />
              Settings
            </TabsTrigger>
          </TabsList>

          <TabsContent value="operations">
            <DailyOperations />
          </TabsContent>

          <TabsContent value="activities">
            <ActivitiesManagement />
          </TabsContent>

          <TabsContent value="clients">
            <ClientsManagement />
          </TabsContent>

          <TabsContent value="staff">
            <StaffManagement />
          </TabsContent>

          <TabsContent value="discounts">
            <DiscountsManagement />
          </TabsContent>

          <TabsContent value="community">
            <CommunityManagement />
          </TabsContent>

          <TabsContent value="analytics">
            <AnalyticsReports />
          </TabsContent>

          <TabsContent value="settings">
            <SystemSettings />
          </TabsContent>
        </Tabs>
      </main>
    </div>
  );
}