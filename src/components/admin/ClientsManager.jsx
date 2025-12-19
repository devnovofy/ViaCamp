import React, { useState } from 'react';
import { base44 } from '@/api/base44Client';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { 
  Table, TableBody, TableCell, TableHead, 
  TableHeader, TableRow 
} from '@/components/ui/table';
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter
} from '@/components/ui/dialog';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { 
  Search, User, AlertTriangle, DollarSign, 
  CheckCircle2, Clock, ChevronRight, UserPlus, FileEdit, Download, Filter, X, Trash2, Mail, Eye, ChevronDown
} from 'lucide-react';
import { Checkbox } from '@/components/ui/checkbox';
import { Textarea } from '@/components/ui/textarea';
import { format, parseISO } from 'date-fns';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Link } from 'react-router-dom';
import { createPageUrl } from '@/utils';
import { cn, toArray, safeString } from '@/lib/utils';
import CreateClientDialog from './CreateClientDialog';
import AdminRegistrationDialog from './AdminRegistrationDialog';

export default function ClientsManager() {
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedClient, setSelectedClient] = useState(null);
  const [createClientDialogOpen, setCreateClientDialogOpen] = useState(false);
  const [registrationDialogOpen, setRegistrationDialogOpen] = useState(false);
  const [registrationClient, setRegistrationClient] = useState(null);
  const [filterLocation, setFilterLocation] = useState('');
  const [filterActivity, setFilterActivity] = useState('');
  const [filterStatus, setFilterStatus] = useState('all');
  const [selectedClients, setSelectedClients] = useState(new Set());
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [clientToDelete, setClientToDelete] = useState(null);
  const [emailDialogOpen, setEmailDialogOpen] = useState(false);
  const [emailForm, setEmailForm] = useState({ subject: '', body: '' });
  const [selectedTemplate, setSelectedTemplate] = useState('');

  const queryClient = useQueryClient();

  const { data: campersRaw = [] } = useQuery({
    queryKey: ['admin-campers'],
    queryFn: () => base44.entities.Camper.list('-created_date')
  });

  const { data: ordersRaw = [] } = useQuery({
    queryKey: ['admin-orders'],
    queryFn: () => base44.entities.Order.list()
  });

  const { data: locationsRaw = [] } = useQuery({
    queryKey: ['locations'],
    queryFn: () => base44.entities.CampLocation.list()
  });

  const { data: registrationsRaw = [] } = useQuery({
    queryKey: ['registrations'],
    queryFn: () => base44.entities.Registration.list()
  });

  const { data: sessionsRaw = [] } = useQuery({
    queryKey: ['sessions'],
    queryFn: () => base44.entities.CampSession.list()
  });

  const { data: programsRaw = [] } = useQuery({
    queryKey: ['programs'],
    queryFn: () => base44.entities.Program.list()
  });

  const { data: activitiesRaw = [] } = useQuery({
    queryKey: ['activities'],
    queryFn: () => base44.entities.SessionActivity.list()
  });

  const { data: activitySelectionsRaw = [] } = useQuery({
    queryKey: ['activity-selections'],
    queryFn: () => base44.entities.ActivitySelection.list()
  });

  const { data: emailTemplatesRaw = [] } = useQuery({
    queryKey: ['email-templates'],
    queryFn: () => base44.entities.EmailTemplate.list()
  });

  const { data: usersRaw = [] } = useQuery({
    queryKey: ['users'],
    queryFn: () => base44.entities.User.list()
  });

  const campers = toArray(campersRaw);
  const orders = toArray(ordersRaw);
  const locations = toArray(locationsRaw);
  const registrations = toArray(registrationsRaw);
  const sessions = toArray(sessionsRaw);
  const programs = toArray(programsRaw);
  const activities = toArray(activitiesRaw);
  const activitySelections = toArray(activitySelectionsRaw);
  const emailTemplates = toArray(emailTemplatesRaw);
  const users = toArray(usersRaw);

  // Group campers by parent email
  const familyData = campers.reduce((acc, camper) => {
    const email = safeString(camper.parent_email);
    if (!email) return acc;
    if (!acc[email]) {
      const familyOrders = orders.filter(o => safeString(o.parent_email) === email);
      const familyRegistrations = registrations.filter(r => safeString(r.parent_email) === email);
      const user = users.find(u => safeString(u.email) === email);
      
      acc[email] = {
        email,
        fullName: user?.full_name || email,
        campers: [],
        orders: familyOrders,
        registrations: familyRegistrations,
        medicalComplete: true,
        balance: 0,
        totalIncome: 0,
        lastPurchaseDate: null,
        accountCreated: camper.created_date
      };
    }
    acc[email].campers.push(camper);
    if (!camper.medical_form_complete) {
      acc[email].medicalComplete = false;
    }
    // Track earliest account creation
    if (camper.created_date && (!acc[email].accountCreated || camper.created_date < acc[email].accountCreated)) {
      acc[email].accountCreated = camper.created_date;
    }
    return acc;
  }, {});

  // Calculate balances and income
  Object.values(familyData).forEach(family => {
    family.balance = family.orders.reduce((sum, o) => {
      if (o.payment_status !== 'paid') {
        return sum + (o.total || 0);
      }
      return sum;
    }, 0);
    
    family.totalIncome = family.orders.reduce((sum, o) => sum + (o.total || 0), 0);
    
    // Find last purchase date
    const orderDates = family.orders.map(o => o.created_date).filter(Boolean);
    if (orderDates.length > 0) {
      family.lastPurchaseDate = orderDates.sort().reverse()[0];
    }
  });

  const families = Object.values(familyData).filter(f => {
    // Search filter
    const matchesSearch = !searchTerm ||
      safeString(f.email).toLowerCase().includes(safeString(searchTerm).toLowerCase()) ||
      f.campers.some(c =>
        `${safeString(c.first_name)} ${safeString(c.last_name)}`
          .toLowerCase()
          .includes(safeString(searchTerm).toLowerCase())
      );
    
    // Location filter
    const matchesLocation = !filterLocation || f.registrations.some(reg => {
      const session = sessions.find(s => s.id === reg.session_id);
      const program = programs.find(p => p.id === session?.program_id);
      return program?.location_id === filterLocation;
    });
    
    // Activity filter
    const matchesActivity = !filterActivity || f.campers.some(camper => {
      return activitySelections.some(sel => 
        sel.camper_id === camper.id && sel.activity_id === filterActivity
      );
    });
    
    // Status filter
    const matchesStatus = filterStatus === 'all' || 
      (filterStatus === 'outstanding' && f.balance > 0) ||
      (filterStatus === 'paid' && f.balance === 0 && f.orders.length > 0) ||
      (filterStatus === 'no_orders' && f.orders.length === 0);
    
    return matchesSearch && matchesLocation && matchesActivity && matchesStatus;
  });

  const toggleSelectAll = () => {
    if (selectedClients.size === families.length) {
      setSelectedClients(new Set());
    } else {
      setSelectedClients(new Set(families.map(f => f.email)));
    }
  };

  const toggleSelectClient = (email) => {
    const newSelected = new Set(selectedClients);
    if (newSelected.has(email)) {
      newSelected.delete(email);
    } else {
      newSelected.add(email);
    }
    setSelectedClients(newSelected);
  };

  const deleteClientMutation = useMutation({
    mutationFn: async (clientEmail) => {
      const clientCampers = campers.filter(c => c.parent_email === clientEmail);
      const camperIds = clientCampers.map(c => c.id);

      // Delete all related records
      await Promise.all([
        ...camperIds.map(id => base44.entities.Registration.filter({ camper_id: id }).then(regs => 
          Promise.all(regs.map(r => base44.entities.Registration.delete(r.id)))
        )),
        ...camperIds.map(id => base44.entities.ActivitySelection.filter({ camper_id: id }).then(sels => 
          Promise.all(sels.map(s => base44.entities.ActivitySelection.delete(s.id)))
        )),
        ...camperIds.map(id => base44.entities.HealthRecord.filter({ camper_id: id }).then(hrs => 
          Promise.all(hrs.map(h => base44.entities.HealthRecord.delete(h.id)))
        )),
        base44.entities.Order.filter({ parent_email: clientEmail }).then(orders => 
          Promise.all(orders.map(o => base44.entities.Order.delete(o.id)))
        ),
        base44.entities.Payment.filter({ parent_email: clientEmail }).then(payments => 
          Promise.all(payments.map(p => base44.entities.Payment.delete(p.id)))
        ),
        ...camperIds.map(id => base44.entities.Camper.delete(id))
      ]);
    },
    onSuccess: () => {
      queryClient.invalidateQueries(['admin-campers']);
      queryClient.invalidateQueries(['admin-orders']);
      queryClient.invalidateQueries(['registrations']);
      toast.success('Client deleted successfully');
      setDeleteDialogOpen(false);
      setClientToDelete(null);
      setSelectedClients(new Set());
    },
    onError: (error) => {
      toast.error('Failed to delete client');
      console.error(error);
    }
  });

  const sendEmailMutation = useMutation({
    mutationFn: async ({ emails, subject, body }) => {
      await Promise.all(
        emails.map(email => 
          base44.integrations.Core.SendEmail({
            to: email,
            subject,
            body
          })
        )
      );
    },
    onSuccess: () => {
      toast.success('Email sent successfully');
      setEmailDialogOpen(false);
      setEmailForm({ subject: '', body: '' });
      setSelectedClients(new Set());
    },
    onError: (error) => {
      toast.error('Failed to send email');
      console.error(error);
    }
  });

  const handleDeleteClient = (client) => {
    setClientToDelete(client);
    setDeleteDialogOpen(true);
  };

  const confirmDelete = () => {
    if (clientToDelete) {
      deleteClientMutation.mutate(clientToDelete.email);
    }
  };

  const handleSendEmail = () => {
    const emails = selectedClients.size > 0 
      ? Array.from(selectedClients)
      : [selectedClient.email];
    
    sendEmailMutation.mutate({
      emails,
      subject: emailForm.subject,
      body: emailForm.body
    });
  };

  const handleTemplateSelect = (templateId) => {
    setSelectedTemplate(templateId);
    if (templateId) {
      const template = emailTemplates.find(t => t.id === templateId);
      if (template) {
        setEmailForm({
          subject: template.subject,
          body: template.body
        });
      }
    }
  };

  const exportToCSV = () => {
    const headers = [
      'Email', 'Account Created', 'Campers', 'Total Income', 
      'Balance', 'Balance Status', 'Last Purchase Date', 
      'Registration Status', 'Medical Complete'
    ];
    
    const familiesToExport = selectedClients.size > 0 
      ? families.filter(f => selectedClients.has(f.email))
      : families;
    
    const rows = familiesToExport.map(family => [
      family.email,
      family.accountCreated ? format(parseISO(family.accountCreated), 'MM/dd/yyyy') : 'N/A',
      family.campers.map(c => `${c.first_name} ${c.last_name}`).join('; '),
      `$${family.totalIncome.toFixed(2)}`,
      `$${family.balance.toFixed(2)}`,
      family.balance > 0 ? 'Outstanding' : 'Paid',
      family.lastPurchaseDate ? format(parseISO(family.lastPurchaseDate), 'MM/dd/yyyy') : 'N/A',
      family.orders.length > 0 ? (family.orders.some(o => o.payment_status === 'pending') ? 'Pending' : 'Complete') : 'No Orders',
      family.medicalComplete ? 'Yes' : 'No'
    ]);

    const csv = [
      headers.join(','),
      ...rows.map(row => row.map(cell => `"${cell}"`).join(','))
    ].join('\n');

    const blob = new Blob([csv], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `clients-export-${format(new Date(), 'yyyy-MM-dd')}.csv`;
    a.click();
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-gray-900">Clients</h1>
        <div className="flex items-center gap-3">
          {selectedClients.size > 0 && (
            <>
              <div className="flex items-center gap-2 px-3 py-1.5 bg-green-100 text-green-700 rounded-lg">
                <span className="text-sm font-medium">{selectedClients.size} selected</span>
                <Button
                  variant="ghost"
                  size="sm"
                  className="h-6 w-6 p-0 hover:bg-orange-200"
                  onClick={() => setSelectedClients(new Set())}
                >
                  <X className="w-3 h-3" />
                </Button>
              </div>
              <Button
                onClick={() => setEmailDialogOpen(true)}
                variant="outline"
                className="border-green-600 text-green-600 hover:bg-green-50"
                >
                <Mail className="w-4 h-4 mr-2" />
                Email Selected
              </Button>
            </>
          )}
          <Button
            onClick={() => setCreateClientDialogOpen(true)}
            className="bg-green-600 hover:bg-green-700"
          >
            <UserPlus className="w-4 h-4 mr-2" />
            Create Client
          </Button>
          <Button
            onClick={exportToCSV}
            variant="outline"
            className="border-emerald-600 text-emerald-600 hover:bg-emerald-50"
          >
            <Download className="w-4 h-4 mr-2" />
            Export {selectedClients.size > 0 ? `${selectedClients.size} ` : ''}CSV
          </Button>
        </div>
      </div>

      {/* Filters */}
      <Card className="border-0 shadow-md">
        <CardContent className="p-4">
          <div className="flex items-center gap-4">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
              <Input
                placeholder="Search by name or email..."
                className="pl-10"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />
            </div>
            
            <Select value={filterLocation} onValueChange={setFilterLocation}>
              <SelectTrigger className="w-48">
                <SelectValue placeholder="All Locations" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value={null}>All Locations</SelectItem>
                {locations.map(loc => (
                  <SelectItem key={loc.id} value={loc.id}>{loc.name}</SelectItem>
                ))}
              </SelectContent>
            </Select>

            <Select value={filterActivity} onValueChange={setFilterActivity}>
              <SelectTrigger className="w-48">
                <SelectValue placeholder="All Activities" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value={null}>All Activities</SelectItem>
                {activities.map(act => (
                  <SelectItem key={act.id} value={act.id}>{act.name}</SelectItem>
                ))}
              </SelectContent>
            </Select>

            <Select value={filterStatus} onValueChange={setFilterStatus}>
              <SelectTrigger className="w-48">
                <SelectValue placeholder="Status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Statuses</SelectItem>
                <SelectItem value="outstanding">Outstanding Balance</SelectItem>
                <SelectItem value="paid">Paid Up</SelectItem>
                <SelectItem value="no_orders">No Orders</SelectItem>
              </SelectContent>
            </Select>

            {(filterLocation || filterActivity || filterStatus !== 'all') && (
              <Button
                variant="ghost"
                size="sm"
                onClick={() => {
                  setFilterLocation('');
                  setFilterActivity('');
                  setFilterStatus('all');
                }}
              >
                Clear
              </Button>
            )}
          </div>
        </CardContent>
      </Card>

      <Card className="border-0 shadow-md">
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="w-12">
                  <Checkbox
                    checked={families.length > 0 && selectedClients.size === families.length}
                    onCheckedChange={toggleSelectAll}
                  />
                </TableHead>
                <TableHead>Family</TableHead>
                <TableHead>Account Created</TableHead>
                <TableHead>Campers</TableHead>
                <TableHead>Total Income</TableHead>
                <TableHead>Balance</TableHead>
                <TableHead>Balance Status</TableHead>
                <TableHead>Last Purchase</TableHead>
                <TableHead>Registration</TableHead>
                <TableHead>Medical</TableHead>
                <TableHead className="w-20"></TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {families.map(family => (
                <TableRow key={family.email} className="hover:bg-gray-50">
                  <TableCell onClick={(e) => e.stopPropagation()}>
                    <Checkbox
                      checked={selectedClients.has(family.email)}
                      onCheckedChange={() => toggleSelectClient(family.email)}
                    />
                  </TableCell>
                  <TableCell>
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 bg-slate-100 rounded-full flex items-center justify-center">
                        <User className="w-5 h-5 text-slate-500" />
                      </div>
                      <div className="flex-1">
                        <Link to={createPageUrl(`ClientDetails?email=${family.email}`)}>
                          <p className="font-medium text-blue-600 hover:underline">{family.fullName}</p>
                        </Link>
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <button className="text-sm text-gray-500 hover:text-gray-700 flex items-center gap-1">
                              {family.campers.length} camper(s)
                              <ChevronDown className="w-3 h-3" />
                            </button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="start">
                            {family.campers.map(camper => (
                              <DropdownMenuItem key={camper.id}>
                                <div className="flex items-center gap-2">
                                  {camper.photo_url ? (
                                    <img src={camper.photo_url} alt="" className="w-6 h-6 rounded-full object-cover" />
                                  ) : (
                                    <div className="w-6 h-6 rounded-full bg-gray-200 flex items-center justify-center text-xs">
                                      {camper.first_name?.[0]}
                                    </div>
                                  )}
                                  <span>{camper.first_name} {camper.last_name}</span>
                                </div>
                              </DropdownMenuItem>
                            ))}
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </div>
                    </div>
                  </TableCell>
                  <TableCell 
                    className="cursor-pointer"
                    onClick={() => setSelectedClient(family)}
                  >
                    <span className="text-sm text-gray-600">
                      {family.accountCreated ? format(parseISO(family.accountCreated), 'MMM d, yyyy') : 'N/A'}
                    </span>
                  </TableCell>
                  <TableCell 
                    className="cursor-pointer"
                    onClick={() => setSelectedClient(family)}
                  >
                    <div className="flex -space-x-2">
                      {family.campers.slice(0, 3).map(camper => (
                        <div key={camper.id} className="w-8 h-8 rounded-full border-2 border-white overflow-hidden bg-gray-100">
                          {camper.photo_url ? (
                            <img src={camper.photo_url} alt={camper.first_name} className="w-full h-full object-cover" />
                          ) : (
                            <div className="w-full h-full flex items-center justify-center text-xs text-gray-400">
                              {camper.first_name?.charAt(0)}
                            </div>
                          )}
                        </div>
                      ))}
                      {family.campers.length > 3 && (
                        <div className="w-8 h-8 rounded-full border-2 border-white bg-gray-200 flex items-center justify-center text-xs text-gray-600">
                          +{family.campers.length - 3}
                        </div>
                      )}
                    </div>
                  </TableCell>
                  <TableCell 
                    className="cursor-pointer"
                    onClick={() => setSelectedClient(family)}
                  >
                    <span className="font-medium text-emerald-600">
                      ${family.totalIncome.toFixed(2)}
                    </span>
                  </TableCell>
                  <TableCell 
                    className="cursor-pointer"
                    onClick={() => setSelectedClient(family)}
                  >
                    {family.balance > 0 ? (
                      <span className="font-medium text-red-600">
                        ${family.balance.toFixed(2)}
                      </span>
                    ) : (
                      <span className="text-emerald-600">$0.00</span>
                    )}
                  </TableCell>
                  <TableCell 
                    className="cursor-pointer"
                    onClick={() => setSelectedClient(family)}
                  >
                    {family.balance > 0 ? (
                      <Badge className="bg-red-100 text-red-700">Outstanding</Badge>
                    ) : family.orders.length > 0 ? (
                      <Badge className="bg-emerald-100 text-emerald-700">Paid</Badge>
                    ) : (
                      <Badge variant="secondary">No Orders</Badge>
                    )}
                  </TableCell>
                  <TableCell 
                    className="cursor-pointer"
                    onClick={() => setSelectedClient(family)}
                  >
                    <span className="text-sm text-gray-600">
                      {family.lastPurchaseDate ? format(parseISO(family.lastPurchaseDate), 'MMM d, yyyy') : 'N/A'}
                    </span>
                  </TableCell>
                  <TableCell 
                    className="cursor-pointer"
                    onClick={() => setSelectedClient(family)}
                  >
                    {family.orders.length > 0 ? (
                      family.orders.some(o => o.payment_status === 'pending') ? (
                        <Badge className="bg-amber-100 text-amber-700">
                          <Clock className="w-3 h-3 mr-1" />
                          Pending
                        </Badge>
                      ) : (
                        <Badge className="bg-emerald-100 text-emerald-700">
                          <CheckCircle2 className="w-3 h-3 mr-1" />
                          Complete
                        </Badge>
                      )
                    ) : (
                      <Badge variant="secondary">No Orders</Badge>
                    )}
                  </TableCell>
                  <TableCell 
                    className="cursor-pointer"
                    onClick={() => setSelectedClient(family)}
                  >
                    {family.medicalComplete ? (
                      <Badge className="bg-emerald-100 text-emerald-700">
                        <CheckCircle2 className="w-3 h-3 mr-1" />
                        Complete
                      </Badge>
                    ) : (
                      <Badge className="bg-red-100 text-red-700">
                        <AlertTriangle className="w-3 h-3 mr-1" />
                        Incomplete
                      </Badge>
                    )}
                  </TableCell>
                  <TableCell>
                    <div className="flex items-center gap-1">
                      <Link to={createPageUrl(`ClientDetails?email=${family.email}`)}>
                        <Button variant="ghost" size="icon" title="View Details">
                          <Eye className="w-4 h-4" />
                        </Button>
                      </Link>
                      <Button 
                        variant="ghost" 
                        size="icon" 
                        title="Send Email"
                        onClick={(e) => {
                          e.stopPropagation();
                          setSelectedClient(family);
                          setEmailDialogOpen(true);
                        }}
                      >
                        <Mail className="w-4 h-4 text-blue-600" />
                      </Button>
                      <Button 
                        variant="ghost" 
                        size="icon"
                        title="Delete Client"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleDeleteClient(family);
                        }}
                      >
                        <Trash2 className="w-4 h-4 text-red-600" />
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>

          {families.length === 0 && (
            <div className="text-center py-12 text-gray-500">
              <User className="w-12 h-12 mx-auto mb-3 text-gray-300" />
              <p>No clients found</p>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Client Detail Dialog */}
      <Dialog open={!!selectedClient} onOpenChange={() => setSelectedClient(null)}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>Client Details</DialogTitle>
          </DialogHeader>
          {selectedClient && (
            <div className="space-y-6">
              <div>
                <h3 className="font-semibold mb-3">Contact</h3>
                <p className="text-gray-600">{selectedClient.email}</p>
              </div>
              
              <div>
                <h3 className="font-semibold mb-3">Campers</h3>
                <div className="space-y-3">
                  {selectedClient.campers.map(camper => (
                    <div key={camper.id} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                      <div className="flex items-center gap-3">
                        <div className="w-12 h-12 rounded-lg overflow-hidden bg-gray-200">
                          {camper.photo_url ? (
                            <img src={camper.photo_url} alt="" className="w-full h-full object-cover" />
                          ) : (
                            <div className="w-full h-full flex items-center justify-center">
                              <User className="w-6 h-6 text-gray-400" />
                            </div>
                          )}
                        </div>
                        <div>
                          <p className="font-medium">{camper.first_name} {camper.last_name}</p>
                          <p className="text-sm text-gray-500">{camper.grade}</p>
                        </div>
                      </div>
                      <div className="flex gap-2">
                        {camper.allergies && (
                          <Badge className="bg-rose-100 text-rose-700">Allergies</Badge>
                        )}
                        {!camper.medical_form_complete && (
                          <Badge className="bg-amber-100 text-amber-700">Medical Pending</Badge>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {selectedClient.balance > 0 && (
                <div className="p-4 bg-red-50 rounded-lg border border-red-200">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2 text-red-700">
                      <DollarSign className="w-5 h-5" />
                      <span className="font-semibold">Outstanding Balance</span>
                    </div>
                    <span className="text-xl font-bold text-red-700">
                      ${selectedClient.balance.toFixed(2)}
                    </span>
                  </div>
                </div>
              )}

              <div className="pt-4 border-t">
                <Button
                  onClick={() => {
                    setRegistrationClient(selectedClient);
                    setRegistrationDialogOpen(true);
                    setSelectedClient(null);
                  }}
                  className="w-full bg-emerald-600 hover:bg-emerald-700"
                >
                  <FileEdit className="w-4 h-4 mr-2" />
                  Create Registration for Client
                </Button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* Create Client Dialog */}
      <CreateClientDialog
        open={createClientDialogOpen}
        onClose={() => setCreateClientDialogOpen(false)}
        onProceedToRegistration={(client) => {
          setRegistrationClient(client);
          setRegistrationDialogOpen(true);
        }}
      />

      {/* Admin Registration Dialog */}
      <AdminRegistrationDialog
        client={registrationClient}
        open={registrationDialogOpen}
        onClose={() => {
          setRegistrationDialogOpen(false);
          setRegistrationClient(null);
        }}
      />

      {/* Delete Confirmation Dialog */}
      <Dialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Delete Client</DialogTitle>
          </DialogHeader>
          <div className="py-4">
            <p className="text-gray-700 mb-4">
              Are you sure you want to delete <strong>{clientToDelete?.email}</strong>?
            </p>
            <div className="bg-red-50 border border-red-200 rounded-lg p-4">
              <p className="text-sm text-red-800 font-medium mb-2">This action cannot be undone. It will permanently delete:</p>
              <ul className="text-sm text-red-700 list-disc list-inside space-y-1">
                <li>All camper profiles ({clientToDelete?.campers.length || 0})</li>
                <li>All registrations</li>
                <li>All orders and payments</li>
                <li>All health records</li>
                <li>All activity selections</li>
              </ul>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDeleteDialogOpen(false)}>
              Cancel
            </Button>
            <Button
              onClick={confirmDelete}
              disabled={deleteClientMutation.isPending}
              className="bg-red-600 hover:bg-red-700"
            >
              {deleteClientMutation.isPending ? 'Deleting...' : 'Delete Client'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Email Dialog */}
      <Dialog open={emailDialogOpen} onOpenChange={setEmailDialogOpen}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>
              Send Email {selectedClients.size > 0 ? `to ${selectedClients.size} Clients` : ''}
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div>
              <Label className="text-sm font-medium">To:</Label>
              <p className="text-sm text-gray-600 mt-1">
                {selectedClients.size > 0 
                  ? Array.from(selectedClients).join(', ')
                  : selectedClient?.email}
              </p>
            </div>
            <div className="space-y-2">
              <Label>Use Template (Optional)</Label>
              <Select value={selectedTemplate} onValueChange={handleTemplateSelect}>
                <SelectTrigger>
                  <SelectValue placeholder="Select a template..." />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value={null}>None - Start from scratch</SelectItem>
                  {emailTemplates.map(template => (
                    <SelectItem key={template.id} value={template.id}>
                      {template.name} ({template.category})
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
              {sendEmailMutation.isPending ? 'Sending...' : 'Send Email'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

function Label({ children, className }) {
  return <label className={cn("block", className)}>{children}</label>;
}