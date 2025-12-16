import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import { Switch } from '@/components/ui/switch';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Bell, Plus, Edit2, Trash2, Clock, Mail, AlertCircle } from 'lucide-react';
import { toast } from 'sonner';

export default function PaymentRemindersManager() {
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingReminder, setEditingReminder] = useState(null);
  const [formData, setFormData] = useState({
    reminder_type: 'before_due',
    days_offset: -7,
    email_subject: '',
    email_body: '',
    is_active: true,
    send_time: '09:00'
  });

  const queryClient = useQueryClient();

  const { data: reminders = [] } = useQuery({
    queryKey: ['payment-reminders'],
    queryFn: () => base44.entities.PaymentReminderConfig.list('-created_date')
  });

  const { data: orders = [] } = useQuery({
    queryKey: ['outstanding-orders'],
    queryFn: async () => {
      const allOrders = await base44.entities.Order.list();
      return allOrders.filter(o => o.payment_status !== 'paid' && o.total > 0);
    }
  });

  const createReminderMutation = useMutation({
    mutationFn: (data) => base44.entities.PaymentReminderConfig.create(data),
    onSuccess: () => {
      queryClient.invalidateQueries(['payment-reminders']);
      toast.success('Payment reminder created');
      resetForm();
    }
  });

  const updateReminderMutation = useMutation({
    mutationFn: ({ id, data }) => base44.entities.PaymentReminderConfig.update(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries(['payment-reminders']);
      toast.success('Payment reminder updated');
      resetForm();
    }
  });

  const deleteReminderMutation = useMutation({
    mutationFn: (id) => base44.entities.PaymentReminderConfig.delete(id),
    onSuccess: () => {
      queryClient.invalidateQueries(['payment-reminders']);
      toast.success('Payment reminder deleted');
    }
  });

  const sendTestEmailMutation = useMutation({
    mutationFn: async ({ email, subject, body }) => {
      await base44.integrations.Core.SendEmail({ to: email, subject, body });
    },
    onSuccess: () => {
      toast.success('Test email sent');
    }
  });

  const resetForm = () => {
    setFormData({
      reminder_type: 'before_due',
      days_offset: -7,
      email_subject: '',
      email_body: '',
      is_active: true,
      send_time: '09:00'
    });
    setEditingReminder(null);
    setDialogOpen(false);
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (editingReminder) {
      updateReminderMutation.mutate({ id: editingReminder.id, data: formData });
    } else {
      createReminderMutation.mutate(formData);
    }
  };

  const handleEdit = (reminder) => {
    setEditingReminder(reminder);
    setFormData({
      reminder_type: reminder.reminder_type,
      days_offset: reminder.days_offset,
      email_subject: reminder.email_subject,
      email_body: reminder.email_body,
      is_active: reminder.is_active,
      send_time: reminder.send_time || '09:00'
    });
    setDialogOpen(true);
  };

  const handleDelete = (id) => {
    if (confirm('Delete this payment reminder?')) {
      deleteReminderMutation.mutate(id);
    }
  };

  const insertPlaceholder = (placeholder) => {
    setFormData({
      ...formData,
      email_body: formData.email_body + `{{${placeholder}}}`
    });
  };

  const getReminderLabel = (reminder) => {
    if (reminder.reminder_type === 'before_due') {
      return `${Math.abs(reminder.days_offset)} days before due date`;
    } else if (reminder.reminder_type === 'on_due') {
      return 'On due date';
    } else {
      return `${reminder.days_offset} days after due date`;
    }
  };

  const placeholders = [
    { key: 'parent_name', label: 'Parent Name' },
    { key: 'parent_email', label: 'Parent Email' },
    { key: 'balance_amount', label: 'Balance Amount' },
    { key: 'due_date', label: 'Due Date' },
    { key: 'order_number', label: 'Order Number' },
    { key: 'camp_name', label: 'Camp Name' }
  ];

  const totalOutstanding = orders.reduce((sum, o) => sum + (o.total || 0), 0);
  const clientsWithBalance = new Set(orders.map(o => o.parent_email)).size;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Payment Reminders</h1>
          <p className="text-sm text-gray-500 mt-1">Automate payment reminder emails for outstanding balances</p>
        </div>
        <Button onClick={() => setDialogOpen(true)} className="bg-green-600 hover:bg-green-700">
          <Plus className="w-4 h-4 mr-2" />
          Create Reminder
        </Button>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-3 gap-4">
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-500">Active Reminders</p>
                <p className="text-2xl font-bold">{reminders.filter(r => r.is_active).length}</p>
              </div>
              <Bell className="w-8 h-8 text-gray-300" />
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-500">Outstanding Balance</p>
                <p className="text-2xl font-bold text-red-600">${totalOutstanding.toFixed(2)}</p>
              </div>
              <AlertCircle className="w-8 h-8 text-gray-300" />
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-500">Clients with Balance</p>
                <p className="text-2xl font-bold">{clientsWithBalance}</p>
              </div>
              <Mail className="w-8 h-8 text-gray-300" />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Reminders List */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Bell className="w-5 h-5" />
            Configured Reminders
          </CardTitle>
        </CardHeader>
        <CardContent>
          {reminders.length > 0 ? (
            <div className="space-y-3">
              {reminders.map(reminder => (
                <div key={reminder.id} className="border rounded-lg p-4 hover:bg-gray-50">
                  <div className="flex items-start justify-between">
                    <div className="flex-1">
                      <div className="flex items-center gap-3 mb-2">
                        <Badge className={
                          reminder.reminder_type === 'before_due' ? 'bg-blue-100 text-blue-700' :
                          reminder.reminder_type === 'on_due' ? 'bg-amber-100 text-amber-700' :
                          'bg-red-100 text-red-700'
                        }>
                          {getReminderLabel(reminder)}
                        </Badge>
                        {reminder.is_active ? (
                          <Badge className="bg-green-100 text-green-700">Active</Badge>
                        ) : (
                          <Badge variant="outline">Inactive</Badge>
                        )}
                        <div className="flex items-center gap-1 text-sm text-gray-500">
                          <Clock className="w-4 h-4" />
                          Send at {reminder.send_time}
                        </div>
                      </div>
                      <p className="font-medium text-gray-900 mb-1">{reminder.email_subject}</p>
                      <p className="text-sm text-gray-600 line-clamp-2">{reminder.email_body}</p>
                    </div>
                    <div className="flex gap-2 ml-4">
                      <Button variant="ghost" size="sm" onClick={() => handleEdit(reminder)}>
                        <Edit2 className="w-4 h-4" />
                      </Button>
                      <Button variant="ghost" size="sm" onClick={() => handleDelete(reminder.id)}>
                        <Trash2 className="w-4 h-4 text-red-600" />
                      </Button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="text-center py-12 text-gray-500">
              <Bell className="w-12 h-12 mx-auto mb-3 text-gray-300" />
              <p>No payment reminders configured yet</p>
              <Button onClick={() => setDialogOpen(true)} className="mt-4">
                Create Your First Reminder
              </Button>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Create/Edit Dialog */}
      <Dialog open={dialogOpen} onOpenChange={(open) => !open && resetForm()}>
        <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{editingReminder ? 'Edit' : 'Create'} Payment Reminder</DialogTitle>
          </DialogHeader>

          <form onSubmit={handleSubmit} className="space-y-6">
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Reminder Type *</Label>
                <Select 
                  value={formData.reminder_type} 
                  onValueChange={(value) => {
                    setFormData({ 
                      ...formData, 
                      reminder_type: value,
                      days_offset: value === 'before_due' ? -7 : value === 'on_due' ? 0 : 7
                    });
                  }}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="before_due">Before Due Date</SelectItem>
                    <SelectItem value="on_due">On Due Date</SelectItem>
                    <SelectItem value="after_due">After Due Date</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label>Days Offset *</Label>
                <Input
                  type="number"
                  value={formData.days_offset}
                  onChange={(e) => setFormData({ ...formData, days_offset: parseInt(e.target.value) })}
                  placeholder={formData.reminder_type === 'before_due' ? '-7' : '7'}
                  disabled={formData.reminder_type === 'on_due'}
                />
                <p className="text-xs text-gray-500">
                  {formData.reminder_type === 'before_due' && 'Negative number (e.g., -7 for 7 days before)'}
                  {formData.reminder_type === 'on_due' && 'Automatically set to 0'}
                  {formData.reminder_type === 'after_due' && 'Positive number (e.g., 7 for 7 days after)'}
                </p>
              </div>

              <div className="space-y-2">
                <Label>Send Time *</Label>
                <Input
                  type="time"
                  value={formData.send_time}
                  onChange={(e) => setFormData({ ...formData, send_time: e.target.value })}
                />
              </div>

              <div className="space-y-2">
                <Label>Status</Label>
                <div className="flex items-center gap-2 h-10">
                  <Switch
                    checked={formData.is_active}
                    onCheckedChange={(checked) => setFormData({ ...formData, is_active: checked })}
                  />
                  <span className="text-sm">{formData.is_active ? 'Active' : 'Inactive'}</span>
                </div>
              </div>
            </div>

            <div className="space-y-2">
              <Label>Email Subject *</Label>
              <Input
                placeholder="Payment Reminder: Outstanding Balance"
                value={formData.email_subject}
                onChange={(e) => setFormData({ ...formData, email_subject: e.target.value })}
                required
              />
            </div>

            <div className="space-y-2">
              <Label>Email Body *</Label>
              <Textarea
                placeholder="Dear {{parent_name}},&#10;&#10;This is a reminder that you have an outstanding balance of ${{balance_amount}}..."
                value={formData.email_body}
                onChange={(e) => setFormData({ ...formData, email_body: e.target.value })}
                className="h-48 font-mono text-sm"
                required
              />
              <div className="flex flex-wrap gap-2 mt-2">
                <p className="text-xs text-gray-500 w-full mb-1">Insert placeholders:</p>
                {placeholders.map(p => (
                  <Button
                    key={p.key}
                    type="button"
                    variant="outline"
                    size="sm"
                    className="text-xs"
                    onClick={() => insertPlaceholder(p.key)}
                  >
                    {p.label}
                  </Button>
                ))}
              </div>
            </div>

            <DialogFooter>
              <Button type="button" variant="outline" onClick={resetForm}>
                Cancel
              </Button>
              <Button
                type="submit"
                disabled={createReminderMutation.isPending || updateReminderMutation.isPending}
                className="bg-green-600 hover:bg-green-700"
              >
                {editingReminder ? 'Update' : 'Create'} Reminder
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}