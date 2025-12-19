import React, { useState } from 'react';
import { base44 } from '@/api/base44Client';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import PaymentRemindersManager from './PaymentRemindersManager';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Checkbox } from '@/components/ui/checkbox';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { toast } from 'sonner';
import { 
  Table, TableBody, TableCell, TableHead, 
  TableHeader, TableRow 
} from '@/components/ui/table';
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter
} from '@/components/ui/dialog';
import { CreditCard, Plus, Edit2, Trash2, CheckCircle, XCircle, AlertCircle } from 'lucide-react';
import { toArray } from '@/lib/utils';

export default function PaymentsManager() {
  const [taxDialogOpen, setTaxDialogOpen] = useState(false);
  const [editingTax, setEditingTax] = useState(null);
  const [taxForm, setTaxForm] = useState({
    name: '',
    percentage: '',
    applies_to_sessions: true,
    applies_to_merchandise: true,
    applies_to_addons: true,
    compound_tax: false
  });

  const [paymentSettings, setPaymentSettings] = useState({
    credit_cards_enabled: true,
    echecks_enabled: true,
    offline_payment_enabled: false,
    online_payments_enabled: true,
    full_payment_required: true,
    auto_use_credit_balance: false,
    payment_methods_allowed: 'cards_and_echecks'
  });

  const queryClient = useQueryClient();

  const { data: organization } = useQuery({
    queryKey: ['organization-settings'],
    queryFn: async () => {
      const orgs = await base44.entities.Organization.list();
      const arr = toArray(orgs);
      return arr[0] || null;
    }
  });

  const { data: taxRatesRaw } = useQuery({
    queryKey: ['tax-rates'],
    queryFn: () => base44.entities.TaxRate.filter({ is_active: true })
  });
  const taxRates = toArray(taxRatesRaw);

  const saveSettingsMutation = useMutation({
    mutationFn: async (settings) => {
      if (organization) {
        await base44.entities.Organization.update(organization.id, {
          payment_settings: settings
        });
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries(['organization-settings']);
      toast.success('Payment settings saved');
    }
  });

  const createTaxMutation = useMutation({
    mutationFn: (data) => base44.entities.TaxRate.create(data),
    onSuccess: () => {
      queryClient.invalidateQueries(['tax-rates']);
      setTaxDialogOpen(false);
      resetTaxForm();
      toast.success('Tax rate created');
    }
  });

  const updateTaxMutation = useMutation({
    mutationFn: ({ id, data }) => base44.entities.TaxRate.update(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries(['tax-rates']);
      setTaxDialogOpen(false);
      resetTaxForm();
      toast.success('Tax rate updated');
    }
  });

  const deleteTaxMutation = useMutation({
    mutationFn: (id) => base44.entities.TaxRate.delete(id),
    onSuccess: () => {
      queryClient.invalidateQueries(['tax-rates']);
      toast.success('Tax rate deleted');
    }
  });

  const resetTaxForm = () => {
    setTaxForm({
      name: '',
      percentage: '',
      applies_to_sessions: true,
      applies_to_merchandise: true,
      applies_to_addons: true,
      compound_tax: false
    });
    setEditingTax(null);
  };

  const handleSaveSettings = () => {
    saveSettingsMutation.mutate(paymentSettings);
  };

  const openTaxDialog = (tax = null) => {
    if (tax) {
      setEditingTax(tax);
      setTaxForm({
        name: tax.name,
        percentage: tax.percentage.toString(),
        applies_to_sessions: tax.applies_to_sessions,
        applies_to_merchandise: tax.applies_to_merchandise,
        applies_to_addons: tax.applies_to_addons,
        compound_tax: tax.compound_tax
      });
    }
    setTaxDialogOpen(true);
  };

  const handleTaxSubmit = () => {
    const data = {
      ...taxForm,
      percentage: parseFloat(taxForm.percentage)
    };
    
    if (editingTax) {
      updateTaxMutation.mutate({ id: editingTax.id, data });
    } else {
      createTaxMutation.mutate(data);
    }
  };

  React.useEffect(() => {
    if (organization?.payment_settings) {
      setPaymentSettings(organization.payment_settings);
    }
  }, [organization]);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Payment Management</h1>
          <p className="text-sm text-gray-500 mt-1">Manage payment settings and reminders</p>
        </div>
      </div>

      <Tabs defaultValue="settings" className="space-y-6">
        <TabsList>
          <TabsTrigger value="settings">Payment Settings</TabsTrigger>
          <TabsTrigger value="reminders">Payment Reminders</TabsTrigger>
        </TabsList>

        <TabsContent value="settings" className="space-y-6">

      {/* Payment Methods */}
      <Card className="border-0 shadow-md">
        <CardHeader>
          <CardTitle className="text-lg">Accepted Payment Methods</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <p className="text-sm text-gray-600 mb-4">
            Select which payment methods parents can use to pay for camp registrations
          </p>
          <div className="space-y-3">
            <div className="flex items-start gap-3 p-3 bg-gray-50 rounded-lg">
              <Checkbox
                id="credit-cards"
                checked={paymentSettings.credit_cards_enabled}
                onCheckedChange={(checked) => 
                  setPaymentSettings({ ...paymentSettings, credit_cards_enabled: checked })
                }
              />
              <div className="flex-1">
                <Label htmlFor="credit-cards" className="font-medium cursor-pointer">Credit & Debit Cards</Label>
                <p className="text-xs text-gray-500 mt-1">Visa, Mastercard, American Express</p>
              </div>
            </div>
            <div className="flex items-start gap-3 p-3 bg-gray-50 rounded-lg">
              <Checkbox
                id="echecks"
                checked={paymentSettings.echecks_enabled}
                onCheckedChange={(checked) => 
                  setPaymentSettings({ ...paymentSettings, echecks_enabled: checked })
                }
              />
              <div className="flex-1">
                <Label htmlFor="echecks" className="font-medium cursor-pointer">Electronic Checks (ACH)</Label>
                <p className="text-xs text-gray-500 mt-1">Direct bank account payments</p>
              </div>
            </div>
            <div className="flex items-start gap-3 p-3 bg-gray-50 rounded-lg">
              <Checkbox
                id="offline"
                checked={paymentSettings.offline_payment_enabled}
                onCheckedChange={(checked) => 
                  setPaymentSettings({ ...paymentSettings, offline_payment_enabled: checked })
                }
              />
              <div className="flex-1">
                <Label htmlFor="offline" className="font-medium cursor-pointer">Offline Payments</Label>
                <p className="text-xs text-gray-500 mt-1">Cash, check, or other manual payment methods</p>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Tax Configuration */}
      <Card className="border-0 shadow-md">
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle className="text-lg">Tax Configuration</CardTitle>
              <p className="text-sm text-gray-500 mt-1">Set up GST, QST, HST, or other applicable taxes</p>
            </div>
            <Button
              onClick={() => openTaxDialog()}
              className="bg-green-600 hover:bg-green-700"
            >
              <Plus className="w-4 h-4 mr-2" />
              Add Tax
            </Button>
          </div>
        </CardHeader>
        <CardContent>
          {taxRates.length > 0 ? (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Tax Name</TableHead>
                  <TableHead>Rate (%)</TableHead>
                  <TableHead className="text-center">Compound</TableHead>
                  <TableHead className="text-center">Sessions</TableHead>
                  <TableHead className="text-center">Merchandise</TableHead>
                  <TableHead className="text-center">Add-ons</TableHead>
                  <TableHead></TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {taxRates.map(tax => (
                  <TableRow key={tax.id}>
                    <TableCell className="font-medium">{tax.name}</TableCell>
                    <TableCell>{tax.percentage}%</TableCell>
                    <TableCell className="text-center">
                      {tax.compound_tax ? (
                        <CheckCircle className="w-5 h-5 text-green-600 mx-auto" />
                      ) : (
                        <XCircle className="w-5 h-5 text-gray-300 mx-auto" />
                      )}
                    </TableCell>
                    <TableCell className="text-center">
                      {tax.applies_to_sessions ? (
                        <CheckCircle className="w-5 h-5 text-green-600 mx-auto" />
                      ) : (
                        <XCircle className="w-5 h-5 text-gray-300 mx-auto" />
                      )}
                    </TableCell>
                    <TableCell className="text-center">
                      {tax.applies_to_merchandise ? (
                        <CheckCircle className="w-5 h-5 text-green-600 mx-auto" />
                      ) : (
                        <XCircle className="w-5 h-5 text-gray-300 mx-auto" />
                      )}
                    </TableCell>
                    <TableCell className="text-center">
                      {tax.applies_to_addons ? (
                        <CheckCircle className="w-5 h-5 text-green-600 mx-auto" />
                      ) : (
                        <XCircle className="w-5 h-5 text-gray-300 mx-auto" />
                      )}
                    </TableCell>
                    <TableCell>
                      <div className="flex gap-1">
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => openTaxDialog(tax)}
                        >
                          <Edit2 className="w-4 h-4 mr-1" />
                          Edit
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => {
                            if (confirm(`Delete ${tax.name}?`)) {
                              deleteTaxMutation.mutate(tax.id);
                            }
                          }}
                          className="text-red-600 hover:text-red-700"
                        >
                          <Trash2 className="w-4 h-4" />
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          ) : (
            <div className="text-center py-12 text-gray-500">
              <AlertCircle className="w-12 h-12 mx-auto mb-3 text-gray-300" />
              <p className="font-medium">No tax rates configured</p>
              <p className="text-sm mt-1">Add GST, QST, or other applicable taxes for your region</p>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Balance & Payment Options */}
      <Card className="border-0 shadow-md">
        <CardHeader>
          <CardTitle className="text-lg">Outstanding Balance Options</CardTitle>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="space-y-4">
            <div className="flex items-start gap-3 p-3 bg-gray-50 rounded-lg">
              <Checkbox
                id="online-pay"
                checked={paymentSettings.online_payments_enabled}
                onCheckedChange={(checked) => 
                  setPaymentSettings({ ...paymentSettings, online_payments_enabled: checked })
                }
              />
              <div className="flex-1">
                <Label htmlFor="online-pay" className="font-medium cursor-pointer">
                  Allow online balance payments
                </Label>
                <p className="text-xs text-gray-500 mt-1">
                  Parents can pay outstanding balances through their dashboard
                </p>
              </div>
            </div>

            {paymentSettings.online_payments_enabled && (
              <div className="ml-6 space-y-3">
                <RadioGroup
                  value={paymentSettings.full_payment_required ? 'full' : 'partial'}
                  onValueChange={(value) => 
                    setPaymentSettings({ ...paymentSettings, full_payment_required: value === 'full' })
                  }
                >
                  <div className="flex items-start gap-2 p-3 bg-white border rounded-lg">
                    <RadioGroupItem value="full" id="full" className="mt-0.5" />
                    <div>
                      <Label htmlFor="full" className="font-medium cursor-pointer">Require full payment</Label>
                      <p className="text-xs text-gray-500 mt-1">Parents must pay their entire balance</p>
                    </div>
                  </div>
                  <div className="flex items-start gap-2 p-3 bg-white border rounded-lg">
                    <RadioGroupItem value="partial" id="partial" className="mt-0.5" />
                    <div>
                      <Label htmlFor="partial" className="font-medium cursor-pointer">Allow partial payments</Label>
                      <p className="text-xs text-gray-500 mt-1">Parents can choose how much to pay, up to the full balance</p>
                    </div>
                  </div>
                </RadioGroup>
              </div>
            )}
          </div>

          <div className="border-t pt-4">
            <div className="flex items-start gap-3 p-3 bg-gray-50 rounded-lg">
              <Checkbox
                id="auto-credit"
                checked={paymentSettings.auto_use_credit_balance}
                onCheckedChange={(checked) => 
                  setPaymentSettings({ ...paymentSettings, auto_use_credit_balance: checked })
                }
              />
              <div className="flex-1">
                <Label htmlFor="auto-credit" className="font-medium cursor-pointer">
                  Auto-apply account credits
                </Label>
                <p className="text-xs text-gray-500 mt-1">
                  Automatically use available credits toward new purchases and installments
                </p>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      <div className="flex justify-end">
        <Button
          onClick={handleSaveSettings}
          disabled={saveSettingsMutation.isPending}
          className="bg-green-600 hover:bg-green-700"
        >
          {saveSettingsMutation.isPending ? 'Saving...' : 'Save Payment Settings'}
        </Button>
      </div>

      {/* Tax Dialog */}
      <Dialog open={taxDialogOpen} onOpenChange={(open) => {
        setTaxDialogOpen(open);
        if (!open) resetTaxForm();
      }}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{editingTax ? 'Edit Tax Rate' : 'Add Tax Rate'}</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Tax Name *</Label>
                <Input
                  placeholder="e.g., GST, QST, HST"
                  value={taxForm.name}
                  onChange={(e) => setTaxForm({ ...taxForm, name: e.target.value })}
                />
              </div>
              <div className="space-y-2">
                <Label>Rate (%) *</Label>
                <Input
                  type="number"
                  step="0.001"
                  placeholder="5.0"
                  value={taxForm.percentage}
                  onChange={(e) => setTaxForm({ ...taxForm, percentage: e.target.value })}
                />
              </div>
            </div>

            <div className="space-y-3 pt-2">
              <Label>Apply this tax to:</Label>
              <div className="space-y-2">
                <div className="flex items-center gap-3">
                  <Checkbox
                    id="sessions"
                    checked={taxForm.applies_to_sessions}
                    onCheckedChange={(checked) => 
                      setTaxForm({ ...taxForm, applies_to_sessions: checked })
                    }
                  />
                  <Label htmlFor="sessions" className="cursor-pointer">Camp sessions</Label>
                </div>
                <div className="flex items-center gap-3">
                  <Checkbox
                    id="merchandise"
                    checked={taxForm.applies_to_merchandise}
                    onCheckedChange={(checked) => 
                      setTaxForm({ ...taxForm, applies_to_merchandise: checked })
                    }
                  />
                  <Label htmlFor="merchandise" className="cursor-pointer">Merchandise</Label>
                </div>
                <div className="flex items-center gap-3">
                  <Checkbox
                    id="addons"
                    checked={taxForm.applies_to_addons}
                    onCheckedChange={(checked) => 
                      setTaxForm({ ...taxForm, applies_to_addons: checked })
                    }
                  />
                  <Label htmlFor="addons" className="cursor-pointer">Add-ons</Label>
                </div>
              </div>
            </div>

            <div className="border-t pt-4">
              <div className="flex items-start gap-3">
                <Checkbox
                  id="compound"
                  checked={taxForm.compound_tax}
                  onCheckedChange={(checked) => 
                    setTaxForm({ ...taxForm, compound_tax: checked })
                  }
                />
                <div>
                  <Label htmlFor="compound" className="cursor-pointer font-medium">Compound tax</Label>
                  <p className="text-xs text-gray-500 mt-1">
                    Calculate this tax on top of other taxes (e.g., QST calculated on price + GST)
                  </p>
                </div>
              </div>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => {
              setTaxDialogOpen(false);
              resetTaxForm();
            }}>
              Cancel
            </Button>
            <Button
              onClick={handleTaxSubmit}
              disabled={!taxForm.name || !taxForm.percentage || createTaxMutation.isPending || updateTaxMutation.isPending}
              className="bg-green-600 hover:bg-green-700"
            >
              {editingTax ? 'Update Tax' : 'Add Tax'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
        </TabsContent>

        <TabsContent value="reminders">
          <PaymentRemindersManager />
        </TabsContent>
      </Tabs>
    </div>
  );
}