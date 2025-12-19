import React, { useState } from 'react';
import { base44 } from '@/api/base44Client';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Switch } from '@/components/ui/switch';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { toast } from 'sonner';
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter
} from '@/components/ui/dialog';
import { 
  BarChart3, Mail, Users, Share2, MessageSquare, CheckCircle, 
  Settings, Zap, ExternalLink
} from 'lucide-react';
import { toArray } from '@/lib/utils';

const appDefinitions = [
  // Analytics
  {
    type: 'meta_pixel',
    name: 'Meta Pixel',
    category: 'analytics',
    description: 'Track conversions from Facebook and Instagram ads',
    icon: BarChart3,
    fields: [{ key: 'pixel_id', label: 'Pixel ID', placeholder: '123456789012345' }]
  },
  {
    type: 'google_analytics',
    name: 'Google Analytics',
    category: 'analytics',
    description: 'Track website traffic and user behavior',
    icon: BarChart3,
    fields: [{ key: 'tracking_id', label: 'Measurement ID', placeholder: 'G-XXXXXXXXXX' }]
  },
  {
    type: 'google_tag_manager',
    name: 'Google Tag Manager',
    category: 'analytics',
    description: 'Manage all your marketing tags in one place',
    icon: BarChart3,
    fields: [{ key: 'container_id', label: 'Container ID', placeholder: 'GTM-XXXXXXX' }]
  },
  
  // Email Marketing
  {
    type: 'mailchimp',
    name: 'Mailchimp',
    category: 'marketing',
    description: 'Email marketing and automation platform',
    icon: Mail,
    fields: [
      { key: 'api_key', label: 'API Key', placeholder: 'Enter your Mailchimp API key' },
      { key: 'audience_id', label: 'Audience ID', placeholder: 'Enter your audience ID' }
    ]
  },
  {
    type: 'constant_contact',
    name: 'Constant Contact',
    category: 'marketing',
    description: 'Email and digital marketing tools',
    icon: Mail,
    fields: [{ key: 'api_key', label: 'API Key', placeholder: 'Enter your API key' }]
  },
  {
    type: 'klaviyo',
    name: 'Klaviyo',
    category: 'marketing',
    description: 'Marketing automation for email and SMS',
    icon: Mail,
    fields: [{ key: 'api_key', label: 'Private API Key', placeholder: 'pk_xxxxx' }]
  },
  
  // CRM
  {
    type: 'hubspot',
    name: 'HubSpot',
    category: 'crm',
    description: 'CRM, marketing, and sales platform',
    icon: Users,
    fields: [{ key: 'api_key', label: 'API Key', placeholder: 'Enter your HubSpot API key' }]
  },
  {
    type: 'salesforce',
    name: 'Salesforce',
    category: 'crm',
    description: 'Customer relationship management',
    icon: Users,
    fields: [
      { key: 'api_key', label: 'API Key', placeholder: 'Enter API key' },
      { key: 'instance_url', label: 'Instance URL', placeholder: 'https://your-instance.salesforce.com' }
    ]
  },
  {
    type: 'zoho_crm',
    name: 'Zoho CRM',
    category: 'crm',
    description: 'Customer relationship management platform',
    icon: Users,
    fields: [{ key: 'api_key', label: 'API Key', placeholder: 'Enter your Zoho CRM API key' }]
  },
  
  // Social Media
  {
    type: 'hootsuite',
    name: 'Hootsuite',
    category: 'social_media',
    description: 'Social media management and scheduling',
    icon: Share2,
    fields: [{ key: 'api_key', label: 'API Key', placeholder: 'Enter your Hootsuite API key' }]
  },
  {
    type: 'buffer',
    name: 'Buffer',
    category: 'social_media',
    description: 'Schedule posts across social networks',
    icon: Share2,
    fields: [{ key: 'api_key', label: 'Access Token', placeholder: 'Enter your Buffer access token' }]
  },
  
  // Feedback
  {
    type: 'surveymonkey',
    name: 'SurveyMonkey',
    category: 'feedback',
    description: 'Create and analyze surveys',
    icon: MessageSquare,
    fields: [{ key: 'api_key', label: 'API Key', placeholder: 'Enter your API key' }]
  },
  {
    type: 'typeform',
    name: 'Typeform',
    category: 'feedback',
    description: 'Build beautiful forms and surveys',
    icon: MessageSquare,
    fields: [{ key: 'api_key', label: 'Personal Access Token', placeholder: 'tfp_xxxxx' }]
  },
  
  // Support
  {
    type: 'intercom',
    name: 'Intercom',
    category: 'support',
    description: 'Customer messaging and support',
    icon: MessageSquare,
    fields: [{ key: 'app_id', label: 'App ID', placeholder: 'Enter your Intercom App ID' }]
  },
  {
    type: 'zendesk',
    name: 'Zendesk',
    category: 'support',
    description: 'Customer service and support ticketing',
    icon: MessageSquare,
    fields: [
      { key: 'subdomain', label: 'Subdomain', placeholder: 'your-subdomain' },
      { key: 'api_key', label: 'API Token', placeholder: 'Enter API token' }
    ]
  },
  {
    type: 'tawk_to',
    name: 'Tawk.to',
    category: 'support',
    description: 'Free live chat software',
    icon: MessageSquare,
    fields: [{ key: 'site_id', label: 'Site ID', placeholder: 'Enter your Tawk.to site ID' }]
  }
];

