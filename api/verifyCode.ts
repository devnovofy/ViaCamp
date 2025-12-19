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
    const { code, action_type } = body;

    const codes = await base44.entities.VerificationCode.filter({
      user_email: user.email,
      code,
      action_type,
      verified: false
    });

    if (!codes || codes.length === 0) {
      res.status(400).json({ error: 'Invalid verification code' });
      return;
    }

    const verificationRecord = codes[0];

    if (new Date(verificationRecord.expires_at) < new Date()) {
      res.status(400).json({ error: 'Verification code expired' });
      return;
    }

    await base44.entities.VerificationCode.update(verificationRecord.id, {
      verified: true
    });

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

    res.status(200).json({
      success: true,
      message: 'Verification successful',
      verified_data: pending_data
    });
  } catch (error: any) {
    res.status(500).json({ error: error?.message || 'Internal Server Error' });
  }
}
