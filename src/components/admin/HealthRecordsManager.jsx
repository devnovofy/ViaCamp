import React, { useState } from 'react';
import { toArray, safeString } from '@/lib/utils';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { 
  Heart, Search, AlertTriangle, Pill, FileText, Phone, User, Mail, Download, FileDown, UserCheck
} from 'lucide-react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { toast } from 'sonner';

export default function HealthRecordsManager() {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedRecord, setSelectedRecord] = useState(null);
  const [detailsOpen, setDetailsOpen] = useState(false);
  const [emailDialogOpen, setEmailDialogOpen] = useState(false);
  const [selectedParent, setSelectedParent] = useState(null);
  const [emailForm, setEmailForm] = useState({ subject: '', body: '' });
  const [selectedTemplate, setSelectedTemplate] = useState('');
  const [selectedLocation, setSelectedLocation] = useState('');
  const [selectedProgram, setSelectedProgram] = useState('');
  const [selectedSession, setSelectedSession] = useState('');
  const [selectedActivity, setSelectedActivity] = useState('');

  const { data: campersRaw = [] } = useQuery({
    queryKey: ['all-campers'],
    queryFn: () => base44.entities.Camper.list()
  });

  const { data: healthRecordsRaw = [] } = useQuery({
    queryKey: ['health-records'],
    queryFn: () => base44.entities.HealthRecord.list()
  });

  const { data: emailTemplatesRaw = [] } = useQuery({
    queryKey: ['email-templates'],
    queryFn: () => base44.entities.EmailTemplate.list()
  });

  const { data: locationsRaw = [] } = useQuery({
    queryKey: ['locations'],
    queryFn: () => base44.entities.CampLocation.list()
  });

  const { data: programsRaw = [] } = useQuery({
    queryKey: ['programs'],
    queryFn: () => base44.entities.Program.list()
  });

  const { data: sessionsRaw = [] } = useQuery({
    queryKey: ['sessions'],
    queryFn: () => base44.entities.CampSession.list()
  });

  const { data: activitiesRaw = [] } = useQuery({
    queryKey: ['session-activities'],
    queryFn: () => base44.entities.SessionActivity.list()
  });

  const { data: registrationsRaw = [] } = useQuery({
    queryKey: ['registrations'],
    queryFn: () => base44.entities.Registration.list()
  });

  const { data: activitySelectionsRaw = [] } = useQuery({
    queryKey: ['activity-selections'],
    queryFn: () => base44.entities.ActivitySelection.list()
  });

  const campers = toArray(campersRaw);
  const healthRecords = toArray(healthRecordsRaw);
  const emailTemplates = toArray(emailTemplatesRaw);
  const locations = toArray(locationsRaw);
  const programs = toArray(programsRaw);
  const sessions = toArray(sessionsRaw);
  const activities = toArray(activitiesRaw);
  const registrations = toArray(registrationsRaw);
  const activitySelections = toArray(activitySelectionsRaw);

  const queryClient = useQueryClient();

  const enrichedRecords = healthRecords.map(record => {
    const camper = campers.find(c => c.id === record.camper_id);
    return { ...record, camper };
  }).filter(r => r.camper);

  const filteredRecords = enrichedRecords.filter(record => {
    // Search query filter
    if (searchQuery) {
      const query = safeString(searchQuery).toLowerCase();
      const matchesSearch = 
        record.camper?.first_name?.toLowerCase().includes(query) ||
        record.camper?.last_name?.toLowerCase().includes(query);
      if (!matchesSearch) return false;
    }

    // Get camper's registrations
    const camperRegs = registrations.filter(r => r.camper_ids?.includes(record.camper_id));
    if (camperRegs.length === 0) return !selectedLocation && !selectedProgram && !selectedSession && !selectedActivity;

    // Location filter
    if (selectedLocation) {
      const matchesLocation = camperRegs.some(reg => {
        const session = sessions.find(s => s.id === reg.session_id);
        if (!session) return false;
        const program = programs.find(p => p.id === session.program_id);
        return program?.location_id === selectedLocation;
      });
      if (!matchesLocation) return false;
    }

    // Program filter
    if (selectedProgram) {
      const matchesProgram = camperRegs.some(reg => {
        const session = sessions.find(s => s.id === reg.session_id);
        return session?.program_id === selectedProgram;
      });
      if (!matchesProgram) return false;
    }

    // Session filter (Week)
    if (selectedSession) {
      const matchesSession = camperRegs.some(reg => reg.session_id === selectedSession);
      if (!matchesSession) return false;
    }

    // Activity filter
    if (selectedActivity) {
      const matchesActivity = activitySelections.some(
        sel => sel.camper_id === record.camper_id && sel.activity_id === selectedActivity
      );
      if (!matchesActivity) return false;
    }

    return true;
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

  const filteredPrograms = programs.filter(p => !selectedLocation || p.location_id === selectedLocation);
  const filteredSessions = sessions.filter(s => !selectedProgram || s.program_id === selectedProgram);
  const filteredActivities = activities.filter(a => !selectedSession || a.session_id === selectedSession);

  const exportToCSV = (records) => {
    if (records.length === 0) {
      toast.error('No records to export');
      return;
    }

    const headers = [
      'Camper First Name',
      'Camper Last Name',
      'Parent Email',
      'Form Completed',
      'Medical Conditions',
      'Food Allergies',
      'Environmental Allergies',
      'Medication Allergies',
      'Medications',
      'Dietary Restrictions',
      'Special Needs',
      'Immunizations Current',
      'Consent to Treat',
      'Last Tetanus Date',
      'Additional Notes',
      'Emergency Contacts',
      'Authorized Pickups'
    ];

    const rows = records.map(record => [
      record.camper?.first_name || '',
      record.camper?.last_name || '',
      record.parent_email || '',
      record.form_completed ? 'Yes' : 'No',
      record.medical_conditions?.join('; ') || '',
      record.allergies?.food?.join('; ') || '',
      record.allergies?.environmental?.join('; ') || '',
      record.allergies?.medication?.join('; ') || '',
      record.medications?.map(m => `${m.name} (${m.dosage})`).join('; ') || '',
      record.dietary_restrictions?.join('; ') || '',
      record.special_needs || '',
      record.immunizations_current ? 'Yes' : 'No',
      record.consent_to_treat ? 'Yes' : 'No',
      record.last_tetanus_date ? new Date(record.last_tetanus_date).toLocaleDateString() : '',
      record.additional_notes || '',
      record.emergency_contacts?.map(c => `${c.name} (${c.phone})`).join('; ') || '',
      record.authorized_pickups?.map(c => `${c.name} - ${c.relation} (${c.phone})`).join('; ') || ''
    ]);

    const csvContent = [
      headers.join(','),
      ...rows.map(row => row.map(cell => `"${String(cell).replace(/"/g, '""')}"`).join(','))
    ].join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `health-records-${new Date().toISOString().split('T')[0]}.csv`;
    a.click();
    window.URL.revokeObjectURL(url);
    toast.success('CSV exported successfully');
  };

  const exportSingleRecord = (record) => {
    exportToCSV([record]);
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-gray-900">Health Records</h1>
        <Button 
          onClick={() => exportToCSV(filteredRecords)}
          className="bg-green-600 hover:bg-green-700"
          disabled={filteredRecords.length === 0}
        >
          <Download className="w-4 h-4 mr-2" />
          Export All to CSV
        </Button>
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

      {/* Filters */}
      <Card>
        <CardContent className="p-4">
          <div className="space-y-4">
            <div className="relative">
              <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
              <Input
                placeholder="Search by camper name..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-10"
              />
            </div>
            <div className="grid grid-cols-4 gap-3">
              <Select value={selectedLocation} onValueChange={setSelectedLocation}>
                <SelectTrigger>
                  <SelectValue placeholder="All Locations" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value={null}>All Locations</SelectItem>
                  {locations.map(loc => (
                    <SelectItem key={loc.id} value={loc.id}>{loc.name}</SelectItem>
                  ))}
                </SelectContent>
              </Select>

              <Select value={selectedProgram} onValueChange={setSelectedProgram}>
                <SelectTrigger>
                  <SelectValue placeholder="All Programs" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value={null}>All Programs</SelectItem>
                  {filteredPrograms.map(prog => (
                    <SelectItem key={prog.id} value={prog.id}>{prog.name}</SelectItem>
                  ))}
                </SelectContent>
              </Select>

              <Select value={selectedSession} onValueChange={setSelectedSession}>
                <SelectTrigger>
                  <SelectValue placeholder="All Weeks" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value={null}>All Weeks</SelectItem>
                  {filteredSessions.map(sess => (
                    <SelectItem key={sess.id} value={sess.id}>{sess.name}</SelectItem>
                  ))}
                </SelectContent>
              </Select>

              <Select value={selectedActivity} onValueChange={setSelectedActivity}>
                <SelectTrigger>
                  <SelectValue placeholder="All Activities" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value={null}>All Activities</SelectItem>
                  {filteredActivities.map(act => (
                    <SelectItem key={act.id} value={act.id}>{act.name}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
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
                  <Button 
                    variant="ghost" 
                    size="sm" 
                    onClick={(e) => { 
                      e.stopPropagation(); 
                      exportSingleRecord(record); 
                    }}
                    className="text-gray-600 hover:text-gray-900"
                  >
                    <FileDown className="w-4 h-4" />
                  </Button>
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
                            <p className="text-xs text-gray-500">{contact.relationship}{contact.is_primary ? ' (Primary)' : ''}</p>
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
              {(selectedRecord.dietary_restrictions?.length > 0 || selectedRecord.special_needs || selectedRecord.additional_notes || selectedRecord.last_tetanus_date || selectedRecord.immunizations_current !== undefined || selectedRecord.consent_to_treat !== undefined) && (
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
                    {selectedRecord.last_tetanus_date && (
                      <div>
                        <p className="font-medium text-sm">Last Tetanus Date:</p>
                        <p className="text-sm text-gray-600">{new Date(selectedRecord.last_tetanus_date).toLocaleDateString()}</p>
                      </div>
                    )}
                    {selectedRecord.immunizations_current !== undefined && (
                      <div>
                        <p className="font-medium text-sm">Immunizations Current:</p>
                        <p className="text-sm text-gray-600">{selectedRecord.immunizations_current ? 'Yes' : 'No'}</p>
                      </div>
                    )}
                    {selectedRecord.consent_to_treat !== undefined && (
                      <div>
                        <p className="font-medium text-sm">Consent to Treat:</p>
                        <p className="text-sm text-gray-600">{selectedRecord.consent_to_treat ? 'Yes' : 'No'}</p>
                      </div>
                    )}
                    {selectedRecord.additional_notes && (
                      <div>
                        <p className="font-medium text-sm">Additional Notes:</p>
                        <p className="text-sm text-gray-600">{selectedRecord.additional_notes}</p>
                      </div>
                    )}
                  </CardContent>
                </Card>
              )}

              {/* Authorized Pickups */}
              {selectedRecord.authorized_pickups?.length > 0 && (
                <Card>
                  <CardHeader>
                    <CardTitle className="text-base flex items-center gap-2">
                      <UserCheck className="w-5 h-5" />
                      Authorized Pickups
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-2">
                      {selectedRecord.authorized_pickups.map((pickup, idx) => (
                        <div key={idx} className="flex items-center justify-between p-3 border rounded-lg bg-gray-50">
                          <div>
                            <p className="font-medium text-sm">{pickup.name}</p>
                            <p className="text-xs text-gray-500">{pickup.relation}</p>
                          </div>
                          <p className="text-sm font-mono">{pickup.phone}</p>
                        </div>
                      ))}
                    </div>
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
              className="bg-green-600 hover:bg-green-700"
            >
              {sendEmailMutation.isPending ? 'Sending...' : 'Send Reminder'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}