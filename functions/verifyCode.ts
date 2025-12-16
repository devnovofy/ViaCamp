import { createClientFromRequest } from 'npm:@base44/sdk@0.8.4';

Deno.serve(async (req) => {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me();

    if (!user) {
      return Response.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { code, action_type } = await req.json();

    // Find verification code
    const codes = await base44.entities.VerificationCode.filter({
      user_email: user.email,
      code,
      action_type,
      verified: false
    });

    if (codes.length === 0) {
      return Response.json({ error: 'Invalid verification code' }, { status: 400 });
    }

    const verificationRecord = codes[0];

    // Check expiration
    if (new Date(verificationRecord.expires_at) < new Date()) {
      return Response.json({ error: 'Verification code expired' }, { status: 400 });
    }

    // Mark as verified
    await base44.entities.VerificationCode.update(verificationRecord.id, {
      verified: true
    });

    // Apply pending changes based on action type
    const { pending_data } = verificationRecord;

    if (action_type === 'email_change') {
      await base44.auth.updateMe({ email: pending_data.new_email });
    } else if (action_type === 'medical_update' && pending_data.camper_id) {
      const healthRecords = await base44.entities.HealthRecord.filter({
        camper_id: pending_data.camper_id
      });
      if (healthRecords.length > 0) {
        await base44.entities.HealthRecord.update(healthRecords[0].id, pending_data.medical_data);
      }
    } else if (action_type === 'emergency_contact_change' && pending_data.family_id) {
      await base44.entities.Family.update(pending_data.family_id, {
        emergency_contacts: pending_data.emergency_contacts
      });
    }

    return Response.json({ 
      success: true, 
      message: 'Verification successful',
      verified_data: pending_data 
    });
  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
});