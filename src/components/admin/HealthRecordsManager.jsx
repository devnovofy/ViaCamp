import React, { useState } from 'react';
import { base44 } from '@/api/base44Client';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { 
  Heart, Search, AlertTriangle, Pill, FileText, Phone, User, Mail
} from 'lucide-react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';

export default function HealthRecordsManager() {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedRecord, setSelectedRecord] = useState(null);
  const [detailsOpen, setDetailsOpen] = useState(false);
  const [emailDialogOpen, setEmailDialogOpen] = useState(false);
  const [selectedParent, setSelectedParent] = useState(null);
  const [emailForm, setEmailForm] = useState({ subject: '', body: '' });
  const [selectedTemplate, setSelectedTemplate] = useState('');

  const { data: campers = [] } = useQuery({
    queryKey: ['all-campers'],
    queryFn: () => base44.entities.Camper.list()
  });

  const { data: healthRecords = [] } = useQuery({
    queryKey: ['health-records'],
    queryFn: () => base44.entities.HealthRecord.list()
  });

  const { data: emailTemplates = [] } = useQuery({
    queryKey: ['email-templates'],
    queryFn: () => base44.entities.EmailTemplate.list()
  });

  const queryClient = useQueryClient();

  const enrichedRecords = healthRecords.map(record => {
    const camper = campers.find(c => c.id === record.camper_id);
    return { ...record, camper };
  }).filter(r => r.camper);

  const filteredRecords = enrichedRecords.filter(record => {
    if (!searchQuery) return true;
    const query = searchQuery.toLowerCase();
    return (
      record.camper?.first_name?.toLowerCase().includes(query) ||
      record.camper?.last_name?.toLowerCase().includes(query)
    );
  });

  const viewDetails = (record) => {
    setSelectedRecord(record);
    setDetailsOpen(true);
  };

  const sendEmailMutation = useMutation({
    mutationFn: async ({ email, subject, body }) => {
      await base44.integrations.Core.SendEmail({
        to: email,
        subject,
        body
      });
    },
    onSuccess: () => {
      toast.success('Email sent successfully');
      setEmailDialogOpen(false);
      setEmailForm({ subject: '', body: '' });
      setSelectedParent(null);
      setSelectedTemplate('');
    },
    onError: (error) => {
      toast.error('Failed to send email');
      console.error(error);
    }
  });

  const handleTemplateSelect = (templateId) => {
    setSelectedTemplate(templateId);
    if (templateId) {
      const template = emailTemplates.find(t => t.id === templateId);
      if (template && selectedParent) {
        let subject = template.subject;
        let body = template.body;
        
        subject = subject.replace(/\{\{parent_email\}\}/g, selectedParent.email);
        subject = subject.replace(/\{\{camper_name\}\}/g, selectedParent.camperName);
        
        body = body.replace(/\{\{parent_email\}\}/g, selectedParent.email);
        body = body.replace(/\{\{camper_name\}\}/g, selectedParent.camperName);
        body = body.replace(/\{\{camp_name\}\}/g, 'Camp');
        
        setEmailForm({ subject, body });
      }
    }
  };

  const handleSendEmail = () => {
    if (selectedParent) {
      sendEmailMutation.mutate({
        email: selectedParent.email,
        subject: emailForm.subject,
        body: emailForm.body
      });
    }
  };

  const openEmailDialog = (parentEmail, camperName) => {
    setSelectedParent({ email: parentEmail, camperName });
    
    const medicalTemplates = emailTemplates.filter(t => t.category === 'medical');
    if (medicalTemplates.length > 0) {
      handleTemplateSelect(medicalTemplates[0].id);
      setSelectedTemplate(medicalTemplates[0].id);
    } else {
      setEmailForm({ 
        subject: 'Medical Form Required',
        body: `Dear Parent,\n\nWe still need the medical form for ${camperName}. Please complete it at your earliest convenience.\n\nThank you!`
      });
      setSelectedTemplate('');
    }
    
    setEmailDialogOpen(true);
  };

  const incompleteRecords = enrichedRecords.filter(r => !r.form_completed);
  const recordsWithAllergies = enrichedRecords.filter(r => 
    r.allergies?.food?.length > 0 || 
    r.allergies?.environmental?.length > 0 || 
    r.allergies?.medication?.length > 0
  );

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-gray-900">Health Records</h1>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-4 gap-4">
        <Card>
          <CardContent className="p-4">
            <p className="text-sm text-gray-500">Total Records</p>
            <p className="text-2xl font-bold">{enrichedRecords.length}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <p className="text-sm text-gray-500">Incomplete</p>
            <p className="text-2xl font-bold text-amber-600">{incompleteRecords.length}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <p className="text-sm text-gray-500">With Allergies</p>
            <p className="text-2xl font-bold text-red-600">{recordsWithAllergies.length}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <p className="text-sm text-gray-500">On Medication</p>
            <p className="text-2xl font-bold text-blue-600">
              {enrichedRecords.filter(r => r.medications?.length > 0).length}
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Search */}
      <Card>
        <CardContent className="p-4">
          <div className="relative">
            <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
            <Input
              placeholder="Search by camper name..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-10"
            />
          </div>
        </CardContent>
      </Card>

      {/* Records List */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Heart className="w-5 h-5 text-red-500" />
            Health Records ({filteredRecords.length})
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-3">
            {filteredRecords.map(record => (
              <div
                key={record.id}
                className="flex items-center justify-between p-4 border rounded-lg hover:bg-gray-50 cursor-pointer"
                onClick={() => viewDetails(record)}
              >
                <div className="flex items-center gap-4">
                  <div className="w-12 h-12 rounded-full bg-gradient-to-br from-red-100 to-pink-100 flex items-center justify-center">
                    <Heart className="w-6 h-6 text-red-600" />
                  </div>
                  <div>
                    <p className="font-medium">
                      {record.camper.first_name} {record.camper.last_name}
                    </p>
                    <div className="flex gap-2 mt-1">
                      {!record.form_completed && (
                        <Badge variant="outline" className="bg-amber-50 text-amber-700 border-amber-200">
                          Incomplete
                        </Badge>
                      )}
                      {(record.allergies?.food?.length > 0 || 
                        record.allergies?.environmental?.length > 0 || 
                        record.allergies?.medication?.length > 0) && (
                        <Badge variant="outline" className="bg-red-50 text-red-700 border-red-200">
                          <AlertTriangle className="w-3 h-3 mr-1" />
                          Allergies
                        </Badge>
                      )}
                      {record.medications?.length > 0 && (
                        <Badge variant="outline" className="bg-blue-50 text-blue-700 border-blue-200">
                          <Pill className="w-3 h-3 mr-1" />
                          {record.medications.length} Med{record.medications.length !== 1 ? 's' : ''}
                        </Badge>
                      )}
                      {record.medical_conditions?.length > 0 && (
                        <Badge variant="outline" className="bg-purple-50 text-purple-700 border-purple-200">
                          Conditions
                        </Badge>
                      )}
                    </div>
                  </div>
                </div>
                <div className="flex gap-2">
                  <Button variant="outline" size="sm" onClick={(e) => { e.stopPropagation(); viewDetails(record); }}>
                    View Details
                  </Button>
                  {!record.form_completed && (
                    <Button 
                      variant="ghost" 
                      size="sm"
                      onClick={(e) => {
                        e.stopPropagation();
                        openEmailDialog(record.parent_email, `${record.camper.first_name} ${record.camper.last_name}`);
                      }}
                      className="text-blue-600 hover:text-blue-700"
                    >
                      <Mail className="w-4 h-4 mr-1" />
                      Remind
                    </Button>
                  )}
                </div>
              </div>
            ))}
            {filteredRecords.length === 0 && (
              <div className="text-center py-12 text-gray-500">
                <Heart className="w-12 h-12 mx-auto mb-3 text-gray-300" />
                <p>No health records found</p>
              </div>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Details Dialog */}
      <Dialog open={detailsOpen} onOpenChange={setDetailsOpen}>
        <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>
              Health Record - {selectedRecord?.camper?.first_name} {selectedRecord?.camper?.last_name}
            </DialogTitle>
          </DialogHeader>

          {selectedRecord && (
            <div className="space-y-6">
              {/* Allergies */}
              {(selectedRecord.allergies?.food?.length > 0 || 
                selectedRecord.allergies?.environmental?.length > 0 || 
                selectedRecord.allergies?.medication?.length > 0) && (
                <Card className="border-red-200 bg-red-50">
                  <CardHeader>
                    <CardTitle className="text-red-900 flex items-center gap-2 text-base">
                      <AlertTriangle className="w-5 h-5" />
                      Allergies
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-2">
                    {selectedRecord.allergies?.food?.length > 0 && (
                      <div>
                        <p className="font-medium text-sm text-red-900">Food:</p>
                        <p className="text-sm text-red-800">{selectedRecord.allergies.food.join(', ')}</p>
                      </div>
                    )}
                    {selectedRecord.allergies?.environmental?.length > 0 && (
                      <div>
                        <p className="font-medium text-sm text-red-900">Environmental:</p>
                        <p className="text-sm text-red-800">{selectedRecord.allergies.environmental.join(', ')}</p>
                      </div>
                    )}
                    {selectedRecord.allergies?.medication?.length > 0 && (
                      <div>
                        <p className="font-medium text-sm text-red-900">Medication:</p>
                        <p className="text-sm text-red-800">{selectedRecord.allergies.medication.join(', ')}</p>
                      </div>
                    )}
                  </CardContent>
                </Card>
              )}

              {/* Medical Conditions */}
              {selectedRecord.medical_conditions?.length > 0 && (
                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2 text-base">
                      <FileText className="w-5 h-5" />
                      Medical Conditions
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <ul className="list-disc list-inside space-y-1">
                      {selectedRecord.medical_conditions.map((condition, idx) => (
                        <li key={idx} className="text-sm">{condition}</li>
                      ))}
                    </ul>
                  </CardContent>
                </Card>
              )}

              {/* Medications */}
              {selectedRecord.medications?.length > 0 && (
                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2 text-base">
                      <Pill className="w-5 h-5" />
                      Medications
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-3">
                      {selectedRecord.medications.map((med, idx) => (
                        <div key={idx} className="p-3 bg-gray-50 rounded-lg">
                          <p className="font-medium">{med.name}</p>
                          <p className="text-sm text-gray-600">Dosage: {med.dosage}</p>
                          <p className="text-sm text-gray-600">Frequency: {med.frequency}</p>
                          {med.instructions && (
                            <p className="text-sm text-gray-600 mt-1">Instructions: {med.instructions}</p>
                          )}
                        </div>
                      ))}
                    </div>
                  </CardContent>
                </Card>
              )}

              {/* Emergency Contacts */}
              {selectedRecord.emergency_contacts?.length > 0 && (
                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2 text-base">
                      <Phone className="w-5 h-5" />
                      Emergency Contacts
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-2">
                      {selectedRecord.emergency_contacts.map((contact, idx) => (
                        <div key={idx} className="flex items-center justify-between p-2 border rounded">
                          <div>
                            <p className="font-medium text-sm">{contact.name}</p>
                            <p className="text-xs text-gray-500">{contact.relationship}</p>
                          </div>
                          <p className="text-sm font-mono">{contact.phone}</p>
                        </div>
                      ))}
                    </div>
                  </CardContent>
                </Card>
              )}

              {/* Doctor & Insurance */}
              <div className="grid grid-cols-2 gap-4">
                {selectedRecord.doctor_info && (
                  <Card>
                    <CardHeader>
                      <CardTitle className="text-base">Doctor</CardTitle>
                    </CardHeader>
                    <CardContent className="text-sm space-y-1">
                      <p className="font-medium">{selectedRecord.doctor_info.name}</p>
                      <p className="text-gray-600">{selectedRecord.doctor_info.clinic}</p>
                      <p className="text-gray-600">{selectedRecord.doctor_info.phone}</p>
                    </CardContent>
                  </Card>
                )}
                {selectedRecord.insurance_info && (
                  <Card>
                    <CardHeader>
                      <CardTitle className="text-base">Insurance</CardTitle>
                    </CardHeader>
                    <CardContent className="text-sm space-y-1">
                      <p className="font-medium">{selectedRecord.insurance_info.provider}</p>
                      <p className="text-gray-600">Policy: {selectedRecord.insurance_info.policy_number}</p>
                      <p className="text-gray-600">Group: {selectedRecord.insurance_info.group_number}</p>
                    </CardContent>
                  </Card>
                )}
              </div>

              {/* Additional Info */}
              {(selectedRecord.dietary_restrictions?.length > 0 || selectedRecord.special_needs) && (
                <Card>
                  <CardHeader>
                    <CardTitle className="text-base">Additional Information</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-3">
                    {selectedRecord.dietary_restrictions?.length > 0 && (
                      <div>
                        <p className="font-medium text-sm">Dietary Restrictions:</p>
                        <p className="text-sm text-gray-600">{selectedRecord.dietary_restrictions.join(', ')}</p>
                      </div>
                    )}
                    {selectedRecord.special_needs && (
                      <div>
                        <p className="font-medium text-sm">Special Needs:</p>
                        <p className="text-sm text-gray-600">{selectedRecord.special_needs}</p>
                      </div>
                    )}
                  </CardContent>
                </Card>
              )}
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* Email Dialog */}
      <Dialog open={emailDialogOpen} onOpenChange={setEmailDialogOpen}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>Send Medical Form Reminder</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div>
              <Label className="text-sm font-medium">To:</Label>
              <p className="text-sm text-gray-600 mt-1">{selectedParent?.email}</p>
              <p className="text-xs text-gray-500">Camper: {selectedParent?.camperName}</p>
            </div>
            <div className="space-y-2">
              <Label>Use Template (Optional)</Label>
              <Select value={selectedTemplate} onValueChange={handleTemplateSelect}>
                <SelectTrigger>
                  <SelectValue placeholder="Select a template..." />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value={null}>None - Start from scratch</SelectItem>
                  {emailTemplates
                    .filter(t => t.category === 'medical')
                    .map(template => (
                      <SelectItem key={template.id} value={template.id}>
                        {template.name}
                      </SelectItem>
                    ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>Subject *</Label>
              <Input
                placeholder="Email subject"
                value={emailForm.subject}
                onChange={(e) => setEmailForm({ ...emailForm, subject: e.target.value })}
              />
            </div>
            <div className="space-y-2">
              <Label>Message *</Label>
              <Textarea
                placeholder="Email message..."
                value={emailForm.body}
                onChange={(e) => setEmailForm({ ...emailForm, body: e.target.value })}
                className="h-48"
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setEmailDialogOpen(false)}>
              Cancel
            </Button>
            <Button
              onClick={handleSendEmail}
              disabled={!emailForm.subject || !emailForm.body || sendEmailMutation.isPending}
              className="bg-blue-600 hover:bg-blue-700"
            >
              {sendEmailMutation.isPending ? 'Sending...' : 'Send Reminder'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}