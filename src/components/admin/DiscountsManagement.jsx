import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { base44 } from '@/api/base44Client';
import { useQuery } from '@tanstack/react-query';
import { Plus, Percent, DollarSign, Calendar, Mail, Edit2 } from 'lucide-react';
import { format, parseISO } from 'date-fns';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';

export default function DiscountsManagement() {
  const { data: discounts = [] } = useQuery({
    queryKey: ['discounts'],
    queryFn: () => base44.entities.Discount.list()
  });

  const { data: installmentPlans = [] } = useQuery({
    queryKey: ['installment-plans'],
    queryFn: () => base44.entities.InstallmentPlan.list()
  });

  return (
    <div className="space-y-6">
      <Tabs defaultValue="discounts">
        <TabsList>
          <TabsTrigger value="discounts" className="flex items-center gap-2">
            <Percent className="w-4 h-4" />
            Discount Codes
          </TabsTrigger>
          <TabsTrigger value="installments" className="flex items-center gap-2">
            <Calendar className="w-4 h-4" />
            Installment Plans
          </TabsTrigger>
        </TabsList>

        {/* DISCOUNTS TAB */}
        <TabsContent value="discounts">
          <Card className="border-0 shadow-lg">
            <CardHeader>
              <div className="flex items-center justify-between">
                <CardTitle>Discount Codes</CardTitle>
                <Button className="bg-slate-800 hover:bg-slate-700">
                  <Plus className="w-4 h-4 mr-2" />
                  Create Discount
                </Button>
              </div>
            </CardHeader>
            <CardContent>
              <div className="border rounded-lg overflow-hidden">
                <Table>
                  <TableHeader>
                    <TableRow className="bg-gray-50">
                      <TableHead>Code</TableHead>
                      <TableHead>Name</TableHead>
                      <TableHead>Type</TableHead>
                      <TableHead>Value</TableHead>
                      <TableHead>Uses</TableHead>
                      <TableHead>Valid Until</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead className="text-right">Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {discounts.map(discount => (
                      <TableRow key={discount.id}>
                        <TableCell className="font-mono font-semibold">{discount.code}</TableCell>
                        <TableCell>{discount.name}</TableCell>
                        <TableCell>
                          <Badge variant="outline" className="text-xs">
                            {discount.type === 'percentage' ? 'Percentage' : 
                             discount.type === 'fixed_amount' ? 'Fixed Amount' : 'Sibling'}
                          </Badge>
                        </TableCell>
                        <TableCell className="font-medium">
                          {discount.type === 'percentage' ? `${discount.value}%` : `$${discount.value}`}
                        </TableCell>
                        <TableCell className="text-sm text-gray-600">
                          {discount.times_used || 0} / {discount.max_uses || '∞'}
                        </TableCell>
                        <TableCell className="text-sm">
                          {discount.valid_until ? format(parseISO(discount.valid_until), 'MMM d, yyyy') : 'No expiry'}
                        </TableCell>
                        <TableCell>
                          {discount.is_active ? (
                            <Badge className="bg-emerald-100 text-emerald-700">Active</Badge>
                          ) : (
                            <Badge variant="outline" className="text-gray-400">Inactive</Badge>
                          )}
                        </TableCell>
                        <TableCell className="text-right">
                          <Button variant="ghost" size="icon">
                            <Edit2 className="w-4 h-4" />
                          </Button>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* INSTALLMENT PLANS TAB */}
        <TabsContent value="installments" className="space-y-6">
          <Card className="border-0 shadow-lg">
            <CardHeader>
              <CardTitle>Installment Plans Configuration</CardTitle>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="p-4 bg-blue-50 rounded-lg border border-blue-200">
                <h4 className="font-semibold text-blue-900 mb-2">Default Payment Schedule</h4>
                <div className="grid grid-cols-4 gap-3">
                  <div className="p-3 bg-white rounded border">
                    <p className="text-sm text-gray-500">Registration</p>
                    <p className="text-lg font-bold text-blue-600">25%</p>
                  </div>
                  <div className="p-3 bg-white rounded border">
                    <p className="text-sm text-gray-500">May 1st</p>
                    <p className="text-lg font-bold text-blue-600">25%</p>
                  </div>
                  <div className="p-3 bg-white rounded border">
                    <p className="text-sm text-gray-500">June 1st</p>
                    <p className="text-lg font-bold text-blue-600">25%</p>
                  </div>
                  <div className="p-3 bg-white rounded border">
                    <p className="text-sm text-gray-500">July 1st</p>
                    <p className="text-lg font-bold text-blue-600">25%</p>
                  </div>
                </div>
              </div>

              <div>
                <h4 className="font-semibold text-gray-900 mb-3">Failure Handling</h4>
                <div className="space-y-4">
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label>Retry Attempts</Label>
                      <Input type="number" defaultValue="3" />
                      <p className="text-xs text-gray-500">Number of times to retry failed payments</p>
                    </div>
                    <div className="space-y-2">
                      <Label>Retry Interval (days)</Label>
                      <Input type="number" defaultValue="1" />
                      <p className="text-xs text-gray-500">Days between retry attempts</p>
                    </div>
                  </div>

                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <Label>Payment Failed Email Template</Label>
                      <Button variant="ghost" size="sm">
                        <Mail className="w-4 h-4 mr-2" />
                        Preview Email
                      </Button>
                    </div>
                    <Textarea
                      className="h-32 font-mono text-sm"
                      defaultValue={`Dear {parent_name},

We attempted to process your installment payment of ${'{amount}'} but it was unsuccessful.

Please update your payment method in your dashboard to avoid service interruption.

Thank you,
Camp Management`}
                    />
                    <p className="text-xs text-gray-500">
                      Available variables: {'{parent_name}, {amount}, {camper_names}, {due_date}'}
                    </p>
                  </div>

                  <Button className="bg-emerald-600 hover:bg-emerald-700">
                    Save Configuration
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Payment Tracking */}
          <Card className="border-0 shadow-md">
            <CardHeader>
              <CardTitle>Upcoming Automatic Charges</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-2">
                <div className="flex items-center justify-between p-3 border rounded-lg">
                  <div>
                    <p className="font-medium">May 1st Installments</p>
                    <p className="text-sm text-gray-500">45 families • $12,375.00 total</p>
                  </div>
                  <Badge className="bg-amber-100 text-amber-700">
                    <Calendar className="w-3 h-3 mr-1" />
                    In 15 days
                  </Badge>
                </div>
                <div className="flex items-center justify-between p-3 border rounded-lg">
                  <div>
                    <p className="font-medium">June 1st Installments</p>
                    <p className="text-sm text-gray-500">42 families • $11,550.00 total</p>
                  </div>
                  <Badge variant="outline" className="text-gray-500">
                    <Calendar className="w-3 h-3 mr-1" />
                    In 45 days
                  </Badge>
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}