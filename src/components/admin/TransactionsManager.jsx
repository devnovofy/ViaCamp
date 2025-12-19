import React, { useState } from 'react';
import { base44 } from '@/api/base44Client';
import { useQuery } from '@tanstack/react-query';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { 
  Table, TableBody, TableCell, TableHead, 
  TableHeader, TableRow 
} from '@/components/ui/table';
import { AlertTriangle, CreditCard, DollarSign, Mail, Eye, Filter, X } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { useMutation } from '@tanstack/react-query';
import { toast } from 'sonner';
import { format, parseISO, addMonths, isBefore, isValid } from 'date-fns';
import { Link } from 'react-router-dom';
import { createPageUrl } from '@/utils';
import { toArray } from '@/lib/utils';

export default function TransactionsManager() {
  const [activeTab, setActiveTab] = useState('failed');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [minAmount, setMinAmount] = useState('');
  const [maxAmount, setMaxAmount] = useState('');
  const [selectedLocation, setSelectedLocation] = useState('');
  const [emailDialogOpen, setEmailDialogOpen] = useState(false);
  const [selectedClient, setSelectedClient] = useState(null);
  const [emailForm, setEmailForm] = useState({ subject: '', body: '' });
  const [selectedTemplate, setSelectedTemplate] = useState('');

  const { data: ordersRaw } = useQuery({
    queryKey: ['transactions-orders'],
    queryFn: () => base44.entities.Order.list('-created_date')
  });

  const { data: paymentsRaw } = useQuery({
    queryKey: ['transactions-payments'],
    queryFn: () => base44.entities.Payment.list('-created_date')
  });

  const { data: paymentCardsRaw } = useQuery({
    queryKey: ['payment-cards'],
    queryFn: () => base44.entities.PaymentCard.list()
  });

  const { data: campersRaw } = useQuery({
    queryKey: ['transactions-campers'],
    queryFn: () => base44.entities.Camper.list()
  });

  const { data: locationsRaw } = useQuery({
    queryKey: ['locations'],
    queryFn: () => base44.entities.CampLocation.list()
  });

  const { data: registrationsRaw } = useQuery({
    queryKey: ['transactions-registrations'],
    queryFn: () => base44.entities.Registration.list()
  });

  const { data: sessionsRaw } = useQuery({
    queryKey: ['transactions-sessions'],
    queryFn: () => base44.entities.CampSession.list()
  });

  const { data: programsRaw } = useQuery({
    queryKey: ['transactions-programs'],
    queryFn: () => base44.entities.Program.list()
  });

  const { data: emailTemplatesRaw } = useQuery({
    queryKey: ['email-templates'],
    queryFn: () => base44.entities.EmailTemplate.list()
  });
  const orders = toArray(ordersRaw);
  const payments = toArray(paymentsRaw);
  const paymentCards = toArray(paymentCardsRaw);
  const campers = toArray(campersRaw);
  const locations = toArray(locationsRaw);
  const registrations = toArray(registrationsRaw);
  const sessions = toArray(sessionsRaw);
  const programs = toArray(programsRaw);
  const emailTemplates = toArray(emailTemplatesRaw);

  

  // Helper to get location for an order
  const getOrderLocation = (order) => {
    const orderRegistrations = registrations.filter(r => r.parent_email === order.parent_email);
    if (orderRegistrations.length === 0) return null;
    
    const sessionId = orderRegistrations[0].session_id;
    const session = sessions.find(s => s.id === sessionId);
    if (!session) return null;
    
    const program = programs.find(p => p.id === session.program_id);
    return program?.location_id || null;
  };

  // Filter function
  const applyFilters = (items, getAmount, getDate) => {
    return items.filter(item => {
      // Date filter
      if (startDate || endDate) {
        const itemDate = getDate(item);
        if (!itemDate) return false;
        const date = parseISO(itemDate);
        if (startDate && date < parseISO(startDate)) return false;
        if (endDate && date > parseISO(endDate)) return false;
      }

      // Amount filter
      const amount = getAmount(item);
      if (minAmount && amount < parseFloat(minAmount)) return false;
      if (maxAmount && amount > parseFloat(maxAmount)) return false;

      // Location filter
      if (selectedLocation) {
        const locationId = getOrderLocation(item);
        if (locationId !== selectedLocation) return false;
      }

      return true;
    });
  };

  // Failed Transactions
  const failedOrders = applyFilters(
    orders.filter(o => o.payment_status === 'failed'),
    (o) => o.total || 0,
    (o) => o.created_date
  );
  const failedPayments = applyFilters(
    payments.filter(p => p.status === 'failed'),
    (p) => p.amount || 0,
    (p) => p.created_date
  );

  // Expiring Credit Cards (within 2 months)
  const twoMonthsFromNow = addMonths(new Date(), 2);
  const expiringCards = paymentCards.filter(card => {
    if (!card.expiration_date) return false;
    const expDate = parseISO(card.expiration_date);
    if (!isValid(expDate)) return false;
    return isBefore(expDate, twoMonthsFromNow) && isBefore(new Date(), expDate);
  });

  // Unsettled Accounts
  const unsettledOrders = applyFilters(
    orders.filter(o => o.payment_status === 'pending' || o.payment_status === 'partial'),
    (o) => o.total || 0,
    (o) => o.created_date
  );

  const hasActiveFilters = startDate || endDate || minAmount || maxAmount || selectedLocation;

  const clearFilters = () => {
    setStartDate('');
    setEndDate('');
    setMinAmount('');
    setMaxAmount('');
    setSelectedLocation('');
  };

  const getCamperName = (camperId) => {
    const camper = campers.find(c => c.id === camperId);
    return camper ? `${camper.first_name} ${camper.last_name}` : 'Unknown';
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
      setSelectedClient(null);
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
      if (template && selectedClient) {
        // Replace placeholders
        let subject = template.subject;
        let body = template.body;
        
        subject = subject.replace(/\{\{parent_email\}\}/g, selectedClient.email);
        subject = subject.replace(/\{\{amount\}\}/g, selectedClient.amount?.toFixed(2) || '0.00');
        
        body = body.replace(/\{\{parent_email\}\}/g, selectedClient.email);
        body = body.replace(/\{\{amount\}\}/g, `$${selectedClient.amount?.toFixed(2) || '0.00'}`);
        body = body.replace(/\{\{camp_name\}\}/g, 'Camp');
        
        setEmailForm({ subject, body });
      }
    }
  };

  const handleSendEmail = () => {
    if (selectedClient) {
      sendEmailMutation.mutate({
        email: selectedClient.email,
        subject: emailForm.subject,
        body: emailForm.body
      });
    }
  };

  const openEmailDialog = (email, amount = 0, type = 'general') => {
    setSelectedClient({ email, amount, type });
    
    // Auto-select appropriate template based on type
    const categoryTemplates = emailTemplates.filter(t => 
      (type === 'payment' && t.category === 'payment') ||
      (type === 'card_expiring' && t.category === 'payment')
    );
    
    if (categoryTemplates.length > 0) {
      handleTemplateSelect(categoryTemplates[0].id);
      setSelectedTemplate(categoryTemplates[0].id);
    } else {
      setEmailForm({ subject: '', body: '' });
      setSelectedTemplate('');
    }
    
    setEmailDialogOpen(true);
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Transaction Center</h1>
          <p className="text-sm text-gray-500 mt-1">Monitor failed transactions, expiring cards, and outstanding balances</p>
        </div>
      </div>

      {/* Filters */}
      <Card className="border-0 shadow-md">
        <CardContent className="p-4">
          <div className="flex items-center gap-4">
            <Filter className="w-5 h-5 text-gray-400 flex-shrink-0" />
            
            <div className="flex-1 grid grid-cols-1 md:grid-cols-5 gap-3">
              <div className="space-y-1">
                <label className="text-xs text-gray-500">Start Date</label>
                <Input
                  type="date"
                  value={startDate}
                  onChange={(e) => setStartDate(e.target.value)}
                  className="h-9"
                />
              </div>
              
              <div className="space-y-1">
                <label className="text-xs text-gray-500">End Date</label>
                <Input
                  type="date"
                  value={endDate}
                  onChange={(e) => setEndDate(e.target.value)}
                  className="h-9"
                />
              </div>

              <div className="space-y-1">
                <label className="text-xs text-gray-500">Min Amount</label>
                <Input
                  type="number"
                  placeholder="$0"
                  value={minAmount}
                  onChange={(e) => setMinAmount(e.target.value)}
                  className="h-9"
                />
              </div>

              <div className="space-y-1">
                <label className="text-xs text-gray-500">Max Amount</label>
                <Input
                  type="number"
                  placeholder="$9999"
                  value={maxAmount}
                  onChange={(e) => setMaxAmount(e.target.value)}
                  className="h-9"
                />
              </div>

              <div className="space-y-1">
                <label className="text-xs text-gray-500">Location</label>
                <Select value={selectedLocation} onValueChange={setSelectedLocation}>
                  <SelectTrigger className="h-9">
                    <SelectValue placeholder="All Locations" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value={null}>All Locations</SelectItem>
                    {locations.map(loc => (
                      <SelectItem key={loc.id} value={loc.id}>{loc.name}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            {hasActiveFilters && (
              <Button
                variant="ghost"
                size="sm"
                onClick={clearFilters}
                className="flex-shrink-0"
              >
                <X className="w-4 h-4 mr-1" />
                Clear
              </Button>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Summary Cards */}
      <div className="grid grid-cols-3 gap-4">
        <Card className="border-0 shadow-md">
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-500">Failed Transactions</p>
                <p className="text-3xl font-bold text-red-600">{failedOrders.length + failedPayments.length}</p>
              </div>
              <AlertTriangle className="w-10 h-10 text-red-200" />
            </div>
          </CardContent>
        </Card>
        <Card className="border-0 shadow-md">
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-500">Expiring Cards</p>
                <p className="text-3xl font-bold text-amber-600">{expiringCards.length}</p>
              </div>
              <CreditCard className="w-10 h-10 text-amber-200" />
            </div>
          </CardContent>
        </Card>
        <Card className="border-0 shadow-md">
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-500">Unsettled Accounts</p>
                <p className="text-3xl font-bold text-orange-600">{unsettledOrders.length}</p>
              </div>
              <DollarSign className="w-10 h-10 text-orange-200" />
            </div>
          </CardContent>
        </Card>
      </div>

      <Tabs value={activeTab} onValueChange={setActiveTab}>
        <TabsList>
          <TabsTrigger value="failed" className="flex items-center gap-2">
            <AlertTriangle className="w-4 h-4" />
            Failed Transactions
          </TabsTrigger>
          <TabsTrigger value="expiring" className="flex items-center gap-2">
            <CreditCard className="w-4 h-4" />
            Expiring Cards
          </TabsTrigger>
          <TabsTrigger value="unsettled" className="flex items-center gap-2">
            <DollarSign className="w-4 h-4" />
            Unsettled Accounts
          </TabsTrigger>
        </TabsList>

        {/* Failed Transactions Tab */}
        <TabsContent value="failed">
          <Card className="border-0 shadow-md">
            <CardHeader>
              <CardTitle>Failed Transactions</CardTitle>
            </CardHeader>
            <CardContent>
              {(failedOrders.length > 0 || failedPayments.length > 0) ? (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Date</TableHead>
                      <TableHead>Type</TableHead>
                      <TableHead>Parent/Client</TableHead>
                      <TableHead>Amount</TableHead>
                      <TableHead>Reason</TableHead>
                      <TableHead></TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {failedOrders.map(order => (
                      <TableRow key={order.id}>
                        <TableCell>
                          {(() => {
                            if (!order.created_date) return 'N/A';
                            const d = parseISO(order.created_date);
                            return isValid(d) ? format(d, 'MMM d, yyyy') : 'N/A';
                          })()}
                        </TableCell>
                        <TableCell>
                          <Badge variant="outline">Order</Badge>
                        </TableCell>
                        <TableCell>{order.parent_email}</TableCell>
                        <TableCell className="font-medium">${order.total?.toFixed(2) || '0.00'}</TableCell>
                        <TableCell className="text-red-600 text-sm">Payment failed</TableCell>
                        <TableCell>
                          <div className="flex gap-1">
                            <Link to={createPageUrl(`ClientDetails?email=${order.parent_email}`)}>
                              <Button variant="ghost" size="sm">
                                <Eye className="w-4 h-4 mr-1" />
                                View
                              </Button>
                            </Link>
                            <Button variant="ghost" size="sm">
                              <Mail className="w-4 h-4 mr-1" />
                              Contact
                            </Button>
                          </div>
                        </TableCell>
                      </TableRow>
                    ))}
                    {failedPayments.map(payment => (
                      <TableRow key={payment.id}>
                        <TableCell>
                          {(() => {
                            if (!payment.created_date) return 'N/A';
                            const d = parseISO(payment.created_date);
                            return isValid(d) ? format(d, 'MMM d, yyyy') : 'N/A';
                          })()}
                        </TableCell>
                        <TableCell>
                          <Badge variant="outline">Payment</Badge>
                        </TableCell>
                        <TableCell>{payment.parent_email}</TableCell>
                        <TableCell className="font-medium">${payment.amount?.toFixed(2) || '0.00'}</TableCell>
                        <TableCell className="text-red-600 text-sm">
                          {payment.failure_reason || 'Payment failed'}
                        </TableCell>
                        <TableCell>
                          <div className="flex gap-1">
                            <Link to={createPageUrl(`ClientDetails?email=${payment.parent_email}`)}>
                              <Button variant="ghost" size="sm">
                                <Eye className="w-4 h-4 mr-1" />
                                View
                              </Button>
                            </Link>
                            <Button 
                              variant="ghost" 
                              size="sm"
                              onClick={() => openEmailDialog(payment.parent_email, payment.amount, 'payment')}
                            >
                              <Mail className="w-4 h-4 mr-1" />
                              Contact
                            </Button>
                          </div>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              ) : (
                <div className="text-center py-12 text-gray-500">
                  <AlertTriangle className="w-12 h-12 mx-auto mb-3 text-gray-300" />
                  <p className="font-medium">No failed transactions</p>
                  <p className="text-sm mt-1">All payments are processing successfully</p>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* Expiring Cards Tab */}
        <TabsContent value="expiring">
          <Card className="border-0 shadow-md">
            <CardHeader>
              <CardTitle>Expiring Credit Cards (Next 2 Months)</CardTitle>
            </CardHeader>
            <CardContent>
              {expiringCards.length > 0 ? (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Parent/Client</TableHead>
                      <TableHead>Card</TableHead>
                      <TableHead>Expiration Date</TableHead>
                      <TableHead>Days Until Expiry</TableHead>
                      <TableHead></TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {expiringCards.map(card => {
                      const expDate = parseISO(card.expiration_date);
                      const daysUntil = Math.floor((expDate - new Date()) / (1000 * 60 * 60 * 24));
                      return (
                        <TableRow key={card.id}>
                          <TableCell>{card.parent_email}</TableCell>
                          <TableCell>
                            <div className="flex items-center gap-2">
                              <CreditCard className="w-4 h-4 text-gray-400" />
                              <span className="font-mono">•••• {card.last_four}</span>
                            </div>
                          </TableCell>
                            <TableCell>{isValid(expDate) ? format(expDate, 'MMM yyyy') : 'N/A'}</TableCell>
                          <TableCell>
                            <Badge variant={daysUntil < 30 ? 'destructive' : 'secondary'}>
                              {daysUntil} days
                            </Badge>
                          </TableCell>
                          <TableCell>
                            <Button 
                              variant="ghost" 
                              size="sm"
                              onClick={() => openEmailDialog(card.parent_email, 0, 'card_expiring')}
                            >
                              <Mail className="w-4 h-4 mr-1" />
                              Notify
                            </Button>
                          </TableCell>
                        </TableRow>
                      );
                    })}
                  </TableBody>
                </Table>
              ) : (
                <div className="text-center py-12 text-gray-500">
                  <CreditCard className="w-12 h-12 mx-auto mb-3 text-gray-300" />
                  <p className="font-medium">No expiring cards</p>
                  <p className="text-sm mt-1">All payment cards are current</p>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* Unsettled Accounts Tab */}
        <TabsContent value="unsettled">
          <Card className="border-0 shadow-md">
            <CardHeader>
              <CardTitle>Unsettled Accounts</CardTitle>
            </CardHeader>
            <CardContent>
              {unsettledOrders.length > 0 ? (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Date</TableHead>
                      <TableHead>Parent/Client</TableHead>
                      <TableHead>Order Amount</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead>Outstanding</TableHead>
                      <TableHead></TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {unsettledOrders.map(order => {
                      const paidAmount = payments
                        .filter(p => p.order_id === order.id && p.status === 'completed')
                        .reduce((sum, p) => sum + (p.amount || 0), 0);
                      const outstanding = (order.total || 0) - paidAmount;
                      
                      return (
                        <TableRow key={order.id}>
                          <TableCell>
                            {(() => {
                              if (!order.created_date) return 'N/A';
                              const d = parseISO(order.created_date);
                              return isValid(d) ? format(d, 'MMM d, yyyy') : 'N/A';
                            })()}
                          </TableCell>
                          <TableCell>{order.parent_email}</TableCell>
                          <TableCell className="font-medium">${order.total?.toFixed(2) || '0.00'}</TableCell>
                          <TableCell>
                            <Badge variant={order.payment_status === 'partial' ? 'secondary' : 'outline'}>
                              {order.payment_status}
                            </Badge>
                          </TableCell>
                          <TableCell className="font-bold text-red-600">
                            ${outstanding.toFixed(2)}
                          </TableCell>
                          <TableCell>
                            <div className="flex gap-1">
                              <Link to={createPageUrl(`ClientDetails?email=${order.parent_email}`)}>
                                <Button variant="ghost" size="sm">
                                  <Eye className="w-4 h-4 mr-1" />
                                  View
                                </Button>
                              </Link>
                              <Button 
                                variant="ghost" 
                                size="sm"
                                onClick={() => openEmailDialog(order.parent_email, outstanding, 'payment')}
                              >
                                <Mail className="w-4 h-4 mr-1" />
                                Contact
                              </Button>
                            </div>
                          </TableCell>
                        </TableRow>
                      );
                    })}
                  </TableBody>
                </Table>
              ) : (
                <div className="text-center py-12 text-gray-500">
                  <DollarSign className="w-12 h-12 mx-auto mb-3 text-gray-300" />
                  <p className="font-medium">No unsettled accounts</p>
                  <p className="text-sm mt-1">All orders have been paid in full</p>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      {/* Email Dialog */}
      <Dialog open={emailDialogOpen} onOpenChange={setEmailDialogOpen}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>Send Email</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div>
              <Label className="text-sm font-medium">To:</Label>
              <p className="text-sm text-gray-600 mt-1">{selectedClient?.email}</p>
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
                    .filter(t => t.category === 'payment')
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
              {sendEmailMutation.isPending ? 'Sending...' : 'Send Email'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}