import { createClientFromRequest } from '@base44/sdk';

export default async function handler(req: any, res: any) {
  try {
    if (req.method !== 'POST') {
      res.status(405).json({ error: 'Method Not Allowed' });
      return;
    }

    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me();

    if (!user) {
      res.status(401).json({ error: 'Unauthorized' });
      return;
    }

    const body = typeof req.body === 'object' ? req.body : JSON.parse(req.body || '{}');
    const { action_type, pending_data } = body;

    const code = Math.floor(100000 + Math.random() * 900000).toString();
    const expiresAt = new Date(Date.now() + 15 * 60 * 1000).toISOString();

    await base44.entities.VerificationCode.create({
      user_email: user.email,
      code,
      action_type,
      expires_at: expiresAt,
      verified: false,
      pending_data
    });

    const actionNames: Record<string, string> = {
      email_change: 'Email Address Change',
      medical_update: 'Medical Information Update',
      emergency_contact_change: 'Emergency Contact Change',
      payment_method_change: 'Payment Method Change'
    };

    await base44.integrations.Core.SendEmail({
      to: user.email,
      subject: `Verification Code: ${actionNames[action_type]}`,
      body: `
        <h2>Verification Code Required</h2>
        <p>You requested to update sensitive information: <strong>${actionNames[action_type]}</strong></p>
        <p>Your verification code is:</p>
        <h1 style="font-size: 32px; letter-spacing: 8px; color: #10b981;">${code}</h1>
        <p>This code will expire in 15 minutes.</p>
        <p>If you did not request this change, please ignore this email.</p>
      `
    });

    res.status(200).json({ success: true, message: 'Verification code sent' });
  } catch (error: any) {
    res.status(500).json({ error: error?.message || 'Internal Server Error' });
  }
}
