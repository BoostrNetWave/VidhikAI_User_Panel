// CRITICAL: Load environment variables FIRST before any other imports
import './config/env';

import express from 'express';
import mongoose from 'mongoose';
import cors from 'cors';
import cookieParser from 'cookie-parser';
import morgan from 'morgan';
import helmet from 'helmet';
import path from 'path';
import { fileURLToPath } from 'url';
import fs from 'fs';

import authRoutes from './routes/authRoutes';
import documentRoutes from './routes/documentRoutes';
import researchRoutes from './routes/researchRoutes';
import adminRoutes from './routes/adminRoutes';
import caseRoutes from './routes/caseRoutes';
import dashboardRoutes from './routes/dashboardRoutes';
import supportRoutes from './routes/supportRoutes';
import { optionalAuth } from './middleware/authMiddleware';
import { submitContactInquiry } from './controllers/supportController';
import consultationRoutes from './routes/consultationRoutes';
import subscriptionRoutes from './routes/subscriptionRoutes';
import notificationRoutes from './routes/notificationRoutes';
import documentReviewRoutes from './routes/documentReviewRoutes';
import blogRoutes from './routes/blogRoutes';
import signatureRoutes from './routes/signatureRoutes';
import SystemConfig from './models/SystemConfig';
import { verifyEmailConfiguration } from './utils/emailService';

const app = express();
const PORT = process.env.PORT || 5003;
console.log("Final PORT used:", PORT);

app.use(cors({
    origin: true, // Allow all origins in development
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization']
}));
app.use(helmet({
    contentSecurityPolicy: false,
    crossOriginResourcePolicy: false,
    crossOriginEmbedderPolicy: false
}));
app.use(morgan('dev'));
app.use(express.json({ limit: '15mb' }));
app.use(express.urlencoded({ extended: true, limit: '15mb' }));
app.use(cookieParser());

// Routes - Mounted with /api prefix as well as root & plural aliases for Nginx proxy compatibility
const registerRoute = (basePath: string, router: any) => {
    app.use(`/api${basePath}`, router);
    app.use(basePath, router);
};

registerRoute('/auth', authRoutes);
registerRoute('/documents', documentRoutes);
registerRoute('/research', researchRoutes);
registerRoute('/admin', adminRoutes);
registerRoute('/cases', caseRoutes);
registerRoute('/dashboard', dashboardRoutes);
registerRoute('/support', supportRoutes);
app.post(['/api/contact', '/contact'], optionalAuth, submitContactInquiry);
registerRoute('/consultations', consultationRoutes);
registerRoute('/subscription', subscriptionRoutes);
registerRoute('/subscriptions', subscriptionRoutes);
registerRoute('/payment', subscriptionRoutes);
registerRoute('/payments', subscriptionRoutes);
registerRoute('/notifications', notificationRoutes);
registerRoute('/document-reviews', documentReviewRoutes);
registerRoute('/blogs', blogRoutes);
registerRoute('/signatures', signatureRoutes);

// Basic Route
app.get('/api/health', (_req, res) => {
    res.json({ status: 'ok', message: 'Server is running' });
});

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// MongoDB Connection
const MONGO_URI = process.env.MONGO_URI || 'mongodb://localhost:27017/user-admin2';

import { getFileFromGridFS, getMimeType, saveFileToGridFS, syncLocalUploadsToGridFS } from './utils/gridfsStorage';

// Serve uploads from local disk or central MongoDB GridFS across servers
const uploadDirectories = [
    path.resolve(__dirname, '../uploads'),
    path.resolve(__dirname, './uploads'),
    path.resolve(process.cwd(), 'uploads'),
    path.resolve(__dirname, '../../lawyer-admin-main/backend/uploads'),
    '/var/www/vidhik/lawyer-admin-main/backend/uploads',
    '/var/www/html/Vidhik_AI_Lawyer/backend/uploads',
    '/var/www/html/lawyer/backend/uploads',
    '/var/www/html/VidhikAI_User_Panel/uploads',
    '/var/www/html/VidhikAI_User_Panel/server/uploads',
    '/var/www/vidhik/user-admin2/uploads'
];

