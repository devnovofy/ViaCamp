import React, { useState } from 'react';
import { base44 } from '@/api/base44Client';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { toast } from 'sonner';
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter
} from '@/components/ui/dialog';
import { FileText, Plus, Edit2, Trash2, X } from 'lucide-react';
import { toArray, safeString } from '@/lib/utils';

export default function PoliciesManager() {
  const [policyDialogOpen, setPolicyDialogOpen] = useState(false);
  const [editingPolicy, setEditingPolicy] = useState(null);
  const [policyForm, setPolicyForm] = useState({
    name: '',
    type: 'cancellation',
    content: '',
    applies_to: 'all',
    effective_date: '',
    cancellation_periods: []
  });

  const queryClient = useQueryClient();

  const { data: policiesRaw } = useQuery({
    queryKey: ['policies'],
    queryFn: () => base44.entities.Policy.filter({ is_active: true })
  });
  const policies = toArray(policiesRaw);

  const createPolicyMutation = useMutation({
    mutationFn: (data) => base44.entities.Policy.create(data),
    onSuccess: () => {
      queryClient.invalidateQueries(['policies']);
      setPolicyDialogOpen(false);
      resetForm();
      toast.success('Policy created');
    }
  });

  const updatePolicyMutation = useMutation({
    mutationFn: ({ id, data }) => base44.entities.Policy.update(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries(['policies']);
      setPolicyDialogOpen(false);
      resetForm();
      toast.success('Policy updated');
    }
  });

  const deletePolicyMutation = useMutation({
    mutationFn: (id) => base44.entities.Policy.delete(id),
    onSuccess: () => {
      queryClient.invalidateQueries(['policies']);
      toast.success('Policy deleted');
    }
  });

  const resetForm = () => {
    setPolicyForm({
      name: '',
      type: 'cancellation',
      content: '',
      applies_to: 'all',
      effective_date: '',
      cancellation_periods: []
    });
    setEditingPolicy(null);
  };

  const openPolicyDialog = (policy = null) => {
    if (policy) {
      setEditingPolicy(policy);
      setPolicyForm({
        name: policy.name,
        type: policy.type,
        content: policy.content,
        applies_to: policy.applies_to || 'all',
        effective_date: policy.effective_date || '',
        cancellation_periods: policy.cancellation_periods || []
      });
    }
    setPolicyDialogOpen(true);
  };

  const handleSubmit = () => {
    const data = { ...policyForm };
    
    if (editingPolicy) {
      updatePolicyMutation.mutate({ id: editingPolicy.id, data });
    } else {
      createPolicyMutation.mutate(data);
    }
  };

  const addCancellationPeriod = () => {
    setPolicyForm({
      ...policyForm,
      cancellation_periods: [
        ...policyForm.cancellation_periods,
        {
          days_before_activity: 1,
          refund_type: 'percentage',
          refund_value: 0,
          administrative_fee_type: 'none',
          administrative_fee_value: 0,
          taxes_for_admin_fee: 'not_included'
        }
      ]
    });
  };

  const removeCancellationPeriod = (index) => {
    setPolicyForm({
      ...policyForm,
      cancellation_periods: policyForm.cancellation_periods.filter((_, i) => i !== index)
    });
  };

  const updateCancellationPeriod = (index, field, value) => {
    const updated = [...policyForm.cancellation_periods];
    updated[index] = { ...updated[index], [field]: value };
    setPolicyForm({ ...policyForm, cancellation_periods: updated });
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Policies & Terms</h1>
          <p className="text-sm text-gray-500 mt-1">Manage cancellation, refund policies, and terms & conditions</p>
        </div>
        <Button
          onClick={() => openPolicyDialog()}
          className="bg-orange-500 hover:bg-orange-600"
        >
          <Plus className="w-4 h-4 mr-2" />
          Add Policy
        </Button>
      </div>

      <div className="grid grid-cols-1 gap-4">
        {policies.map(policy => (
          <Card key={policy.id} className="border-0 shadow-md">
            <CardContent className="p-6">
              <div className="flex items-start justify-between">
                <div className="flex-1">
                  <div className="flex items-center gap-3 mb-2">
                    <h3 className="text-lg font-semibold">{policy.name}</h3>
                    <Badge variant={
                      policy.type === 'cancellation' ? 'default' :
                      policy.type === 'refund' ? 'secondary' : 'outline'
                    }>
                      {policy.type.replace('_', ' ')}
                    </Badge>
                    <Badge variant="outline">
                      {policy.applies_to === 'all' ? 'All items' : policy.applies_to}
                    </Badge>
                  </div>
                  <p className="text-sm text-gray-600 mb-3 whitespace-pre-wrap">
                    {safeString(policy.content).slice(0, 200)}{safeString(policy.content).length > 200 ? '...' : ''}
                  </p>
                  {policy.cancellation_periods?.length > 0 && (
                    <div className="mt-3 p-3 bg-blue-50 rounded-lg">
                      <p className="text-xs font-medium text-blue-900 mb-2">
                        Automated Cancellation Rules ({policy.cancellation_periods.length})
                      </p>
                      <div className="space-y-1">
                        {policy.cancellation_periods.map((period, idx) => (
                          <p key={idx} className="text-xs text-blue-700">
                            • {period.days_before_activity} days before: {period.refund_value}{period.refund_type === 'percentage' ? '%' : '$'} {period.refund_type}
                            {period.administrative_fee_type !== 'none' && ` (+ ${period.administrative_fee_value}${period.administrative_fee_type === 'percentage' ? '%' : '$'} admin fee)`}
                          </p>
                        ))}
                      </div>
                    </div>
                  )}
                  {policy.effective_date && (
                    <p className="text-xs text-gray-500 mt-2">
                      Effective: {new Date(policy.effective_date).toLocaleDateString()}
                    </p>
                  )}
                </div>
                <div className="flex gap-2 ml-4">
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => openPolicyDialog(policy)}
                  >
                    <Edit2 className="w-4 h-4" />
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => {
                      if (confirm(`Delete ${policy.name}?`)) {
                        deletePolicyMutation.mutate(policy.id);
                      }
                    }}
                    className="text-red-600"
                  >
                    <Trash2 className="w-4 h-4" />
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>
        ))}

        {policies.length === 0 && (
          <Card className="border-0 shadow-md">
            <CardContent className="p-12 text-center text-gray-500">
              <FileText className="w-12 h-12 mx-auto mb-3 text-gray-300" />
              <p className="font-medium">No policies configured</p>
              <p className="text-sm mt-1">Add cancellation, refund, or terms & conditions policies</p>
            </CardContent>
          </Card>
        )}
      </div>

      {/* Policy Dialog */}
      <Dialog open={policyDialogOpen} onOpenChange={(open) => {
        setPolicyDialogOpen(open);
        if (!open) resetForm();
      }}>
        <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{editingPolicy ? 'Edit Policy' : 'Add Policy'}</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Policy Name *</Label>
                <Input
                  placeholder="e.g., Cancellation Policy"
                  value={policyForm.name}
                  onChange={(e) => setPolicyForm({ ...policyForm, name: e.target.value })}
                />
              </div>
              <div className="space-y-2">
                <Label>Type *</Label>
                <Select
                  value={policyForm.type}
                  onValueChange={(v) => setPolicyForm({ ...policyForm, type: v })}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="cancellation">Cancellation Policy</SelectItem>
                    <SelectItem value="refund">Refund Policy</SelectItem>
                    <SelectItem value="terms_and_conditions">Terms & Conditions</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Applies To</Label>
                <Select
                  value={policyForm.applies_to}
                  onValueChange={(v) => setPolicyForm({ ...policyForm, applies_to: v })}
                >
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
              <div className="space-y-2">
                <Label>Effective Date</Label>
                <Input
                  type="date"
                  value={policyForm.effective_date}
                  onChange={(e) => setPolicyForm({ ...policyForm, effective_date: e.target.value })}
                />
              </div>
            </div>

            <div className="space-y-2">
              <Label>Policy Content *</Label>
              <Textarea
                placeholder="Enter the full policy text that parents will see..."
                value={policyForm.content}
                onChange={(e) => setPolicyForm({ ...policyForm, content: e.target.value })}
                className="h-32"
              />
            </div>

            {policyForm.type === 'cancellation' && (
              <div className="border-t pt-4 space-y-4">
                <div className="flex items-center justify-between">
                  <div>
                    <Label>Automated Cancellation Rules</Label>
                    <p className="text-xs text-gray-500 mt-1">Define refund amounts based on days before activity</p>
                  </div>
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={addCancellationPeriod}
                  >
                    <Plus className="w-4 h-4 mr-1" />
                    Add Period
                  </Button>
                </div>

                {policyForm.cancellation_periods.map((period, index) => (
                  <Card key={index} className="border p-4">
                    <div className="flex items-start justify-between mb-3">
                      <h4 className="font-medium">Cancellation Period #{index + 1}</h4>
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={() => removeCancellationPeriod(index)}
                      >
                        <X className="w-4 h-4" />
                      </Button>
                    </div>
                    <div className="space-y-3">
                      <div className="space-y-2">
                        <Label>Days Before Activity Start</Label>
                        <Input
                          type="number"
                          value={period.days_before_activity}
                          onChange={(e) => updateCancellationPeriod(index, 'days_before_activity', parseFloat(e.target.value))}
                        />
                      </div>
                      <div className="grid grid-cols-2 gap-4">
                        <div className="space-y-2">
                          <Label>Refund Type</Label>
                          <Select
                            value={period.refund_type}
                            onValueChange={(v) => updateCancellationPeriod(index, 'refund_type', v)}
                          >
                            <SelectTrigger>
                              <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="percentage">Percentage</SelectItem>
                              <SelectItem value="fixed_amount">Fixed Amount</SelectItem>
                              <SelectItem value="credit">Credit</SelectItem>
                            </SelectContent>
                          </Select>
                        </div>
                        <div className="space-y-2">
                          <Label>Refund Amount</Label>
                          <Input
                            type="number"
                            value={period.refund_value}
                            onChange={(e) => updateCancellationPeriod(index, 'refund_value', parseFloat(e.target.value))}
                            placeholder={period.refund_type === 'percentage' ? '0-100' : '0.00'}
                          />
                        </div>
                      </div>
                      <div className="grid grid-cols-2 gap-4">
                        <div className="space-y-2">
                          <Label>Administrative Fee Type</Label>
                          <Select
                            value={period.administrative_fee_type}
                            onValueChange={(v) => updateCancellationPeriod(index, 'administrative_fee_type', v)}
                          >
                            <SelectTrigger>
                              <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="none">None</SelectItem>
                              <SelectItem value="percentage">Percentage</SelectItem>
                              <SelectItem value="fixed_amount">Fixed Amount</SelectItem>
                            </SelectContent>
                          </Select>
                        </div>
                        {period.administrative_fee_type !== 'none' && (
                          <div className="space-y-2">
                            <Label>Administrative Fee Value</Label>
                            <Input
                              type="number"
                              value={period.administrative_fee_value}
                              onChange={(e) => updateCancellationPeriod(index, 'administrative_fee_value', parseFloat(e.target.value))}
                              placeholder={period.administrative_fee_type === 'percentage' ? '0-100' : '0.00'}
                            />
                          </div>
                        )}
                      </div>
                      {period.administrative_fee_type !== 'none' && (
                        <div className="space-y-2">
                          <Label>Taxes for Administrative Fee</Label>
                          <Select
                            value={period.taxes_for_admin_fee}
                            onValueChange={(v) => updateCancellationPeriod(index, 'taxes_for_admin_fee', v)}
                          >
                            <SelectTrigger>
                              <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="included">Taxes Included</SelectItem>
                              <SelectItem value="not_included">Taxes Not Included</SelectItem>
                              <SelectItem value="waived">Taxes Waived</SelectItem>
                            </SelectContent>
                          </Select>
                        </div>
                      )}
                    </div>
                  </Card>
                ))}
              </div>
            )}
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => {
              setPolicyDialogOpen(false);
              resetForm();
            }}>
              Cancel
            </Button>
            <Button
              onClick={handleSubmit}
              disabled={!policyForm.name || !policyForm.content}
              className="bg-orange-500 hover:bg-orange-600"
            >
              {editingPolicy ? 'Update Policy' : 'Create Policy'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}