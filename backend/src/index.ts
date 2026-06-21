import express, { type Request, type Response, type NextFunction } from 'express';
import cors from 'cors';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';
import multer from 'multer';
import { createClient } from '@supabase/supabase-js';
import ExcelJS from 'exceljs';
import jwt from 'jsonwebtoken';
import dotenv from 'dotenv';
import path from 'path';
import fs from 'fs';
import { randomUUID } from 'crypto';
import { registerDataRoutes } from './routes/dataRoutes';
import * as localStore from './db/localStore';

dotenv.config();

declare global {
  namespace Express {
    interface Request {
      admin?: { id: string; email: string };
    }
  }
}

const app = express();
const PORT = Number(process.env.PORT) || 3001;

const supabaseUrl = process.env.SUPABASE_URL || '';
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY || '';

if (!supabaseUrl || !supabaseServiceKey) {
  console.warn('Warning: SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY is not configured.');
}

const supabase = createClient(supabaseUrl, supabaseServiceKey, {
  auth: { persistSession: false, autoRefreshToken: false },
});

const JWT_SECRET = process.env.JWT_SECRET;
const ADMIN_EMAIL = process.env.ADMIN_EMAIL || 'abdelghany@admin.com';
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || 'shutterstudio';

if (!JWT_SECRET && process.env.NODE_ENV === 'production') {
  throw new Error('JWT_SECRET must be set in production');
}

function isDatabaseConnectionError(error: unknown): boolean {
  const msg = (error instanceof Error ? error.message : String(error)).toLowerCase();
  return (
    msg.includes('fetch failed') ||
    msg.includes('econnrefused') ||
    msg.includes('network') ||
    msg.includes('connect') ||
    msg.includes('timeout') ||
    msg.includes('enotfound') ||
    msg.includes('socket')
  );
}

async function ensureAdminUser() {
  try {
    const { error: pingErr } = await supabase.from('events').select('id').limit(1);
    if (pingErr && isDatabaseConnectionError(pingErr)) {
      throw pingErr;
    }

    const { data: list, error: listErr } = await supabase.auth.admin.listUsers({ perPage: 1000 });
    if (listErr) throw listErr;

    const existing = list?.users?.find((u) => u.email === ADMIN_EMAIL);

    if (existing) {
      const { error: updateErr } = await supabase.auth.admin.updateUserById(existing.id, {
        password: ADMIN_PASSWORD,
        app_metadata: { ...existing.app_metadata, role: 'admin' },
        user_metadata: { ...existing.user_metadata, role: 'admin' },
      });
      if (updateErr) throw updateErr;
      console.log(`Admin user ready: ${ADMIN_EMAIL}`);
      return;
    }

    const { error: createErr } = await supabase.auth.admin.createUser({
      email: ADMIN_EMAIL,
      password: ADMIN_PASSWORD,
      email_confirm: true,
      app_metadata: { role: 'admin' },
      user_metadata: { role: 'admin' },
    });
    if (createErr) throw createErr;
    console.log(`Admin user created: ${ADMIN_EMAIL}`);
  } catch (err) {
    console.warn('Could not ensure admin user — database connection failed.');
    console.warn(err instanceof Error ? err.message : err);
  }
}

function buildLoginResponse(user: { id: string; email?: string }, session: { access_token: string; refresh_token: string }) {
  const secret = JWT_SECRET || 'dev-only-secret';
  const token = jwt.sign(
    { id: user.id, email: user.email, role: 'admin' },
    secret,
    { expiresIn: '24h' }
  );

  return {
    message: 'Login successful',
    token,
    user: { id: user.id, email: user.email },
    session: {
      access_token: session.access_token,
      refresh_token: session.refresh_token,
    },
  };
}

app.use(helmet());
app.use(
  cors({
    origin: (origin, callback) => {
      if (
        !origin ||
        origin.startsWith('http://localhost:') ||
        origin.startsWith('http://127.0.0.1:')
      ) {
        callback(null, true);
      } else {
        callback(null, process.env.FRONTEND_URL || 'http://localhost:5173');
      }
    },
    credentials: true,
  })
);
app.use(express.json());

