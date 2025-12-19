import React, { useState, useEffect } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { 
  ArrowLeft, User, Calendar, DollarSign, ShoppingBag, 
  Heart, AlertTriangle, CheckCircle2, FileText, Mail, Phone,
  MapPin, CreditCard, Clock, Edit2, Save, X, UserPlus, Download,
  MessageSquare, Tag, Activity, Plus, Trash2, ExternalLink
} from 'lucide-react';
import { format, parseISO } from 'date-fns';
import { Link } from 'react-router-dom';
import { createPageUrl } from '@/utils';
import { toArray } from '@/lib/utils';
import { toast } from 'sonner';
import AdminRegistrationDialog from '@/components/admin/AdminRegistrationDialog';

export default function ClientDetails() {
  const [clientEmail, setClientEmail] = useState('');
  const [editMode, setEditMode] = useState(false);
  const [editedProfile, setEditedProfile] = useState({});
  const [noteDialogOpen, setNoteDialogOpen] = useState(false);
  const [newNote, setNewNote] = useState('');
  const [emailDialogOpen, setEmailDialogOpen] = useState(false);
  const [emailForm, setEmailForm] = useState({ subject: '', body: '' });
  const [tagDialogOpen, setTagDialogOpen] = useState(false);
  const [newTag, setNewTag] = useState('');
  const [addCamperDialogOpen, setAddCamperDialogOpen] = useState(false);

  const queryClient = useQueryClient();

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const email = params.get('email');
    if (email) setClientEmail(email);
  }, []);

  const { data: campersRaw = [] } = useQuery({
    queryKey: ['client-campers', clientEmail],
    queryFn: () => base44.entities.Camper.filter({ parent_email: clientEmail }),
    enabled: !!clientEmail
  });

  const { data: registrationsRaw = [] } = useQuery({
    queryKey: ['client-registrations', clientEmail],
    queryFn: () => base44.entities.Registration.filter({ parent_email: clientEmail }),
    enabled: !!clientEmail
  });

  const { data: ordersRaw = [] } = useQuery({
    queryKey: ['client-orders', clientEmail],
    queryFn: () => base44.entities.Order.filter({ parent_email: clientEmail }),
    enabled: !!clientEmail
  });

  const { data: paymentsRaw = [] } = useQuery({
    queryKey: ['client-payments', clientEmail],
    queryFn: () => base44.entities.Payment.filter({ parent_email: clientEmail }),
    enabled: !!clientEmail
  });

  const { data: healthRecordsRaw = [] } = useQuery({
    queryKey: ['client-health', clientEmail],
    queryFn: async () => {
      const camperIds = toArray(campersRaw).map(c => c.id);
      const records = await Promise.all(
        camperIds.map(id => base44.entities.HealthRecord.filter({ camper_id: id }))
      );
      return records.flat();
    },
    enabled: toArray(campersRaw).length > 0
  });

  const { data: sessionsRaw = [] } = useQuery({
    queryKey: ['sessions'],
    queryFn: () => base44.entities.CampSession.list()
  });

  const { data: programsRaw = [] } = useQuery({
    queryKey: ['programs'],
    queryFn: () => base44.entities.Program.list()
  });

  const { data: locationsRaw = [] } = useQuery({
    queryKey: ['locations'],
    queryFn: () => base44.entities.CampLocation.list()
  });

  const { data: usersRaw = [] } = useQuery({
    queryKey: ['users'],
    queryFn: () => base44.entities.User.list()
  });

  const { data: activityLogsRaw = [] } = useQuery({
    queryKey: ['client-activity-logs', clientEmail],
    queryFn: () => base44.entities.ActivityLog.filter({ user_email: clientEmail }),
    enabled: !!clientEmail
  });

  const { data: discountsRaw = [] } = useQuery({
    queryKey: ['discounts'],
    queryFn: () => base44.entities.Discount.list()
  });

  const { data: merchandiseRaw = [] } = useQuery({
    queryKey: ['merchandise'],
    queryFn: () => base44.entities.Merchandise.list()
  });

  const { data: activitySelectionsRaw = [] } = useQuery({
    queryKey: ['client-activity-selections', clientEmail],
    queryFn: async () => {
      const camperIds = toArray(campersRaw).map(c => c.id);
      const selections = await Promise.all(
        camperIds.map(id => base44.entities.ActivitySelection.filter({ camper_id: id }))
      );
      return selections.flat();
    },
    enabled: toArray(campersRaw).length > 0
  });

  const campers = toArray(campersRaw);
  const registrations = toArray(registrationsRaw);
  const orders = toArray(ordersRaw);
  const payments = toArray(paymentsRaw);
  const healthRecords = toArray(healthRecordsRaw);
  const sessions = toArray(sessionsRaw);
  const programs = toArray(programsRaw);
  const locations = toArray(locationsRaw);
  const users = toArray(usersRaw);
  const activityLogs = toArray(activityLogsRaw);
  const discounts = toArray(discountsRaw);
  const merchandise = toArray(merchandiseRaw);
  const activitySelections = toArray(activitySelectionsRaw);

  const currentUser = users.find(u => u.email === clientEmail);

  const totalSpent = orders.reduce((sum, o) => sum + (o.total || 0), 0);
  const totalPaid = payments.reduce((sum, p) => sum + (p.amount || 0), 0);
  const balance = orders.reduce((sum, o) => {
    if (o.payment_status !== 'paid') {
      return sum + (o.total || 0);
    }
    return sum;
  }, 0);

  const totalDiscounts = orders.reduce((sum, o) => sum + (o.discount_amount || 0), 0);

  const updateUserMutation = useMutation({
    mutationFn: (data) => base44.entities.User.filter({ email: clientEmail }).then(users => {
      if (users.length > 0) {
        return base44.entities.User.update(users[0].id, data);
      }
    }),
    onSuccess: () => {
      queryClient.invalidateQueries(['users']);
      toast.success('Profile updated');
      setEditMode(false);
    }
  });

  const addNoteMutation = useMutation({
    mutationFn: (note) => base44.entities.ActivityLog.create({
      user_email: clientEmail,
      action_type: 'other',
      action_description: note,
      entity_type: 'Client',
      entity_id: clientEmail
    }),
    onSuccess: () => {
      queryClient.invalidateQueries(['client-activity-logs', clientEmail]);
      toast.success('Note added');
      setNoteDialogOpen(false);
      setNewNote('');
    }
  });

  const sendEmailMutation = useMutation({
    mutationFn: async ({ email, subject, body }) => {
      await base44.integrations.Core.SendEmail({ to: email, subject, body });
    },
    onSuccess: () => {
      toast.success('Email sent');
      setEmailDialogOpen(false);
      setEmailForm({ subject: '', body: '' });
    }
  });

  const handleSaveProfile = () => {
    updateUserMutation.mutate(editedProfile);
  };

  const handleAddNote = () => {
    if (newNote.trim()) {
      addNoteMutation.mutate(newNote);
    }
  };

  const handleSendEmail = () => {
    sendEmailMutation.mutate({
      email: clientEmail,
      subject: emailForm.subject,
      body: emailForm.body
    });
  };

  if (!clientEmail) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <p className="text-gray-500">Loading...</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-7xl mx-auto p-6">
        {/* Header */}
        <div className="mb-6">
          <Link to={createPageUrl('Admin')}>
            <Button variant="ghost" size="sm" className="mb-4">
              <ArrowLeft className="w-4 h-4 mr-2" />
              Back to Clients
            </Button>
          </Link>
          
          <div className="flex items-start justify-between">
            <div className="flex items-center gap-4">
              <Avatar className="w-16 h-16">
                <AvatarFallback className="bg-green-100 text-green-700 text-xl">
                  {currentUser?.full_name?.[0] || clientEmail[0].toUpperCase()}
                </AvatarFallback>
              </Avatar>
              <div>
                <h1 className="text-3xl font-bold text-gray-900">{currentUser?.full_name || clientEmail}</h1>
                <p className="text-gray-500 mt-1 flex items-center gap-2">
                  <Mail className="w-4 h-4" />
                  {clientEmail}
                </p>
                <p className="text-sm text-gray-400">
                  Client since {campers[0]?.created_date ? format(parseISO(campers[0].created_date), 'MMM d, yyyy') : 'N/A'}
                </p>
              </div>
            </div>
            <div className="flex gap-2">
              <Button variant="outline" onClick={() => setEmailDialogOpen(true)}>
                <Mail className="w-4 h-4 mr-2" />
                Send Email
              </Button>
              <Button variant="outline" onClick={() => window.location.href = `tel:${currentUser?.phone || ''}`}>
                <Phone className="w-4 h-4 mr-2" />
                Call
              </Button>
              <Button variant="outline" onClick={() => setNoteDialogOpen(true)}>
                <MessageSquare className="w-4 h-4 mr-2" />
                Add Note
              </Button>
            </div>
          </div>
        </div>

        {/* Stats Overview */}
        <div className="grid grid-cols-5 gap-4 mb-6">
          <Card>
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-gray-500">Total Spent</p>
                  <p className="text-2xl font-bold text-gray-900">${totalSpent.toFixed(2)}</p>
                </div>
                <DollarSign className="w-8 h-8 text-gray-300" />
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-gray-500">Discounts</p>
                  <p className="text-2xl font-bold text-green-600">${totalDiscounts.toFixed(2)}</p>
                </div>
                <Tag className="w-8 h-8 text-gray-300" />
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-gray-500">Balance</p>
                  <p className={`text-2xl font-bold ${balance > 0 ? 'text-red-600' : 'text-green-600'}`}>
                    ${balance.toFixed(2)}
                  </p>
                </div>
                <CreditCard className="w-8 h-8 text-gray-300" />
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-gray-500">Campers</p>
                  <p className="text-2xl font-bold text-gray-900">{campers.length}</p>
                </div>
                <User className="w-8 h-8 text-gray-300" />
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-gray-500">Registrations</p>
                  <p className="text-2xl font-bold text-gray-900">{registrations.length}</p>
                </div>
                <Calendar className="w-8 h-8 text-gray-300" />
              </div>
            </CardContent>
          </Card>
        </div>

        <Tabs defaultValue="overview" className="space-y-6">
          <TabsList>
            <TabsTrigger value="overview">Overview</TabsTrigger>
            <TabsTrigger value="financial">Financial</TabsTrigger>
            <TabsTrigger value="documents">Documents</TabsTrigger>
            <TabsTrigger value="activity">Activity History</TabsTrigger>
            <TabsTrigger value="communications">Communications</TabsTrigger>
          </TabsList>

          <TabsContent value="overview" className="space-y-6">
            {/* Client Profile */}
            <Card>
              <CardHeader>
                <div className="flex items-center justify-between">
                  <CardTitle className="flex items-center gap-2">
                    <User className="w-5 h-5" />
                    Client Profile
                  </CardTitle>
                  {!editMode ? (
                    <Button variant="outline" size="sm" onClick={() => {
                      setEditMode(true);
                      setEditedProfile({
                        full_name: currentUser?.full_name || '',
                        phone: currentUser?.phone || '',
                        address: currentUser?.address || ''
                      });
                    }}>
                      <Edit2 className="w-4 h-4 mr-2" />
                      Edit
                    </Button>
                  ) : (
                    <div className="flex gap-2">
                      <Button variant="outline" size="sm" onClick={() => setEditMode(false)}>
                        <X className="w-4 h-4 mr-2" />
                        Cancel
                      </Button>
                      <Button size="sm" onClick={handleSaveProfile} disabled={updateUserMutation.isPending}>
                        <Save className="w-4 h-4 mr-2" />
                        Save
                      </Button>
                    </div>
                  )}
                </div>
              </CardHeader>
              <CardContent>
                {!editMode ? (
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <Label className="text-sm text-gray-500">Full Name</Label>
                      <p className="font-medium">{currentUser?.full_name || 'N/A'}</p>
                    </div>
                    <div>
                      <Label className="text-sm text-gray-500">Email</Label>
                      <p className="font-medium">{clientEmail}</p>
                    </div>
                    <div>
                      <Label className="text-sm text-gray-500">Phone</Label>
                      <p className="font-medium">{currentUser?.phone || 'N/A'}</p>
                    </div>
                    <div>
                      <Label className="text-sm text-gray-500">Address</Label>
                      <p className="font-medium">{currentUser?.address || 'N/A'}</p>
                    </div>
                  </div>
                ) : (
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <Label>Full Name</Label>
                      <Input
                        value={editedProfile.full_name}
                        onChange={(e) => setEditedProfile({ ...editedProfile, full_name: e.target.value })}
                      />
                    </div>
                    <div>
                      <Label>Email (Read-only)</Label>
                      <Input value={clientEmail} disabled />
                    </div>
                    <div>
                      <Label>Phone</Label>
                      <Input
                        value={editedProfile.phone}
                        onChange={(e) => setEditedProfile({ ...editedProfile, phone: e.target.value })}
                      />
                    </div>
                    <div>
                      <Label>Address</Label>
                      <Input
                        value={editedProfile.address}
                        onChange={(e) => setEditedProfile({ ...editedProfile, address: e.target.value })}
                      />
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>

            <div className="grid grid-cols-2 gap-6">
          {/* Campers */}
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between">
                <CardTitle className="flex items-center gap-2">
                  <User className="w-5 h-5" />
                  Campers ({campers.length})
                </CardTitle>
                <Button size="sm" onClick={() => setAddCamperDialogOpen(true)} className="bg-green-600 hover:bg-green-700">
                  <UserPlus className="w-4 h-4 mr-2" />
                  Add Camper
                </Button>
              </div>
            </CardHeader>
            <CardContent className="space-y-3">
              {campers.map(camper => {
                const health = healthRecords.find(h => h.camper_id === camper.id);
                return (
                  <div key={camper.id} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                    <div className="flex items-center gap-3">
                      <Avatar>
                        <AvatarImage src={camper.photo_url} />
                        <AvatarFallback>
                          {camper.first_name?.[0]}{camper.last_name?.[0]}
                        </AvatarFallback>
                      </Avatar>
                      <div>
                        <p className="font-medium">{camper.first_name} {camper.last_name}</p>
                        <p className="text-sm text-gray-500">
                          Grade: {camper.grade || 'N/A'} • DOB: {camper.date_of_birth ? format(parseISO(camper.date_of_birth), 'MMM d, yyyy') : 'N/A'}
                        </p>
                        {camper.allergies && (
                          <p className="text-xs text-red-600 mt-1">⚠️ {camper.allergies}</p>
                        )}
                      </div>
                    </div>
                    <div className="flex gap-1">
                      {camper.medical_form_complete ? (
                        <Badge className="bg-green-100 text-green-700">
                          <CheckCircle2 className="w-3 h-3 mr-1" />
                          Medical Complete
                        </Badge>
                      ) : (
                        <Badge className="bg-amber-100 text-amber-700">
                          <AlertTriangle className="w-3 h-3 mr-1" />
                          Medical Pending
                        </Badge>
                      )}
                    </div>
                  </div>
                );
              })}
              {campers.length === 0 && (
                <p className="text-center text-gray-500 py-4">No campers registered</p>
              )}
            </CardContent>
          </Card>

          {/* Registrations */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Calendar className="w-5 h-5" />
                Registrations ({registrations.length})
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              {registrations.map(reg => {
                const camper = campers.find(c => c.id === reg.camper_id);
                const session = sessions.find(s => s.id === reg.session_id);
                const program = programs.find(p => p.id === session?.program_id);
                const location = locations.find(l => l.id === program?.location_id);
                
                return (
                  <div key={reg.id} className="p-3 bg-gray-50 rounded-lg">
                    <div className="flex items-start justify-between mb-2">
                      <div>
                        <p className="font-medium">{camper?.first_name} {camper?.last_name}</p>
                        <p className="text-sm text-gray-600">{session?.name}</p>
                        <p className="text-xs text-gray-500">{location?.name}</p>
                      </div>
                      <Badge
                        className={
                          reg.status === 'confirmed' ? 'bg-green-100 text-green-700' :
                          reg.status === 'pending' ? 'bg-amber-100 text-amber-700' :
                          'bg-gray-100 text-gray-700'
                        }
                      >
                        {reg.status}
                      </Badge>
                    </div>
                    {session && (
                      <p className="text-xs text-gray-500">
                        {format(parseISO(session.start_date), 'MMM d')} - {format(parseISO(session.end_date), 'MMM d, yyyy')}
                      </p>
                    )}
                    {reg.pickup_pin && (
                      <p className="text-xs text-gray-500 mt-1">PIN: <span className="font-mono font-bold">{reg.pickup_pin}</span></p>
                    )}
                  </div>
                );
              })}
              {registrations.length === 0 && (
                <p className="text-center text-gray-500 py-4">No registrations</p>
              )}
            </CardContent>
          </Card>
        </div>
          </TabsContent>

          <TabsContent value="financial" className="space-y-6">
            {/* Financial Summary */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <DollarSign className="w-5 h-5" />
                  Financial Summary
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-4 gap-6">
                  <div>
                    <p className="text-sm text-gray-500 mb-1">Total Spent</p>
                    <p className="text-2xl font-bold text-gray-900">${totalSpent.toFixed(2)}</p>
                  </div>
                  <div>
                    <p className="text-sm text-gray-500 mb-1">Total Paid</p>
                    <p className="text-2xl font-bold text-green-600">${totalPaid.toFixed(2)}</p>
                  </div>
                  <div>
                    <p className="text-sm text-gray-500 mb-1">Discounts Applied</p>
                    <p className="text-2xl font-bold text-green-600">${totalDiscounts.toFixed(2)}</p>
                  </div>
                  <div>
                    <p className="text-sm text-gray-500 mb-1">Outstanding Balance</p>
                    <p className={`text-2xl font-bold ${balance > 0 ? 'text-red-600' : 'text-green-600'}`}>
                      ${balance.toFixed(2)}
                    </p>
                  </div>
                </div>
              </CardContent>
            </Card>

        {/* Orders & Payments */}
        <div className="grid grid-cols-2 gap-6 mt-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <ShoppingBag className="w-5 h-5" />
                Orders ({orders.length})
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              {orders.map(order => {
                const orderDiscounts = order.discount_codes || [];
                return (
                <div key={order.id} className="p-3 bg-gray-50 rounded-lg">
                  <div className="flex items-start justify-between mb-2">
                    <div>
                      <p className="font-medium">Order #{order.id.slice(-6)}</p>
                      <p className="text-sm text-gray-600">{order.items?.length || 0} items</p>
                      {orderDiscounts.length > 0 && (
                        <p className="text-xs text-green-600 mt-1">
                          <Tag className="w-3 h-3 inline mr-1" />
                          {orderDiscounts.join(', ')} (-${order.discount_amount?.toFixed(2) || '0.00'})
                        </p>
                      )}
                    </div>
                    <Badge
                      className={
                        order.payment_status === 'paid' ? 'bg-green-100 text-green-700' :
                        order.payment_status === 'pending' ? 'bg-amber-100 text-amber-700' :
                        'bg-red-100 text-red-700'
                      }
                    >
                      {order.payment_status}
                    </Badge>
                  </div>
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-gray-500">
                      {order.created_date && format(parseISO(order.created_date), 'MMM d, yyyy')}
                    </span>
                    <span className="font-bold text-gray-900">${order.total?.toFixed(2) || '0.00'}</span>
                  </div>
                </div>
              );
              })}
              {orders.length === 0 && (
                <p className="text-center text-gray-500 py-4">No orders</p>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <CreditCard className="w-5 h-5" />
                Payments ({payments.length})
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              {payments.map(payment => (
                <div key={payment.id} className="p-3 bg-gray-50 rounded-lg">
                  <div className="flex items-start justify-between mb-2">
                    <div>
                      <p className="font-medium">Payment #{payment.id.slice(-6)}</p>
                      <p className="text-sm text-gray-600">{payment.payment_method || 'Card'}</p>
                    </div>
                    <Badge
                      className={
                        payment.status === 'completed' ? 'bg-green-100 text-green-700' :
                        payment.status === 'pending' ? 'bg-amber-100 text-amber-700' :
                        payment.status === 'pending_approval' ? 'bg-blue-100 text-blue-700' :
                        'bg-red-100 text-red-700'
                      }
                    >
                      {payment.status}
                    </Badge>
                  </div>
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-gray-500">
                      {payment.created_date && format(parseISO(payment.created_date), 'MMM d, yyyy')}
                    </span>
                    <span className="font-bold text-gray-900">${payment.amount?.toFixed(2) || '0.00'}</span>
                  </div>
                </div>
              ))}
              {payments.length === 0 && (
                <p className="text-center text-gray-500 py-4">No payments</p>
              )}
            </CardContent>
          </Card>
        </div>
          </TabsContent>

          <TabsContent value="documents" className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <FileText className="w-5 h-5" />
                  Health & Medical Forms
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {campers.map(camper => {
                    const health = healthRecords.find(h => h.camper_id === camper.id);
                    return (
                      <div key={camper.id} className="border rounded-lg p-4">
                        <div className="flex items-center justify-between mb-3">
                          <div className="flex items-center gap-3">
                            <Avatar>
                              <AvatarImage src={camper.photo_url} />
                              <AvatarFallback>{camper.first_name?.[0]}</AvatarFallback>
                            </Avatar>
                            <div>
                              <p className="font-medium">{camper.first_name} {camper.last_name}</p>
                              <p className="text-sm text-gray-500">Medical Form</p>
                            </div>
                          </div>
                          {health?.form_completed ? (
                            <Badge className="bg-green-100 text-green-700">
                              <CheckCircle2 className="w-3 h-3 mr-1" />
                              Complete
                            </Badge>
                          ) : (
                            <Badge className="bg-amber-100 text-amber-700">
                              <AlertTriangle className="w-3 h-3 mr-1" />
                              Incomplete
                            </Badge>
                          )}
                        </div>
                        {health && health.form_completed && (
                          <div className="space-y-2 text-sm">
                            {(health.allergies?.food?.length > 0 || health.allergies?.environmental?.length > 0 || health.allergies?.medication?.length > 0) && (
                              <div className="bg-red-50 border border-red-200 rounded p-2">
                                <p className="font-medium text-red-900">Allergies:</p>
                                {health.allergies?.food?.length > 0 && (
                                  <p className="text-red-700">Food: {health.allergies.food.join(', ')}</p>
                                )}
                                {health.allergies?.environmental?.length > 0 && (
                                  <p className="text-red-700">Environmental: {health.allergies.environmental.join(', ')}</p>
                                )}
                                {health.allergies?.medication?.length > 0 && (
                                  <p className="text-red-700">Medication: {health.allergies.medication.join(', ')}</p>
                                )}
                              </div>
                            )}
                            {health.medications?.length > 0 && (
                              <div className="bg-blue-50 border border-blue-200 rounded p-2">
                                <p className="font-medium text-blue-900">Medications:</p>
                                {health.medications.map((med, idx) => (
                                  <p key={idx} className="text-blue-700">{med.name} - {med.dosage}</p>
                                ))}
                              </div>
                            )}
                            <Button variant="outline" size="sm" className="mt-2">
                              <Download className="w-4 h-4 mr-2" />
                              Download Form
                            </Button>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="activity" className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Activity className="w-5 h-5" />
                  Activity History
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  {registrations.map(reg => {
                    const camper = campers.find(c => c.id === reg.camper_id);
                    const session = sessions.find(s => s.id === reg.session_id);
                    const program = programs.find(p => p.id === session?.program_id);
                    const location = locations.find(l => l.id === program?.location_id);
                    const camperActivities = activitySelections.filter(sel => sel.camper_id === reg.camper_id);
                    
                    return (
                      <div key={reg.id} className="border rounded-lg p-4 bg-gray-50">
                        <div className="flex items-start justify-between mb-2">
                          <div>
                            <p className="font-medium">{camper?.first_name} {camper?.last_name}</p>
                            <p className="text-sm text-gray-600">{program?.name} - {session?.name}</p>
                            <p className="text-xs text-gray-500">{location?.name}</p>
                          </div>
                          <Badge className={
                            reg.status === 'confirmed' ? 'bg-green-100 text-green-700' :
                            reg.status === 'pending' ? 'bg-amber-100 text-amber-700' :
                            'bg-gray-100 text-gray-700'
                          }>
                            {reg.status}
                          </Badge>
                        </div>
                        {session && (
                          <p className="text-xs text-gray-500 mb-2">
                            {format(parseISO(session.start_date), 'MMM d')} - {format(parseISO(session.end_date), 'MMM d, yyyy')}
                          </p>
                        )}
                        {camperActivities.length > 0 && (
                          <div className="mt-2">
                            <p className="text-xs font-medium text-gray-700 mb-1">Activities:</p>
                            <div className="flex flex-wrap gap-1">
                              {camperActivities.map(sel => (
                                <Badge key={sel.id} variant="outline" className="text-xs">
                                  {sel.activity_name}
                                </Badge>
                              ))}
                            </div>
                          </div>
                        )}
                      </div>
                    );
                  })}
                  {registrations.length === 0 && (
                    <p className="text-center text-gray-500 py-8">No activity history</p>
                  )}
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="communications" className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <MessageSquare className="w-5 h-5" />
                  Communication Log
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  {activityLogs.map(log => (
                    <div key={log.id} className="border-l-4 border-green-500 pl-4 py-2 bg-gray-50 rounded">
                      <div className="flex items-start justify-between">
                        <div>
                          <p className="font-medium text-sm">{log.action_description}</p>
                          <p className="text-xs text-gray-500 mt-1">
                            {log.created_date && format(parseISO(log.created_date), 'MMM d, yyyy h:mm a')}
                          </p>
                        </div>
                        <Badge className="bg-blue-100 text-blue-700">{log.action_type}</Badge>
                      </div>
                    </div>
                  ))}
                  {activityLogs.length === 0 && (
                    <p className="text-center text-gray-500 py-8">No communications yet</p>
                  )}
                </div>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>

      {/* Add Note Dialog */}
      <Dialog open={noteDialogOpen} onOpenChange={setNoteDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Add Note</DialogTitle>
          </DialogHeader>
          <div className="py-4">
            <Label>Note</Label>
            <Textarea
              placeholder="Enter your note..."
              value={newNote}
              onChange={(e) => setNewNote(e.target.value)}
              className="mt-2 h-32"
            />
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setNoteDialogOpen(false)}>Cancel</Button>
            <Button onClick={handleAddNote} disabled={!newNote.trim() || addNoteMutation.isPending}>
              Add Note
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Email Dialog */}
      <Dialog open={emailDialogOpen} onOpenChange={setEmailDialogOpen}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>Send Email to {clientEmail}</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div>
              <Label>Subject</Label>
              <Input
                placeholder="Email subject"
                value={emailForm.subject}
                onChange={(e) => setEmailForm({ ...emailForm, subject: e.target.value })}
                className="mt-2"
              />
            </div>
            <div>
              <Label>Message</Label>
              <Textarea
                placeholder="Email message..."
                value={emailForm.body}
                onChange={(e) => setEmailForm({ ...emailForm, body: e.target.value })}
                className="mt-2 h-48"
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setEmailDialogOpen(false)}>Cancel</Button>
            <Button 
              onClick={handleSendEmail} 
              disabled={!emailForm.subject || !emailForm.body || sendEmailMutation.isPending}
              className="bg-blue-600 hover:bg-blue-700"
            >
              {sendEmailMutation.isPending ? 'Sending...' : 'Send Email'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Add Camper Dialog */}
      <AdminRegistrationDialog
        client={{ email: clientEmail, campers }}
        open={addCamperDialogOpen}
        onClose={() => setAddCamperDialogOpen(false)}
      />
    </div>
  );
}