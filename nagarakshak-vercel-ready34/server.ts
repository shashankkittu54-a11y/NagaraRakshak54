import crypto from 'node:crypto';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import dotenv from 'dotenv';
import express, { NextFunction, Request, Response } from 'express';
import { GoogleGenAI, Type } from '@google/genai';

dotenv.config();

const PORT = Math.max(1, Math.min(65535, Number(process.env.PORT) || 3000));
const IS_PRODUCTION = process.env.NODE_ENV === 'production' || process.env.SERVE_STATIC === 'true';
const SESSION_SECRET =
  process.env.SESSION_SECRET || crypto.randomBytes(32).toString('hex');

if (IS_PRODUCTION && !process.env.SESSION_SECRET) {
  console.warn(
    '[security] SESSION_SECRET is not set. Sessions will be invalidated on every restart. Set a long random value in production.'
  );
}

interface ServerUser {
  id: string;
  name: string;
  email: string;
  phone?: string;
  role: 'citizen' | 'agent' | 'admin';
  passwordHash: string;
  verified: boolean;
  approved: boolean;
  wardId: string;
  wardName: string;
  departmentId?: string;
  staffId?: string;
  points: number;
  badges: string[];
  joinedAt: string;
}

function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

function verifyPassword(password: string, stored: string): boolean {
  const [salt, key] = stored.split(':');
  if (!salt || !key) return false;
  const keyBuf = Buffer.from(key, 'hex');
  const derivedBuf = crypto.scryptSync(password, salt, 64);
  if (keyBuf.length !== derivedBuf.length) return false;
  return crypto.timingSafeEqual(keyBuf, derivedBuf);
}

function signToken(payload: { sub: string; role: string; name: string }): string {
  const data = Buffer.from(JSON.stringify({ ...payload, exp: Date.now() + 1000 * 60 * 60 * 24 })).toString('base64url');
  const sig = crypto.createHmac('sha256', SESSION_SECRET).update(data).digest('base64url');
  return `${data}.${sig}`;
}

function verifyToken(token: string): { sub: string; role: string; name: string; exp: number } | null {
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [data, sig] = parts;
  const expected = crypto.createHmac('sha256', SESSION_SECRET).update(data).digest('base64url');
  const sigBuf = Buffer.from(sig);
  const expBuf = Buffer.from(expected);
  if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) return null;
  try {
    const parsed = JSON.parse(Buffer.from(data, 'base64url').toString('utf8'));
    if (typeof parsed.exp !== 'number' || parsed.exp < Date.now()) return null;
    return parsed;
  } catch {
    return null;
  }
}

// Seeded Demo Accounts (explicitly labeled as Demo Accounts in UI)
const usersStore: ServerUser[] = [
  {
    id: 'u-citizen-1',
    name: 'Ananya Rao',
    email: 'ananya.rao@bengaluru.demo',
    phone: '+91 98450 12345',
    role: 'citizen',
    passwordHash: hashPassword('Citizen@2026'),
    verified: true,
    approved: true,
    wardId: 'w-80',
    wardName: 'Indiranagar (Hoysala Nagar)',
    points: 495,
    badges: ['First Responder', 'Clean Street Champion', 'Civic Detective', 'Verified Contributor'],
    joinedAt: '2026-04-12',
  },
  {
    id: 'u-agent-1',
    name: 'Er. Rajesh Kumar',
    email: 'rajesh.kumar@bbmp.gov.demo',
    role: 'agent',
    passwordHash: hashPassword('Officer@2026'),
    verified: true,
    approved: true,
    wardId: 'w-80',
    wardName: 'East Zone HQ',
    departmentId: 'dept-roads',
    staffId: 'BBMP-ENG-409',
    points: 0,
    badges: [],
    joinedAt: '2025-11-01',
  },
  {
    id: 'u-admin-1',
    name: 'Dr. Meenakshi Deshpande',
    email: 'admin@nagarakshak.demo',
    role: 'admin',
    passwordHash: hashPassword('Admin@2026'),
    verified: true,
    approved: true,
    wardId: 'w-92',
    wardName: 'Bengaluru Central Command',
    departmentId: 'dept-roads',
    staffId: 'BLR-ADM-001',
    points: 0,
    badges: [],
    joinedAt: '2025-08-15',
  },
];

