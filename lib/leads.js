import { neon } from '@neondatabase/serverless';

const PRACTICE_AREA_MAP = new Map([
  ['corporate', 'Corporate Law'],
  ['Corporate Law', 'Corporate Law'],
  ['litigation', 'Civil & Criminal Litigation'],
  ['Civil & Criminal Litigation', 'Civil & Criminal Litigation'],
  ['crossborder', 'Cross-Border Advisory'],
  ['Cross-Border Advisory', 'Cross-Border Advisory'],
  ['contract', 'Contract Drafting & Compliance'],
  ['Contract Drafting & Compliance', 'Contract Drafting & Compliance'],
  ['arbitration', 'Arbitration & Dispute Resolution'],
  ['Arbitration & Dispute Resolution', 'Arbitration & Dispute Resolution'],
  ['realestate', 'Real Estate & Property Law'],
  ['Real Estate & Property Law', 'Real Estate & Property Law'],
  ['general', 'General'],
  ['General', 'General'],
]);

const ALLOWED_JURISDICTIONS = new Set([
  'India',
  'Dubai / UAE',
  'Abu Dhabi / UAE',
  'Cross-Border (India–UAE)',
  'Other',
]);

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE_REGEX = /^[+\d()\-\s]{7,30}$/;

// Best-effort in-memory IP rate limit (5 submissions per 10 minutes per isolate)
const RATE_WINDOW_MS = 10 * 60 * 1000;
const RATE_MAX_REQUESTS = 5;
const rateBuckets = new Map();

function isRateLimited(ip) {
  if (!ip) return false;
  const now = Date.now();
  const entry = rateBuckets.get(ip);
  if (!entry || now - entry.windowStart > RATE_WINDOW_MS) {
    rateBuckets.set(ip, { count: 1, windowStart: now });
    return false;
  }
  entry.count += 1;
  return entry.count > RATE_MAX_REQUESTS;
}

function cleanString(value) {
  return typeof value === 'string' ? value.trim() : '';
}

export class ValidationError extends Error {
  constructor(message, statusCode = 400) {
    super(message);
    this.statusCode = statusCode;
  }
}

/**
 * Validates and persists a consultation lead into Neon Postgres.
 * Silently short-circuits when the honeypot field is populated.
 */
export async function createConsultationLead(rawBody, clientIp = '') {
  const body = typeof rawBody === 'string' ? JSON.parse(rawBody || '{}') : (rawBody || {});

  // Silent honeypot trap: return fake success without writing to DB
  const honeypot = cleanString(body.website);
  if (honeypot.length > 0) {
    return {
      success: true,
      referenceId: 'APJ-RECEIVED',
      honeypotTriggered: true,
    };
  }

  if (isRateLimited(clientIp)) {
    throw new ValidationError('Too many requests. Please wait a few minutes and try again.', 429);
  }

  const name = cleanString(body.name);
  const email = cleanString(body.email).toLowerCase();
  const phone = cleanString(body.phone);
  const location = cleanString(body.location);
  const jurisdiction = cleanString(body.jurisdiction);
  const practiceAreaRaw = cleanString(body.practiceArea);
  const message = cleanString(body.message);
  const consentAccepted = body.consentAccepted === true;

  if (!name || name.length < 2 || name.length > 150) {
    throw new ValidationError('Please enter your full name (2–150 characters).');
  }
  if (!email || email.length > 254 || !EMAIL_REGEX.test(email)) {
    throw new ValidationError('Please enter a valid email address.');
  }
  if (!phone || !PHONE_REGEX.test(phone)) {
    throw new ValidationError('Please enter a valid phone number.');
  }
  if (!location || location.length < 2 || location.length > 200) {
    throw new ValidationError('Please enter your city or location.');
  }
  if (!ALLOWED_JURISDICTIONS.has(jurisdiction)) {
    throw new ValidationError('Please select a valid jurisdiction.');
  }

  const practiceArea = PRACTICE_AREA_MAP.get(practiceAreaRaw);
  if (!practiceArea) {
    throw new ValidationError('Please select a valid practice area.');
  }

  if (!message || message.length < 5 || message.length > 5000) {
    throw new ValidationError('Please enter a brief description of your legal needs (5–5000 characters).');
  }
  if (!consentAccepted) {
    throw new ValidationError('Please check the consent box before submitting.');
  }

  if (!process.env.DATABASE_URL) {
    throw new Error('DATABASE_URL is not configured.');
  }

  const sql = neon(process.env.DATABASE_URL);
  const rows = await sql`
    INSERT INTO leads (
      name,
      email,
      phone,
      location,
      jurisdiction,
      practice_area,
      message,
      consent_accepted
    )
    VALUES (
      ${name},
      ${email},
      ${phone},
      ${location},
      ${jurisdiction},
      ${practiceArea},
      ${message},
      ${true}
    )
    RETURNING id, reference_id, created_at
  `;

  return {
    success: true,
    referenceId: rows[0].reference_id,
    createdAt: rows[0].created_at,
  };
}
