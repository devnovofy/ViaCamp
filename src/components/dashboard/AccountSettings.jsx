import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Bell, Mail, MessageSquare, Calendar, Shield } from 'lucide-react';
import { toast } from 'sonner';

export default function AccountSettings() {
  const [preferences, setPreferences] = useState({
    emailNotifications: true,
    smsNotifications: false,
    communityUpdates: true,
    sessionReminders: true,
    paymentReminders: true,
    marketingEmails: false
  });

  const handleSave = () => {
    // Save preferences
    toast.success('Settings saved successfully');
  };

  return (
    <div className="space-y-6">
      {/* Notification Preferences */}
      <Card className="border-0 shadow-md">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Bell className="w-5 h-5" />
            Notification Preferences
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
            <div className="flex items-center gap-3">
              <Mail className="w-5 h-5 text-gray-400" />
              <div>
                <p className="font-medium">Email Notifications</p>
                <p className="text-sm text-gray-500">Receive important updates via email</p>
              </div>
            </div>
            <Switch
              checked={preferences.emailNotifications}
              onCheckedChange={(checked) => setPreferences({ ...preferences, emailNotifications: checked })}
            />
          </div>

          <div className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
            <div className="flex items-center gap-3">
              <MessageSquare className="w-5 h-5 text-gray-400" />
              <div>
                <p className="font-medium">SMS Notifications</p>
                <p className="text-sm text-gray-500">Get text messages for urgent updates</p>
              </div>
            </div>
            <Switch
              checked={preferences.smsNotifications}
              onCheckedChange={(checked) => setPreferences({ ...preferences, smsNotifications: checked })}
            />
          </div>

          <div className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
            <div className="flex items-center gap-3">
              <MessageSquare className="w-5 h-5 text-gray-400" />
              <div>
                <p className="font-medium">Community Updates</p>
                <p className="text-sm text-gray-500">New posts and announcements</p>
              </div>
            </div>
            <Switch
              checked={preferences.communityUpdates}
              onCheckedChange={(checked) => setPreferences({ ...preferences, communityUpdates: checked })}
            />
          </div>

          <div className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
            <div className="flex items-center gap-3">
              <Calendar className="w-5 h-5 text-gray-400" />
              <div>
                <p className="font-medium">Session Reminders</p>
                <p className="text-sm text-gray-500">Upcoming camp session notifications</p>
              </div>
            </div>
            <Switch
              checked={preferences.sessionReminders}
              onCheckedChange={(checked) => setPreferences({ ...preferences, sessionReminders: checked })}
            />
          </div>
        </CardContent>
      </Card>

      {/* Security */}
      <Card className="border-0 shadow-md">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Shield className="w-5 h-5" />
            Security
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div>
            <Label>Change Password</Label>
            <div className="flex gap-2 mt-2">
              <Input type="password" placeholder="New password" />
              <Button variant="outline">Update</Button>
            </div>
          </div>
          <div>
            <Label>Two-Factor Authentication</Label>
            <p className="text-sm text-gray-500 mb-2">Add an extra layer of security</p>
            <Button variant="outline" size="sm">Enable 2FA</Button>
          </div>
        </CardContent>
      </Card>

      {/* Save Button */}
      <div className="flex justify-end">
        <Button onClick={handleSave} className="bg-green-600 hover:bg-green-700">
          Save Preferences
        </Button>
      </div>
    </div>
  );
}