import React, { useState } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { base44 } from '@/api/base44Client';
import { toast } from 'sonner';
import { Shield, Mail } from 'lucide-react';

export default function TwoFactorVerification({ 
  open, 
  onClose, 
  actionType, 
  pendingData,
  onVerified 
}) {
  const [code, setCode] = useState('');
  const [isSending, setIsSending] = useState(false);
  const [isVerifying, setIsVerifying] = useState(false);
  const [codeSent, setCodeSent] = useState(false);

  const actionNames = {
    email_change: 'Email Address Change',
    medical_update: 'Medical Information Update',
    emergency_contact_change: 'Emergency Contact Change',
    payment_method_change: 'Payment Method Change'
  };

  const handleSendCode = async () => {
    setIsSending(true);
    try {
      await base44.functions.invoke('sendVerificationCode', {
        action_type: actionType,
        pending_data: pendingData
      });
      setCodeSent(true);
      toast.success('Verification code sent to your email');
    } catch (error) {
      toast.error('Failed to send verification code');
      console.error(error);
    } finally {
      setIsSending(false);
    }
  };

  const handleVerify = async () => {
    if (code.length !== 6) {
      toast.error('Please enter a 6-digit code');
      return;
    }

    setIsVerifying(true);
    try {
      const response = await base44.functions.invoke('verifyCode', {
        code,
        action_type: actionType
      });

      if (response.data.success) {
        toast.success('Verification successful');
        onVerified(response.data.verified_data);
        onClose();
      }
    } catch (error) {
      toast.error('Invalid or expired verification code');
      console.error(error);
    } finally {
      setIsVerifying(false);
    }
  };

  React.useEffect(() => {
    if (open && !codeSent) {
      handleSendCode();
    }
  }, [open]);

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Shield className="w-5 h-5 text-green-600" />
            Two-Factor Verification
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-4 py-4">
          <div className="p-4 bg-blue-50 rounded-lg border border-blue-200">
            <div className="flex items-start gap-3">
              <Mail className="w-5 h-5 text-blue-600 mt-0.5" />
              <div>
                <p className="text-sm font-medium text-blue-900">
                  Action: {actionNames[actionType]}
                </p>
                <p className="text-xs text-blue-700 mt-1">
                  A 6-digit verification code has been sent to your email address.
                </p>
              </div>
            </div>
          </div>

          <div className="space-y-2">
            <Label>Enter Verification Code</Label>
            <Input
              type="text"
              placeholder="000000"
              maxLength={6}
              value={code}
              onChange={(e) => setCode(e.target.value.replace(/\D/g, ''))}
              className="text-center text-2xl tracking-widest"
              autoFocus
            />
            <p className="text-xs text-gray-500 text-center">
              Code expires in 15 minutes
            </p>
          </div>

          <Button
            variant="outline"
            onClick={handleSendCode}
            disabled={isSending}
            className="w-full"
          >
            {isSending ? 'Sending...' : 'Resend Code'}
          </Button>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button
            onClick={handleVerify}
            disabled={isVerifying || code.length !== 6}
            className="bg-green-600 hover:bg-green-700"
          >
            {isVerifying ? 'Verifying...' : 'Verify & Update'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}