import React, { useState } from 'react';
import { base44 } from '@/api/base44Client';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { 
  Table, TableBody, TableCell, TableHead, 
  TableHeader, TableRow 
} from '@/components/ui/table';
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter
} from '@/components/ui/dialog';
import { 
  Plus, Edit2, Percent, Calendar, Mail, 
  Trash2, Clock, CheckCircle2
} from 'lucide-react';
import { format, parseISO } from 'date-fns';

export default function DiscountsManager() {
  const [activeTab, setActiveTab] = useState('discounts');
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [editingItem, setEditingItem] = useState(null);
  const [emailTemplateOpen, setEmailTemplateOpen] = useState(false);
  const queryClient = useQueryClient();

  const { data: discounts = [] } = useQuery({
    queryKey: ['admin-discounts'],
    queryFn: () => base44.entities.Discount.list()
  });

  const { data: installmentPlans = [] } = useQuery({
    queryKey: ['admin-installment-plans'],
    queryFn: () => base44.entities.InstallmentPlan.list()
  });

  const [discountForm, setDiscountForm] = useState({
    code: '',
    name: '',
    type: 'percentage',
    value: '',
    applies_to: 'all',
    valid_from: '',
    valid_until: '',
    max_uses: ''
  });

  const [emailTemplate, setEmailTemplate] = useState(
    `Dear {parent_name},

We were unable to process your scheduled payment of {amount} for your camp registration.

Please update your payment method in your parent dashboard to avoid any interruption to your camper's registration.

If you have any questions, please don't hesitate to contact us.

Thank you,
Camp Team`
  );

  const createDiscountMutation = useMutation({
    mutationFn: (data) => base44.entities.Discount.create(data),
    onSuccess: () => {
      queryClient.invalidateQueries(['admin-discounts']);
      setIsDialogOpen(false);
    }
  });

  const handleSubmitDiscount = () => {
    createDiscountMutation.mutate({
      ...discountForm,
      value: parseFloat(discountForm.value),
      max_uses: discountForm.max_uses ? parseInt(discountForm.max_uses) : null,
      is_active: true,
      times_used: 0
    });
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-gray-900">Discounts & Fees</h1>
      </div>

      <Tabs value={activeTab} onValueChange={setActiveTab}>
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

        <TabsContent value="discounts" className="space-y-4">
          <div className="flex justify-end">
            <Button 
              className="bg-orange-500 hover:bg-orange-600"
              onClick={() => setIsDialogOpen(true)}
            >
              <Plus className="w-4 h-4 mr-2" />
              Add Discount
            </Button>
          </div>

          <Card className="border-0 shadow-md">
            <CardContent className="p-0">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Code</TableHead>
                    <TableHead>Name</TableHead>
                    <TableHead>Type</TableHead>
                    <TableHead>Value</TableHead>
                    <TableHead>Usage</TableHead>
                    <TableHead>Valid Until</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead className="w-20"></TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {discounts.map(discount => (
                    <TableRow key={discount.id}>
                      <TableCell>
                        <code className="px-2 py-1 bg-slate-100 rounded text-sm font-mono">
                          {discount.code}
                        </code>
                      </TableCell>
                      <TableCell className="font-medium">{discount.name}</TableCell>
                      <TableCell>
                        <Badge variant="outline">
                          {discount.type === 'percentage' ? 'Percentage' : 
                           discount.type === 'fixed_amount' ? 'Fixed' : 'Sibling'}
                        </Badge>
                      </TableCell>
                      <TableCell className="font-semibold">
                        {discount.type === 'percentage' ? `${discount.value}%` : `$${discount.value}`}
                      </TableCell>
                      <TableCell>
                        {discount.times_used || 0} / {discount.max_uses || '∞'}
                      </TableCell>
                      <TableCell className="text-gray-500">
                        {discount.valid_until ? format(parseISO(discount.valid_until), 'MMM d, yyyy') : 'No limit'}
                      </TableCell>
                      <TableCell>
                        <Badge variant={discount.is_active ? 'default' : 'secondary'}>
                          {discount.is_active ? 'Active' : 'Inactive'}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        <Button variant="ghost" size="icon">
                          <Edit2 className="w-4 h-4" />
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>

              {discounts.length === 0 && (
                <div className="text-center py-12 text-gray-500">
                  <Percent className="w-12 h-12 mx-auto mb-3 text-gray-300" />
                  <p>No discount codes created yet</p>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="installments" className="space-y-4">
          {/* Installment Plans Info */}
          <Card className="border-0 shadow-md">
            <CardHeader>
              <CardTitle className="text-lg flex items-center gap-2">
                <Calendar className="w-5 h-5 text-slate-500" />
                Default Installment Schedule
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-4 gap-4">
                {[
                  { label: 'On Registration', percent: 25, date: 'Immediate' },
                  { label: 'May 1st', percent: 25, date: 'May 1, 2025' },
                  { label: 'June 1st', percent: 25, date: 'June 1, 2025' },
                  { label: 'July 1st', percent: 25, date: 'July 1, 2025' }
                ].map((inst, i) => (
                  <div key={i} className="p-4 bg-slate-50 rounded-lg text-center">
                    <div className="text-2xl font-bold text-slate-800">{inst.percent}%</div>
                    <div className="text-sm text-slate-500">{inst.label}</div>
                    <div className="text-xs text-slate-400 mt-1">{inst.date}</div>
                  </div>
                ))}
              </div>

              <div className="mt-6 p-4 bg-amber-50 border border-amber-200 rounded-lg">
                <div className="flex items-start gap-3">
                  <Clock className="w-5 h-5 text-amber-600 mt-0.5" />
                  <div>
                    <h4 className="font-semibold text-amber-800">Auto-Retry on Failure</h4>
                    <p className="text-sm text-amber-700 mt-1">
                      Failed payments will be retried automatically for 3 days. 
                      After 3 failed attempts, an email notification will be sent to the parent.
                    </p>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Email Template */}
          <Card className="border-0 shadow-md">
            <CardHeader>
              <div className="flex items-center justify-between">
                <CardTitle className="text-lg flex items-center gap-2">
                  <Mail className="w-5 h-5 text-slate-500" />
                  Payment Failed Email Template
                </CardTitle>
                <Button variant="outline" size="sm" onClick={() => setEmailTemplateOpen(true)}>
                  <Edit2 className="w-4 h-4 mr-2" />
                  Edit Template
                </Button>
              </div>
            </CardHeader>
            <CardContent>
              <div className="p-4 bg-gray-50 rounded-lg">
                <pre className="text-sm text-gray-600 whitespace-pre-wrap font-sans">
                  {emailTemplate}
                </pre>
              </div>
              <div className="mt-3 text-xs text-gray-400">
                Available variables: {'{parent_name}'}, {'{amount}'}, {'{due_date}'}, {'{camper_name}'}
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      {/* Add Discount Dialog */}
      <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Create Discount Code</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Code</Label>
                <Input
                  placeholder="SUMMER2025"
                  value={discountForm.code}
                  onChange={(e) => setDiscountForm({ ...discountForm, code: e.target.value.toUpperCase() })}
                />
              </div>
              <div className="space-y-2">
                <Label>Name</Label>
                <Input
                  placeholder="Summer Early Bird"
                  value={discountForm.name}
                  onChange={(e) => setDiscountForm({ ...discountForm, name: e.target.value })}
                />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Type</Label>
                <select
                  className="w-full border rounded-md px-3 py-2"
                  value={discountForm.type}
                  onChange={(e) => setDiscountForm({ ...discountForm, type: e.target.value })}
                >
                  <option value="percentage">Percentage (%)</option>
                  <option value="fixed_amount">Fixed Amount ($)</option>
                  <option value="sibling">Sibling Discount</option>
                </select>
              </div>
              <div className="space-y-2">
                <Label>Value</Label>
                <Input
                  type="number"
                  placeholder={discountForm.type === 'percentage' ? '15' : '50'}
                  value={discountForm.value}
                  onChange={(e) => setDiscountForm({ ...discountForm, value: e.target.value })}
                />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Valid From</Label>
                <Input
                  type="date"
                  value={discountForm.valid_from}
                  onChange={(e) => setDiscountForm({ ...discountForm, valid_from: e.target.value })}
                />
              </div>
              <div className="space-y-2">
                <Label>Valid Until</Label>
                <Input
                  type="date"
                  value={discountForm.valid_until}
                  onChange={(e) => setDiscountForm({ ...discountForm, valid_until: e.target.value })}
                />
              </div>
            </div>
            <div className="space-y-2">
              <Label>Max Uses (leave empty for unlimited)</Label>
              <Input
                type="number"
                placeholder="100"
                value={discountForm.max_uses}
                onChange={(e) => setDiscountForm({ ...discountForm, max_uses: e.target.value })}
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsDialogOpen(false)}>
              Cancel
            </Button>
            <Button 
              onClick={handleSubmitDiscount}
              className="bg-orange-500 hover:bg-orange-600"
            >
              Create Discount
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Email Template Dialog */}
      <Dialog open={emailTemplateOpen} onOpenChange={setEmailTemplateOpen}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>Edit Payment Failed Email Template</DialogTitle>
          </DialogHeader>
          <div className="py-4">
            <Textarea
              className="h-64 font-mono text-sm"
              value={emailTemplate}
              onChange={(e) => setEmailTemplate(e.target.value)}
            />
            <div className="mt-3 text-xs text-gray-400">
              Available variables: {'{parent_name}'}, {'{amount}'}, {'{due_date}'}, {'{camper_name}'}
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setEmailTemplateOpen(false)}>
              Cancel
            </Button>
            <Button 
              onClick={() => setEmailTemplateOpen(false)}
              className="bg-orange-500 hover:bg-orange-600"
            >
              Save Template
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}