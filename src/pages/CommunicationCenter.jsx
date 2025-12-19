import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Checkbox } from '@/components/ui/checkbox';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { 
  Send, Users, Mail, Clock, CheckCircle, Filter, Plus, Calendar, MessageSquare 
} from 'lucide-react';
import { toast } from 'sonner';
import { format, parseISO } from 'date-fns';
import { toArray } from '@/lib/utils';

export default function CommunicationCenter() {
  const [activeTab, setActiveTab] = useState('compose');
  const [messageType, setMessageType] = useState('email');
  const [subject, setSubject] = useState('');
  const [body, setBody] = useState('');
  const [selectedTemplate, setSelectedTemplate] = useState('');
  const [scheduleDate, setScheduleDate] = useState('');
  const [audienceFilters, setAudienceFilters] = useState({
    targetType: 'parents',
    location: '',
    sessionId: '',
    balanceStatus: '',
    hasAllergies: false
  });

  const queryClient = useQueryClient();

  const { data: campersRaw = [] } = useQuery({
    queryKey: ['comm-campers'],
    queryFn: () => base44.entities.Camper.list()
  });

  const { data: registrationsRaw = [] } = useQuery({
    queryKey: ['comm-registrations'],
    queryFn: () => base44.entities.Registration.list()
  });

  const { data: ordersRaw = [] } = useQuery({
    queryKey: ['comm-orders'],
    queryFn: () => base44.entities.Order.list()
  });

  const { data: locationsRaw = [] } = useQuery({
    queryKey: ['comm-locations'],
    queryFn: () => base44.entities.CampLocation.list()
  });

  const { data: sessionsRaw = [] } = useQuery({
    queryKey: ['comm-sessions'],
    queryFn: () => base44.entities.CampSession.list()
  });

  const { data: emailTemplatesRaw = [] } = useQuery({
    queryKey: ['comm-templates'],
    queryFn: () => base44.entities.EmailTemplate.list()
  });

  const { data: staffRaw = [] } = useQuery({
    queryKey: ['comm-staff'],
    queryFn: () => base44.entities.Staff.list()
  });

  const campers = toArray(campersRaw);
  const registrations = toArray(registrationsRaw);
  const orders = toArray(ordersRaw);
  const locations = toArray(locationsRaw);
  const sessions = toArray(sessionsRaw);
  const emailTemplates = toArray(emailTemplatesRaw);
  const staff = toArray(staffRaw);

  // Calculate audience based on filters
  const getAudienceEmails = () => {
    let audience = [];

    if (audienceFilters.targetType === 'parents') {
      let filteredCampers = [...campers];

      if (audienceFilters.hasAllergies) {
        filteredCampers = filteredCampers.filter(c => c.allergies);
      }

      if (audienceFilters.sessionId) {
        const sessionRegs = registrations.filter(r => r.session_id === audienceFilters.sessionId);
        const camperIds = sessionRegs.flatMap(r => r.camper_ids || []);
        filteredCampers = filteredCampers.filter(c => camperIds.includes(c.id));
      }

      audience = [...new Set(filteredCampers.map(c => c.parent_email))];

      if (audienceFilters.balanceStatus === 'outstanding') {
        const emailsWithBalance = orders
          .filter(o => o.payment_status !== 'paid' && o.total > 0)
          .map(o => o.parent_email);
        audience = audience.filter(email => emailsWithBalance.includes(email));
      } else if (audienceFilters.balanceStatus === 'paid') {
        const paidEmails = orders
          .filter(o => o.payment_status === 'paid')
          .map(o => o.parent_email);
        audience = audience.filter(email => paidEmails.includes(email));
      }
    } else if (audienceFilters.targetType === 'staff') {
      audience = staff.filter(s => s.is_active).map(s => s.email);
      
      if (audienceFilters.location) {
        audience = staff
          .filter(s => s.location_ids?.includes(audienceFilters.location))
          .map(s => s.email);
      }
    }

    return audience;
  };

  const audienceEmails = getAudienceEmails();

  const sendEmailMutation = useMutation({
    mutationFn: async ({ emails, subject, body, scheduled }) => {
      if (scheduled) {
        // In real implementation, this would schedule the email
        toast.success(`Email scheduled for ${format(parseISO(scheduled), 'MMM d, yyyy h:mm a')}`);
      } else {
        await Promise.all(
          emails.map(email => 
            base44.integrations.Core.SendEmail({ to: email, subject, body })
          )
        );
      }
    },
    onSuccess: () => {
      toast.success('Messages sent successfully');
      setSubject('');
      setBody('');
      setScheduleDate('');
    }
  });

  const handleSend = () => {
    if (!subject || !body) {
      toast.error('Please fill in subject and message');
      return;
    }

    if (audienceEmails.length === 0) {
      toast.error('No recipients selected');
      return;
    }

    sendEmailMutation.mutate({
      emails: audienceEmails,
      subject,
      body,
      scheduled: scheduleDate || null
    });
  };

  const handleTemplateSelect = (templateId) => {
    setSelectedTemplate(templateId);
    const template = emailTemplates.find(t => t.id === templateId);
    if (template) {
      setSubject(template.subject);
      setBody(template.body);
    }
  };

  const insertPlaceholder = (placeholder) => {
    setBody(body + ` {{${placeholder}}}`);
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Communication Center</h1>
          <p className="text-sm text-gray-500 mt-1">Send targeted messages to parents and staff</p>
        </div>
      </div>

      <Tabs value={activeTab} onValueChange={setActiveTab}>
        <TabsList>
          <TabsTrigger value="compose">
            <MessageSquare className="w-4 h-4 mr-2" />
            Compose
          </TabsTrigger>
          <TabsTrigger value="scheduled">
            <Clock className="w-4 h-4 mr-2" />
            Scheduled
          </TabsTrigger>
          <TabsTrigger value="history">
            <CheckCircle className="w-4 h-4 mr-2" />
            Sent History
          </TabsTrigger>
        </TabsList>

        <TabsContent value="compose" className="space-y-6">
          <div className="grid grid-cols-3 gap-6">
            {/* Left: Message Composition */}
            <div className="col-span-2 space-y-4">
              <Card>
                <CardHeader>
                  <CardTitle className="text-lg">Compose Message</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="flex gap-4">
                    <div className="flex-1">
                      <Label>Message Type</Label>
                      <Select value={messageType} onValueChange={setMessageType}>
                        <SelectTrigger>
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="email">Email</SelectItem>
                          <SelectItem value="sms" disabled>SMS (Coming Soon)</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="flex-1">
                      <Label>Template (Optional)</Label>
                      <Select value={selectedTemplate} onValueChange={handleTemplateSelect}>
                        <SelectTrigger>
                          <SelectValue placeholder="Choose template..." />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value={null}>None - Start from scratch</SelectItem>
                          {emailTemplates.map(t => (
                            <SelectItem key={t.id} value={t.id}>
                              {t.name} ({t.category})
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                  </div>

                  <div>
                    <Label>Subject *</Label>
                    <Input
                      placeholder="Message subject..."
                      value={subject}
                      onChange={(e) => setSubject(e.target.value)}
                    />
                  </div>

                  <div>
                    <Label>Message *</Label>
                    <Textarea
                      placeholder="Write your message here..."
                      value={body}
                      onChange={(e) => setBody(e.target.value)}
                      className="h-48"
                    />
                  </div>

                  <div className="flex flex-wrap gap-2">
                    <p className="text-xs text-gray-500 w-full mb-1">Insert placeholders:</p>
                    {['parent_name', 'parent_email', 'camper_names', 'camp_name', 'total_amount'].map(ph => (
                      <Button
                        key={ph}
                        variant="outline"
                        size="sm"
                        onClick={() => insertPlaceholder(ph)}
                      >
                        {ph.replace('_', ' ')}
                      </Button>
                    ))}
                  </div>

                  <div>
                    <Label>Schedule Send (Optional)</Label>
                    <Input
                      type="datetime-local"
                      value={scheduleDate}
                      onChange={(e) => setScheduleDate(e.target.value)}
                    />
                  </div>

                  <Button
                    onClick={handleSend}
                    disabled={sendEmailMutation.isPending || audienceEmails.length === 0}
                    className="w-full bg-green-600 hover:bg-green-700"
                  >
                    <Send className="w-4 h-4 mr-2" />
                    {scheduleDate ? 'Schedule Send' : 'Send Now'} ({audienceEmails.length} recipients)
                  </Button>
                </CardContent>
              </Card>
            </div>

            {/* Right: Audience Selection */}
            <div className="space-y-4">
              <Card>
                <CardHeader>
                  <CardTitle className="text-lg flex items-center gap-2">
                    <Users className="w-5 h-5" />
                    Target Audience
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div>
                    <Label>Send To</Label>
                    <Select
                      value={audienceFilters.targetType}
                      onValueChange={(v) => setAudienceFilters({ ...audienceFilters, targetType: v })}
                    >
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="parents">Parents</SelectItem>
                        <SelectItem value="staff">Staff</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  {audienceFilters.targetType === 'parents' && (
                    <>
                      <div>
                        <Label>Session</Label>
                        <Select
                          value={audienceFilters.sessionId}
                          onValueChange={(v) => setAudienceFilters({ ...audienceFilters, sessionId: v })}
                        >
                          <SelectTrigger>
                            <SelectValue placeholder="All Sessions" />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value={null}>All Sessions</SelectItem>
                            {sessions.map(s => (
                              <SelectItem key={s.id} value={s.id}>{s.name}</SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>

                      <div>
                        <Label>Balance Status</Label>
                        <Select
                          value={audienceFilters.balanceStatus}
                          onValueChange={(v) => setAudienceFilters({ ...audienceFilters, balanceStatus: v })}
                        >
                          <SelectTrigger>
                            <SelectValue placeholder="Any Status" />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value={null}>Any Status</SelectItem>
                            <SelectItem value="outstanding">Has Outstanding Balance</SelectItem>
                            <SelectItem value="paid">Paid in Full</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>

                      <div className="flex items-center gap-2">
                        <Checkbox
                          id="allergies"
                          checked={audienceFilters.hasAllergies}
                          onCheckedChange={(checked) => 
                            setAudienceFilters({ ...audienceFilters, hasAllergies: checked })
                          }
                        />
                        <Label htmlFor="allergies" className="cursor-pointer">
                          Only campers with allergies
                        </Label>
                      </div>
                    </>
                  )}

                  {audienceFilters.targetType === 'staff' && (
                    <div>
                      <Label>Location</Label>
                      <Select
                        value={audienceFilters.location}
                        onValueChange={(v) => setAudienceFilters({ ...audienceFilters, location: v })}
                      >
                        <SelectTrigger>
                          <SelectValue placeholder="All Locations" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value={null}>All Locations</SelectItem>
                          {locations.map(l => (
                            <SelectItem key={l.id} value={l.id}>{l.name}</SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                  )}

                  <div className="pt-4 border-t">
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-sm font-medium">Recipients</span>
                      <Badge className="bg-green-100 text-green-700">
                        {audienceEmails.length}
                      </Badge>
                    </div>
                    <div className="max-h-48 overflow-y-auto space-y-1">
                      {audienceEmails.slice(0, 20).map((email, idx) => (
                        <div key={idx} className="text-xs text-gray-600 p-1 bg-gray-50 rounded">
                          {email}
                        </div>
                      ))}
                      {audienceEmails.length > 20 && (
                        <p className="text-xs text-gray-500 italic">
                          + {audienceEmails.length - 20} more
                        </p>
                      )}
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>
          </div>
        </TabsContent>

        <TabsContent value="scheduled">
          <Card>
            <CardHeader>
              <CardTitle>Scheduled Messages</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-center py-12 text-gray-500">
                <Clock className="w-12 h-12 mx-auto mb-3 text-gray-300" />
                <p>No scheduled messages</p>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="history">
          <Card>
            <CardHeader>
              <CardTitle>Sent Messages History</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-center py-12 text-gray-500">
                <Mail className="w-12 h-12 mx-auto mb-3 text-gray-300" />
                <p>No sent messages to display</p>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}