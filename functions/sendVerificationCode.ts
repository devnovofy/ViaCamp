import { createClientFromRequest } from 'npm:@base44/sdk@0.8.4';

Deno.serve(async (req) => {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me();

    if (!user) {
      return Response.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { action_type, pending_data } = await req.json();

    // Generate 6-digit code
    const code = Math.floor(100000 + Math.random() * 900000).toString();

    // Set expiration to 15 minutes from now
    const expiresAt = new Date(Date.now() + 15 * 60 * 1000).toISOString();

    // Save verification code
    await base44.entities.VerificationCode.create({
      user_email: user.email,
      code,
      action_type,
      expires_at: expiresAt,
      verified: false,
      pending_data
    });

    // Send email with code
    const actionNames = {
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

    return Response.json({ success: true, message: 'Verification code sent' });
  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
});