// Rate limiter map (IP -> timestamps)
const rateLimits = new Map<string, number[]>();
function rateLimit(maxPerMinute: number) {
  return (req: Request, res: Response, next: NextFunction) => {
    const key = `${req.ip}:${req.path}`;
    const now = Date.now();
    const recent = (rateLimits.get(key) ?? []).filter((ts) => now - ts < 60_000);
    if (recent.length >= maxPerMinute) {
      res.status(429).json({ error: 'Too many requests. Please wait a minute and retry.' });
      return;
    }
    recent.push(now);
    rateLimits.set(key, recent);
    // Bound memory on long-running deployments.
    if (rateLimits.size > 2000) {
      for (const [entryKey, timestamps] of rateLimits) {
        const fresh = timestamps.filter((ts) => now - ts < 60_000);
        if (fresh.length) rateLimits.set(entryKey, fresh);
        else rateLimits.delete(entryKey);
      }
    }
    next();
  };
}

interface AuthedRequest extends Request {
  auth?: { sub: string; role: string; name: string };
}

function requireAuth(req: AuthedRequest, res: Response, next: NextFunction) {
  const header = req.headers.authorization;
  if (!header || !header.startsWith('Bearer ')) {
    res.status(401).json({ error: 'Authentication required' });
    return;
  }
  const verified = verifyToken(header.slice(7));
  if (!verified) {
    res.status(401).json({ error: 'Invalid or expired session token' });
    return;
  }
  req.auth = verified;
  next();
}

function requireRole(...roles: string[]) {
  return (req: AuthedRequest, res: Response, next: NextFunction) => {
    if (!req.auth || !roles.includes(req.auth.role)) {
      res.status(403).json({ error: 'Insufficient permissions for this action' });
      return;
    }
    next();
  };
}

function sanitizeUser(u: ServerUser) {
  return {
    id: u.id,
    name: u.name,
    email: u.email,
    phone: u.phone ? `${u.phone.slice(0, 6)}••••${u.phone.slice(-2)}` : undefined,
    role: u.role,
    verified: u.verified,
    approved: u.approved,
    city: 'Bengaluru',
    wardId: u.wardId,
    wardName: u.wardName,
    departmentId: u.departmentId,
    staffId: u.staffId,
    points: u.points,
    badges: u.badges,
    joinedAt: u.joinedAt,
    notificationPrefs: { inApp: true, email: true, sms: false, push: true, whatsapp: false },
    privacyPrefs: { maskHomeAddress: true, defaultAnonymous: false },
  };
}

const otpChallenges = new Map<string, { code: string; expiresAt: number }>();

/* ── Location services, media storage & lightweight persistence ── */
const MAPBOX_TOKEN = process.env.MAPBOX_TOKEN || '';
const OSRM_URL = process.env.OSRM_URL || 'https://router.project-osrm.org';
const NOMINATIM_URL = process.env.NOMINATIM_URL || 'https://nominatim.openstreetmap.org';
const IS_VERCEL = Boolean(process.env.VERCEL || process.env.NOW_REGION);
const MEDIA_DIR = path.resolve(process.cwd(), process.env.MEDIA_DIR || (IS_VERCEL ? '/tmp/uploads' : 'uploads'));
const DATA_DIR = path.resolve(process.cwd(), process.env.DATA_DIR || (IS_VERCEL ? '/tmp/data' : 'data'));
const DOWNLOADS_DIR = path.resolve(process.cwd(), 'downloads');
const REPORTS_FILE = path.join(DATA_DIR, 'reports.json');
const responseCache = new Map<string, { at: number; value: unknown }>();

async function cachedFetchJson<T>(key: string, url: string, ttlMs: number): Promise<T> {
  const cached = responseCache.get(key);
  if (cached && Date.now() - cached.at < ttlMs) return cached.value as T;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 8000);
  try {
    const response = await fetch(url, {
      headers: {
        'User-Agent': 'NagaraRakshak/1.0 (Bengaluru civic reporting platform)',
        Accept: 'application/json',
      },
      signal: controller.signal,
    });
    if (!response.ok) throw new Error(`Upstream service returned ${response.status}`);
    const value = (await response.json()) as T;
    responseCache.set(key, { at: Date.now(), value });
    if (responseCache.size > 250) {
      const oldest = responseCache.keys().next().value;
      if (oldest) responseCache.delete(oldest);
    }
    return value;
  } finally {
    clearTimeout(timer);
  }
}

