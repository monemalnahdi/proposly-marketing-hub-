require('dotenv').config();

const express   = require('express');
const mongoose  = require('mongoose');
const multer    = require('multer');
const jwt       = require('jsonwebtoken');
const cors      = require('cors');
const path      = require('path');
const fs        = require('fs');
const fetch     = require('node-fetch');

const app  = express();
const PORT = process.env.PORT      || 4000;
const DB   = process.env.MONGODB_URI || 'mongodb://localhost:27017/proposly_marketing';
const JWT_SECRET = process.env.JWT_SECRET || 'proposly_marketing_secret_change_me';
const BASE_URL   = process.env.BASE_URL   || `http://localhost:${PORT}`;
const UPLOAD_DIR = path.join(__dirname, 'public', 'uploads', 'marketing');

if (!fs.existsSync(UPLOAD_DIR)) fs.mkdirSync(UPLOAD_DIR, { recursive: true });

/* ── Middleware ── */
app.use(cors({ origin: '*' }));
app.use(express.json({ limit: '20mb' }));
app.use('/uploads', express.static(path.join(__dirname, 'public', 'uploads')));

/* ── Serve React App (production) ── */
const clientBuild = path.join(__dirname, 'client', 'dist');
if (fs.existsSync(clientBuild)) {
  app.use(express.static(clientBuild));
}

/* ── MongoDB ── */
const MarketingDataSchema = new mongoose.Schema({
  _id:          { type: String, default: 'main' },
  posts:        { type: Array,  default: [] },
  strategies:   { type: Array,  default: [] },
  tactics:      { type: Array,  default: [] },
  library:      { type: Array,  default: [] },
  statuses:     { type: mongoose.Schema.Types.Mixed, default: {} },
  postUrls:     { type: mongoose.Schema.Types.Mixed, default: {} },
  overrides:    { type: mongoose.Schema.Types.Mixed, default: {} },
  dismissed:    { type: Array,  default: [] },
  trash:        { type: mongoose.Schema.Types.Mixed, default: { strategies:[], tactics:[], posts:[] } },
  libCtx:       { type: String, default: '' },
  customTags:   { type: Array,  default: [] },
  anthropicKey: { type: String, default: '' },
  updatedAt:    { type: Date,   default: Date.now },
}, { _id: false });

const DesignSchema = new mongoose.Schema({
  postId:         { type: String, required: true, index: true },
  version:        { type: Number, required: true },
  url:            { type: String, required: true },
  filename:       { type: String, required: true },
  uploadedBy:     { type: String, required: true },
  uploadedByName: { type: String, required: true },
  uploadedAt:     { type: Date,   default: Date.now },
  status:         { type: String, enum: ['pending','approved','rejected'], default: 'pending' },
  comments: [{
    id: String, text: { type: String, required: true },
    author: { type: String, required: true },
    authorName: { type: String, required: true },
    createdAt: { type: Date, default: Date.now },
  }],
});

const MarketingData = mongoose.model('marketing_data',    MarketingDataSchema);
const Design        = mongoose.model('marketing_designs', DesignSchema);

/* ── Users ── */
const USERS = [
  { email: 'monem@proposly.app', password: 'monem@proposly.app', name: 'منعم',  role: 'admin'     },
  { email: 'suzan@proposly.app', password: 'suzan@proposly.app', name: 'سوزان', role: 'publisher' },
  { email: 'muaz@proposly.app',  password: 'muaz@proposly.app',  name: 'معاذ',  role: 'designer'  },
];

/* ── Multer ── */
const storage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, UPLOAD_DIR),
  filename:    (_req, file,  cb) => {
    const safe = file.originalname.replace(/[^a-zA-Z0-9._-]/g, '_');
    cb(null, `${Date.now()}_${safe}`);
  },
});
const upload = multer({
  storage,
  limits: { fileSize: 10 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    ['image/jpeg','image/png','image/webp','image/gif'].includes(file.mimetype)
      ? cb(null, true) : cb(new Error('نوع الملف غير مدعوم'));
  },
});

/* ── Auth Middleware ── */
const auth = (req, res, next) => {
  const header = req.headers.authorization;
  if (!header?.startsWith('Bearer '))
    return res.status(401).json({ success: false, message: 'غير مصرح' });
  try {
    req.user = jwt.verify(header.slice(7), JWT_SECRET);
    next();
  } catch {
    res.status(401).json({ success: false, message: 'جلسة منتهية' });
  }
};

const adminOnly = (req, res, next) => {
  if (req.user?.role !== 'admin')
    return res.status(403).json({ success: false, message: 'للمدير فقط' });
  next();
};

/* ════════════════════════════════════════
   API ROUTES
════════════════════════════════════════ */
const r = express.Router();

/* Health */
r.get('/health', (_req, res) => res.json({ success: true, message: '✅ Marketing Hub running' }));

/* Auth */
r.post('/auth/login', async (req, res) => {
  const { email, password } = req.body;
  const user = USERS.find(u => u.email === email && u.password === password);
  if (!user) return res.status(401).json({ success: false, message: 'البريد الإلكتروني أو كلمة المرور غير صحيحة' });
  const token = jwt.sign({ email: user.email, name: user.name, role: user.role }, JWT_SECRET, { expiresIn: '30d' });
  res.json({ success: true, token, user: { email: user.email, name: user.name, role: user.role } });
});

