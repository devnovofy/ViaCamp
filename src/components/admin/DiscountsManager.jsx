import React, { useState } from 'react';
import { base44 } from '@/api/base44Client';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import { Checkbox } from '@/components/ui/checkbox';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { 
  Table, TableBody, TableCell, TableHead, 
  TableHeader, TableRow 
} from '@/components/ui/table';
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter
} from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { 
  Plus, Edit2, Percent, Calendar, Mail, 
  Trash2, Clock, CheckCircle2
} from 'lucide-react';
import { format, parseISO } from 'date-fns';
import { toArray } from '@/lib/utils';

export default function DiscountsManager() {
  const [activeTab, setActiveTab] = useState('discounts');
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [emailTemplateOpen, setEmailTemplateOpen] = useState(false);
  const queryClient = useQueryClient();

  const { data: discountsRaw } = useQuery({
    queryKey: ['admin-discounts'],
    queryFn: () => base44.entities.Discount.list()
  });

  const { data: sessionsRaw } = useQuery({
    queryKey: ['discount-sessions'],
    queryFn: () => base44.entities.CampSession.list()
  });

  const { data: merchandiseRaw } = useQuery({
    queryKey: ['discount-merchandise'],
    queryFn: () => base44.entities.Merchandise.list()
  });
  const discounts = toArray(discountsRaw);
  const sessions = toArray(sessionsRaw);
  const merchandise = toArray(merchandiseRaw);

  const [discountForm, setDiscountForm] = useState({
    code: '',
    name: '',
    type: 'percentage',
    value: '',
    applies_to: 'all',
    applies_to_session_ids: [],
    applies_to_merchandise_ids: [],
    applies_to_session_types: [],
    auto_apply: false,
    valid_from: '',
    valid_until: '',
    max_uses: ''
  });

  const [emailTemplate, setEmailTemplate] = useState(
    `Dear {parent_name},\n\nWe were unable to process your scheduled payment of {amount} for your camp registration.\n\nPlease update your payment method in your parent dashboard to avoid any interruption to your camper's registration.\n\nIf you have any questions, please don't hesitate to contact us.\n\nThank you,\nCamp Team`
  );

  const createDiscountMutation = useMutation({
    mutationFn: (data) => base44.entities.Discount.create(data),
    onSuccess: () => {
      queryClient.invalidateQueries(['admin-discounts']);
      setIsDialogOpen(false);
      resetForm();
    }
  });

  const resetForm = () => {
    setDiscountForm({
      code: '',
      name: '',
      type: 'percentage',
      value: '',
      applies_to: 'all',
      applies_to_session_ids: [],
      applies_to_merchandise_ids: [],
      applies_to_session_types: [],
      auto_apply: false,
      valid_from: '',
      valid_until: '',
      max_uses: ''
    });
  };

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
                    <TableHead>Applies To</TableHead>
                    <TableHead>Usage</TableHead>
                    <TableHead>Status</TableHead>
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
                        <div className="flex flex-col gap-1">
                          <span className="text-sm capitalize">{discount.applies_to}</span>
                          {discount.auto_apply && (
                            <Badge className="bg-emerald-100 text-emerald-700 w-fit">Auto</Badge>
                          )}
                        </div>
                      </TableCell>
                      <TableCell>
                        {discount.times_used || 0} / {discount.max_uses || '∞'}
                      </TableCell>
                      <TableCell>
                        <Badge variant={discount.is_active ? 'default' : 'secondary'}>
                          {discount.is_active ? 'Active' : 'Inactive'}
                        </Badge>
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
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Create Discount Code</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Code *</Label>
                <Input
                  placeholder="SUMMER2025"
                  value={discountForm.code}
                  onChange={(e) => setDiscountForm({ ...discountForm, code: e.target.value.toUpperCase() })}
                />
              </div>
              <div className="space-y-2">
                <Label>Name *</Label>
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
                <Select value={discountForm.type} onValueChange={(v) => setDiscountForm({ ...discountForm, type: v })}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="percentage">Percentage (%)</SelectItem>
                    <SelectItem value="fixed_amount">Fixed Amount ($)</SelectItem>
                    <SelectItem value="sibling">Sibling Discount</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label>Value *</Label>
                <Input
                  type="number"
                  placeholder={discountForm.type === 'percentage' ? '15' : '50'}
                  value={discountForm.value}
                  onChange={(e) => setDiscountForm({ ...discountForm, value: e.target.value })}
                />
              </div>
            </div>

            <div className="space-y-2">
              <Label>Applies To</Label>
              <Select value={discountForm.applies_to} onValueChange={(v) => setDiscountForm({ ...discountForm, applies_to: v })}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Items</SelectItem>
                  <SelectItem value="sessions">Sessions Only</SelectItem>
                  <SelectItem value="merchandise">Merchandise Only</SelectItem>
                </SelectContent>
              </Select>
            </div>

            {discountForm.applies_to === 'sessions' && (
              <div className="space-y-2">
                <Label>Specific Sessions (Optional)</Label>
                <div className="border rounded-lg p-4 space-y-2 max-h-48 overflow-y-auto">
                  <div className="flex items-center gap-2 mb-2">
                    <Checkbox
                      checked={discountForm.applies_to_session_ids.length === 0}
                      onCheckedChange={(checked) => {
                        if (checked) setDiscountForm({ ...discountForm, applies_to_session_ids: [] });
                      }}
                    />
                    <Label className="font-normal">All Sessions</Label>
                  </div>
                  {sessions.map(session => (
                    <div key={session.id} className="flex items-center gap-2">
                      <Checkbox
                        checked={discountForm.applies_to_session_ids.includes(session.id)}
                        onCheckedChange={(checked) => {
                          if (checked) {
                            setDiscountForm({ ...discountForm, applies_to_session_ids: [...discountForm.applies_to_session_ids, session.id] });
                          } else {
                            setDiscountForm({ ...discountForm, applies_to_session_ids: discountForm.applies_to_session_ids.filter(id => id !== session.id) });
                          }
                        }}
                      />
                      <Label className="font-normal">{session.name} - ${session.price}</Label>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {discountForm.applies_to === 'merchandise' && (
              <div className="space-y-2">
                <Label>Specific Merchandise (Optional)</Label>
                <div className="border rounded-lg p-4 space-y-2 max-h-48 overflow-y-auto">
                  <div className="flex items-center gap-2 mb-2">
                    <Checkbox
                      checked={discountForm.applies_to_merchandise_ids.length === 0}
                      onCheckedChange={(checked) => {
                        if (checked) setDiscountForm({ ...discountForm, applies_to_merchandise_ids: [] });
                      }}
                    />
                    <Label className="font-normal">All Merchandise</Label>
                  </div>
                  {merchandise.map(item => (
                    <div key={item.id} className="flex items-center gap-2">
                      <Checkbox
                        checked={discountForm.applies_to_merchandise_ids.includes(item.id)}
                        onCheckedChange={(checked) => {
                          if (checked) {
                            setDiscountForm({ ...discountForm, applies_to_merchandise_ids: [...discountForm.applies_to_merchandise_ids, item.id] });
                          } else {
                            setDiscountForm({ ...discountForm, applies_to_merchandise_ids: discountForm.applies_to_merchandise_ids.filter(id => id !== item.id) });
                          }
                        }}
                      />
                      <Label className="font-normal">{item.name} - ${item.price}</Label>
                    </div>
                  ))}
                </div>
              </div>
            )}

            <div className="flex items-center gap-2">
              <Checkbox
                checked={discountForm.auto_apply}
                onCheckedChange={(checked) => setDiscountForm({ ...discountForm, auto_apply: checked })}
              />
              <Label className="font-normal">Auto-apply (no code needed)</Label>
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
              <Label>Max Uses</Label>
              <Input
                type="number"
                placeholder="Leave empty for unlimited"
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
              disabled={!discountForm.code || !discountForm.name || !discountForm.value}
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