export default function AppsManager() {
  const [activeTab, setActiveTab] = useState('analytics');
  const [configDialogOpen, setConfigDialogOpen] = useState(false);
  const [selectedApp, setSelectedApp] = useState(null);
  const [configForm, setConfigForm] = useState({});

  const queryClient = useQueryClient();

  const { data: integrationsRaw } = useQuery({
    queryKey: ['app-integrations'],
    queryFn: () => base44.entities.AppIntegration.list()
  });
  const integrations = toArray(integrationsRaw);

  const createIntegrationMutation = useMutation({
    mutationFn: (data) => base44.entities.AppIntegration.create(data),
    onSuccess: () => {
      queryClient.invalidateQueries(['app-integrations']);
      toast.success('Integration saved');
      setConfigDialogOpen(false);
      setSelectedApp(null);
      setConfigForm({});
    }
  });

  const updateIntegrationMutation = useMutation({
    mutationFn: ({ id, data }) => base44.entities.AppIntegration.update(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries(['app-integrations']);
      toast.success('Integration updated');
      setConfigDialogOpen(false);
      setSelectedApp(null);
      setConfigForm({});
    }
  });

  const toggleIntegrationMutation = useMutation({
    mutationFn: ({ id, enabled }) => base44.entities.AppIntegration.update(id, { is_enabled: enabled }),
    onSuccess: () => {
      queryClient.invalidateQueries(['app-integrations']);
      toast.success('Integration status updated');
    }
  });

  const openConfigDialog = (appDef) => {
    const existing = integrations.find(i => i.app_type === appDef.type);
    setSelectedApp(appDef);
    if (existing) {
      setConfigForm(existing.config || {});
    } else {
      setConfigForm({});
    }
    setConfigDialogOpen(true);
  };

  const handleSaveConfig = () => {
    const existing = integrations.find(i => i.app_type === selectedApp.type);
    
    const data = {
      app_type: selectedApp.type,
      app_name: selectedApp.name,
      category: selectedApp.category,
      config: configForm,
      is_enabled: true
    };

    if (existing) {
      updateIntegrationMutation.mutate({ id: existing.id, data });
    } else {
      createIntegrationMutation.mutate(data);
    }
  };

  const getIntegrationStatus = (appType) => {
    const integration = integrations.find(i => i.app_type === appType);
    return integration?.is_enabled ? 'connected' : integration ? 'configured' : 'not_configured';
  };

  const renderAppCard = (appDef) => {
    const status = getIntegrationStatus(appDef.type);
    const integration = integrations.find(i => i.app_type === appDef.type);
    const Icon = appDef.icon;

    return (
      <Card key={appDef.type} className="border-0 shadow-md hover:shadow-lg transition-shadow">
        <CardContent className="p-6">
          <div className="flex items-start justify-between mb-4">
            <div className="flex items-center gap-3">
              <div className="p-3 bg-orange-100 rounded-xl">
                <Icon className="w-6 h-6 text-orange-600" />
              </div>
              <div>
                <h3 className="font-semibold text-lg">{appDef.name}</h3>
                <p className="text-sm text-gray-500">{appDef.description}</p>
              </div>
            </div>
            {status === 'connected' ? (
              <Badge className="bg-green-100 text-green-700">
                <CheckCircle className="w-3 h-3 mr-1" />
                Connected
              </Badge>
            ) : status === 'configured' ? (
              <Badge variant="secondary">Configured</Badge>
            ) : (
              <Badge variant="outline">Not Connected</Badge>
            )}
          </div>
          
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              {integration && (
                <>
                  <Switch
                    checked={integration.is_enabled}
                    onCheckedChange={(checked) => 
                      toggleIntegrationMutation.mutate({ id: integration.id, enabled: checked })
                    }
                  />
                  <span className="text-sm text-gray-600">
                    {integration.is_enabled ? 'Active' : 'Inactive'}
                  </span>
                </>
              )}
            </div>
            <Button
              variant="outline"
              size="sm"
              onClick={() => openConfigDialog(appDef)}
            >
              <Settings className="w-4 h-4 mr-1" />
              {status === 'not_configured' ? 'Configure' : 'Manage'}
            </Button>
          </div>
        </CardContent>
      </Card>
    );
  };

  const categories = [
    { id: 'analytics', label: 'Analytics & Tracking', icon: BarChart3 },
    { id: 'marketing', label: 'Email Marketing', icon: Mail },
    { id: 'crm', label: 'CRM Systems', icon: Users },
    { id: 'social_media', label: 'Social Media', icon: Share2 },
    { id: 'feedback', label: 'Surveys & Feedback', icon: MessageSquare },
    { id: 'support', label: 'Customer Support', icon: MessageSquare }
  ];

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Apps & Integrations</h1>
          <p className="text-sm text-gray-500 mt-1">Connect marketing, CRM, and business tools to your camp platform</p>
        </div>
      </div>

      {/* Summary Stats */}
      <div className="grid grid-cols-4 gap-4">
        <Card className="border-0 shadow-md">
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-500">Total Apps</p>
                <p className="text-2xl font-bold">{appDefinitions.length}</p>
              </div>
              <Zap className="w-8 h-8 text-gray-200" />
            </div>
          </CardContent>
        </Card>
        <Card className="border-0 shadow-md">
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-500">Connected</p>
                <p className="text-2xl font-bold text-green-600">
                  {integrations.filter(i => i.is_enabled).length}
                </p>
              </div>
              <CheckCircle className="w-8 h-8 text-green-200" />
            </div>
          </CardContent>
        </Card>
        <Card className="border-0 shadow-md">
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-500">Configured</p>
                <p className="text-2xl font-bold text-blue-600">
                  {integrations.filter(i => !i.is_enabled).length}
                </p>
              </div>
              <Settings className="w-8 h-8 text-blue-200" />
            </div>
          </CardContent>
        </Card>
        <Card className="border-0 shadow-md">
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-500">Available</p>
                <p className="text-2xl font-bold text-gray-600">
                  {appDefinitions.length - integrations.length}
                </p>
              </div>
              <ExternalLink className="w-8 h-8 text-gray-200" />
            </div>
          </CardContent>
        </Card>
      </div>

      <Tabs value={activeTab} onValueChange={setActiveTab}>
        <TabsList>
          {categories.map(cat => {
            const CategoryIcon = cat.icon;
            return (
              <TabsTrigger key={cat.id} value={cat.id} className="flex items-center gap-2">
                <CategoryIcon className="w-4 h-4" />
                {cat.label}
              </TabsTrigger>
            );
          })}
        </TabsList>

        {categories.map(cat => (
          <TabsContent key={cat.id} value={cat.id}>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {appDefinitions
                .filter(app => app.category === cat.id)
                .map(app => renderAppCard(app))}
            </div>
          </TabsContent>
        ))}
      </Tabs>

      {/* Configuration Dialog */}
      <Dialog open={configDialogOpen} onOpenChange={(open) => {
        setConfigDialogOpen(open);
        if (!open) {
          setSelectedApp(null);
          setConfigForm({});
        }
      }}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Configure {selectedApp?.name}</DialogTitle>
          </DialogHeader>
          {selectedApp && (
            <div className="space-y-4 py-4">
              <p className="text-sm text-gray-600">{selectedApp.description}</p>
              
              {selectedApp.fields.map(field => (
                <div key={field.key} className="space-y-2">
                  <Label>{field.label}</Label>
                  <Input
                    placeholder={field.placeholder}
                    value={configForm[field.key] || ''}
                    onChange={(e) => setConfigForm({ ...configForm, [field.key]: e.target.value })}
                  />
                </div>
              ))}
            </div>
          )}
          <DialogFooter>
            <Button variant="outline" onClick={() => setConfigDialogOpen(false)}>
              Cancel
            </Button>
            <Button
              onClick={handleSaveConfig}
              className="bg-orange-500 hover:bg-orange-600"
              disabled={createIntegrationMutation.isPending || updateIntegrationMutation.isPending}
            >
              Save Configuration
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}