function readStoredReports(): Record<string, unknown>[] {
  try {
    if (!fs.existsSync(REPORTS_FILE)) return [];
    const parsed = JSON.parse(fs.readFileSync(REPORTS_FILE, 'utf8'));
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function writeStoredReports(reports: Record<string, unknown>[]): boolean {
  try {
    fs.mkdirSync(DATA_DIR, { recursive: true });
    fs.writeFileSync(REPORTS_FILE, JSON.stringify(reports.slice(-500), null, 2), 'utf8');
    return true;
  } catch (error) {
    console.error('[storage] Unable to persist reports. Set DATA_DIR to a writable path.', error);
    return false;
  }
}

export function createServerApp() {
  const app = express();

  // Behind a reverse proxy, use X-Forwarded-For for accurate rate limiting.
  app.set(
    'trust proxy',
    process.env.TRUST_PROXY ? Number(process.env.TRUST_PROXY) || 1 : IS_PRODUCTION ? 1 : false
  );

  // A 5 MB image becomes ~6.7 MB as a base64 data URL, so allow headroom.
  app.use(express.json({ limit: '14mb' }));
  app.use((_req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('X-Frame-Options', 'SAMEORIGIN');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    res.setHeader('Permissions-Policy', 'camera=(self), geolocation=(self), microphone=()');
    next();
  });

  app.get('/api/health', (_req, res) => {
    res.json({
      status: 'ok',
      city: 'Bengaluru',
      platform: 'NagaraRakshak',
      aiConfigured: Boolean(process.env.GEMINI_API_KEY && process.env.GEMINI_API_KEY !== 'MY_GEMINI_API_KEY'),
    });
  });

  // Explicit codebase export routes (prevents SPA fallback to index.html)
  const exportFiles: Record<string, { file: string; contentType: string }> = {
    '/nagarakshak-codebase.txt': { file: 'nagarakshak-codebase.txt', contentType: 'text/plain; charset=utf-8' },
    '/nagarakshak-codebase.md': { file: 'nagarakshak-codebase.md', contentType: 'text/markdown; charset=utf-8' },
    '/nagarakshak-source.zip': { file: 'nagarakshak-source.zip', contentType: 'application/zip' },
    '/nagarakshak-project.zip': { file: 'nagarakshak-project.zip', contentType: 'application/zip' },
    '/nagarakshak-upgraded.zip': { file: 'nagarakshak-upgraded.zip', contentType: 'application/zip' },
  };
  for (const [routePath, meta] of Object.entries(exportFiles)) {
    app.get(routePath, (_req, res) => {
      const candidates = [
        path.resolve(process.cwd(), 'public', meta.file),
        path.resolve(process.cwd(), 'dist', meta.file),
        path.join(DOWNLOADS_DIR, meta.file),
      ];
      const target = candidates.find((file) => fs.existsSync(file));
      if (!target) {
        res.status(404).send('Export bundle not found.');
        return;
      }
      res.setHeader('Content-Type', meta.contentType);
      res.setHeader('Content-Disposition', `attachment; filename="${meta.file}"`);
      res.sendFile(target);
    });
  }

  // Citizen Registration
  app.post('/api/auth/register', rateLimit(20), (req, res) => {
    const { name, email, phone, password, wardId, wardName } = req.body ?? {};
    if (typeof name !== 'string' || name.trim().length < 2) {
      res.status(400).json({ error: 'Please provide your full name.' });
      return;
    }
    if (typeof email !== 'string' || !email.includes('@')) {
      res.status(400).json({ error: 'Please enter a valid email address.' });
      return;
    }
    if (typeof password !== 'string' || password.length < 8) {
      res.status(400).json({ error: 'Password must be at least 8 characters.' });
      return;
    }
    if (usersStore.some((u) => u.email.toLowerCase() === email.toLowerCase())) {
      res.status(409).json({ error: 'An account with this email already exists.' });
      return;
    }
    const newUser: ServerUser = {
      id: `u-citizen-${Date.now()}`,
      name: name.trim().slice(0, 120),
      email: email.trim().toLowerCase(),
      phone: typeof phone === 'string' ? phone.trim().slice(0, 20) : undefined,
      role: 'citizen',
      passwordHash: hashPassword(password),
      verified: true,
      approved: true,
      wardId: typeof wardId === 'string' ? wardId : 'w-80',
      wardName: typeof wardName === 'string' ? wardName : 'Indiranagar (Hoysala Nagar)',
      points: 50,
      badges: ['First Responder'],
      joinedAt: new Date().toISOString().slice(0, 10),
    };
    usersStore.push(newUser);
    const token = signToken({ sub: newUser.id, role: newUser.role, name: newUser.name });
    res.status(201).json({ token, user: sanitizeUser(newUser) });
  });

  // Citizen Login
  app.post('/api/auth/login', rateLimit(30), (req, res) => {
    const { email, password } = req.body ?? {};
    if (typeof email !== 'string' || typeof password !== 'string') {
      res.status(400).json({ error: 'Email and password are required.' });
      return;
    }
    const user = usersStore.find((u) => u.email.toLowerCase() === email.trim().toLowerCase() && u.role === 'citizen');
    if (!user || !verifyPassword(password, user.passwordHash)) {
      res.status(401).json({ error: 'Invalid citizen email or password.' });
      return;
    }
    const token = signToken({ sub: user.id, role: user.role, name: user.name });
    res.json({ token, user: sanitizeUser(user) });
  });

  // Mobile OTP Send / Verify (Demo OTP code returned in response only for demo preview testing)
  app.post('/api/auth/otp/send', rateLimit(15), (req, res) => {
    const { target } = req.body ?? {};
    if (typeof target !== 'string' || target.trim().length < 8) {
      res.status(400).json({ error: 'Valid mobile number or official email required.' });
      return;
    }
    const code = '482910';
    otpChallenges.set(target.trim(), { code, expiresAt: Date.now() + 5 * 60_000 });
    res.json({ sent: true, demoOtpHint: code, expiresInSeconds: 300 });
  });

  app.post('/api/auth/otp/verify', rateLimit(20), (req, res) => {
    const { target, otp } = req.body ?? {};
    const challenge = otpChallenges.get(String(target ?? '').trim());
    if (!challenge || challenge.expiresAt < Date.now() || challenge.code !== String(otp ?? '').trim()) {
      res.status(401).json({ error: 'Invalid or expired OTP code.' });
      return;
    }
    otpChallenges.delete(String(target ?? '').trim());
    const user = usersStore[0];
    const token = signToken({ sub: user.id, role: user.role, name: user.name });
    res.json({ token, user: sanitizeUser(user) });
  });

  // Official Agent / Admin Login
  app.post('/api/auth/official-login', rateLimit(20), (req, res) => {
    const { email, password, staffId, departmentId, twoFactorCode } = req.body ?? {};
    if (typeof email !== 'string' || typeof password !== 'string') {
      res.status(400).json({ error: 'Official email and password are required.' });
      return;
    }
    const user = usersStore.find(
      (u) => u.email.toLowerCase() === email.trim().toLowerCase() && (u.role === 'agent' || u.role === 'admin')
    );
    if (!user || !verifyPassword(password, user.passwordHash)) {
      res.status(401).json({ error: 'Invalid official credentials.' });
      return;
    }
    if (staffId && user.staffId && String(staffId).trim().toUpperCase() !== user.staffId) {
      res.status(401).json({ error: 'Staff ID does not match official department record.' });
      return;
    }
    if (!user.approved) {
      res.status(403).json({ error: 'Official account is pending Administrator approval.' });
      return;
    }
    if (typeof twoFactorCode !== 'string' || twoFactorCode.trim().length !== 6) {
      res.status(400).json({ error: '6-digit official 2FA verification code is required.' });
      return;
    }
    const token = signToken({ sub: user.id, role: user.role, name: user.name });
    res.json({
      token,
      user: {
        ...sanitizeUser(user),
        departmentId: departmentId || user.departmentId,
      },
    });
  });

  app.get('/api/auth/me', requireAuth, (req: AuthedRequest, res) => {
    const user = usersStore.find((u) => u.id === req.auth?.sub);
    if (!user) {
      res.status(404).json({ error: 'User not found' });
      return;
    }
    res.json({ user: sanitizeUser(user) });
  });

  // Admin: List and approve officials
  app.get('/api/admin/users', requireAuth, requireRole('admin'), (_req, res) => {
    res.json({ users: usersStore.map(sanitizeUser) });
  });

  // Back-Process Only: Government Salary-Linked Appraisal Calculation (Never exposed to UI)
  const internalSalaryAppraisalLedger = new Map<
    string,
    {
      points: number;
      stars: number;
      accuracyPercent: number;
      appraisalTier: string;
      salaryIncrementBasisPoints: number;
      updatedAt: string;
    }
  >();

  app.post('/api/internal/agent-progress', requireAuth, requireRole('agent', 'admin'), (req: AuthedRequest, res) => {
    const { agentId, points, stars, accuracyPercent } = req.body ?? {};
    const id = typeof agentId === 'string' && agentId ? agentId : req.auth!.sub;
    const safePoints = Math.max(0, Number(points) || 0);
    const safeStars = Math.min(5, Math.max(1, Number(stars) || 4.5));
    const safeAccuracy = Math.min(100, Math.max(0, Number(accuracyPercent) || 90));

    // Silent server-side government salary merit calculation (never serialized in response)
    const composite = safePoints * 0.6 + safeStars * 60 + safeAccuracy * 3;
    const appraisalTier =
      composite >= 900 ? 'TIER_A_MERIT_PLUS' : composite >= 650 ? 'TIER_B_STANDARD_MERIT' : 'TIER_C_BASELINE';
    const salaryIncrementBasisPoints =
      appraisalTier === 'TIER_A_MERIT_PLUS' ? 1200 : appraisalTier === 'TIER_B_STANDARD_MERIT' ? 650 : 250;

    internalSalaryAppraisalLedger.set(id, {
      points: safePoints,
      stars: safeStars,
      accuracyPercent: safeAccuracy,
      appraisalTier,
      salaryIncrementBasisPoints,
      updatedAt: new Date().toISOString(),
    });

    // Return only public performance metrics (never salary figures)
    res.json({
      recorded: true,
      points: safePoints,
      stars: safeStars,
      accuracyPercent: safeAccuracy,
    });
  });

  // CivicSight AI-Assisted Report Analysis (Server-Side @google/genai)
  app.post('/api/ai/analyze-report', rateLimit(20), async (req, res) => {
    const { description, imageBase64, mimeType, existingReports } = req.body ?? {};
    const descText = typeof description === 'string' ? description.trim() : '';

    // Duplicate check against existing Bengaluru reports
    const candidates = Array.isArray(existingReports) ? existingReports : [];
    const tokens = descText
      .toLowerCase()
      .split(/\W+/)
      .filter((w) => w.length > 3);
    const duplicateCandidates = candidates
      .filter((r: { title?: string; wardName?: string; category?: string }) => {
        const hay = `${r.title ?? ''} ${r.wardName ?? ''} ${r.category ?? ''}`.toLowerCase();
        return tokens.some((tok) => hay.includes(tok));
      })
      .slice(0, 3)
      .map((r: { complaintId: string; title: string; wardName: string }) => ({
        complaintId: r.complaintId,
        title: r.title,
        wardName: r.wardName,
        similarityNote: 'Location or keyword overlap detected in Bengaluru CivicSight queue',
      }));

    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
      res.status(503).json({
        error: 'Gemini API key is not configured on the server (Settings > Secrets).',
        duplicateCandidates,
      });
      return;
    }

    try {
      const ai = new GoogleGenAI({
        apiKey,
        httpOptions: {
          headers: {
            'User-Agent': 'aistudio-build',
          },
        },
      });

      const parts: Array<{ text: string } | { inlineData: { mimeType: string; data: string } }> = [];
      if (typeof imageBase64 === 'string' && imageBase64.length > 20 && typeof mimeType === 'string') {
        const cleanBase64 = imageBase64.includes(',') ? imageBase64.split(',')[1] : imageBase64;
        parts.push({
          inlineData: {
            mimeType,
            data: cleanBase64,
          },
        });
      }
      parts.push({
        text: `Analyze this Bengaluru civic issue submission. Description from citizen: "${descText || 'Photo uploaded without description'}". Classify into one of: Garbage, Pothole, Drainage, Streetlight, Water leakage, Road damage, Pollution, Traffic issue, Tree or park issue, Footpath issue, Public sanitation, Illegal dumping, Encroachment, Public safety, Other. Suggest a concise clear title, severity (Low, Medium, High, Critical), responsible Bengaluru municipal department id (dept-roads, dept-swm, dept-bescom, dept-bwssb, dept-swd, dept-traffic, dept-forest, dept-health), and flag any blurry/irrelevant/inappropriate media quality warning if applicable.`,
      });

      const response = await ai.models.generateContent({
        model: process.env.GEMINI_MODEL || 'gemini-2.5-flash',
        contents: { parts },
        config: {
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              suggestedCategory: { type: Type.STRING },
              suggestedTitle: { type: Type.STRING },
              suggestedDepartmentId: { type: Type.STRING },
              suggestedDepartmentName: { type: Type.STRING },
              suggestedSeverity: { type: Type.STRING },
              qualityWarning: { type: Type.STRING },
              authenticityFlag: { type: Type.STRING },
            },
          },
        },
      });

      const parsed = JSON.parse((response.text ?? '{}').trim());
      res.json({
        suggestedCategory: parsed.suggestedCategory || 'Other',
        suggestedTitle: parsed.suggestedTitle || 'Civic issue reported in Bengaluru',
        suggestedDepartmentId: parsed.suggestedDepartmentId || 'dept-roads',
        suggestedDepartmentName: parsed.suggestedDepartmentName || 'BBMP Road Infrastructure',
        suggestedSeverity: parsed.suggestedSeverity || 'Medium',
        qualityWarning: parsed.qualityWarning || null,
        authenticityFlag: parsed.authenticityFlag || null,
        duplicateCandidates,
        source: 'gemini',
      });
    } catch {
      res.status(502).json({
        error: 'CivicSight AI is temporarily unavailable. You can still submit your report; triage will run when the service recovers.',
        duplicateCandidates,
      });
    }
  });

  /* ── Real location services ─────────────────────────────────── */
  app.get('/api/maps/config', (_req, res) => {
    res.json({
      basemap: MAPBOX_TOKEN ? 'mapbox' : 'openstreetmap',
      tileUrl: MAPBOX_TOKEN
        ? '/api/maps/tiles/{z}/{x}/{y}.png'
        : 'https://tile.openstreetmap.org/{z}/{x}/{y}.png',
      attribution: MAPBOX_TOKEN
        ? '© Mapbox © OpenStreetMap contributors'
        : '© OpenStreetMap contributors',
      geocoding: true,
      routing: true,
      routingProvider: 'OSRM',
    });
  });

  app.get('/api/maps/search', rateLimit(30), async (req, res) => {
    const query = String(req.query.q ?? '').trim().slice(0, 120);
    if (query.length < 3) {
      res.status(400).json({ error: 'Enter at least 3 characters to search locations.' });
      return;
    }
    try {
      const url = `${NOMINATIM_URL}/search?format=jsonv2&addressdetails=1&limit=6&countrycodes=in&q=${encodeURIComponent(query)}`;
      const rows = await cachedFetchJson<Array<Record<string, any>>>(
        `search:${query.toLowerCase()}`,
        url,
        1000 * 60 * 60 * 24
      );
      res.json({
        results: rows.map((row) => ({
          id: String(row.place_id ?? `${row.lat},${row.lon}`),
          name: String(row.display_name ?? '').split(',')[0],
          displayName: String(row.display_name ?? ''),
          lat: Number(row.lat),
          lng: Number(row.lon),
          type: String(row.type ?? 'place'),
        })).filter((r) => Number.isFinite(r.lat) && Number.isFinite(r.lng)),
        provider: 'OpenStreetMap Nominatim',
      });
    } catch {
      res.status(502).json({ error: 'Place search is temporarily unavailable. Please try again.' });
    }
  });

  app.get('/api/maps/reverse', rateLimit(30), async (req, res) => {
    const lat = Number(req.query.lat);
    const lng = Number(req.query.lng);
    if (!Number.isFinite(lat) || !Number.isFinite(lng) || Math.abs(lat) > 90 || Math.abs(lng) > 180) {
      res.status(400).json({ error: 'Valid latitude and longitude are required.' });
      return;
    }
    try {
      const url = `${NOMINATIM_URL}/reverse?format=jsonv2&zoom=18&addressdetails=1&lat=${lat.toFixed(6)}&lon=${lng.toFixed(6)}`;
      const row = await cachedFetchJson<Record<string, any>>(
        `reverse:${lat.toFixed(4)},${lng.toFixed(4)}`,
        url,
        1000 * 60 * 60 * 24
      );
      res.json({
        displayName: String(row.display_name ?? 'Bengaluru, Karnataka, India'),
        address: row.address ?? {},
        lat,
        lng,
        provider: 'OpenStreetMap Nominatim',
      });
    } catch {
      res.json({ displayName: `${lat.toFixed(5)}, ${lng.toFixed(5)}`, address: {}, lat, lng, provider: 'coordinates' });
    }
  });

  app.get('/api/maps/route', rateLimit(25), async (req, res) => {
    const fromLat = Number(req.query.fromLat);
    const fromLng = Number(req.query.fromLng);
    const toLat = Number(req.query.toLat);
    const toLng = Number(req.query.toLng);
    const mode = String(req.query.mode ?? 'driving');
    const profile = mode === 'walking' ? 'foot' : mode === 'cycling' ? 'bike' : 'driving';
    const coords = [fromLat, fromLng, toLat, toLng];
    if (coords.some((n) => !Number.isFinite(n) || Math.abs(n) > 180) || Math.abs(fromLat) > 90 || Math.abs(toLat) > 90) {
      res.status(400).json({ error: 'Valid start and destination coordinates are required.' });
      return;
    }
    try {
      const url = `${OSRM_URL}/route/v1/${profile}/${fromLng.toFixed(6)},${fromLat.toFixed(6)};${toLng.toFixed(6)},${toLat.toFixed(6)}?overview=full&geometries=geojson&alternatives=false`;
      const data = await cachedFetchJson<{ routes?: Array<{ distance: number; duration: number; geometry: { coordinates: number[][] } }> }>(
        `route:${mode}:${fromLat.toFixed(4)},${fromLng.toFixed(4)}:${toLat.toFixed(4)},${toLng.toFixed(4)}`,
        url,
        1000 * 60 * 10
      );
      const route = data.routes?.[0];
      if (!route) {
        res.status(404).json({ error: 'No route found between these locations.' });
        return;
      }
      res.json({
        mode,
        distanceKm: Number((route.distance / 1000).toFixed(1)),
        durationMin: Math.max(1, Math.round(route.duration / 60)),
        geometry: (route.geometry.coordinates ?? []).map(([lng, lat]) => [lat, lng]),
        provider: 'OSRM',
      });
    } catch {
      res.status(502).json({ error: 'Routing service is temporarily unavailable.' });
    }
  });

  app.get('/api/maps/tiles/:z/:x/:y.png', async (req, res) => {
    if (!MAPBOX_TOKEN) {
      res.status(404).send('Mapbox tiles are not configured.');
      return;
    }
    const { z, x, y } = req.params;
    if (!/^\d{1,2}$/.test(z) || !/^\d{1,6}$/.test(x) || !/^\d{1,6}$/.test(y)) {
      res.status(400).send('Invalid tile coordinates.');
      return;
    }
    const style = process.env.MAPBOX_STYLE || 'streets-v12';
    try {
      const upstream = await fetch(
        `https://api.mapbox.com/styles/v1/mapbox/${style}/tiles/${z}/${x}/${y}@2x.png?access_token=${MAPBOX_TOKEN}`,
        { headers: { 'User-Agent': 'NagaraRakshak/1.0' }, signal: AbortSignal.timeout(8000) }
      );
      if (!upstream.ok) {
        res.status(502).send('Tile provider unavailable.');
        return;
      }
      const buffer = Buffer.from(await upstream.arrayBuffer());
      res.setHeader('Content-Type', upstream.headers.get('content-type') || 'image/png');
      res.setHeader('Cache-Control', 'public, max-age=86400');
      res.send(buffer);
    } catch {
      res.status(502).send('Tile provider unavailable.');
    }
  });

  /* ── Evidence media (persisted, validated, no secrets in client) ── */
  app.post('/api/media/upload', rateLimit(20), (req, res) => {
    const { dataUrl, mimeType } = req.body ?? {};
    if (typeof dataUrl !== 'string' || !/^data:image\/(jpeg|png|webp);base64,/i.test(dataUrl)) {
      res.status(400).json({ error: 'A JPEG, PNG or WebP image is required.' });
      return;
    }
    const bytes = Buffer.from(dataUrl.slice(dataUrl.indexOf(',') + 1), 'base64');
    if (!bytes.length || bytes.length > 5 * 1024 * 1024) {
      res.status(413).json({ error: 'Image must be smaller than 5 MB after compression.' });
      return;
    }
    const ext = String(mimeType || dataUrl.match(/^data:image\/(\w+)/)?.[1] || 'jpeg')
      .replace('jpeg', 'jpg')
      .replace('png', 'png')
      .replace('webp', 'webp');
    const safeExt = ['jpg', 'png', 'webp'].includes(ext) ? ext : 'jpg';
    const filename = `${crypto.randomUUID()}.${safeExt}`;
    try {
      fs.mkdirSync(MEDIA_DIR, { recursive: true });
      fs.writeFileSync(path.join(MEDIA_DIR, filename), bytes);
    } catch (error) {
      console.error('[storage] Unable to store evidence. Set MEDIA_DIR to a writable path.', error);
      res.status(503).json({ error: 'Evidence storage is temporarily unavailable. Please try again later.' });
      return;
    }
    res.status(201).json({
      url: `/api/media/${filename}`,
      bytes: bytes.length,
      mimeType: `image/${safeExt === 'jpg' ? 'jpeg' : safeExt}`,
    });
  });

  app.get('/api/media/:id', (req, res) => {
    const id = String(req.params.id ?? '');
    if (!/^[0-9a-f-]{36}\.(jpg|png|webp)$/i.test(id)) {
      res.status(400).send('Invalid media id.');
      return;
    }
    const target = path.join(MEDIA_DIR, id);
    if (!fs.existsSync(target)) {
      res.status(404).send('Media not found.');
      return;
    }
    res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
    res.setHeader(
      'Content-Type',
      id.endsWith('.png') ? 'image/png' : id.endsWith('.webp') ? 'image/webp' : 'image/jpeg'
    );
    res.sendFile(target);
  });

  /* ── Submitted reports persist across restarts ──────────────── */
  app.get('/api/reports', (_req, res) => {
    res.json({ reports: readStoredReports() });
  });

  app.post('/api/reports', rateLimit(20), (req, res) => {
    const report = req.body as Record<string, unknown> | undefined;
    if (!report || typeof report.id !== 'string' || typeof report.complaintId !== 'string') {
      res.status(400).json({ error: 'A valid report payload is required.' });
      return;
    }
    const stored = readStoredReports();
    const entry = { ...report, persistedAt: new Date().toISOString() };
    const index = stored.findIndex((r) => r.id === report.id);
    if (index >= 0) stored[index] = entry;
    else stored.push(entry);
    if (!writeStoredReports(stored)) {
      res.status(503).json({ error: 'Report storage is temporarily unavailable. Please retry.' });
      return;
    }
    res.status(201).json({ stored: true, id: report.id });
  });

  app.patch('/api/reports/:id', requireAuth, (req, res) => {
    const stored = readStoredReports();
    const index = stored.findIndex((r) => r.id === req.params.id);
    if (index < 0) {
      res.status(404).json({ error: 'Report not found in persistent store.' });
      return;
    }
    stored[index] = { ...stored[index], ...(req.body as Record<string, unknown>), updatedAt: new Date().toISOString() };
    if (!writeStoredReports(stored)) {
      res.status(503).json({ error: 'Report storage is temporarily unavailable. Please retry.' });
      return;
    }
    res.json({ stored: true, id: req.params.id });
  });

  // Unknown API routes must return JSON, never the SPA shell.
  app.use('/api', (_req, res) => {
    res.status(404).json({ error: 'API endpoint not found.' });
  });

  // Express default error pages are HTML. Always return JSON for API failures
  // (bad JSON bodies, 413 body-too-large, unexpected exceptions).
  app.use((error: unknown, req: Request, res: Response, next: NextFunction) => {
    if (res.headersSent) {
      next(error);
      return;
    }
    const status = typeof (error as { status?: number })?.status === 'number' ? (error as { status: number }).status : 500;
    const safeStatus = status >= 400 && status < 600 ? status : 500;
    console.error(`[api-error] ${req.method} ${req.path}:`, error);
    if (req.path.startsWith('/api/')) {
      res.status(safeStatus).json({
        error:
          safeStatus === 413
            ? 'The request body is too large. Please compress images before uploading.'
            : safeStatus === 400
              ? 'The request could not be understood. Please check the submitted data.'
              : 'The server could not complete this request. Please try again.',
      });
      return;
    }
    res.status(safeStatus).send('Request failed.');
  });

  return app;
}

