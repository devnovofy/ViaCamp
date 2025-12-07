import React, { useState } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';
import { toast } from 'sonner';
import { Mail, User } from 'lucide-react';

export default function CreateClientDialog({ open, onClose }) {
  const queryClient = useQueryClient();
  const [formData, setFormData] = useState({
    full_name: '',
    email: ''
  });

  const createClientMutation = useMutation({
    mutationFn: async (data) => {
      // Send invitation email using base44 integrations
      await base44.integrations.Core.SendEmail({
        to: data.email,
        subject: 'Welcome to Camp - Complete Your Registration',
        body: `
          <h2>Welcome to Camp!</h2>
          <p>Hello ${data.full_name},</p>
          <p>An administrator has created an account for you. Please click the link below to set up your password and access your parent dashboard:</p>
          <p><a href="${window.location.origin}">Set Up Your Account</a></p>
          <p>Once logged in, you can manage your camper registrations, view schedules, and communicate with staff.</p>
          <br>
          <p>If you have any questions, please don't hesitate to reach out.</p>
        `
      });
      
      return data;
    },
    onSuccess: (data) => {
      toast.success(`Invitation sent to ${data.email}`);
      queryClient.invalidateQueries(['clients']);
      onClose();
      setFormData({ full_name: '', email: '' });
    },
    onError: (error) => {
      toast.error('Failed to send invitation');
      console.error(error);
    }
  });

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!formData.email || !formData.full_name) {
      toast.error('Please fill in all fields');
      return;
    }
    createClientMutation.mutate(formData);
  };

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>Create New Client</DialogTitle>
          <p className="text-sm text-gray-500">
            Send an invitation email to a new parent
          </p>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <Label>Full Name *</Label>
            <div className="relative">
              <User className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
              <Input
                placeholder="John Smith"
                value={formData.full_name}
                onChange={(e) => setFormData({ ...formData, full_name: e.target.value })}
                className="pl-10"
                required
              />
            </div>
          </div>

          <div className="space-y-2">
            <Label>Email Address *</Label>
            <div className="relative">
              <Mail className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
              <Input
                type="email"
                placeholder="parent@example.com"
                value={formData.email}
                onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                className="pl-10"
                required
              />
            </div>
          </div>

          <div className="bg-blue-50 border border-blue-200 rounded-lg p-3">
            <p className="text-sm text-blue-800">
              An invitation email will be sent to this address, allowing the parent to set up their account and password.
            </p>
          </div>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={onClose}>
              Cancel
            </Button>
            <Button 
              type="submit" 
              className="bg-orange-500 hover:bg-orange-600"
              disabled={createClientMutation.isPending}
            >
              {createClientMutation.isPending ? 'Sending...' : 'Send Invitation'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}