// Universal file server (Disk -> GridFS Central Database -> Peer fallback)
const handleServeFile = async (req: express.Request, res: express.Response) => {
    try {
        const rawParam = req.params[0] || (req.params as any).filename || '';
        let filename = path.basename(rawParam.split('?')[0]);
        if (!filename) {
            return res.status(400).send('Filename required');
        }

        let decodedFilename = filename;
        try {
            decodedFilename = decodeURIComponent(filename);
        } catch {}

        const forceDownload = req.query.download === '1' || req.query.download === 'true';
        const downloadName = typeof req.query.name === 'string' && req.query.name.trim()
            ? path.basename(req.query.name.trim()).replace(/["\r\n]/g, '')
            : decodedFilename;

        // 1. Check local directories on disk first
        for (const dir of uploadDirectories) {
            if (fs.existsSync(dir)) {
                for (const candidate of [filename, decodedFilename]) {
                    const fullPath = path.join(dir, candidate);
                    if (fs.existsSync(fullPath) && fs.statSync(fullPath).isFile()) {
                        const mime = getMimeType(candidate);
                        res.setHeader('Content-Type', mime);
                        res.setHeader('Access-Control-Allow-Origin', '*');
                        res.setHeader('Cross-Origin-Resource-Policy', 'cross-origin');
                        res.setHeader('Cache-Control', 'public, max-age=86400');
                        if (forceDownload) res.setHeader('Content-Disposition', `attachment; filename="${downloadName}"`);
                        return res.sendFile(fullPath);
                    }
                }
            }
        }

        // 2. Not found on local disk: query central MongoDB GridFS!
        const gridResult = await getFileFromGridFS(filename);
        if (gridResult && gridResult.stream) {
            const mime = (gridResult.fileDoc as any)?.contentType || getMimeType(filename);
            res.setHeader('Content-Type', mime);
            res.setHeader('Access-Control-Allow-Origin', '*');
            res.setHeader('Cross-Origin-Resource-Policy', 'cross-origin');
            res.setHeader('Cache-Control', 'public, max-age=86400');
            if (forceDownload) res.setHeader('Content-Disposition', `attachment; filename="${downloadName}"`);
            if ((gridResult.fileDoc as any)?.length) {
                res.setHeader('Content-Length', (gridResult.fileDoc as any).length);
            }

            // Cache to local uploads dir asynchronously for super fast future loads
            const localCacheDir = path.resolve(__dirname, '../uploads');
            if (!fs.existsSync(localCacheDir)) {
                fs.mkdirSync(localCacheDir, { recursive: true });
            }
            const localCachePath = path.join(localCacheDir, filename);
            const cacheWriteStream = fs.createWriteStream(localCachePath);
            cacheWriteStream.on('error', (err) => console.warn('[GridFS Cache Write Error]:', err));
            gridResult.stream.pipe(cacheWriteStream);

            gridResult.stream.on('error', (err) => {
                console.error('[GridFS Stream Error]:', err);
                if (!res.headersSent) res.status(500).send('Stream error');
            });

            return gridResult.stream.pipe(res);
        }

        // 3. Fallback: try fetching from lawyer peer server if running in production/dev
        const peerUrl = process.env.LAWYER_SERVER_URL || 'http://localhost:5025';
        try {
            const peerResponse = await fetch(`${peerUrl}/uploads/${filename}`);
            if (peerResponse.ok && peerResponse.body) {
                const contentType = peerResponse.headers.get('content-type') || getMimeType(filename);
                res.setHeader('Content-Type', contentType);
                res.setHeader('Access-Control-Allow-Origin', '*');
                res.setHeader('Cross-Origin-Resource-Policy', 'cross-origin');
                const arrayBuffer = await peerResponse.arrayBuffer();
                const buffer = Buffer.from(arrayBuffer);
                // Cache to local uploads & GridFS
                const localCacheDir = path.resolve(__dirname, '../uploads');
                if (!fs.existsSync(localCacheDir)) {
                    fs.mkdirSync(localCacheDir, { recursive: true });
                }
                const localCachePath = path.join(localCacheDir, filename);
                fs.writeFileSync(localCachePath, buffer);
                await saveFileToGridFS(filename, localCachePath, contentType);
                return res.send(buffer);
            }
        } catch (_peerErr) {
            // Ignore peer fetch failure and proceed to 404
        }

        res.status(404).send('File Not Found');
    } catch (err: any) {
        console.error('[File Serve Error]:', err);
        res.status(500).send('Error serving file');
    }
};

app.get([
    '/uploads/:filename',
    '/uploads/*',
    '/user/uploads/:filename',
    '/user/uploads/*',
    '/lawyer/uploads/:filename',
    '/lawyer/uploads/*',
    '/user/lawyer/uploads/:filename',
    '/user/lawyer/uploads/*',
    '/api/uploads/:filename',
    '/api/uploads/*',
    '/user/api/uploads/:filename',
    '/user/api/uploads/*',
    '/lawyer/api/uploads/:filename',
    '/lawyer/api/uploads/*'
], handleServeFile);

// Serve static assets unconditionally (bulletproof routing)
let clientBuildPath = path.join(__dirname, '../dist/client');
if (!fs.existsSync(clientBuildPath)) {
    clientBuildPath = path.join(__dirname, '../../dist/client');
}
app.use('/user', express.static(clientBuildPath));
app.get(['/user', '/user/*'], (_req, res) => {
    res.sendFile(path.join(clientBuildPath, 'index.html'));
});

// Direct redirect for document review consultation URLs missing /user prefix
app.get(['/document-reviews/*', '/document-reviews', '/documents/reviews/*', '/documents/reviews'], (req, res) => {
    res.redirect(`/user${req.originalUrl}`);
});

import http from 'http';
import { initSocket } from './socket';

const server = http.createServer(app);
initSocket(server);

mongoose.connect(MONGO_URI)
    .then(async () => {
        console.log('Connected to MongoDB Atlas');
        console.log('URI used:', MONGO_URI);

        // Sync local uploads to MongoDB GridFS for seamless multi-server availability
        syncLocalUploadsToGridFS(path.resolve(__dirname, '../uploads')).catch(err => console.error(err));

        // Auto-sync official v3.0 Pricing Plans and Extra Credit Packages
        try {
            const defaultPlans = [
                { 
                    id: "free",
                    name: "Free", 
                    priceMonthly: 0, 
                    priceYearly: 0, 
                    monthlyCredits: 30,
                    desc: "Perfect for getting started with AI legal assistance", 
                    features: [
                        "30 Monthly AI Credits", 
                        "Simple & Detailed Legal Chat (1–3 credits)", 
                        "Basic Document Generation (5 credits)", 
                        "Short Document Review (up to 5,000 words)",
                        "Verified Lawyer Marketplace access",
                        "Credits reset each billing cycle"
                    ], 
                    gradient: "from-slate-500 to-slate-600", 
                    popular: false, 
                    iconName: "Zap", 
                    cta: "Current Active Plan", 
                    disabled: true, 
                    current: true, 
                    limits: { monthlyCredits: 30, maxChatWords: 5000, maxDocGenWords: 2000, maxDocReviewWords: 5000 } 
                },
                { 
                    id: "starter",
                    name: "Starter", 
                    priceMonthly: 499, 
                    priceYearly: 4990, 
                    monthlyCredits: 150,
                    desc: "Designed for individuals, freelancers & emerging startups", 
                    features: [
                        "150 Monthly AI Credits", 
                        "Advanced Legal Chat (up to 10,000 words)", 
                        "Standard Document Generation (10 credits)", 
                        "Standard Document Review (up to 15,000 words)",
                        "Verified Lawyer Marketplace access",
                        "Priority AI processing speed"
                    ], 
                    gradient: "from-accent to-purple-500", 
                    popular: true, 
                    bestValue: true,
                    iconName: "Crown", 
                    cta: "Upgrade to Starter", 
                    disabled: false, 
                    limits: { monthlyCredits: 150, maxChatWords: 10000, maxDocGenWords: 5000, maxDocReviewWords: 15000 } 
                },
                { 
                    id: "growth",
                    name: "Growth", 
                    priceMonthly: 1499, 
                    priceYearly: 14990, 
                    monthlyCredits: 500,
                    desc: "For growing businesses, law chambers & comprehensive legal operations", 
                    features: [
                        "500 Monthly AI Credits", 
                        "All Legal Chat tiers with extended context", 
                        "Large Document Generation (up to 15,000 words)", 
                        "Large Document Review (up to 50,000 words)",
                        "Verified Lawyer Marketplace access",
                        "Maximum AI speed & priority support"
                    ], 
                    gradient: "from-indigo-500 to-blue-600", 
                    popular: false, 
                    iconName: "Building2", 
                    cta: "Upgrade to Growth", 
                    disabled: false, 
                    limits: { monthlyCredits: 500, maxChatWords: 10000, maxDocGenWords: 15000, maxDocReviewWords: 50000 } 
                }
            ];

            const defaultPackages = [
                { id: "extra-50", credits: 50, price: 199, desc: "50 Extra AI Credits", popular: false },
                { id: "extra-100", credits: 100, price: 349, desc: "100 Extra AI Credits", popular: true },
                { id: "extra-250", credits: 250, price: 749, desc: "250 Extra AI Credits", popular: false },
                { id: "extra-500", credits: 500, price: 1299, desc: "500 Extra AI Credits", popular: false },
                { id: "extra-1000", credits: 1000, price: 2299, desc: "1,000 Extra AI Credits", popular: false }
            ];

            await SystemConfig.findOneAndUpdate(
                { key: 'USER_PRICING_PLANS' },
                { 
                    key: 'USER_PRICING_PLANS',
                    value: defaultPlans,
                    category: 'user_panel',
                    description: 'Official v3.0 subscription plans'
                },
                { upsert: true }
            );

            await SystemConfig.findOneAndUpdate(
                { key: 'EXTRA_CREDIT_PACKAGES' },
                { 
                    key: 'EXTRA_CREDIT_PACKAGES',
                    value: defaultPackages,
                    category: 'user_panel',
                    description: 'Official v3.0 extra AI credit packages'
                },
                { upsert: true }
            );

            // Auto-sync official v3.0 Landing Page section default configs if missing
            const defaultLandingConfigs = [
                // Hero & Badges
                { key: 'LANDING_HERO_TITLE', value: 'Affordable Legal Service', category: 'landing', description: 'Main headline on the landing page' },
                { key: 'LANDING_HERO_SUBTITLE', value: 'Create legal documents, review contracts, and get legal help instantly using AI. Designed for startups, freelancers, and businesses.', category: 'landing', description: 'Subtitle text under the main headline' },
                { key: 'LANDING_HERO_BADGE', value: 'AI-POWERED LEGAL PLATFORM', category: 'landing', description: 'Top badge tag text on hero section' },
                { key: 'LANDING_HERO_PRIMARY_CTA_TEXT', value: 'Get Started Free', category: 'landing', description: 'Primary CTA button label' },
                { key: 'LANDING_HERO_PRIMARY_CTA_LINK', value: '/user/auth?mode=register', category: 'landing', description: 'Primary CTA target link' },
                { key: 'LANDING_HERO_SECONDARY_CTA_TEXT', value: 'Log In', category: 'landing', description: 'Secondary CTA button label' },
                { key: 'LANDING_HERO_SECONDARY_CTA_LINK', value: '#demo', category: 'landing', description: 'Secondary CTA target link' },
                { key: 'LANDING_HERO_TRUST_TEXT', value: 'Trusted by legal professionals', category: 'landing', description: 'Trust badge copy' },
                { key: 'LANDING_HERO_STAT_NUMBER', value: '24', category: 'landing', description: 'Floating date stat badge' },
                { key: 'LANDING_HERO_IMAGE', value: '', category: 'landing', description: 'Custom hero dashboard screenshot URL' },

                // Workflow (How It Works)
                { key: 'LANDING_WORKFLOW_TAG', value: 'Workflow', category: 'landing', description: 'Section pill tag for workflow' },
                { key: 'LANDING_WORKFLOW_TITLE', value: 'From blank page to executed agreement in minutes.', category: 'landing', description: 'Workflow section title' },
                { key: 'LANDING_WORKFLOW_SUBTITLE', value: 'Our intelligent workflow removes the friction from legal documentation, letting you focus on your actual business.', category: 'landing', description: 'Workflow section subtitle' },
                { 
                    key: 'LANDING_WORKFLOW_STEPS', 
                    value: [
                        { num: "01", title: "Choose a document", desc: "Select the legal document you need from our verified template library." },
                        { num: "02", title: "Provide your details", desc: "Answer a few simple questions in plain English to customize your document." },
                        { num: "03", title: "Generate and review", desc: "Our AI engine instantly drafts the contract. Review and edit as needed." },
                        { num: "04", title: "Download or use", desc: "Export securely to PDF or Word, ready for signatures or filing." }
                    ], 
                    category: 'landing', 
                    description: 'Workflow step cards array' 
                },

                // Audience (Who It Is For)
                { key: 'LANDING_AUDIENCE_TAG', value: 'Who it is for', category: 'landing', description: 'Audience section tag' },
                { key: 'LANDING_AUDIENCE_TITLE', value: 'Built for modern teams and professionals.', category: 'landing', description: 'Audience section title' },
                { 
                    key: 'LANDING_AUDIENCE_CARDS', 
                    value: [
                        { label: "Startups", desc: "Draft incorporation documents, founder agreements, NDAs, and equity structures instantly." },
                        { label: "Freelancers", desc: "Protect your work with bulletproof service contracts, invoices, and IP assignments." },
                        { label: "Small Businesses", desc: "Manage employment agreements, compliance checklists, and corporate policies." },
                        { label: "Individuals", desc: "Handle personal legal matters like rental agreements, wills, and basic legal guidance." }
                    ], 
                    category: 'landing', 
                    description: 'Audience cards array' 
                },

                // Testimonials
                { key: 'LANDING_TESTIMONIALS_TITLE', value: 'Trusted by professionals navigating complex work.', category: 'landing', description: 'Testimonials title' },
                { key: 'LANDING_TESTIMONIALS_SUBTITLE', value: 'Built for founders, businesses, legal teams, and professionals who need to move through complex legal work with clarity and confidence.', category: 'landing', description: 'Testimonials subtitle' },
                { 
                    key: 'LANDING_TESTIMONIALS_ITEMS', 
                    value: [
                        { id: "t1", name: "Priya Sharma", role: "Startup Founder", text: "Vidhik AI helped us draft all our incorporation documents in under an hour. The speed and precision is unmatched, letting us focus entirely on building our product.", avatar: "PS" },
                        { id: "t2", name: "Anita Desai", role: "Director", company: "Desai Ventures", text: "The contract review feature is a game changer. It consistently catches clauses I would have missed and allows us to negotiate with absolute clarity and zero anxiety.", avatar: "AD", featured: true },
                        { id: "t3", name: "Rahul Mehra", role: "Freelance Designer", text: "I finally have proper contracts for my clients. The AI assistant answered all my legal questions instantly. It's the best tool for protecting my independent business.", avatar: "RM" }
                    ], 
                    category: 'landing', 
                    description: 'Customer reviews array' 
                },

                // Pricing & FAQ Title
                { key: 'LANDING_PRICING_TITLE', value: 'Smart pricing for serious growth.', category: 'landing', description: 'Pricing section title' },
                { key: 'LANDING_PRICING_SUBTITLE', value: 'Our plans are designed to give you everything you need to scale your legal operations securely.', category: 'landing', description: 'Pricing section subtitle' },
                { key: 'LANDING_FAQ_TITLE', value: 'Frequently asked questions.', category: 'landing', description: 'FAQ section title' },

                // Navbar & Footer
                { key: 'LANDING_NAVBAR_BRAND', value: 'Vidhik AI', category: 'landing', description: 'Brand name displayed in navbar' },
                { key: 'LANDING_LOGO_URL', value: '', category: 'landing', description: 'Logo image URL' },
                { key: 'LANDING_FOOTER_TAGLINE', value: 'Intelligent legal drafting, contract review, and powerful tools for modern teams.', category: 'landing', description: 'Footer tagline subtext' },
                { key: 'LANDING_FOOTER_COPYRIGHT', value: '© 2026 Vidhik AI. All rights reserved.', category: 'landing', description: 'Footer copyright statement' },
                { key: 'LANDING_FOOTER_STATUS_TEXT', value: 'All systems operational', category: 'landing', description: 'System status indicator copy' }
            ];

            const { syncToWebsiteContentCollection } = await import('./controllers/adminController');

            for (const cfg of defaultLandingConfigs) {
                const existing = await SystemConfig.findOne({ key: cfg.key });
                if (!existing || existing.value === 'Watch Demo' || existing.value === 'Watch Now' || existing.value === 'Legal work, drafted with intelligence.' || existing.value === 'Get started with Vidhik AI' || existing.value === 'Start Free Trial') {
                    await SystemConfig.findOneAndUpdate({ key: cfg.key }, cfg, { upsert: true });
                    await syncToWebsiteContentCollection(cfg.key, cfg.value);
                }
            }

            console.log('✅ Official v3.0 Pricing Plans, Credit Packages, and Landing Section Configs synced to database');

            // Auto-sync & heal core LLM Infrastructure configs
            const defaultLLMConfigs = [
                {
                    key: 'LLM_CONFIG_DEFAULT',
                    value: {
                        provider: 'openai',
                        model: 'gpt-4o',
                        apiKey: '',
                        baseUrl: '',
                        temperature: 0.7,
                        maxTokens: 4000,
                        systemPrompt: 'You are Vidhik AI, an expert AI legal system assisting Indian legal professionals and citizens.'
                    },
                    category: 'llm',
                    description: 'Default LLM configuration used across the Vidhik AI platform when no specific feature config matches.'
                },
                {
                    key: 'LLM_CONFIG_CHATBOT',
                    value: {
                        provider: 'openai',
                        model: 'gpt-4o-mini',
                        apiKey: '',
                        baseUrl: '',
                        temperature: 0.7,
                        maxTokens: 4000,
                        systemPrompt: 'You are Vidhik AI Assistant, specialized in Indian legal queries, case research, IPC/BNS sections, and legal advice.'
                    },
                    category: 'llm',
                    description: 'AI model configuration for the interactive Legal Research and Chatbot assistant.'
                },
                {
                    key: 'LLM_CONFIG_DOC_GEN',
                    value: {
                        provider: 'openai',
                        model: 'gpt-4o',
                        apiKey: '',
                        baseUrl: '',
                        temperature: 0.5,
                        maxTokens: 4000,
                        systemPrompt: 'You are an elite legal drafting expert in Indian law. Generate exhaustive, legally binding documents formatted with clean semantic HTML.'
                    },
                    category: 'llm',
                    description: 'AI model configuration for generating legal agreements, notices, and contracts.'
                },
                {
                    key: 'LLM_CONFIG_DOC_REVIEW',
                    value: {
                        provider: 'openai',
                        model: 'gpt-4o',
                        apiKey: '',
                        baseUrl: '',
                        temperature: 0.2,
                        maxTokens: 4000,
                        systemPrompt: 'You are a meticulous contract auditor. Review legal documents for risks, missing clauses, and compliance under Indian laws.'
                    },
                    category: 'llm',
                    description: 'AI model configuration for analyzing uploaded contracts, highlighting risks, and evaluating legal obligations.'
                }
            ];

            for (const cfg of defaultLLMConfigs) {
                const existing = await SystemConfig.findOne({ key: cfg.key });
                if (!existing) {
                    await SystemConfig.create(cfg);
                } else {
                    // Self-healing: if model is empty or invalid (e.g. 'GPT-5.6 Luna'), heal to valid model
                    const val = existing.value || {};
                    if (!val.model || val.model === 'GPT-5.6 Luna' || !val.provider) {
                        await SystemConfig.findOneAndUpdate(
                            { key: cfg.key },
                            {
                                $set: {
                                    'value.model': cfg.value.model,
                                    'value.provider': val.provider || cfg.value.provider,
                                    category: 'llm',
                                    description: cfg.description
                                }
                            }
                        );
                    }
                }
            }
            console.log('✅ AI Infrastructure & LLM Engine configurations verified and operational');
        } catch (syncErr) {
            console.warn('⚠️ Config sync warning:', syncErr);
        }

        server.listen(PORT, () => {
            console.log(`\n=================================================`);
            console.log(`🚀 Server running on port ${PORT}`);
            console.log(`👉 API URL: http://localhost:${PORT}/api`);
            console.log(`=================================================\n`);

            // Verify SMTP configuration on startup
            verifyEmailConfiguration().catch(err => {
                console.error('[Startup] Email verification check error:', err);
            });
        });
    })
    .catch((err) => {
        console.error('MongoDB connection error:', err);
    });