export const app = createServerApp();

async function startServer() {
  const httpServer = http.createServer(app);

  // Vite middleware in development, static SPA in production.
  if (!IS_PRODUCTION) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        hmr: process.env.DISABLE_HMR === 'true' ? false : { server: httpServer },
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else if (!IS_VERCEL) {
    const distDir = path.resolve(process.cwd(), process.env.DIST_DIR || 'dist');
    const indexHtml = path.join(distDir, 'index.html');
    if (!fs.existsSync(indexHtml)) {
      console.error('[startup] dist/index.html is missing. Run "npm run build" before "npm start".');
    }
    app.use(express.static(distDir, { index: false, maxAge: '1h' }));
    app.get('*', (_req, res) => {
      if (fs.existsSync(indexHtml)) res.sendFile(indexHtml);
      else res.status(404).send('Build output not found. Run npm run build.');
    });
  }

  const server = httpServer.listen(PORT, '0.0.0.0', () => {
    console.log(
      `NagaraRakshak server running at http://localhost:${PORT} (${IS_PRODUCTION ? 'production' : 'development'} mode)`
    );
  });

  server.on('error', (error: NodeJS.ErrnoException) => {
    if (error.code === 'EADDRINUSE') {
      console.error(`[fatal] Port ${PORT} is already in use. Set the PORT environment variable to another port.`);
    } else {
      console.error('[fatal] Failed to start the server:', error);
    }
    process.exit(1);
  });

  const shutdown = (signal: string) => {
    console.log(`[shutdown] Received ${signal}; closing server.`);
    httpServer.close(() => process.exit(0));
    setTimeout(() => process.exit(0), 5000).unref();
  };
  process.on('SIGTERM', () => shutdown('SIGTERM'));
  process.on('SIGINT', () => shutdown('SIGINT'));
}

if (!IS_VERCEL && process.env.IS_SERVERLESS !== 'true') {
  startServer().catch((error) => {
    console.error('[fatal] Server failed to start:', error);
    process.exit(1);
  });
}

export default app;
