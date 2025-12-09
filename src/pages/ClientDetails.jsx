import React, { useState, useEffect } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { 
  ArrowLeft, User, Calendar, DollarSign, ShoppingBag, 
  Heart, AlertTriangle, CheckCircle2, FileText, Mail, Phone,
  MapPin, CreditCard, Clock, UserPlus, Edit2, Save, X,
  MessageSquare, Tag, Download, Activity, Receipt, Percent
} from 'lucide-react';
import { format, parseISO } from 'date-fns';
import { Link } from 'react-router-dom';
import { createPageUrl } from '@/utils';
import { toast } from 'sonner';
import AdminRegistrationDialog from '@/components/admin/AdminRegistrationDialog';

export default function ClientDetails() {
  const [clientEmail, setClientEmail] = useState('');
  const [editingProfile, setEditingProfile] = useState(false);
  const [profileData, setProfileData] = useState({ full_name: '', phone: '', address: '' });
  const [noteText, setNoteText] = useState('');
  const [tagInput, setTagInput] = useState('');
  const [customTags, setCustomTags] = useState([]);
  const [emailDialogOpen, setEmailDialogOpen] = useState(false);
  const [emailForm, setEmailForm] = useState({ subject: '', body: '' });
  const [registrationDialogOpen, setRegistrationDialogOpen] = useState(false);
  const queryClient = useQueryClient();

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const email = params.get('email');
    if (email) setClientEmail(email);
  }, []);

  const { data: campers = [] } = useQuery({
    queryKey: ['client-campers', clientEmail],
    queryFn: () => base44.entities.Camper.filter({ parent_email: clientEmail }),
    enabled: !!clientEmail
  });

  const { data: registrations = [] } = useQuery({
    queryKey: ['client-registrations', clientEmail],
    queryFn: () => base44.entities.Registration.filter({ parent_email: clientEmail }),
    enabled: !!clientEmail
  });

  const { data: orders = [] } = useQuery({
    queryKey: ['client-orders', clientEmail],
    queryFn: () => base44.entities.Order.filter({ parent_email: clientEmail }),
    enabled: !!clientEmail
  });

  const { data: payments = [] } = useQuery({
    queryKey: ['client-payments', clientEmail],
    queryFn: () => base44.entities.Payment.filter({ parent_email: clientEmail }),
    enabled: !!clientEmail
  });

  const { data: healthRecords = [] } = useQuery({
    queryKey: ['client-health', clientEmail],
    queryFn: async () => {
      const camperIds = campers.map(c => c.id);
      const records = await Promise.all(
        camperIds.map(id => base44.entities.HealthRecord.filter({ camper_id: id }))
      );
      return records.flat();
    },
    enabled: campers.length > 0
  });

  const { data: sessions = [] } = useQuery({
    queryKey: ['sessions'],
    queryFn: () => base44.entities.CampSession.list()
  });

  const { data: programs = [] } = useQuery({
    queryKey: ['programs'],
    queryFn: () => base44.entities.Program.list()
  });

  const { data: locations = [] } = useQuery({
    queryKey: ['locations'],
    queryFn: () => base44.entities.CampLocation.list()
  });

  const { data: activityLogs = [] } = useQuery({
    queryKey: ['client-activity-logs', clientEmail],
    queryFn: () => base44.entities.ActivityLog.filter({ user_email: clientEmail }).then(logs => logs.sort((a, b) => new Date(b.created_date) - new Date(a.created_date))),
    enabled: !!clientEmail
  });

  const { data: discounts = [] } = useQuery({
    queryKey: ['discounts'],
    queryFn: () => base44.entities.Discount.list()
  });

  const { data: users = [] } = useQuery({
    queryKey: ['users'],
    queryFn: () => base44.entities.User.list()
  });

  const currentUser = users.find(u => u.email === clientEmail);

  useEffect(() => {
    if (currentUser) {
      setProfileData({
        full_name: currentUser.full_name || '',
        phone: currentUser.phone || '',
        address: currentUser.address || ''
      });
      setCustomTags(currentUser.tags || []);
    }
  }, [currentUser]);

  const updateProfileMutation = useMutation({
    mutationFn: (data) => base44.auth.updateMe(data),
    onSuccess: () => {
      queryClient.invalidateQueries(['users']);
      toast.success('Profile updated');
      setEditingProfile(false);
    }
  });

  const addNoteMutation = useMutation({
    mutationFn: (note) => base44.entities.ActivityLog.create({
      user_email: clientEmail,
      action_type: 'other',
      action_description: `Note: ${note}`,
      entity_type: 'Client',
      entity_id: clientEmail
    }),
    onSuccess: () => {
      queryClient.invalidateQueries(['client-activity-logs']);
      toast.success('Note added');
      setNoteText('');
    }
  });

  const sendEmailMutation = useMutation({
    mutationFn: async ({ email, subject, body }) => {
      await base44.integrations.Core.SendEmail({ to: email, subject, body });
      await base44.entities.ActivityLog.create({
        user_email: clientEmail,
        action_type: 'other',
        action_description: `Email sent: ${subject}`,
        entity_type: 'Client',
        entity_id: clientEmail
      });
    },
    onSuccess: () => {
      toast.success('Email sent');
      setEmailDialogOpen(false);
      setEmailForm({ subject: '', body: '' });
      queryClient.invalidateQueries(['client-activity-logs']);
    }
  });

  const totalSpent = orders.reduce((sum, o) => sum + (o.total || 0), 0);
  const totalPaid = payments.reduce((sum, p) => sum + (p.amount || 0), 0);
  const balance = orders.reduce((sum, o) => {
    if (o.payment_status !== 'paid') {
      return sum + (o.total || 0);
    }
    return sum;
  }, 0);

  const totalDiscounts = orders.reduce((sum, o) => sum + (o.discount_amount || 0), 0);

  const handleSaveProfile = () => {
    updateProfileMutation.mutate(profileData);
  };

  const handleAddTag = () => {
    if (tagInput.trim() && !customTags.includes(tagInput.trim())) {
      const newTags = [...customTags, tagInput.trim()];
      setCustomTags(newTags);
      updateProfileMutation.mutate({ tags: newTags });
      setTagInput('');
    }
  };

  const handleRemoveTag = (tag) => {
    const newTags = customTags.filter(t => t !== tag);
    setCustomTags(newTags);
    updateProfileMutation.mutate({ tags: newTags });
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
            <div>
              <h1 className="text-3xl font-bold text-gray-900">{currentUser?.full_name || clientEmail}</h1>
              <p className="text-gray-500 mt-1 flex items-center gap-2">
                <Mail className="w-4 h-4" />
                {clientEmail}
              </p>
              <p className="text-gray-500 mt-1">
                Client since {campers[0]?.created_date ? format(parseISO(campers[0].created_date), 'MMM d, yyyy') : 'N/A'}
              </p>
              <div className="flex gap-2 mt-2">
                {customTags.map(tag => (
                  <Badge key={tag} className="bg-purple-100 text-purple-700">
                    <Tag className="w-3 h-3 mr-1" />
                    {tag}
                  </Badge>
                ))}
              </div>
            </div>
            <div className="flex gap-2">
              <Button variant="outline" onClick={() => setEmailDialogOpen(true)}>
                <Mail className="w-4 h-4 mr-2" />
                Send Email
              </Button>
              <Button variant="outline" onClick={() => window.open(`tel:${profileData.phone}`)}>
                <Phone className="w-4 h-4 mr-2" />
                Call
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
                  <p className="text-sm text-gray-500">Discounts</p>
                  <p className="text-2xl font-bold text-emerald-600">${totalDiscounts.toFixed(2)}</p>
                </div>
                <Percent className="w-8 h-8 text-gray-300" />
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
            <TabsTrigger value="profile">Profile</TabsTrigger>
            <TabsTrigger value="financial">Financial</TabsTrigger>
            <TabsTrigger value="documents">Documents</TabsTrigger>
            <TabsTrigger value="activity">Activity Log</TabsTrigger>
            <TabsTrigger value="notes">Notes & Tags</TabsTrigger>
          </TabsList>

          <TabsContent value="overview" className="space-y-6">
            <div className="grid grid-cols-2 gap-6">
              {/* Campers */}
              <Card>
            <CardHeader>
              <div className="flex items-center justify-between">
                <CardTitle className="flex items-center gap-2">
                  <User className="w-5 h-5" />
                  Campers ({campers.length})
                </CardTitle>
                <Button size="sm" onClick={() => setRegistrationDialogOpen(true)} className="bg-green-600 hover:bg-green-700">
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

            {/* Orders & Payments */}
            <div className="grid grid-cols-2 gap-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <ShoppingBag className="w-5 h-5" />
                Orders ({orders.length})
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              {orders.map(order => (
                <div key={order.id} className="p-3 bg-gray-50 rounded-lg">
                  <div className="flex items-start justify-between mb-2">
                    <div>
                      <p className="font-medium">Order #{order.id.slice(-6)}</p>
                      <p className="text-sm text-gray-600">{order.items?.length || 0} items</p>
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
              ))}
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

          <TabsContent value="profile">
            <Card>
              <CardHeader>
                <div className="flex items-center justify-between">
                  <CardTitle>Client Profile</CardTitle>
                  {!editingProfile ? (
                    <Button variant="outline" size="sm" onClick={() => setEditingProfile(true)}>
                      <Edit2 className="w-4 h-4 mr-2" />
                      Edit
                    </Button>
                  ) : (
                    <div className="flex gap-2">
                      <Button variant="ghost" size="sm" onClick={() => setEditingProfile(false)}>
                        <X className="w-4 h-4" />
                      </Button>
                      <Button size="sm" onClick={handleSaveProfile} className="bg-green-600 hover:bg-green-700">
                        <Save className="w-4 h-4 mr-2" />
                        Save
                      </Button>
                    </div>
                  )}
                </div>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label>Full Name</Label>
                    <Input
                      value={profileData.full_name}
                      onChange={(e) => setProfileData({ ...profileData, full_name: e.target.value })}
                      disabled={!editingProfile}
                    />
                  </div>
                  <div>
                    <Label>Email</Label>
                    <Input value={clientEmail} disabled />
                  </div>
                  <div>
                    <Label>Phone</Label>
                    <Input
                      value={profileData.phone}
                      onChange={(e) => setProfileData({ ...profileData, phone: e.target.value })}
                      disabled={!editingProfile}
                      placeholder="(555) 123-4567"
                    />
                  </div>
                  <div>
                    <Label>Role</Label>
                    <Input value={currentUser?.role || 'user'} disabled />
                  </div>
                  <div className="col-span-2">
                    <Label>Address</Label>
                    <Textarea
                      value={profileData.address}
                      onChange={(e) => setProfileData({ ...profileData, address: e.target.value })}
                      disabled={!editingProfile}
                      placeholder="123 Main St, City, State, ZIP"
                    />
                  </div>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="financial">
            <div className="grid grid-cols-2 gap-6">
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Receipt className="w-5 h-5" />
                    Transaction History
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-3">
                  {orders.map(order => {
                    const orderPayments = payments.filter(p => p.order_id === order.id);
                    const appliedDiscounts = order.discount_codes || [];
                    return (
                      <div key={order.id} className="p-4 bg-gray-50 rounded-lg">
                        <div className="flex items-start justify-between mb-2">
                          <div>
                            <p className="font-medium">Order #{order.id.slice(-6)}</p>
                            <p className="text-sm text-gray-600">
                              {order.created_date && format(parseISO(order.created_date), 'MMM d, yyyy h:mm a')}
                            </p>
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
                        <div className="space-y-1 text-sm">
                          <div className="flex justify-between">
                            <span className="text-gray-600">Subtotal:</span>
                            <span>${((order.total || 0) - (order.tax_amount || 0) + (order.discount_amount || 0)).toFixed(2)}</span>
                          </div>
                          {order.discount_amount > 0 && (
                            <div className="flex justify-between text-green-600">
                              <span>Discounts:</span>
                              <span>-${order.discount_amount.toFixed(2)}</span>
                            </div>
                          )}
                          {appliedDiscounts.length > 0 && (
                            <div className="text-xs text-gray-500">
                              Codes: {appliedDiscounts.join(', ')}
                            </div>
                          )}
                          <div className="flex justify-between">
                            <span className="text-gray-600">Tax:</span>
                            <span>${(order.tax_amount || 0).toFixed(2)}</span>
                          </div>
                          <div className="flex justify-between font-bold border-t pt-1">
                            <span>Total:</span>
                            <span>${(order.total || 0).toFixed(2)}</span>
                          </div>
                        </div>
                        {orderPayments.length > 0 && (
                          <div className="mt-3 pt-3 border-t">
                            <p className="text-xs font-medium text-gray-700 mb-2">Payments:</p>
                            {orderPayments.map(pay => (
                              <div key={pay.id} className="text-xs text-gray-600 flex justify-between">
                                <span>{pay.payment_method} - {pay.status}</span>
                                <span>${pay.amount.toFixed(2)}</span>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    );
                  })}
                  {orders.length === 0 && (
                    <p className="text-center text-gray-500 py-4">No transactions</p>
                  )}
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle>Financial Summary</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="p-4 bg-gradient-to-br from-green-50 to-emerald-50 rounded-lg border border-green-200">
                    <p className="text-sm text-gray-600 mb-1">Total Revenue</p>
                    <p className="text-3xl font-bold text-green-700">${totalSpent.toFixed(2)}</p>
                  </div>
                  <div className="p-4 bg-gradient-to-br from-blue-50 to-indigo-50 rounded-lg border border-blue-200">
                    <p className="text-sm text-gray-600 mb-1">Total Paid</p>
                    <p className="text-3xl font-bold text-blue-700">${totalPaid.toFixed(2)}</p>
                  </div>
                  {balance > 0 ? (
                    <div className="p-4 bg-gradient-to-br from-red-50 to-rose-50 rounded-lg border border-red-200">
                      <p className="text-sm text-gray-600 mb-1">Outstanding Balance</p>
                      <p className="text-3xl font-bold text-red-700">${balance.toFixed(2)}</p>
                    </div>
                  ) : (
                    <div className="p-4 bg-gradient-to-br from-green-50 to-emerald-50 rounded-lg border border-green-200">
                      <p className="text-sm text-gray-600 mb-1">Account Status</p>
                      <p className="text-2xl font-bold text-green-700 flex items-center gap-2">
                        <CheckCircle2 className="w-6 h-6" />
                        Paid in Full
                      </p>
                    </div>
                  )}
                  <div className="p-4 bg-gray-50 rounded-lg">
                    <p className="text-sm text-gray-600 mb-1">Total Discounts Received</p>
                    <p className="text-2xl font-bold text-emerald-600">${totalDiscounts.toFixed(2)}</p>
                  </div>
                </CardContent>
              </Card>
            </div>
          </TabsContent>

          <TabsContent value="documents">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <FileText className="w-5 h-5" />
                  Documents & Forms
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                {campers.map(camper => {
                  const health = healthRecords.find(h => h.camper_id === camper.id);
                  return (
                    <div key={camper.id} className="p-4 border rounded-lg">
                      <div className="flex items-center justify-between mb-3">
                        <div className="flex items-center gap-3">
                          <Avatar>
                            <AvatarImage src={camper.photo_url} />
                            <AvatarFallback>{camper.first_name?.[0]}{camper.last_name?.[0]}</AvatarFallback>
                          </Avatar>
                          <p className="font-medium">{camper.first_name} {camper.last_name}</p>
                        </div>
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
                      {health && camper.medical_form_complete && (
                        <div className="space-y-2 text-sm">
                          {health.allergies?.food?.length > 0 && (
                            <div className="flex items-start gap-2 text-red-700 bg-red-50 p-2 rounded">
                              <AlertTriangle className="w-4 h-4 mt-0.5 flex-shrink-0" />
                              <div>
                                <p className="font-medium">Food Allergies:</p>
                                <p>{health.allergies.food.join(', ')}</p>
                              </div>
                            </div>
                          )}
                          {health.medications?.length > 0 && (
                            <div className="flex items-start gap-2 text-blue-700 bg-blue-50 p-2 rounded">
                              <Heart className="w-4 h-4 mt-0.5 flex-shrink-0" />
                              <div>
                                <p className="font-medium">Medications:</p>
                                {health.medications.map((med, idx) => (
                                  <p key={idx}>{med.name} - {med.dosage}</p>
                                ))}
                              </div>
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  );
                })}
                {campers.length === 0 && (
                  <p className="text-center text-gray-500 py-8">No campers or documents</p>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="activity">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Activity className="w-5 h-5" />
                  Activity Log
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  {activityLogs.map(log => (
                    <div key={log.id} className="flex gap-3 p-3 bg-gray-50 rounded-lg">
                      <div className="w-2 h-2 rounded-full bg-blue-500 mt-2 flex-shrink-0" />
                      <div className="flex-1">
                        <div className="flex items-start justify-between">
                          <p className="text-sm font-medium text-gray-900">{log.action_description}</p>
                          <span className="text-xs text-gray-500">
                            {log.created_date && format(parseISO(log.created_date), 'MMM d, h:mm a')}
                          </span>
                        </div>
                        <p className="text-xs text-gray-500 mt-1">
                          {log.action_type} • {log.entity_type || 'System'}
                        </p>
                      </div>
                    </div>
                  ))}
                  {activityLogs.length === 0 && (
                    <p className="text-center text-gray-500 py-8">No activity logs</p>
                  )}
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="notes">
            <div className="grid grid-cols-2 gap-6">
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <MessageSquare className="w-5 h-5" />
                    Internal Notes
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="space-y-2">
                    <Textarea
                      placeholder="Add a note about this client..."
                      value={noteText}
                      onChange={(e) => setNoteText(e.target.value)}
                      className="h-24"
                    />
                    <Button 
                      onClick={() => addNoteMutation.mutate(noteText)}
                      disabled={!noteText.trim() || addNoteMutation.isPending}
                      className="w-full bg-green-600 hover:bg-green-700"
                    >
                      Add Note
                    </Button>
                  </div>
                  <div className="space-y-2 max-h-96 overflow-y-auto">
                    {activityLogs.filter(log => log.action_description.startsWith('Note:')).map(log => (
                      <div key={log.id} className="p-3 bg-blue-50 rounded-lg border border-blue-200">
                        <p className="text-sm text-gray-900">{log.action_description.replace('Note: ', '')}</p>
                        <p className="text-xs text-gray-500 mt-1">
                          {log.created_date && format(parseISO(log.created_date), 'MMM d, yyyy h:mm a')}
                        </p>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Tag className="w-5 h-5" />
                    Custom Tags
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="flex gap-2">
                    <Input
                      placeholder="Add a tag..."
                      value={tagInput}
                      onChange={(e) => setTagInput(e.target.value)}
                      onKeyPress={(e) => e.key === 'Enter' && handleAddTag()}
                    />
                    <Button onClick={handleAddTag} className="bg-green-600 hover:bg-green-700">
                      Add
                    </Button>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {customTags.map(tag => (
                      <Badge key={tag} className="bg-purple-100 text-purple-700 pr-1">
                        {tag}
                        <button
                          onClick={() => handleRemoveTag(tag)}
                          className="ml-2 hover:bg-purple-200 rounded-full p-0.5"
                        >
                          <X className="w-3 h-3" />
                        </button>
                      </Badge>
                    ))}
                  </div>
                </CardContent>
              </Card>
            </div>
          </TabsContent>
        </Tabs>
      </div>

      {/* Email Dialog */}
      <Dialog open={emailDialogOpen} onOpenChange={setEmailDialogOpen}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>Send Email to {currentUser?.full_name || clientEmail}</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div>
              <Label>To:</Label>
              <p className="text-sm text-gray-600 mt-1">{clientEmail}</p>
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
              onClick={() => sendEmailMutation.mutate({ email: clientEmail, subject: emailForm.subject, body: emailForm.body })}
              disabled={!emailForm.subject || !emailForm.body || sendEmailMutation.isPending}
              className="bg-blue-600 hover:bg-blue-700"
            >
              {sendEmailMutation.isPending ? 'Sending...' : 'Send Email'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Registration Dialog */}
      <AdminRegistrationDialog
        client={{ email: clientEmail, campers }}
        open={registrationDialogOpen}
        onClose={() => {
          setRegistrationDialogOpen(false);
          queryClient.invalidateQueries(['client-campers']);
        }}
      />
    </div>
  );
}