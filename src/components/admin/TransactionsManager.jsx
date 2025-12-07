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
import { AlertTriangle, CreditCard, DollarSign, Mail, Eye } from 'lucide-react';
import { format, parseISO, addMonths, isBefore } from 'date-fns';
import { Link } from 'react-router-dom';
import { createPageUrl } from '@/utils';

export default function TransactionsManager() {
  const [activeTab, setActiveTab] = useState('failed');

  const { data: orders = [] } = useQuery({
    queryKey: ['transactions-orders'],
    queryFn: () => base44.entities.Order.list('-created_date')
  });

  const { data: payments = [] } = useQuery({
    queryKey: ['transactions-payments'],
    queryFn: () => base44.entities.Payment.list('-created_date')
  });

  const { data: paymentCards = [] } = useQuery({
    queryKey: ['payment-cards'],
    queryFn: () => base44.entities.PaymentCard.list()
  });

  const { data: campers = [] } = useQuery({
    queryKey: ['transactions-campers'],
    queryFn: () => base44.entities.Camper.list()
  });

  // Failed Transactions
  const failedOrders = orders.filter(o => o.payment_status === 'failed');
  const failedPayments = payments.filter(p => p.status === 'failed');

  // Expiring Credit Cards (within 2 months)
  const twoMonthsFromNow = addMonths(new Date(), 2);
  const expiringCards = paymentCards.filter(card => {
    if (!card.expiration_date) return false;
    const expDate = parseISO(card.expiration_date);
    return isBefore(expDate, twoMonthsFromNow) && isBefore(new Date(), expDate);
  });

  // Unsettled Accounts
  const unsettledOrders = orders.filter(o => 
    o.payment_status === 'pending' || o.payment_status === 'partial'
  );

  const getCamperName = (camperId) => {
    const camper = campers.find(c => c.id === camperId);
    return camper ? `${camper.first_name} ${camper.last_name}` : 'Unknown';
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Transaction Center</h1>
          <p className="text-sm text-gray-500 mt-1">Monitor failed transactions, expiring cards, and outstanding balances</p>
        </div>
      </div>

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
                          {order.created_date ? format(parseISO(order.created_date), 'MMM d, yyyy') : 'N/A'}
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
                          {payment.created_date ? format(parseISO(payment.created_date), 'MMM d, yyyy') : 'N/A'}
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
                            <Button variant="ghost" size="sm">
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
                          <TableCell>{format(expDate, 'MMM yyyy')}</TableCell>
                          <TableCell>
                            <Badge variant={daysUntil < 30 ? 'destructive' : 'secondary'}>
                              {daysUntil} days
                            </Badge>
                          </TableCell>
                          <TableCell>
                            <Button variant="ghost" size="sm">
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
                            {order.created_date ? format(parseISO(order.created_date), 'MMM d, yyyy') : 'N/A'}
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
                              <Button variant="ghost" size="sm">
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
    </div>
  );
}