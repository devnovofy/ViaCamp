import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Settings, Globe, Clock, CreditCard, Plug } from 'lucide-react';

export default function SystemSettings() {
  return (
    <div className="space-y-6">
      {/* Organization Settings */}
      <Card className="border-0 shadow-lg">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Settings className="w-5 h-5" />
            Organization Preferences
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label className="flex items-center gap-2">
                <Clock className="w-4 h-4 text-gray-400" />
                Timezone
              </Label>
              <Select defaultValue="america/toronto">
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="america/toronto">America/Toronto (ET)</SelectItem>
                  <SelectItem value="america/vancouver">America/Vancouver (PT)</SelectItem>
                  <SelectItem value="america/chicago">America/Chicago (CT)</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label className="flex items-center gap-2">
                <DollarSign className="w-4 h-4 text-gray-400" />
                Currency
              </Label>
              <Select defaultValue="cad">
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="cad">CAD - Canadian Dollar</SelectItem>
                  <SelectItem value="usd">USD - US Dollar</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="space-y-2">
            <Label>Organization Name</Label>
            <Input defaultValue="Summer Camp 2025" />
          </div>

          <div className="space-y-2">
            <Label>Support Email</Label>
            <Input type="email" defaultValue="support@camp.com" />
          </div>

          <Button className="bg-emerald-600 hover:bg-emerald-700">
            Save Settings
          </Button>
        </CardContent>
      </Card>

      {/* Payment Gateway */}
      <Card className="border-0 shadow-lg">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <CreditCard className="w-5 h-5" />
            Payment Gateway
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2">
            <Label>Gateway Provider</Label>
            <Select defaultValue="stripe">
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="stripe">Stripe</SelectItem>
                <SelectItem value="square">Square</SelectItem>
                <SelectItem value="paypal">PayPal</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="p-4 bg-amber-50 rounded-lg border border-amber-200">
            <p className="text-sm text-amber-800">
              <strong>Note:</strong> Payment gateway credentials should be configured in your environment variables for security.
            </p>
          </div>
        </CardContent>
      </Card>

      {/* Integrations Marketplace */}
      <Card className="border-0 shadow-lg">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Plug className="w-5 h-5" />
            Apps & Integrations
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <IntegrationCard
              name="QuickBooks"
              description="Sync financial data automatically"
              icon="💰"
              connected={false}
            />
            <IntegrationCard
              name="Mailchimp"
              description="Email marketing campaigns"
              icon="📧"
              connected={false}
            />
            <IntegrationCard
              name="Google Calendar"
              description="Sync session schedules"
              icon="📅"
              connected={true}
            />
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

function IntegrationCard({ name, description, icon, connected }) {
  return (
    <Card className="hover:shadow-md transition-shadow">
      <CardContent className="p-4">
        <div className="flex items-start justify-between mb-3">
          <span className="text-3xl">{icon}</span>
          {connected ? (
            <span className="text-xs px-2 py-1 bg-emerald-100 text-emerald-700 rounded">Connected</span>
          ) : (
            <span className="text-xs px-2 py-1 bg-gray-100 text-gray-600 rounded">Not Connected</span>
          )}
        </div>
        <h4 className="font-semibold text-gray-900">{name}</h4>
        <p className="text-sm text-gray-500 mt-1">{description}</p>
        <Button
          variant={connected ? "outline" : "default"}
          size="sm"
          className="w-full mt-3"
        >
          {connected ? 'Configure' : 'Connect'}
        </Button>
      </CardContent>
    </Card>
  );
}

function DollarSign({ className }) {
  return (
    <svg className={className} fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
    </svg>
  );
}