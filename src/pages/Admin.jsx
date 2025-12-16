import React, { useState } from 'react';
import AdminSidebar from '@/components/admin/AdminSidebar';
import ActivitiesManager from '@/components/admin/ActivitiesManager';
import ClientsManager from '@/components/admin/ClientsManager';
import StaffManager from '@/components/admin/StaffManager';
import DiscountsManager from '@/components/admin/DiscountsManager';
import CommunityManager from '@/components/admin/CommunityManager';
import DailyCheckIn from '@/components/admin/DailyCheckIn';
import AnalyticsDashboard from '@/components/admin/AnalyticsDashboard';
import MessagesManager from '@/components/admin/MessagesManager';
import LocationsManager from '@/components/admin/LocationsManager';
import ReportsManager from '@/components/admin/ReportsManager';
import HealthRecordsManager from '@/components/admin/HealthRecordsManager';
import EmailTemplatesManager from '@/components/admin/EmailTemplatesManager';
import PaymentsManager from '@/components/admin/PaymentsManager';
import AdvancedReportsManager from '@/components/admin/AdvancedReportsManager';
import BusinessProfileManager from '@/components/admin/BusinessProfileManager';
import CommunicationCenter from '@/pages/CommunicationCenter';
import CustomReportBuilder from '@/pages/CustomReportBuilder';
import PoliciesManager from '@/components/admin/PoliciesManager';
import TransactionsManager from '@/components/admin/TransactionsManager';
import AppsManager from '@/components/admin/AppsManager';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { base44 } from '@/api/base44Client';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { 
  Users, Calendar, DollarSign, TrendingUp, 
  AlertTriangle, CheckCircle2, Clock, Settings, Building2, Palette, Plus
} from 'lucide-react';
import WidgetLibrary from '@/components/dashboard/WidgetLibrary';
import DashboardWidget from '@/components/dashboard/DashboardWidget';
import { Link } from 'react-router-dom';
import { createPageUrl } from '@/utils';
import OnboardingWizard from '@/components/onboarding/OnboardingWizard';
import { toast } from 'sonner';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { format, startOfMonth, endOfMonth } from 'date-fns';