const LOCAL_UPLOADS_DIR = path.join(process.cwd(), 'uploads');
if (!fs.existsSync(LOCAL_UPLOADS_DIR)) {
  fs.mkdirSync(LOCAL_UPLOADS_DIR, { recursive: true });
}
app.use('/uploads', express.static(LOCAL_UPLOADS_DIR));

const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 100,
  message: { message: 'Too many requests, please try again later.' },
  standardHeaders: true,
  legacyHeaders: false,
});
app.use('/api', apiLimiter);

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 50 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    const allowedTypes = [
      'image/jpeg', 'image/png', 'image/gif', 'image/webp', 'image/svg+xml',
      'video/mp4', 'video/webm', 'video/quicktime',
      'audio/mpeg', 'audio/wav', 'audio/ogg', 'audio/mp4',
    ];
    if (allowedTypes.includes(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new Error('Invalid file type. Only images, videos, and audio are allowed.'));
    }
  },
});

async function authenticateAdmin(req: Request, res: Response, next: NextFunction) {
  const authHeader = req.headers.authorization;
  if (!authHeader?.startsWith('Bearer ')) {
    return res.status(401).json({ message: 'Unauthorized. Missing token.' });
  }

  const token = authHeader.split(' ')[1]!;

  const { data: { user }, error } = await supabase.auth.getUser(token);
  if (!error && user) {
    const role = user.app_metadata?.role ?? user.user_metadata?.role;
    if (role !== 'admin') {
      return res.status(403).json({ message: 'Forbidden. Admin role required.' });
    }
    req.admin = { id: user.id, email: user.email || '' };
    return next();
  }

  try {
    const secret = JWT_SECRET || 'dev-only-secret';
    const decoded = jwt.verify(token, secret) as { id: string; email: string; role?: string };
    if (decoded.role && decoded.role !== 'admin') {
      return res.status(403).json({ message: 'Forbidden. Admin role required.' });
    }
    req.admin = { id: decoded.id, email: decoded.email };
    next();
  } catch {
    return res.status(403).json({ message: 'Invalid or expired token.' });
  }
}

function buildLocalLoginResponse() {
  const secret = JWT_SECRET || 'dev-only-secret';
  const token = jwt.sign(
    { id: 'local-admin', email: ADMIN_EMAIL, role: 'admin' },
    secret,
    { expiresIn: '7d' }
  );
  return {
    message: 'Login successful',
    token,
    user: { id: 'local-admin', email: ADMIN_EMAIL },
    session: { access_token: token, refresh_token: token },
  };
}

app.get('/api/health', async (_req, res) => {
  res.json({
    status: 'ok',
    storage: 'local',
    timestamp: new Date().toISOString(),
  });
});

app.get('/api/auth/me', authenticateAdmin, (req, res) => {
  res.json({ user: req.admin });
});

app.post('/api/auth/login', async (req, res) => {
  const { email, password } = req.body;
  if (!email || !password) {
    return res.status(400).json({ message: 'Email and password are required.' });
  }

  const isDefaultAdmin = email === ADMIN_EMAIL && password === ADMIN_PASSWORD;

  try {
    let data: Awaited<ReturnType<typeof supabase.auth.signInWithPassword>>['data'] | null = null;
    let error: Awaited<ReturnType<typeof supabase.auth.signInWithPassword>>['error'] | null = null;

    try {
      ({ data, error } = await supabase.auth.signInWithPassword({ email, password }));

      if ((error || !data?.session) && isDefaultAdmin) {
        await ensureAdminUser();
        ({ data, error } = await supabase.auth.signInWithPassword({ email, password }));
      }
    } catch {
      if (isDefaultAdmin) {
        return res.json(buildLocalLoginResponse());
      }
      return res.status(401).json({ message: 'Invalid email or password.' });
    }

    if (error || !data?.user || !data.session) {
      if (isDefaultAdmin) {
        return res.json(buildLocalLoginResponse());
      }
      return res.status(401).json({ message: 'Invalid email or password.' });
    }

    const role = data.user.app_metadata?.role ?? data.user.user_metadata?.role;
    if (role !== 'admin') {
      return res.status(403).json({ message: 'Forbidden. Admin role required.' });
    }

    return res.json(buildLoginResponse(data.user, data.session));
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Internal server error.';
    return res.status(500).json({ message });
  }
});