/* Data */
r.get('/data', auth, async (_req, res) => {
  try {
    let data = await MarketingData.findById('main');
    if (!data) data = await MarketingData.create({ _id: 'main' });
    res.json({ success: true, data });
  } catch { res.status(500).json({ success: false, message: 'خطأ في قراءة البيانات' }); }
});

r.post('/data', auth, async (req, res) => {
  try {
    const payload = { ...req.body, updatedAt: new Date() };
    if (req.user?.role !== 'admin') delete payload.anthropicKey;
    await MarketingData.findByIdAndUpdate('main', payload, { upsert: true, new: true });
    res.json({ success: true });
  } catch { res.status(500).json({ success: false, message: 'خطأ في حفظ البيانات' }); }
});

/* API Key */
r.post('/settings/api-key', auth, adminOnly, async (req, res) => {
  const { key } = req.body;
  if (!key?.startsWith('sk-ant-')) return res.status(400).json({ success: false, message: 'مفتاح غير صالح' });
  await MarketingData.findByIdAndUpdate('main', { anthropicKey: key }, { upsert: true });
  res.json({ success: true });
});

r.delete('/settings/api-key', auth, adminOnly, async (_req, res) => {
  await MarketingData.findByIdAndUpdate('main', { anthropicKey: '' });
  res.json({ success: true });
});

/* Upload */
r.post('/upload', auth, upload.single('file'), (req, res) => {
  if (!req.file) return res.status(400).json({ success: false, message: 'لم يتم رفع أي ملف' });
  const url = `${BASE_URL}/uploads/marketing/${req.file.filename}`;
  res.json({ success: true, url, filename: req.file.filename });
});

/* Designs */
r.get('/designs/:postId', auth, async (req, res) => {
  try {
    const designs = await Design.find({ postId: req.params.postId }).sort({ version: 1 });
    res.json({ success: true, designs });
  } catch { res.status(500).json({ success: false, message: 'خطأ في جلب التصاميم' }); }
});

r.post('/designs', auth, upload.single('file'), async (req, res) => {
  if (!req.file) return res.status(400).json({ success: false, message: 'لم يتم رفع أي ملف' });
  const { postId } = req.body;
  if (!postId) return res.status(400).json({ success: false, message: 'postId مطلوب' });
  try {
    const count  = await Design.countDocuments({ postId });
    const url    = `${BASE_URL}/uploads/marketing/${req.file.filename}`;
    const design = await Design.create({
      postId, version: count + 1, url, filename: req.file.filename,
      uploadedBy: req.user.email, uploadedByName: req.user.name,
      status: 'pending', comments: [],
    });
    res.json({ success: true, design });
  } catch { res.status(500).json({ success: false, message: 'خطأ في حفظ التصميم' }); }
});

r.patch('/designs/:designId', auth, async (req, res) => {
  const { status, comment } = req.body;
  try {
    const design = await Design.findById(req.params.designId);
    if (!design) return res.status(404).json({ success: false, message: 'التصميم غير موجود' });
    if (status) {
      if (req.user?.role !== 'admin') return res.status(403).json({ success: false, message: 'للمدير فقط' });
      design.status = status;
      if (status === 'approved')
        await Design.updateMany({ postId: design.postId, _id: { $ne: design._id } }, { status: 'rejected' });
    }
    if (comment?.text) {
      design.comments.push({ id: Date.now().toString(), text: comment.text, author: req.user.email, authorName: req.user.name, createdAt: new Date() });
    }
    await design.save();
    res.json({ success: true, design });
  } catch { res.status(500).json({ success: false, message: 'خطأ في تحديث التصميم' }); }
});

r.delete('/designs/:designId', auth, adminOnly, async (req, res) => {
  try {
    const design = await Design.findById(req.params.designId);
    if (!design) return res.status(404).json({ success: false, message: 'غير موجود' });
    const filePath = path.join(UPLOAD_DIR, design.filename);
    if (fs.existsSync(filePath)) fs.unlinkSync(filePath);
    await design.deleteOne();
    res.json({ success: true });
  } catch { res.status(500).json({ success: false, message: 'خطأ في الحذف' }); }
});

/* AI Proxy */
r.post('/ai', auth, async (req, res) => {
  try {
    const data   = await MarketingData.findById('main');
    const apiKey = data?.anthropicKey || process.env.ANTHROPIC_API_KEY;
    if (!apiKey) return res.status(400).json({ success: false, message: 'مفتاح Anthropic غير محدد' });
    const response = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: { 'Content-Type':'application/json', 'x-api-key':apiKey, 'anthropic-version':'2023-06-01' },
      body: JSON.stringify(req.body),
    });
    const result = await response.json();
    res.json(result);
  } catch { res.status(500).json({ success: false, message: 'خطأ في الاتصال بـ Anthropic' }); }
});

app.use('/api/marketing', r);

/* ── SPA Fallback ── */
if (fs.existsSync(clientBuild)) {
  app.get('*', (_req, res) => {
    res.sendFile(path.join(clientBuild, 'index.html'));
  });
}

/* ── Root (no build) ── */
app.get('/', (_req, res) => {
  if (!fs.existsSync(clientBuild)) {
    res.json({ message: '✅ Proposly Marketing API running', health: '/api/marketing/health' });
  }
});

/* ── Start ── */
mongoose.connect(DB)
  .then(() => {
    console.log('✅ MongoDB connected');
    app.listen(PORT, () => console.log(`✅ Server → http://localhost:${PORT}`));
  })
  .catch(err => {
    console.error('❌ MongoDB failed:', err.message);
    process.exit(1);
  });
