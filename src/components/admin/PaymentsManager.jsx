import React, { useState } from 'react';
import { base44 } from '@/api/base44Client';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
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
import { CreditCard, Plus, Edit2, Trash2, CheckCircle, XCircle } from 'lucide-react';

export default function PaymentsManager() {
  const [taxDialogOpen, setTaxDialogOpen] = useState(false);
  const [editingTax, setEditingTax] = useState(null);
  const [taxForm, setTaxForm] = useState({
    name: '',
    percent: '',
    applied_to_activities: true,
    applied_to_memberships: true,
    applied_to_merchandise: true,
    applied_to_multipasses: true,
    applied_after_previous: false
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
      return orgs[0] || null;
    }
  });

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

  const handleSaveSettings = () => {
    saveSettingsMutation.mutate(paymentSettings);
  };

  React.useEffect(() => {
    if (organization?.payment_settings) {
      setPaymentSettings(organization.payment_settings);
    }
  }, [organization]);

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold text-gray-900">Payments</h1>

      {/* Payment Methods */}
      <Card className="border-0 shadow-md">
        <CardHeader>
          <CardTitle>Payment Methods</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-center gap-3">
            <Checkbox
              checked={paymentSettings.credit_cards_enabled}
              onCheckedChange={(checked) => 
                setPaymentSettings({ ...paymentSettings, credit_cards_enabled: checked })
              }
            />
            <Label>Credit cards</Label>
          </div>
          <div className="flex items-center gap-3">
            <Checkbox
              checked={paymentSettings.echecks_enabled}
              onCheckedChange={(checked) => 
                setPaymentSettings({ ...paymentSettings, echecks_enabled: checked })
              }
            />
            <Label>eChecks</Label>
          </div>
          <div className="flex items-center gap-3">
            <Checkbox
              checked={paymentSettings.offline_payment_enabled}
              onCheckedChange={(checked) => 
                setPaymentSettings({ ...paymentSettings, offline_payment_enabled: checked })
              }
            />
            <Label>Offline payment (Check/Cash/etc.)</Label>
          </div>
        </CardContent>
      </Card>

      {/* Sales Taxes */}
      <Card className="border-0 shadow-md">
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle>Sales Taxes</CardTitle>
            <Button
              onClick={() => setTaxDialogOpen(true)}
              className="bg-orange-500 hover:bg-orange-600"
            >
              <Plus className="w-4 h-4 mr-2" />
              Add Tax
            </Button>
          </div>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Name</TableHead>
                <TableHead>Percent</TableHead>
                <TableHead>Applied after previous</TableHead>
                <TableHead>Activities</TableHead>
                <TableHead>Memberships</TableHead>
                <TableHead>Merchandise</TableHead>
                <TableHead>Multipasses</TableHead>
                <TableHead></TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              <TableRow>
                <TableCell>GST</TableCell>
                <TableCell>5%</TableCell>
                <TableCell className="text-center">
                  <XCircle className="w-5 h-5 text-red-500 mx-auto" />
                </TableCell>
                <TableCell className="text-center">
                  <CheckCircle className="w-5 h-5 text-green-600 mx-auto" />
                </TableCell>
                <TableCell className="text-center">
                  <CheckCircle className="w-5 h-5 text-green-600 mx-auto" />
                </TableCell>
                <TableCell className="text-center">
                  <CheckCircle className="w-5 h-5 text-green-600 mx-auto" />
                </TableCell>
                <TableCell className="text-center">
                  <CheckCircle className="w-5 h-5 text-green-600 mx-auto" />
                </TableCell>
                <TableCell>
                  <Button variant="ghost" size="sm">Modify</Button>
                </TableCell>
              </TableRow>
              <TableRow>
                <TableCell>QST</TableCell>
                <TableCell>9.975%</TableCell>
                <TableCell className="text-center">
                  <XCircle className="w-5 h-5 text-red-500 mx-auto" />
                </TableCell>
                <TableCell className="text-center">
                  <CheckCircle className="w-5 h-5 text-green-600 mx-auto" />
                </TableCell>
                <TableCell className="text-center">
                  <CheckCircle className="w-5 h-5 text-green-600 mx-auto" />
                </TableCell>
                <TableCell className="text-center">
                  <CheckCircle className="w-5 h-5 text-green-600 mx-auto" />
                </TableCell>
                <TableCell className="text-center">
                  <CheckCircle className="w-5 h-5 text-green-600 mx-auto" />
                </TableCell>
                <TableCell>
                  <Button variant="ghost" size="sm">Modify</Button>
                </TableCell>
              </TableRow>
            </TableBody>
          </Table>

          <div className="mt-4 flex items-center gap-3">
            <Checkbox id="taxable-portion" />
            <Label htmlFor="taxable-portion">
              Allow to specify taxable amount (available for merchandise only)
            </Label>
          </div>
        </CardContent>
      </Card>

      {/* Client Balances */}
      <Card className="border-0 shadow-md">
        <CardHeader>
          <CardTitle>Client Balances</CardTitle>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="space-y-4">
            <div className="font-medium">Online payments</div>
            <div className="flex items-center gap-3">
              <Checkbox
                checked={paymentSettings.online_payments_enabled}
                onCheckedChange={(checked) => 
                  setPaymentSettings({ ...paymentSettings, online_payments_enabled: checked })
                }
              />
              <Label>Enable my clients to pay their outstanding balance online</Label>
            </div>

            {paymentSettings.online_payments_enabled && (
              <RadioGroup
                value={paymentSettings.full_payment_required ? 'full' : 'partial'}
                onValueChange={(value) => 
                  setPaymentSettings({ ...paymentSettings, full_payment_required: value === 'full' })
                }
                className="ml-6 space-y-2"
              >
                <div className="flex items-center gap-2">
                  <RadioGroupItem value="full" id="full" />
                  <Label htmlFor="full">Clients must pay the full amount due</Label>
                </div>
                <div className="flex items-center gap-2">
                  <RadioGroupItem value="partial" id="partial" />
                  <Label htmlFor="partial">Clients may choose the amount to pay, up to the full amount</Label>
                </div>
              </RadioGroup>
            )}
          </div>

          <div className="space-y-4 border-t pt-4">
            <div className="font-medium">Upcoming payments: Installments & recurring billing</div>
            <div className="flex items-center gap-3">
              <Checkbox
                checked={paymentSettings.auto_use_credit_balance}
                onCheckedChange={(checked) => 
                  setPaymentSettings({ ...paymentSettings, auto_use_credit_balance: checked })
                }
              />
              <Label>Use client's credit balance automatically</Label>
            </div>
          </div>

          <div className="space-y-4 border-t pt-4">
            <div className="font-medium">Methods of payment</div>
            <RadioGroup
              value={paymentSettings.payment_methods_allowed}
              onValueChange={(value) => 
                setPaymentSettings({ ...paymentSettings, payment_methods_allowed: value })
              }
              className="space-y-2"
            >
              <div className="flex items-center gap-2">
                <RadioGroupItem value="cards_and_echecks" id="cards_and_echecks" />
                <Label htmlFor="cards_and_echecks">Credit cards and eChecks</Label>
              </div>
              <div className="flex items-center gap-2">
                <RadioGroupItem value="cards_only" id="cards_only" />
                <Label htmlFor="cards_only">Credit cards only</Label>
              </div>
              <div className="flex items-center gap-2">
                <RadioGroupItem value="echecks_only" id="echecks_only" />
                <Label htmlFor="echecks_only">eChecks only</Label>
              </div>
            </RadioGroup>
          </div>
        </CardContent>
      </Card>

      <div className="flex justify-end">
        <Button
          onClick={handleSaveSettings}
          disabled={saveSettingsMutation.isPending}
          className="bg-orange-500 hover:bg-orange-600"
        >
          {saveSettingsMutation.isPending ? 'Saving...' : 'Save'}
        </Button>
      </div>

      {/* Tax Dialog */}
      <Dialog open={taxDialogOpen} onOpenChange={setTaxDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{editingTax ? 'Edit Tax' : 'Add Tax'}</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label>Tax Name *</Label>
              <Input
                placeholder="e.g., GST, QST"
                value={taxForm.name}
                onChange={(e) => setTaxForm({ ...taxForm, name: e.target.value })}
              />
            </div>
            <div className="space-y-2">
              <Label>Percent *</Label>
              <Input
                type="number"
                step="0.001"
                placeholder="5"
                value={taxForm.percent}
                onChange={(e) => setTaxForm({ ...taxForm, percent: e.target.value })}
              />
            </div>
            <div className="space-y-3">
              <Label>Applied to:</Label>
              <div className="flex items-center gap-3">
                <Checkbox
                  checked={taxForm.applied_to_activities}
                  onCheckedChange={(checked) => 
                    setTaxForm({ ...taxForm, applied_to_activities: checked })
                  }
                />
                <Label>Activities</Label>
              </div>
              <div className="flex items-center gap-3">
                <Checkbox
                  checked={taxForm.applied_to_memberships}
                  onCheckedChange={(checked) => 
                    setTaxForm({ ...taxForm, applied_to_memberships: checked })
                  }
                />
                <Label>Memberships</Label>
              </div>
              <div className="flex items-center gap-3">
                <Checkbox
                  checked={taxForm.applied_to_merchandise}
                  onCheckedChange={(checked) => 
                    setTaxForm({ ...taxForm, applied_to_merchandise: checked })
                  }
                />
                <Label>Merchandise</Label>
              </div>
              <div className="flex items-center gap-3">
                <Checkbox
                  checked={taxForm.applied_to_multipasses}
                  onCheckedChange={(checked) => 
                    setTaxForm({ ...taxForm, applied_to_multipasses: checked })
                  }
                />
                <Label>Multipasses</Label>
              </div>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setTaxDialogOpen(false)}>
              Cancel
            </Button>
            <Button className="bg-orange-500 hover:bg-orange-600">
              {editingTax ? 'Update' : 'Add'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}