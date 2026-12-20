import { createConsultationLead, ValidationError } from '../lib/leads.js';

export default async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Credentials', 'true');
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'OPTIONS,POST');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

  if (req.method === 'OPTIONS') {
    return res.status(200).end();
  }

  if (req.method !== 'POST') {
    return res.status(405).json({ success: false, error: 'Method Not Allowed' });
  }

  try {
    const forwardedFor = req.headers['x-forwarded-for'];
    const clientIp = typeof forwardedFor === 'string'
      ? forwardedFor.split(',')[0].trim()
      : (req.socket?.remoteAddress || '');

    const result = await createConsultationLead(req.body, clientIp);
    return res.status(201).json({
      success: true,
      referenceId: result.referenceId,
    });
  } catch (error) {
    if (error instanceof ValidationError) {
      return res.status(error.statusCode).json({ success: false, error: error.message });
    }
    console.error('Error storing consultation lead:', error);
    return res.status(500).json({
      success: false,
      error: 'Unable to save consultation request. Please try again shortly.',
    });
  }
}