registerDataRoutes(app, authenticateAdmin);

app.post('/api/media/upload', authenticateAdmin, upload.single('file'), async (req, res) => {
  if (!req.file) {
    return res.status(400).json({ message: 'No file uploaded.' });
  }

  try {
    const file = req.file;
    const fileExt = path.extname(file.originalname);
    const fileName = `${randomUUID()}${fileExt}`;
    const filePath = `uploads/${fileName}`;

    const { error } = await supabase.storage
      .from('media')
      .upload(filePath, file.buffer, {
        contentType: file.mimetype,
        cacheControl: '3600',
        upsert: false,
      });

    if (!error) {
      const { data: { publicUrl } } = supabase.storage.from('media').getPublicUrl(filePath);
      return res.json({
        message: 'File uploaded successfully',
        url: publicUrl,
        fileName,
      });
    }

    // Fallback: save locally when Supabase storage is unavailable
    const localPath = path.join(LOCAL_UPLOADS_DIR, fileName);
    fs.writeFileSync(localPath, file.buffer);
    const publicUrl = `/uploads/${fileName}`;

    return res.json({
      message: 'File uploaded successfully (local storage)',
      url: publicUrl,
      fileName,
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Internal server error.';
    return res.status(500).json({ message });
  }
});

app.get('/api/events/:id/export', authenticateAdmin, async (req, res) => {
  const id = String(req.params.id);

  try {
    const event = localStore.getEvent(id);
    if (!event) return res.status(404).json({ message: 'Event not found' });

    const pList = localStore.listEventParticipants(id);
    const workbook = new ExcelJS.Workbook();
    const sheet = workbook.addWorksheet('Trivia Leaderboard');

    sheet.columns = [
      { header: 'Rank', key: 'rank', width: 10 },
      { header: 'Participant Name', key: 'name', width: 25 },
      { header: 'Phone Number', key: 'phone', width: 20 },
      { header: 'Correct Answers', key: 'correct', width: 18 },
      { header: 'Total Score', key: 'score', width: 15 },
      { header: 'Completion Time (Seconds)', key: 'time', width: 25 },
      { header: 'Status', key: 'status', width: 15 },
      { header: 'Joined Time', key: 'joined', width: 25 },
    ];

    pList.forEach((p) => {
      sheet.addRow({
        rank: p.rank || '—',
        name: p.name,
        phone: p.phone,
        correct: p.correct_count,
        score: p.total_score,
        time: p.completion_time_seconds ? Number(p.completion_time_seconds).toFixed(2) : '—',
        status: p.is_completed ? 'Completed' : 'In Progress',
        joined: new Date(p.started_at).toLocaleString(),
      });
    });

    sheet.getRow(1).font = { bold: true, color: { argb: 'FFFFFF' } };
    sheet.getRow(1).fill = {
      type: 'pattern',
      pattern: 'solid',
      fgColor: { argb: '581C87' },
    };

    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    res.setHeader('Content-Disposition', `attachment; filename="${event.slug}-report.xlsx"`);
    await workbook.xlsx.write(res);
    return res.end();
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Internal server error.';
    return res.status(500).json({ message });
  }
});

app.use((err: Error, _req: Request, res: Response, _next: NextFunction) => {
  console.error(err.stack);
  res.status(500).json({ message: err.message || 'Something went wrong on the server.' });
});

app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
  ensureAdminUser().catch(() => {
    /* logged inside ensureAdminUser */
  });
});