function DashboardOverview() {
  const queryClient = useQueryClient();
  const [widgets, setWidgets] = React.useState([]);
  const [showWidgetLibrary, setShowWidgetLibrary] = React.useState(false);
  const [configureWidget, setConfigureWidget] = React.useState(null);
  const [widgetConfig, setWidgetConfig] = React.useState({});

  const { data: currentUser } = useQuery({
    queryKey: ['current-user-admin'],
    queryFn: () => base44.auth.me()
  });

  const { data: savedWidgets = [] } = useQuery({
    queryKey: ['dashboard-widgets', currentUser?.email],
    queryFn: () => base44.entities.DashboardWidgetConfig.filter({ user_email: currentUser?.email }),
    enabled: !!currentUser
  });

  React.useEffect(() => {
    if (savedWidgets.length > 0) {
      setWidgets(savedWidgets.map(w => ({
        id: w.widget_id,
        type: w.widget_type,
        title: w.title,
        size: w.size,
        configuration: w.configuration || {}
      })));
    } else if (currentUser) {
      // Set default widgets if none exist
      const defaultWidgets = [
        { id: '1', type: 'total-campers', title: 'Total Campers', size: 'small', configuration: {} },
        { id: '2', type: 'revenue-month', title: 'Revenue This Month', size: 'small', configuration: {} },
        { id: '3', type: 'pending-medical', title: 'Pending Medical', size: 'small', configuration: {} },
        { id: '4', type: 'recent-registrations', title: 'Recent Registrations', size: 'medium', configuration: {} },
      ];
      setWidgets(defaultWidgets);
      // Save defaults
      defaultWidgets.forEach((w, idx) => {
        base44.entities.DashboardWidgetConfig.create({
          user_email: currentUser.email,
          widget_id: w.id,
          widget_type: w.type,
          title: w.title,
          size: w.size,
          configuration: w.configuration,
          position: idx
        });
      });
    }
  }, [savedWidgets, currentUser]);

  const saveWidgetMutation = useMutation({
    mutationFn: (widgetData) => base44.entities.DashboardWidgetConfig.create(widgetData),
    onSuccess: () => {
      queryClient.invalidateQueries(['dashboard-widgets']);
      toast.success('Widget added');
    }
  });

  const deleteWidgetMutation = useMutation({
    mutationFn: (widgetId) => {
      const widget = savedWidgets.find(w => w.widget_id === widgetId);
      if (widget) {
        return base44.entities.DashboardWidgetConfig.delete(widget.id);
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries(['dashboard-widgets']);
      toast.success('Widget removed');
    }
  });

  const updateWidgetMutation = useMutation({
    mutationFn: ({ widgetId, configuration }) => {
      const widget = savedWidgets.find(w => w.widget_id === widgetId);
      if (widget) {
        return base44.entities.DashboardWidgetConfig.update(widget.id, { configuration });
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries(['dashboard-widgets']);
      toast.success('Widget updated');
    }
  });

  const { data: campers = [] } = useQuery({
    queryKey: ['overview-campers'],
    queryFn: () => base44.entities.Camper.list()
  });

  const { data: orders = [] } = useQuery({
    queryKey: ['overview-orders'],
    queryFn: () => base44.entities.Order.list()
  });

  const { data: registrations = [] } = useQuery({
    queryKey: ['overview-registrations'],
    queryFn: () => base44.entities.Registration.list()
  });

  const totalRevenue = orders.reduce((sum, o) => sum + (o.total || 0), 0);
  const pendingMedical = campers.filter(c => !c.medical_form_complete).length;
  const confirmedRegs = registrations.filter(r => r.status === 'confirmed').length;

  const removeWidget = (widgetId) => {
    deleteWidgetMutation.mutate(widgetId);
  };

  const addWidget = (widgetDef) => {
    const newWidget = {
      user_email: currentUser?.email,
      widget_id: Date.now().toString(),
      widget_type: widgetDef.id,
      title: widgetDef.title,
      size: widgetDef.size,
      configuration: {},
      position: widgets.length
    };
    saveWidgetMutation.mutate(newWidget);
    setShowWidgetLibrary(false);
  };

  const handleConfigureWidget = (widget) => {
    setConfigureWidget(widget);
    setWidgetConfig(widget.configuration || {});
  };

  const saveWidgetConfiguration = () => {
    updateWidgetMutation.mutate({
      widgetId: configureWidget.id,
      configuration: widgetConfig
    });
    setConfigureWidget(null);
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-gray-900">Dashboard Overview</h1>
        <Button onClick={() => setShowWidgetLibrary(true)} variant="outline">
          <Plus className="w-4 h-4 mr-2" />
          Add Widget
        </Button>
      </div>
      
      {/* Widgets Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        {widgets.map(widget => (
          <DashboardWidget
            key={widget.id}
            widget={widget}
            onRemove={removeWidget}
            onConfigure={handleConfigureWidget}
            sharedData={{ campers, orders, registrations }}
          />
        ))}
      </div>

      {/* Legacy Stats Grid - Keep for now */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4" style={{ display: 'none' }}>
        <Card className="border-0 shadow-md bg-gradient-to-br from-green-600 to-emerald-600 text-white">
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-white/80 text-sm">Total Revenue</p>
                <p className="text-3xl font-bold">${totalRevenue.toLocaleString()}</p>
              </div>
              <DollarSign className="w-10 h-10 text-white/20" />
            </div>
          </CardContent>
        </Card>

        <Card className="border-0 shadow-md">
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-gray-500 text-sm">Total Campers</p>
                <p className="text-3xl font-bold text-gray-900">{campers.length}</p>
              </div>
              <div className="p-3 bg-blue-100 rounded-xl">
                <Users className="w-6 h-6 text-blue-600" />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="border-0 shadow-md">
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-gray-500 text-sm">Confirmed</p>
                <p className="text-3xl font-bold text-gray-900">{confirmedRegs}</p>
              </div>
              <div className="p-3 bg-emerald-100 rounded-xl">
                <CheckCircle2 className="w-6 h-6 text-emerald-600" />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="border-0 shadow-md">
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-gray-500 text-sm">Pending Medical</p>
                <p className="text-3xl font-bold text-gray-900">{pendingMedical}</p>
              </div>
              <div className="p-3 bg-amber-100 rounded-xl">
                <AlertTriangle className="w-6 h-6 text-amber-600" />
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Quick Actions */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card className="border-0 shadow-md">
          <CardHeader>
            <CardTitle className="text-lg">Recent Registrations</CardTitle>
          </CardHeader>
          <CardContent>
            {registrations.slice(0, 5).map(reg => (
              <div key={reg.id} className="flex items-center justify-between py-3 border-b last:border-0">
                <div>
                  <p className="font-medium">Registration #{reg.id.slice(-6)}</p>
                  <p className="text-sm text-gray-500">{reg.parent_email}</p>
                </div>
                <span className={`px-2 py-1 rounded text-xs font-medium ${
                  reg.status === 'confirmed' ? 'bg-emerald-100 text-emerald-700' :
                  reg.status === 'pending' ? 'bg-amber-100 text-amber-700' :
                  'bg-gray-100 text-gray-700'
                }`}>
                  {reg.status}
                </span>
              </div>
            ))}
            {registrations.length === 0 && (
              <p className="text-gray-500 text-center py-4">No registrations yet</p>
            )}
          </CardContent>
        </Card>

        <Card className="border-0 shadow-md">
          <CardHeader>
            <CardTitle className="text-lg">Alerts</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {pendingMedical > 0 && (
              <div className="flex items-center gap-3 p-3 bg-amber-50 rounded-lg border border-amber-200">
                <AlertTriangle className="w-5 h-5 text-amber-600" />
                <div>
                  <p className="font-medium text-amber-800">{pendingMedical} campers with pending medical forms</p>
                  <p className="text-sm text-amber-600">Follow up with parents</p>
                </div>
              </div>
            )}
            {orders.filter(o => o.payment_status === 'failed').length > 0 && (
              <div className="flex items-center gap-3 p-3 bg-red-50 rounded-lg border border-red-200">
                <AlertTriangle className="w-5 h-5 text-red-600" />
                <div>
                  <p className="font-medium text-red-800">Failed payments require attention</p>
                  <p className="text-sm text-red-600">Check financials</p>
                </div>
              </div>
            )}
            {pendingMedical === 0 && orders.filter(o => o.payment_status === 'failed').length === 0 && (
              <div className="flex items-center gap-3 p-3 bg-emerald-50 rounded-lg border border-emerald-200">
                <CheckCircle2 className="w-5 h-5 text-emerald-600" />
                <div>
                  <p className="font-medium text-emerald-800">All systems operational</p>
                  <p className="text-sm text-emerald-600">No urgent alerts</p>
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      <WidgetLibrary
        open={showWidgetLibrary}
        onClose={() => setShowWidgetLibrary(false)}
        onAddWidget={addWidget}
      />

      {/* Widget Configuration Dialog */}
      <Dialog open={!!configureWidget} onOpenChange={() => setConfigureWidget(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Configure {configureWidget?.title}</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-4">
            {configureWidget?.type === 'revenue-month' && (
              <>
                <div>
                  <Label>Date Range</Label>
                  <div className="grid grid-cols-2 gap-3 mt-2">
                    <div>
                      <Label className="text-xs text-gray-500">Start Date</Label>
                      <Input
                        type="date"
                        value={widgetConfig.dateRange?.start || format(startOfMonth(new Date()), 'yyyy-MM-dd')}
                        onChange={(e) => setWidgetConfig({
                          ...widgetConfig,
                          dateRange: { ...widgetConfig.dateRange, start: e.target.value }
                        })}
                      />
                    </div>
                    <div>
                      <Label className="text-xs text-gray-500">End Date</Label>
                      <Input
                        type="date"
                        value={widgetConfig.dateRange?.end || format(endOfMonth(new Date()), 'yyyy-MM-dd')}
                        onChange={(e) => setWidgetConfig({
                          ...widgetConfig,
                          dateRange: { ...widgetConfig.dateRange, end: e.target.value }
                        })}
                      />
                    </div>
                  </div>
                </div>
              </>
            )}

            {configureWidget?.type === 'pending-medical' && (
              <>
                <div>
                  <Label>Filter Type</Label>
                  <Select
                    value={widgetConfig.medicalFilter || 'all'}
                    onValueChange={(value) => setWidgetConfig({ ...widgetConfig, medicalFilter: value })}
                  >
                    <SelectTrigger className="mt-2">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">All Pending Forms</SelectItem>
                      <SelectItem value="allergies">Only Campers with Allergies</SelectItem>
                      <SelectItem value="medications">Only Campers with Medications</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </>
            )}

            {configureWidget?.type === 'recent-registrations' && (
              <>
                <div>
                  <Label>Display Count</Label>
                  <Input
                    type="number"
                    min="3"
                    max="20"
                    value={widgetConfig.displayCount || 5}
                    onChange={(e) => setWidgetConfig({ ...widgetConfig, displayCount: parseInt(e.target.value) })}
                    className="mt-2"
                  />
                </div>
              </>
            )}
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setConfigureWidget(null)}>Cancel</Button>
            <Button onClick={saveWidgetConfiguration} disabled={updateWidgetMutation.isPending}>
              Save Configuration
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

function SettingsPanel() {
  const queryClient = useQueryClient();
  const [primaryColor, setPrimaryColor] = React.useState('#10b981');
  const [secondaryColor, setSecondaryColor] = React.useState('#1e3a5f');
  const [accentColor, setAccentColor] = React.useState('#f97316');

  const { data: organizations = [] } = useQuery({
    queryKey: ['organizations'],
    queryFn: () => base44.entities.Organization.list()
  });

  const currentOrg = organizations[0];

  React.useEffect(() => {
    if (currentOrg) {
      setPrimaryColor(currentOrg.primary_color || '#10b981');
      setSecondaryColor(currentOrg.secondary_color || '#1e3a5f');
      setAccentColor(currentOrg.accent_color || '#f97316');
    }
  }, [currentOrg]);

  const updateColorsMutation = useMutation({
    mutationFn: (colors) => base44.entities.Organization.update(currentOrg.id, colors),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['organizations'] });
      toast.success('Brand colors updated successfully');
    }
  });

  const handleSaveColors = () => {
    updateColorsMutation.mutate({
      primary_color: primaryColor,
      secondary_color: secondaryColor,
      accent_color: accentColor
    });
  };

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold text-gray-900">Settings</h1>

      <Card className="border-0 shadow-md">
        <CardHeader>
          <CardTitle className="text-lg flex items-center gap-2">
            <Palette className="w-5 h-5" />
            Registration Page Branding
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-6">
          <p className="text-sm text-gray-500">
            Customize the colors on your registration page to match your brand
          </p>
          
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="space-y-2">
              <Label className="text-sm font-medium">Primary Color</Label>
              <div className="flex gap-3 items-center">
                <Input
                  type="color"
                  value={primaryColor}
                  onChange={(e) => setPrimaryColor(e.target.value)}
                  className="w-20 h-12 cursor-pointer"
                />
                <Input
                  type="text"
                  value={primaryColor}
                  onChange={(e) => setPrimaryColor(e.target.value)}
                  placeholder="#10b981"
                  className="flex-1"
                />
              </div>
              <p className="text-xs text-gray-400">Main buttons & progress bar</p>
            </div>

            <div className="space-y-2">
              <Label className="text-sm font-medium">Secondary Color</Label>
              <div className="flex gap-3 items-center">
                <Input
                  type="color"
                  value={secondaryColor}
                  onChange={(e) => setSecondaryColor(e.target.value)}
                  className="w-20 h-12 cursor-pointer"
                />
                <Input
                  type="text"
                  value={secondaryColor}
                  onChange={(e) => setSecondaryColor(e.target.value)}
                  placeholder="#1e3a5f"
                  className="flex-1"
                />
              </div>
              <p className="text-xs text-gray-400">Current step indicator</p>
            </div>

            <div className="space-y-2">
              <Label className="text-sm font-medium">Accent Color</Label>
              <div className="flex gap-3 items-center">
                <Input
                  type="color"
                  value={accentColor}
                  onChange={(e) => setAccentColor(e.target.value)}
                  className="w-20 h-12 cursor-pointer"
                />
                <Input
                  type="text"
                  value={accentColor}
                  onChange={(e) => setAccentColor(e.target.value)}
                  placeholder="#f97316"
                  className="flex-1"
                />
              </div>
              <p className="text-xs text-gray-400">Links & highlights</p>
            </div>
          </div>

          {/* Preview */}
          <div className="p-6 bg-gray-50 rounded-lg border">
            <p className="text-sm font-medium text-gray-700 mb-3">Preview</p>
            <div className="flex gap-3">
              <button
                style={{ backgroundColor: primaryColor }}
                className="px-6 py-2 rounded-lg text-white font-medium"
              >
                Primary Button
              </button>
              <button
                style={{ backgroundColor: secondaryColor }}
                className="px-6 py-2 rounded-lg text-white font-medium"
              >
                Secondary
              </button>
              <button
                style={{ color: accentColor }}
                className="px-6 py-2 font-medium"
              >
                Accent Link
              </button>
            </div>
          </div>

          <Button 
            onClick={handleSaveColors}
            disabled={updateColorsMutation.isPending}
            style={{ backgroundColor: primaryColor }}
            className="text-white hover:opacity-90"
          >
            {updateColorsMutation.isPending ? 'Saving...' : 'Save Brand Colors'}
          </Button>
        </CardContent>
      </Card>
      
      <Card className="border-0 shadow-md">
        <CardHeader>
          <CardTitle className="text-lg flex items-center gap-2">
            <Settings className="w-5 h-5" />
            Organization Preferences
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="text-sm font-medium text-gray-700">Timezone</label>
              <select className="mt-1 w-full border rounded-md px-3 py-2">
                <option>Eastern Time (ET)</option>
                <option>Central Time (CT)</option>
                <option>Pacific Time (PT)</option>
              </select>
            </div>
            <div>
              <label className="text-sm font-medium text-gray-700">Currency</label>
              <select className="mt-1 w-full border rounded-md px-3 py-2">
                <option>USD ($)</option>
                <option>CAD ($)</option>
                <option>EUR (€)</option>
              </select>
            </div>
          </div>
          <Button className="bg-green-600 hover:bg-green-700">Save Changes</Button>
        </CardContent>
      </Card>

      <Card className="border-0 shadow-md">
        <CardHeader>
          <CardTitle className="text-lg">Integrations (Apps)</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {[
              { name: 'QuickBooks', status: 'Not Connected', color: 'gray' },
              { name: 'Mailchimp', status: 'Not Connected', color: 'gray' },
              { name: 'Stripe', status: 'Connected', color: 'emerald' },
              { name: 'Google Calendar', status: 'Not Connected', color: 'gray' }
            ].map(app => (
              <div key={app.name} className="flex items-center justify-between p-4 border rounded-lg">
                <div>
                  <p className="font-medium">{app.name}</p>
                  <p className={`text-sm text-${app.color}-600`}>{app.status}</p>
                </div>
                <Button variant="outline" size="sm">
                  {app.status === 'Connected' ? 'Manage' : 'Connect'}
                </Button>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

export default function Admin() {
  const [activeSection, setActiveSection] = useState('dashboard');
  const [currentOrg, setCurrentOrg] = React.useState(null);
  const [showOnboarding, setShowOnboarding] = React.useState(false);

  React.useEffect(() => {
    // Get organization from URL or default
    const params = new URLSearchParams(window.location.search);
    const orgId = params.get('org');
    
    if (orgId) {
      base44.entities.Organization.filter({ id: orgId }).then(orgs => {
        if (orgs.length > 0) {
          setCurrentOrg(orgs[0]);
          setShowOnboarding(!orgs[0].onboarding_completed);
        }
      });
    }
  }, []);

  const renderContent = () => {
    switch (activeSection) {
      case 'dashboard': return <DashboardOverview />;
      case 'locations': return <LocationsManager />;
      case 'activities': return <ActivitiesManager />;
      case 'clients': return <ClientsManager />;
      case 'staff': return <StaffManager />;
      case 'health': return <HealthRecordsManager />;
      case 'communications': return <CommunicationCenter />;
      case 'messages': return <MessagesManager />;
      case 'discounts': return <DiscountsManager />;
      case 'communities': return <CommunityManager />;
      case 'analytics': return <AnalyticsDashboard />;
      case 'reports': return <ReportsManager />;
      case 'report-builder': return <CustomReportBuilder />;
      case 'checkin': return <DailyCheckIn />;
      case 'email-templates': return <EmailTemplatesManager />;
      case 'payments': return <PaymentsManager />;
      case 'policies': return <PoliciesManager />;
      case 'transactions': return <TransactionsManager />;
      case 'business-profile': return <BusinessProfileManager />;
      case 'apps': return <AppsManager />;
      case 'settings': return <SettingsPanel />;
      default: return <DashboardOverview />;
    }
  };

  // Show onboarding if not completed
  if (showOnboarding && currentOrg) {
    return (
      <OnboardingWizard 
        organization={currentOrg}
        onComplete={() => setShowOnboarding(false)}
      />
    );
  }

  return (
    <div className="flex min-h-screen bg-gray-50">
      <AdminSidebar activeSection={activeSection} onNavigate={setActiveSection} />
      <main className="flex-1 p-8 overflow-auto">
        {currentOrg && (
          <div className="mb-6 p-4 bg-gradient-to-r from-green-600 to-emerald-600 rounded-lg text-white">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <img 
                  src="https://qtrypzzcjebvfcihiynt.supabase.co/storage/v1/object/public/base44-prod/public/693488b3965a7d2955516e70/dcae7fad9_InitialLogos.png" 
                  alt="ViaCamp Logo" 
                  className="h-8 w-auto"
                />
                <div>
                  <p className="font-semibold">{currentOrg.name}</p>
                  <p className="text-sm text-white/80">{currentOrg.subscription_plan} plan</p>
                </div>
              </div>
              <Link to={createPageUrl('SuperAdmin')}>
                <Button variant="ghost" size="sm" className="text-white hover:bg-white/20">
                  ← Back to Platform
                </Button>
              </Link>
            </div>
          </div>
        )}
        {renderContent()}
      </main>
    </div>
  );
}