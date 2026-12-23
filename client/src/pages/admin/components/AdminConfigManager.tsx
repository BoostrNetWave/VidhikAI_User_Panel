import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Switch } from '@/components/ui/switch';
import { Slider } from '@/components/ui/slider';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import {
  Globe,
  User,
  ShieldCheck,
  Save,
  Plus,
  Trash2,
  Sliders,
  DollarSign,
  Search,
  CheckCircle2,
  HelpCircle,
  MessageSquare,
  Crown,
  Zap,
  AlertCircle,
  Eye,
  RefreshCw,
  FileText,
  LayoutGrid,
  Layers,
  ArrowUpRight,
  Megaphone,
  CreditCard,
  Building2,
  Lock,
  Tag,
  Upload,
  Mail,
  Send
} from 'lucide-react';
import { toast } from 'sonner';
import api from '@/lib/api';
import { adminService } from '@/services/adminService';

interface AdminConfigManagerProps {
  configs: any[];
  editingJsonConfig: any;
  setEditingJsonConfig: (config: any) => void;
  onUpdate: (key: string, value: any) => Promise<void>;
}

export function AdminConfigManager({
  configs = [],
  editingJsonConfig = {},
  setEditingJsonConfig,
  onUpdate
}: AdminConfigManagerProps) {
  const [mainTab, setMainTab] = useState<'landing' | 'user' | 'lawyer' | 'smtp'>('landing');
  const [subTabLanding, setSubTabLanding] = useState('hero');
  const [searchQuery, setSearchQuery] = useState('');
  const [isSaving, setIsSaving] = useState(false);
  const [publicLawyers, setPublicLawyers] = useState<any[]>([]);
  const [loadingLawyers, setLoadingLawyers] = useState(false);
  const [smtpData, setSmtpData] = useState<any>({
    host: 'smtp.gmail.com',
    port: 465,
    secure: true,
    user: '',
    pass: '',
    from: ''
  });
  const [testSmtpEmail, setTestSmtpEmail] = useState('');
  const [testingSmtp, setTestingSmtp] = useState(false);
  const [smtpTestResult, setSmtpTestResult] = useState<{ success: boolean; message: string } | null>(null);

  // Helper to retrieve config by key
  const getConfig = (key: string, defaultValue: any = '') => {
    const item = configs.find(c => c.key === key);
    return item !== undefined && item !== null ? item.value : defaultValue;
  };

  // Local state for complex object editing
  const [heroData, setHeroData] = useState<any>({
    title: 'Affordable Legal Service',
    subtitle: 'Create legal documents, review contracts, and get legal help instantly using AI. Designed for startups, freelancers, and businesses.',
    badge: 'AI-POWERED LEGAL PLATFORM',
    primaryCtaText: 'Get Started Free',
    primaryCtaLink: '/user/auth?mode=register',
    secondaryCtaText: 'Log In',
    secondaryCtaLink: '#demo',
    trustText: 'Trusted by 100+ legal teams & founders',
    trustRating: '5.0',
    statNumber: '24',
    imageUrl: '',
  });

  const [servicesData, setServicesData] = useState<any>({
    tag: 'SERVICES',
    title: 'Everything you need, in one place',
    subtitle: 'From document drafting to contract review and legal guidance — Vidhik AI simplifies legal work for modern businesses.',
    cards: [
      { id: "doc-gen", category: "Drafting & Generation", titleLine1: "AI Document", titleLine2: "Generator", description: "Create legally sound documents in minutes, tailored to your business needs.", link: "/services" },
      { id: "contract-review", category: "Risk Analysis", titleLine1: "AI Contract", titleLine2: "Review", description: "Identify risks, missing clauses and unfavorable terms before you sign.", link: "/services" },
      { id: "legal-chat", category: "Instant Answers", titleLine1: "Legal AI", titleLine2: "Assistant", description: "Get reliable, plain-English answers to complex legal and compliance questions.", link: "/services" },
      { id: "expert-consult", category: "Human-in-the-loop", titleLine1: "Expert Legal", titleLine2: "Consultation", description: "Connect with verified lawyers for specialized advice when you need human expertise.", link: "/services" },
      { id: "case-management", category: "Workflow", titleLine1: "Smart Case", titleLine2: "Management", description: "Track documents, deadlines, and legal workflows in one unified dashboard.", link: "/services" },
      { id: "secure-vault", category: "Confidential Storage", titleLine1: "Secure Document", titleLine2: "Vault", description: "Bank-grade encrypted storage ensuring your legal files remain confidential and protected.", link: "/services" }
    ]
  });

  const [documentsData, setDocumentsData] = useState<any>({
    title: 'Legal documents, verified.',
    subtitle: 'Generate structured, legally sound agreements instantly. Choose from our library of intelligent templates.',
    categories: ["Corporate", "Employment", "IP & Tech", "Commercial", "All"],
    items: [
      { title: "ESOP Plan", category: "Corporate", time: "5 min", verified: true },
      { title: "Board Resolution", category: "Corporate", time: "2 min", verified: true },
      { title: "Shareholder Resolution", category: "Corporate", time: "3 min", verified: true },
      { title: "Employment Agreement", category: "Employment", time: "5 min", verified: true },
      { title: "Consultant Agreement", category: "Employment", time: "4 min", verified: true },
      { title: "HR Policy Manual", category: "Employment", time: "10 min", verified: false },
      { title: "Non-Disclosure Agreement", category: "IP & Tech", time: "3 min", verified: true },
      { title: "IP Assignment", category: "IP & Tech", time: "5 min", verified: true },
      { title: "Software Development Agreement", category: "IP & Tech", time: "8 min", verified: true },
      { title: "B2B Service Agreement", category: "Commercial", time: "6 min", verified: true },
    ]
  });

  const [workflowData, setWorkflowData] = useState<any>({
    tag: 'Workflow',
    title: 'From blank page to executed agreement in minutes.',
    subtitle: 'Our intelligent workflow removes the friction from legal documentation, letting you focus on your actual business.',
    steps: [
      { num: "01", title: "Choose a document", desc: "Select the legal document you need from our verified template library." },
      { num: "02", title: "Provide your details", desc: "Answer a few simple questions in plain English to customize your document." },
      { num: "03", title: "Generate and review", desc: "Our AI engine instantly drafts the contract. Review and edit as needed." },
      { num: "04", title: "Download or use", desc: "Export securely to PDF or Word, ready for signatures or filing." }
    ]
  });

  const [audienceData, setAudienceData] = useState<any>({
    tag: 'Who it is for',
    title: 'Built for modern teams and professionals.',
    cards: [
      { label: "Startups", desc: "Draft incorporation documents, founder agreements, NDAs, and equity structures instantly." },
      { label: "Freelancers", desc: "Protect your work with bulletproof service contracts, invoices, and IP assignments." },
      { label: "Small Businesses", desc: "Manage employment agreements, compliance checklists, and corporate policies." },
      { label: "Individuals", desc: "Handle personal legal matters like rental agreements, wills, and basic legal guidance." }
    ]
  });

  const [testimonialsData, setTestimonialsData] = useState<any>({
    title: 'Trusted by professionals navigating complex work.',
    subtitle: 'Built for founders, businesses, legal teams, and professionals who need to move through complex legal work with clarity and confidence.',
    items: [
      { id: "t1", name: "Priya Sharma", role: "Startup Founder", text: "Vidhik AI helped us draft all our incorporation documents in under an hour. The speed and precision is unmatched, letting us focus entirely on building our product.", avatar: "PS" },
      { id: "t2", name: "Anita Desai", role: "Director", company: "Desai Ventures", text: "The contract review feature is a game changer. It consistently catches clauses I would have missed and allows us to negotiate with absolute clarity and zero anxiety.", avatar: "AD", featured: true },
      { id: "t3", name: "Rahul Mehra", role: "Freelance Designer", text: "I finally have proper contracts for my clients. The AI assistant answered all my legal questions instantly. It's the best tool for protecting my independent business.", avatar: "RM" }
    ]
  });

  const [faqData, setFaqData] = useState<any>({
    title: 'Frequently asked questions.',
    items: [
      { question: "Are the legal documents legally binding?", answer: "Yes. Documents generated by Vidhik AI are based on verified templates used by practicing lawyers. However, they should be reviewed to ensure they meet your specific jurisdiction's requirements." },
      { question: "How secure is my data and confidential information?", answer: "We use enterprise-grade encryption for all data at rest and in transit. We do not use your proprietary documents to train public AI models. Your data remains strictly within your secure workspace." },
      { question: "Can I consult a human lawyer if I need help?", answer: "Absolutely. Our platform connects you with verified legal professionals. You can book a consultation or request a formal review of any document generated on the platform." },
      { question: "What types of documents can I generate?", answer: "You can generate a wide range of documents including Non-Disclosure Agreements, Employment Contracts, Board Resolutions, Consultant Agreements, and many more standard corporate and commercial documents." },
      { question: "Is the AI Legal Assistant giving legal advice?", answer: "The AI provides legal information, analysis of case laws, and standard interpretations, but it does not constitute formal legal advice. For definitive legal advice, we recommend consulting one of our verified lawyers." }
    ]
  });

  const [navFooterData, setNavFooterData] = useState<any>({
    brandName: 'Vidhik AI',
    logoUrl: '',
    footerTagline: 'Intelligent legal drafting, contract review, and powerful tools for modern teams.',
    copyright: '© 2026 Vidhik AI. All rights reserved.',
    statusText: 'All systems operational',
    linkedinUrl: 'https://www.linkedin.com/company/vidhik-ai/',
    instagramUrl: 'https://www.instagram.com/vidhik_ai/',
    youtubeUrl: 'https://www.youtube.com/@vidhikai',
    twitterUrl: ''
  });

  const [aboutTeamData, setAboutTeamData] = useState<any[]>([
    { name: 'Nikhil Patra', role: 'CEO & FOUNDER', imageUrl: '', linkedin: 'https://www.linkedin.com/in/nikhil-patra?utm_source=share_via&utm_content=profile&utm_medium=member_android', github: 'https://github.com/nikhilpatra' },
    { name: 'Lingaraj Senapati', role: 'Co-Founder & CTO', imageUrl: '', linkedin: 'https://www.linkedin.com/in/lingaraj-senapati?utm_source=share_via&utm_content=profile&utm_medium=member_android', github: 'https://github.com/lingaraj-senapati' },
    { name: 'Sibsankar Samal', role: 'Lead Product Developer', imageUrl: '', linkedin: 'https://www.linkedin.com/in/sibsankarsamal?utm_source=share_via&utm_content=profile&utm_medium=member_android', github: 'https://github.com/sibsankarsamal' },
    { name: 'Prasad Kale', role: 'Cloud & Deployment Lead', imageUrl: '', linkedin: 'https://www.linkedin.com/in/prasad-kale-163a21244?utm_source=share_via&utm_content=profile&utm_medium=member_android', github: 'https://github.com/prasad-kale' },
  ]);
  const [uploadingMemberIdx, setUploadingMemberIdx] = useState<number | null>(null);

  const [pricingPlans, setPricingPlans] = useState<any[]>([]);
  const [extraCreditPackages, setExtraCreditPackages] = useState<any[]>([]);
  const [creditCosts, setCreditCosts] = useState<any>({
    docGen: 5,
    docReview: 3,
    research: 2,
    chat: 1,
    precisionChat: 3
  });
  const [landingBanner, setLandingBanner] = useState<any>({
    active: false,
    message: '🎉 Launch Offer: Get 50 Extra AI Credits on Starter & Growth plans!',
    link: '#pricing'
  });
  const [userBanner, setUserBanner] = useState<any>({
    active: false,
    message: 'Welcome to Vidhik AI 3.0! New legal templates and AI review engine are now active.',
    variant: 'info'
  });
  const [lawyerBanner, setLawyerBanner] = useState<any>({
    active: false,
    message: 'Notice: Platform commission is fixed at 15%. Payouts occur every Friday.',
    variant: 'info'
  });

  // Sync state when configs array changes
  useEffect(() => {
    setHeroData({
      title: getConfig('LANDING_HERO_TITLE', 'Affordable Legal Service'),
      subtitle: getConfig('LANDING_HERO_SUBTITLE', 'Create legal documents, review contracts, and get legal help instantly using AI. Designed for startups, freelancers, and businesses.'),
      badge: getConfig('LANDING_HERO_BADGE', 'AI-POWERED LEGAL PLATFORM'),
      primaryCtaText: getConfig('LANDING_HERO_PRIMARY_CTA_TEXT', 'Get Started Free'),
      primaryCtaLink: getConfig('LANDING_HERO_PRIMARY_CTA_LINK', '/user/auth?mode=register'),
      secondaryCtaText: (/watch\s*(demo|now)/i.test(getConfig('LANDING_HERO_SECONDARY_CTA_TEXT', ''))) ? 'Log In' : getConfig('LANDING_HERO_SECONDARY_CTA_TEXT', 'Log In'),
      secondaryCtaLink: getConfig('LANDING_HERO_SECONDARY_CTA_LINK', '#demo'),
      trustText: getConfig('LANDING_HERO_TRUST_TEXT', 'Trusted by 100+ legal teams & founders'),
      trustRating: getConfig('LANDING_HERO_TRUST_RATING', '5.0'),
      statNumber: getConfig('LANDING_HERO_STAT_NUMBER', '24'),
      imageUrl: getConfig('LANDING_HERO_IMAGE', '')
    });

    const sCards = getConfig('LANDING_SERVICES_CARDS');
    setServicesData({
      tag: getConfig('LANDING_SERVICES_TAG', 'SERVICES'),
      title: getConfig('LANDING_SERVICES_TITLE', 'Everything you need, in one place'),
      subtitle: getConfig('LANDING_SERVICES_SUBTITLE', 'From document drafting to contract review and legal guidance — Vidhik AI simplifies legal work for modern businesses.'),
      cards: Array.isArray(sCards) ? sCards : servicesData.cards
    });

    const docCats = getConfig('LANDING_DOCUMENTS_CATEGORIES');
    const docItems = getConfig('LANDING_DOCUMENTS_ITEMS');
    setDocumentsData({
      title: getConfig('LANDING_DOCUMENTS_TITLE', 'Legal documents, verified.'),
      subtitle: getConfig('LANDING_DOCUMENTS_SUBTITLE', 'Generate structured, legally sound agreements instantly. Choose from our library of intelligent templates.'),
      categories: Array.isArray(docCats) ? docCats : documentsData.categories,
      items: Array.isArray(docItems) ? docItems : documentsData.items
    });

    const wfSteps = getConfig('LANDING_WORKFLOW_STEPS');
    setWorkflowData({
      tag: getConfig('LANDING_WORKFLOW_TAG', 'Workflow'),
      title: getConfig('LANDING_WORKFLOW_TITLE', 'From blank page to executed agreement in minutes.'),
      subtitle: getConfig('LANDING_WORKFLOW_SUBTITLE', 'Our intelligent workflow removes the friction from legal documentation, letting you focus on your actual business.'),
      steps: Array.isArray(wfSteps) ? wfSteps : workflowData.steps
    });

    const audCards = getConfig('LANDING_AUDIENCE_CARDS');
    setAudienceData({
      tag: getConfig('LANDING_AUDIENCE_TAG', 'Who it is for'),
      title: getConfig('LANDING_AUDIENCE_TITLE', 'Built for modern teams and professionals.'),
      cards: Array.isArray(audCards) ? audCards : audienceData.cards
    });

    const tItems = getConfig('LANDING_TESTIMONIALS_ITEMS');
    setTestimonialsData({
      title: getConfig('LANDING_TESTIMONIALS_TITLE', 'Trusted by professionals navigating complex work.'),
      subtitle: getConfig('LANDING_TESTIMONIALS_SUBTITLE', 'Built for founders, businesses, legal teams, and professionals who need to move through complex legal work with clarity and confidence.'),
      items: Array.isArray(tItems) ? tItems : testimonialsData.items
    });

    const fItems = getConfig('LANDING_FAQS');
    setFaqData({
      title: getConfig('LANDING_FAQ_TITLE', 'Frequently asked questions.'),
      items: Array.isArray(fItems) ? fItems : faqData.items
    });

    const socs = getConfig('LANDING_FOOTER_SOCIALS', {});
    setNavFooterData({
      brandName: getConfig('LANDING_NAVBAR_BRAND', 'Vidhik AI'),
      logoUrl: getConfig('LANDING_LOGO_URL', ''),
      footerTagline: getConfig('LANDING_FOOTER_TAGLINE', 'Intelligent legal drafting, contract review, and powerful tools for modern teams.'),
      copyright: getConfig('LANDING_FOOTER_COPYRIGHT', '© 2026 Vidhik AI. All rights reserved.'),
      statusText: getConfig('LANDING_FOOTER_STATUS_TEXT', 'All systems operational'),
      linkedinUrl: getConfig('LANDING_FOOTER_LINKEDIN', socs?.linkedin || 'https://www.linkedin.com/company/vidhik-ai/'),
      instagramUrl: getConfig('LANDING_FOOTER_INSTAGRAM', socs?.instagram || 'https://www.instagram.com/vidhik_ai/'),
      youtubeUrl: getConfig('LANDING_FOOTER_YOUTUBE', socs?.youtube || 'https://www.youtube.com/@vidhikai'),
      twitterUrl: getConfig('LANDING_FOOTER_TWITTER', socs?.twitter || '')
    });

    const savedSmtp = getConfig('SMTP_CONFIG');
    if (savedSmtp && typeof savedSmtp === 'object') {
      setSmtpData({
        host: savedSmtp.host || 'smtp.gmail.com',
        port: Number(savedSmtp.port) || 465,
        secure: savedSmtp.secure !== undefined ? Boolean(savedSmtp.secure) : true,
        user: savedSmtp.user || '',
        pass: savedSmtp.pass || '',
        from: savedSmtp.from || ''
      });
    }

    const savedTeam = getConfig('LANDING_ABOUT_TEAM');
    if (Array.isArray(savedTeam) && savedTeam.length > 0) {
      setAboutTeamData(JSON.parse(JSON.stringify(savedTeam)));
    }

    const userPlans = getConfig('USER_PRICING_PLANS');
    if (Array.isArray(userPlans)) {
      setPricingPlans(JSON.parse(JSON.stringify(userPlans)));
    }

    const packages = getConfig('EXTRA_CREDIT_PACKAGES');
    if (Array.isArray(packages)) {
      setExtraCreditPackages(JSON.parse(JSON.stringify(packages)));
    }

    const costs = getConfig('USER_CREDIT_COSTS');
    if (costs && typeof costs === 'object') {
      setCreditCosts({ ...costs });
    }

    const lBanner = getConfig('LANDING_ANNOUNCEMENT_BANNER');
    if (lBanner && typeof lBanner === 'object') setLandingBanner({ ...lBanner });

    const uBanner = getConfig('USER_ANNOUNCEMENT_BANNER');
    if (uBanner && typeof uBanner === 'object') setUserBanner({ ...uBanner });

    const lawBanner = getConfig('LAWYER_ANNOUNCEMENT_BANNER');
    if (lawBanner && typeof lawBanner === 'object') setLawyerBanner({ ...lawBanner });
  }, [configs]);

  // Fetch approved lawyers for section 1.3
  const fetchLawyers = async () => {
    setLoadingLawyers(true);
    try {
      const users = await adminService.getAllUsers();
      const approved = users.filter((u: any) => u.role === 'lawyer' && u.isApproved);
      setPublicLawyers(approved);
    } catch (e) {
      console.error('Failed to load lawyers:', e);
    } finally {
      setLoadingLawyers(false);
    }
  };

  useEffect(() => {
    if (mainTab === 'landing') {
      fetchLawyers();
    }
  }, [mainTab]);

  // Single Setting Save
  const handleSingleSave = async (key: string, value: any, category: string, description?: string) => {
    try {
      setIsSaving(true);
      await onUpdate(key, value);
      toast.success(`Saved setting: ${key}`);
    } catch (e) {
      toast.error(`Failed to save ${key}`);
    } finally {
      setIsSaving(false);
    }
  };

  // Bulk Save Handler for Panels
  const handleBulkSave = async (items: Array<{ key: string; value: any; category: string; description?: string }>) => {
    try {
      setIsSaving(true);
      await adminService.bulkUpdateConfigs(items);
      toast.success('All changes saved & live on website!');
    } catch (e) {
      console.error(e);
      toast.error('Failed to save settings');
    } finally {
      setIsSaving(false);
    }
  };

  // Toggle lawyer visibility for public landing page
  const handleToggleLawyerVisibility = async (id: string, current: boolean) => {
    try {
      await adminService.toggleConsultantVisibility(id, !current);
      setPublicLawyers(prev => prev.map(l => l._id === id ? { ...l, showInConsultants: !current } : l));
      toast.success(`Lawyer ${!current ? 'added to' : 'removed from'} landing page consultation listing`);
    } catch (e) {
      toast.error('Failed to update lawyer visibility');
    }
  };

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 p-6 bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 border border-slate-800 rounded-2xl text-white shadow-xl">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <Badge className="bg-primary/20 text-primary border-primary/30 font-bold px-2.5 py-0.5">
              Production CMS Console v3.0
            </Badge>
            <span className="text-xs text-emerald-400 font-mono flex items-center gap-1">
              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse"></span>
              Live Synced
            </span>
          </div>
          <h2 className="text-2xl font-bold tracking-tight">Website & Content Management</h2>
          <p className="text-xs text-slate-300">
            Dynamically update landing page text, pricing plans, feature credit rules, and lawyer consultation listings.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
            <Input
              placeholder="Search setting keys..."
              value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
              className="bg-slate-800/80 border-slate-700 text-white pl-9 text-xs h-9 w-60 rounded-xl focus:ring-primary"
            />
          </div>
        </div>
      </div>

      {/* Main 3 Panels Navigation */}
      <div className="border-b border-border bg-surface rounded-xl p-1.5 flex flex-wrap gap-1 shadow-sm">
        <button
          onClick={() => setMainTab('landing')}
          className={`flex items-center gap-2 px-5 py-3 rounded-lg text-sm font-bold transition-all ${
            mainTab === 'landing'
              ? 'bg-primary text-primary-foreground shadow-md'
              : 'text-muted-foreground hover:bg-muted/50 hover:text-foreground'
          }`}
        >
          <Globe className="h-4 w-4" />
          <span>1. Landing Page & Website CMS</span>
          <Badge variant="secondary" className="ml-1 text-[10px] bg-background/20">vidhikai.com</Badge>
        </button>

        <button
          onClick={() => setMainTab('user')}
          className={`flex items-center gap-2 px-5 py-3 rounded-lg text-sm font-bold transition-all ${
            mainTab === 'user'
              ? 'bg-primary text-primary-foreground shadow-md'
              : 'text-muted-foreground hover:bg-muted/50 hover:text-foreground'
          }`}
        >
          <User className="h-4 w-4" />
          <span>2. User Panel & AI Credit System</span>
          <Badge variant="secondary" className="ml-1 text-[10px] bg-background/20">Credits & Limits</Badge>
        </button>

        <button
          onClick={() => setMainTab('lawyer')}
          className={`flex items-center gap-2 px-5 py-3 rounded-lg text-sm font-bold transition-all ${
            mainTab === 'lawyer'
              ? 'bg-primary text-primary-foreground shadow-md'
              : 'text-muted-foreground hover:bg-muted/50 hover:text-foreground'
          }`}
        >
          <Building2 className="h-4 w-4" />
          <span>3. Lawyer Panel & Chamber Console</span>
          <Badge variant="secondary" className="ml-1 text-[10px] bg-background/20">Consultations</Badge>
        </button>

        <button
          onClick={() => setMainTab('smtp')}
          className={`flex items-center gap-2 px-5 py-3 rounded-lg text-sm font-bold transition-all ${
            mainTab === 'smtp'
              ? 'bg-primary text-primary-foreground shadow-md'
              : 'text-muted-foreground hover:bg-muted/50 hover:text-foreground'
          }`}
        >
          <Mail className="h-4 w-4" />
          <span>4. SMTP & Email Delivery</span>
          <Badge variant="secondary" className="ml-1 text-[10px] bg-background/20">OTP & Mail</Badge>
        </button>
      </div>

      {/* ========================================================================= */}
      {/* PANEL 1: LANDING PAGE CMS                                                 */}
      {/* ========================================================================= */}
      {mainTab === 'landing' && (
        <div className="space-y-6 animate-in fade-in-50 duration-300">
          <div className="flex items-center justify-between border-b border-border pb-3">
            <div>
              <h3 className="text-lg font-bold text-foreground">Main Landing Page Controls</h3>
              <p className="text-xs text-muted-foreground">Manage text, pricing cards, FAQs, and lawyer consultation cards on vidhikai.com</p>
            </div>
            <Button
              onClick={() => {
                handleBulkSave([
                  { key: 'LANDING_HERO_TITLE', value: heroData.title, category: 'landing', description: 'Main hero title' },
                  { key: 'LANDING_HERO_SUBTITLE', value: heroData.subtitle, category: 'landing', description: 'Hero subtitle' },
                  { key: 'LANDING_HERO_BADGE', value: heroData.badge, category: 'landing', description: 'Hero badge tag' },
                  { key: 'LANDING_HERO_PRIMARY_CTA_TEXT', value: heroData.primaryCtaText, category: 'landing', description: 'Primary CTA label' },
                  { key: 'LANDING_HERO_PRIMARY_CTA_LINK', value: heroData.primaryCtaLink, category: 'landing', description: 'Primary CTA link' },
                  { key: 'LANDING_HERO_SECONDARY_CTA_TEXT', value: heroData.secondaryCtaText, category: 'landing', description: 'Secondary CTA label' },
                  { key: 'LANDING_HERO_SECONDARY_CTA_LINK', value: heroData.secondaryCtaLink, category: 'landing', description: 'Secondary CTA link' },
                  { key: 'LANDING_HERO_TRUST_TEXT', value: heroData.trustText, category: 'landing', description: 'Trust text copy' },
                  { key: 'LANDING_HERO_TRUST_RATING', value: heroData.trustRating, category: 'landing', description: 'Hero trust rating score' },
                  { key: 'LANDING_HERO_STAT_NUMBER', value: heroData.statNumber, category: 'landing', description: 'Floating date stat badge' },
                  { key: 'LANDING_HERO_IMAGE', value: heroData.imageUrl, category: 'landing', description: 'Hero image URL' },

                  { key: 'LANDING_SERVICES_TAG', value: servicesData.tag, category: 'landing', description: 'Services section tag' },
                  { key: 'LANDING_SERVICES_TITLE', value: servicesData.title, category: 'landing', description: 'Services section headline' },
                  { key: 'LANDING_SERVICES_SUBTITLE', value: servicesData.subtitle, category: 'landing', description: 'Services section subheadline' },
                  { key: 'LANDING_SERVICES_CARDS', value: servicesData.cards, category: 'landing', description: 'Services cards array' },

                  { key: 'LANDING_DOCUMENTS_TITLE', value: documentsData.title, category: 'landing', description: 'Document Explorer title' },
                  { key: 'LANDING_DOCUMENTS_SUBTITLE', value: documentsData.subtitle, category: 'landing', description: 'Document Explorer subtitle' },
                  { key: 'LANDING_DOCUMENTS_CATEGORIES', value: documentsData.categories, category: 'landing', description: 'Document Explorer categories' },
                  { key: 'LANDING_DOCUMENTS_ITEMS', value: documentsData.items, category: 'landing', description: 'Document Explorer items array' },

                  { key: 'LANDING_WORKFLOW_TAG', value: workflowData.tag, category: 'landing', description: 'Workflow section tag' },
                  { key: 'LANDING_WORKFLOW_TITLE', value: workflowData.title, category: 'landing', description: 'Workflow section title' },
                  { key: 'LANDING_WORKFLOW_SUBTITLE', value: workflowData.subtitle, category: 'landing', description: 'Workflow section subtitle' },
                  { key: 'LANDING_WORKFLOW_STEPS', value: workflowData.steps, category: 'landing', description: 'Workflow step cards array' },

                  { key: 'LANDING_AUDIENCE_TAG', value: audienceData.tag, category: 'landing', description: 'Audience section tag' },
                  { key: 'LANDING_AUDIENCE_TITLE', value: audienceData.title, category: 'landing', description: 'Audience section title' },
                  { key: 'LANDING_AUDIENCE_CARDS', value: audienceData.cards, category: 'landing', description: 'Audience target cards array' },

                  { key: 'LANDING_TESTIMONIALS_TITLE', value: testimonialsData.title, category: 'landing', description: 'Testimonials section title' },
                  { key: 'LANDING_TESTIMONIALS_SUBTITLE', value: testimonialsData.subtitle, category: 'landing', description: 'Testimonials section subtitle' },
                  { key: 'LANDING_TESTIMONIALS_ITEMS', value: testimonialsData.items, category: 'landing', description: 'Customer reviews array' },

                  { key: 'LANDING_PRICING_PLANS', value: pricingPlans, category: 'landing', description: 'Landing page pricing plans' },
                  { key: 'USER_PRICING_PLANS', value: pricingPlans, category: 'user_panel', description: 'User panel billing plans' },

                  { key: 'LANDING_FAQ_TITLE', value: faqData.title, category: 'landing', description: 'FAQ section title' },
                  { key: 'LANDING_FAQS', value: faqData.items, category: 'landing', description: 'FAQ questions array' },

                  { key: 'LANDING_NAVBAR_BRAND', value: navFooterData.brandName, category: 'landing', description: 'Brand name' },
                  { key: 'LANDING_LOGO_URL', value: navFooterData.logoUrl, category: 'landing', description: 'Custom logo image URL' },
                  { key: 'LANDING_FOOTER_TAGLINE', value: navFooterData.footerTagline, category: 'landing', description: 'Footer tagline' },
                  { key: 'LANDING_FOOTER_COPYRIGHT', value: navFooterData.copyright, category: 'landing', description: 'Footer copyright' },
                  { key: 'LANDING_FOOTER_STATUS_TEXT', value: navFooterData.statusText, category: 'landing', description: 'System status indicator copy' },
                  { key: 'LANDING_FOOTER_LINKEDIN', value: navFooterData.linkedinUrl || '', category: 'landing', description: 'Footer LinkedIn Profile URL' },
                  { key: 'LANDING_FOOTER_INSTAGRAM', value: navFooterData.instagramUrl || '', category: 'landing', description: 'Footer Instagram Profile URL' },
                  { key: 'LANDING_FOOTER_YOUTUBE', value: navFooterData.youtubeUrl || '', category: 'landing', description: 'Footer YouTube Channel URL' },
                  { key: 'LANDING_FOOTER_TWITTER', value: navFooterData.twitterUrl || '', category: 'landing', description: 'Footer Twitter Profile URL' },
                  { key: 'LANDING_FOOTER_SOCIALS', value: {
                      linkedin: navFooterData.linkedinUrl || '',
                      instagram: navFooterData.instagramUrl || '',
                      youtube: navFooterData.youtubeUrl || '',
                      twitter: navFooterData.twitterUrl || ''
                    }, category: 'landing', description: 'Footer Social Media Links' },

                  { key: 'LANDING_ABOUT_TEAM', value: aboutTeamData, category: 'landing', description: 'About Page Team & Developer Members' },
                  { key: 'LANDING_ANNOUNCEMENT_BANNER', value: landingBanner, category: 'landing', description: 'Top alert banner' }
                ]);
              }}
              disabled={isSaving}
              className="bg-emerald-600 hover:bg-emerald-700 text-white font-bold gap-2 shadow-md"
            >
              <Save className="h-4 w-4" />
              <span>Save All Landing Page Changes</span>
            </Button>
          </div>

          {/* Sub Navigation */}
          <div className="flex gap-1.5 overflow-x-auto pb-2">
            <button
              onClick={() => setSubTabLanding('hero')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all border whitespace-nowrap ${
                subTabLanding === 'hero' ? 'bg-primary text-primary-foreground border-primary' : 'bg-surface border-border text-muted-foreground'
              }`}
            >
              Hero & Badges
            </button>
            <button
              onClick={() => setSubTabLanding('services')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all border whitespace-nowrap ${
                subTabLanding === 'services' ? 'bg-primary text-primary-foreground border-primary' : 'bg-surface border-border text-muted-foreground'
              }`}
            >
              Services Cards ({servicesData.cards?.length || 0})
            </button>
            <button
              onClick={() => setSubTabLanding('documents')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all border whitespace-nowrap ${
                subTabLanding === 'documents' ? 'bg-primary text-primary-foreground border-primary' : 'bg-surface border-border text-muted-foreground'
              }`}
            >
              Document Explorer ({documentsData.items?.length || 0})
            </button>
            <button
              onClick={() => setSubTabLanding('workflow')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all border whitespace-nowrap ${
                subTabLanding === 'workflow' ? 'bg-primary text-primary-foreground border-primary' : 'bg-surface border-border text-muted-foreground'
              }`}
            >
              Workflow ({workflowData.steps?.length || 0})
            </button>
            <button
              onClick={() => setSubTabLanding('audience')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all border whitespace-nowrap ${
                subTabLanding === 'audience' ? 'bg-primary text-primary-foreground border-primary' : 'bg-surface border-border text-muted-foreground'
              }`}
            >
              Who It Is For ({audienceData.cards?.length || 0})
            </button>
            <button
              onClick={() => setSubTabLanding('testimonials')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all border whitespace-nowrap ${
                subTabLanding === 'testimonials' ? 'bg-primary text-primary-foreground border-primary' : 'bg-surface border-border text-muted-foreground'
              }`}
            >
              Testimonials ({testimonialsData.items?.length || 0})
            </button>
            <button
              onClick={() => setSubTabLanding('pricing')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all border whitespace-nowrap ${
                subTabLanding === 'pricing' ? 'bg-primary text-primary-foreground border-primary' : 'bg-surface border-border text-muted-foreground'
              }`}
            >
              Pricing Plans ({pricingPlans.length})
            </button>
            <button
              onClick={() => setSubTabLanding('faq')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all border whitespace-nowrap ${
                subTabLanding === 'faq' ? 'bg-primary text-primary-foreground border-primary' : 'bg-surface border-border text-muted-foreground'
              }`}
            >
              FAQ ({faqData.items?.length || 0})
            </button>
            <button
              onClick={() => setSubTabLanding('navfooter')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all border whitespace-nowrap ${
                subTabLanding === 'navfooter' ? 'bg-primary text-primary-foreground border-primary' : 'bg-surface border-border text-muted-foreground'
              }`}
            >
              Navbar &amp; Footer
            </button>
            <button
              onClick={() => setSubTabLanding('about-team')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all border whitespace-nowrap ${
                subTabLanding === 'about-team' ? 'bg-primary text-primary-foreground border-primary' : 'bg-surface border-border text-muted-foreground'
              }`}
            >
              About Team ({aboutTeamData.length})
            </button>
            <button
              onClick={() => setSubTabLanding('lawyers')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all border whitespace-nowrap ${
                subTabLanding === 'lawyers' ? 'bg-primary text-primary-foreground border-primary' : 'bg-surface border-border text-muted-foreground'
              }`}
            >
              Public Lawyers ({publicLawyers.length})
            </button>
            <button
              onClick={() => setSubTabLanding('banner')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all border whitespace-nowrap ${
                subTabLanding === 'banner' ? 'bg-primary text-primary-foreground border-primary' : 'bg-surface border-border text-muted-foreground'
              }`}
            >
              Header Alert
            </button>
          </div>

          {/* 1.1 Hero Section Editor */}
          {subTabLanding === 'hero' && (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <Card className="border-border shadow-xs">
                <CardHeader>
                  <CardTitle className="text-base font-bold flex items-center gap-2">
                    <Sliders className="h-4 w-4 text-primary" />
                    Hero Section Text & CTAs
                  </CardTitle>
                  <CardDescription>Edit headlines, sub-descriptions, and CTA buttons for the landing page.</CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="space-y-1.5">
                    <label className="text-xs font-bold text-foreground">Top Badge Text</label>
                    <Input
                      value={heroData.badge}
                      onChange={e => setHeroData({ ...heroData, badge: e.target.value })}
                      placeholder="e.g. AI-POWERED LEGAL PLATFORM"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-xs font-bold text-foreground">Main Hero Headline</label>
                    <Textarea
                      rows={2}
                      value={heroData.title}
                      onChange={e => setHeroData({ ...heroData, title: e.target.value })}
                      placeholder="e.g. Affordable Legal Services Powered by AI"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-xs font-bold text-foreground">Subtitle Description</label>
                    <Textarea
                      rows={3}
                      value={heroData.subtitle}
                      onChange={e => setHeroData({ ...heroData, subtitle: e.target.value })}
                      placeholder="Explain value proposition in 2-3 sentences..."
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div className="space-y-1.5">
                      <label className="text-xs font-bold text-foreground">Primary Button Text</label>
                      <Input
                        value={heroData.primaryCtaText}
                        onChange={e => setHeroData({ ...heroData, primaryCtaText: e.target.value })}
                        placeholder="e.g. Start Free Trial"
                      />
                    </div>
                    <div className="space-y-1.5">
                      <label className="text-xs font-bold text-foreground">Primary Button Link</label>
                      <Input
                        value={heroData.primaryCtaLink}
                        onChange={e => setHeroData({ ...heroData, primaryCtaLink: e.target.value })}
                        placeholder="e.g. /user/auth?mode=register"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div className="space-y-1.5">
                      <label className="text-xs font-bold text-foreground">Secondary Button Text</label>
                      <Input
                        value={heroData.secondaryCtaText}
                        onChange={e => setHeroData({ ...heroData, secondaryCtaText: e.target.value })}
                        placeholder="e.g. Log In"
                      />
                    </div>
                    <div className="space-y-1.5">
                      <label className="text-xs font-bold text-foreground">Secondary Button Link</label>
                      <Input
                        value={heroData.secondaryCtaLink}
                        onChange={e => setHeroData({ ...heroData, secondaryCtaLink: e.target.value })}
                        placeholder="e.g. #demo"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-3 gap-3">
                    <div className="space-y-1.5">
                      <label className="text-xs font-bold text-foreground">Floating Stat #</label>
                      <Input
                        value={heroData.statNumber}
                        onChange={e => setHeroData({ ...heroData, statNumber: e.target.value })}
                        placeholder="e.g. 24"
                      />
                    </div>
                    <div className="space-y-1.5">
                      <label className="text-xs font-bold text-foreground">Trust Rating</label>
                      <Input
                        value={heroData.trustRating}
                        onChange={e => setHeroData({ ...heroData, trustRating: e.target.value })}
                        placeholder="e.g. 5.0"
                      />
                    </div>
                    <div className="space-y-1.5">
                      <label className="text-xs font-bold text-foreground">Trust Subtitle</label>
                      <Input
                        value={heroData.trustText}
                        onChange={e => setHeroData({ ...heroData, trustText: e.target.value })}
                        placeholder="Trusted by 100+ legal teams & founders"
                      />
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-xs font-bold text-foreground">Custom Hero Image URL (Optional)</label>
                    <Input
                      value={heroData.imageUrl}
                      onChange={e => setHeroData({ ...heroData, imageUrl: e.target.value })}
                      placeholder="https://.../hero-image.png (leave empty for default)"
                    />
                  </div>
                </CardContent>
              </Card>

              {/* Live Preview Card (Mirrors vidhikai.com visual look) */}
              <Card className="border border-purple-200/60 bg-gradient-to-b from-purple-50/70 via-white to-slate-50 text-slate-900 shadow-md flex flex-col justify-between overflow-hidden">
                <CardHeader className="pb-2">
                  <div className="flex items-center justify-between">
                    <Badge variant="outline" className="text-xs border-purple-200 bg-purple-100/60 text-purple-800 font-bold">
                      Live Preview (vidhikai.com)
                    </Badge>
                    <span className="text-[10px] text-slate-400 font-mono">vidhikai.com</span>
                  </div>
                </CardHeader>

                <CardContent className="space-y-4 my-auto py-6 flex flex-col items-center text-center px-6">
                  {/* Top Pill Badge */}
                  <div className="inline-flex items-center gap-2 rounded-full border border-slate-200/80 bg-white/90 px-3.5 py-1 text-xs font-semibold text-slate-700 shadow-xs">
                    <span className="flex items-center justify-center w-4 h-4 rounded-full bg-blue-100 text-blue-600 font-bold text-[10px]">⚡</span>
                    <span>{heroData.badge || 'Get started with Vidhik AI'}</span>
                    <span className="text-slate-400">→</span>
                  </div>

                  {/* Main Display Title */}
                  <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 leading-tight max-w-md">
                    {heroData.title || 'Legal work, drafted with intelligence.'}
                  </h1>

                  {/* Subtitle */}
                  <p className="text-xs sm:text-sm text-slate-500 leading-relaxed max-w-sm">
                    {heroData.subtitle || 'Generate professional legal documents, review contracts, and move from legal questions to usable work — faster.'}
                  </p>

                  {/* Trust Rating Pill */}
                  <div className="inline-flex items-center gap-2 rounded-full border border-slate-200/80 bg-white/90 px-3.5 py-1 text-[11px] font-semibold text-slate-700 shadow-xs">
                    <span className="text-amber-500 font-bold tracking-tighter">★★★★★</span>
                    <span className="font-bold text-slate-900">{heroData.trustRating || '5.0'}</span>
                    <span className="text-slate-300">•</span>
                    <span>{heroData.trustText || 'Trusted by 100+ legal teams & founders'}</span>
                  </div>

                  {/* Floating Stat Pill Badge */}
                  <div className="inline-flex items-center gap-1.5 rounded-full border border-slate-200/80 bg-white/90 px-3 py-1 text-[11px] font-semibold text-slate-700 shadow-xs">
                    <span className="w-5 h-5 rounded-full bg-slate-900 text-white flex items-center justify-center font-mono text-[10px] font-bold">
                      {heroData.statNumber || '24'}
                    </span>
                    <span>Legal Workspaces Active Today</span>
                  </div>

                  {/* CTA Buttons */}
                  <div className="flex items-center gap-3 pt-2">
                    <button className="px-5 py-2.5 rounded-full bg-slate-900 text-white font-bold text-xs shadow-md">
                      {heroData.primaryCtaText || 'Start Free Trial'}
                    </button>
                    <button className="px-5 py-2.5 rounded-full bg-white text-slate-900 font-bold text-xs border border-slate-200 shadow-xs flex items-center gap-1.5">
                      <span className="text-[10px]">▷</span>
                      <span>{heroData.secondaryCtaText || 'Log In'}</span>
                    </button>
                  </div>
                </CardContent>

                <div className="p-3.5 bg-white/80 border-t border-slate-100 text-[10px] text-slate-500 flex items-center justify-between">
                  <span>Changes sync dynamically to production landing page upon saving.</span>
                  <CheckCircle2 className="h-4 w-4 text-purple-600" />
                </div>
              </Card>
            </div>
          )}

          {/* Services Section Editor (Screenshot 3) */}
          {subTabLanding === 'services' && (
            <Card className="border-border shadow-xs">
              <CardHeader>
                <CardTitle className="text-base font-bold flex items-center gap-2">
                  <LayoutGrid className="h-4 w-4 text-primary" />
                  Services Section ("Everything you need, in one place")
                </CardTitle>
                <CardDescription>
                  Full dynamic control of section tag, headline, subheadline, and all 6 showcase service cards with luxury 3D visuals.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-6">
                <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                  <div className="space-y-1">
                    <label className="text-xs font-bold text-foreground">Section Tag</label>
                    <Input
                      value={servicesData.tag}
                      onChange={e => setServicesData({ ...servicesData, tag: e.target.value })}
                      placeholder="e.g. SERVICES"
                    />
                  </div>
                  <div className="space-y-1 md:col-span-2">
                    <label className="text-xs font-bold text-foreground">Section Headline</label>
                    <Input
                      value={servicesData.title}
                      onChange={e => setServicesData({ ...servicesData, title: e.target.value })}
                      placeholder="e.g. Everything you need, in one place"
                    />
                  </div>
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-bold text-foreground">Section Subheadline</label>
                  <Textarea
                    rows={2}
                    value={servicesData.subtitle}
                    onChange={e => setServicesData({ ...servicesData, subtitle: e.target.value })}
                    placeholder="Describe services overview..."
                  />
                </div>

                <div className="pt-4 border-t border-border space-y-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <h4 className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                        Service Cards ({servicesData.cards?.length || 0})
                      </h4>
                      <p className="text-[11px] text-muted-foreground">
                        Each card renders with dynamic text, links, and dedicated glassmorphic 3D graphics.
                      </p>
                    </div>
                    <Button
                      size="sm"
                      variant="outline"
                      className="h-7 text-xs font-bold gap-1 text-primary"
                      onClick={() => {
                        const newCard = {
                          id: `service-${Date.now()}`,
                          category: 'Legal Solutions',
                          titleLine1: 'New AI',
                          titleLine2: 'Solution',
                          description: 'Description of this legal feature and how it helps clients.',
                          link: '/services'
                        };
                        setServicesData({
                          ...servicesData,
                          cards: [...(servicesData.cards || []), newCard]
                        });
                      }}
                    >
                      <Plus className="h-3.5 w-3.5" /> Add Service Card
                    </Button>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                    {servicesData.cards?.map((card: any, cIdx: number) => (
                      <div
                        key={cIdx}
                        className="p-4 border border-border rounded-2xl bg-surface/60 space-y-3 relative hover:border-primary/40 transition-colors"
                      >
                        <div className="flex items-center justify-between border-b border-border/60 pb-2">
                          <Badge variant="outline" className="font-mono text-[10px] font-bold">
                            Card #{cIdx + 1}
                          </Badge>
                          <button
                            className="text-muted-foreground hover:text-red-500 text-xs p-1 font-bold"
                            onClick={() => {
                              setServicesData({
                                ...servicesData,
                                cards: servicesData.cards.filter((_: any, i: number) => i !== cIdx)
                              });
                            }}
                            title="Remove Card"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>

                        <div className="space-y-1">
                          <label className="text-[10px] font-bold text-muted-foreground uppercase">Category Monospace Tag</label>
                          <Input
                            value={card.category}
                            onChange={e => {
                              const updated = [...servicesData.cards];
                              updated[cIdx].category = e.target.value;
                              setServicesData({ ...servicesData, cards: updated });
                            }}
                            className="font-mono text-xs h-7"
                            placeholder="e.g. Drafting & Generation"
                          />
                        </div>

                        <div className="grid grid-cols-2 gap-2">
                          <div className="space-y-1">
                            <label className="text-[10px] font-bold text-muted-foreground uppercase">Title Line 1</label>
                            <Input
                              value={card.titleLine1}
                              onChange={e => {
                                const updated = [...servicesData.cards];
                                updated[cIdx].titleLine1 = e.target.value;
                                setServicesData({ ...servicesData, cards: updated });
                              }}
                              className="font-bold text-xs h-7"
                              placeholder="e.g. AI Document"
                            />
                          </div>
                          <div className="space-y-1">
                            <label className="text-[10px] font-bold text-muted-foreground uppercase">Title Line 2</label>
                            <Input
                              value={card.titleLine2}
                              onChange={e => {
                                const updated = [...servicesData.cards];
                                updated[cIdx].titleLine2 = e.target.value;
                                setServicesData({ ...servicesData, cards: updated });
                              }}
                              className="font-bold text-xs h-7"
                              placeholder="e.g. Generator"
                            />
                          </div>
                        </div>

                        <div className="space-y-1">
                          <label className="text-[10px] font-bold text-muted-foreground uppercase">Card Description</label>
                          <Textarea
                            rows={2}
                            value={card.description}
                            onChange={e => {
                              const updated = [...servicesData.cards];
                              updated[cIdx].description = e.target.value;
                              setServicesData({ ...servicesData, cards: updated });
                            }}
                            className="text-xs"
                            placeholder="Card description text..."
                          />
                        </div>

                        <div className="space-y-1">
                          <label className="text-[10px] font-bold text-muted-foreground uppercase">Target Link URL</label>
                          <Input
                            value={card.link}
                            onChange={e => {
                              const updated = [...servicesData.cards];
                              updated[cIdx].link = e.target.value;
                              setServicesData({ ...servicesData, cards: updated });
                            }}
                            className="text-xs h-7 font-mono"
                            placeholder="e.g. /services"
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </CardContent>
            </Card>
          )}

          {/* Document Explorer Section Editor (Screenshot 4) */}
          {subTabLanding === 'documents' && (
            <Card className="border-border shadow-xs">
              <CardHeader>
                <CardTitle className="text-base font-bold flex items-center gap-2">
                  <FileText className="h-4 w-4 text-primary" />
                  Document Explorer ("Legal documents, verified.")
                </CardTitle>
                <CardDescription>
                  Dynamically manage document categories, headings, and verified document rows shown on the landing page explorer.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-6">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <label className="text-xs font-bold text-foreground">Section Title</label>
                    <Input
                      value={documentsData.title}
                      onChange={e => setDocumentsData({ ...documentsData, title: e.target.value })}
                      placeholder="e.g. Legal documents, verified."
                    />
                  </div>
                  <div className="space-y-1.5">
                    <label className="text-xs font-bold text-foreground">Section Subtitle</label>
                    <Textarea
                      rows={2}
                      value={documentsData.subtitle}
                      onChange={e => setDocumentsData({ ...documentsData, subtitle: e.target.value })}
                      placeholder="e.g. Generate structured, legally sound agreements instantly..."
                    />
                  </div>
                </div>

                {/* Categories Manager */}
                <div className="p-4 border border-border rounded-xl bg-surface/50 space-y-3">
                  <div className="flex items-center justify-between">
                    <div>
                      <h4 className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                        Category Tabs Filter
                      </h4>
                      <p className="text-[11px] text-muted-foreground">Pill filters displayed above the document table.</p>
                    </div>
                  </div>
                  <div className="flex flex-wrap gap-2 items-center">
                    {documentsData.categories?.map((cat: string, catIdx: number) => (
                      <div
                        key={catIdx}
                        className="inline-flex items-center gap-1.5 bg-background border border-border rounded-full px-3 py-1 text-xs font-medium"
                      >
                        <span>{cat}</span>
                        <button
                          onClick={() => {
                            const updated = documentsData.categories.filter((_: any, i: number) => i !== catIdx);
                            setDocumentsData({ ...documentsData, categories: updated });
                          }}
                          className="text-muted-foreground hover:text-red-500 font-bold ml-1"
                        >
                          ×
                        </button>
                      </div>
                    ))}
                    <div className="flex items-center gap-1">
                      <Input
                        id="new-doc-category-input"
                        placeholder="Add category (press Enter)..."
                        className="h-7 text-xs w-44"
                        onKeyDown={e => {
                          if (e.key === 'Enter') {
                            e.preventDefault();
                            const val = (e.target as HTMLInputElement).value.trim();
                            if (val && !documentsData.categories.includes(val)) {
                              setDocumentsData({
                                ...documentsData,
                                categories: [...documentsData.categories, val]
                              });
                              (e.target as HTMLInputElement).value = '';
                            }
                          }
                        }}
                      />
                    </div>
                  </div>
                </div>

                {/* Document Items Table */}
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <div>
                      <h4 className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                        Document Templates List ({documentsData.items?.length || 0})
                      </h4>
                      <p className="text-[11px] text-muted-foreground">Rows rendered in the explorer table on the landing page.</p>
                    </div>
                    <Button
                      size="sm"
                      variant="outline"
                      className="h-7 text-xs font-bold gap-1 text-primary"
                      onClick={() => {
                        const newDoc = {
                          title: 'New Document Agreement',
                          category: documentsData.categories?.[0] || 'Corporate',
                          time: '5 min',
                          verified: true
                        };
                        setDocumentsData({
                          ...documentsData,
                          items: [...(documentsData.items || []), newDoc]
                        });
                      }}
                    >
                      <Plus className="h-3.5 w-3.5" /> Add Document
                    </Button>
                  </div>

                  <div className="space-y-2">
                    {documentsData.items?.map((doc: any, dIdx: number) => (
                      <div
                        key={dIdx}
                        className="p-3 border border-border rounded-xl bg-surface/50 grid grid-cols-1 sm:grid-cols-12 gap-3 items-center hover:border-primary/40 transition-colors"
                      >
                        <div className="sm:col-span-5 space-y-1">
                          <label className="text-[10px] font-bold text-muted-foreground uppercase sm:hidden">Title</label>
                          <Input
                            value={doc.title}
                            onChange={e => {
                              const updated = [...documentsData.items];
                              updated[dIdx].title = e.target.value;
                              setDocumentsData({ ...documentsData, items: updated });
                            }}
                            className="font-medium text-xs h-8"
                            placeholder="Document title"
                          />
                        </div>

                        <div className="sm:col-span-3 space-y-1">
                          <label className="text-[10px] font-bold text-muted-foreground uppercase sm:hidden">Category</label>
                          <Input
                            value={doc.category}
                            onChange={e => {
                              const updated = [...documentsData.items];
                              updated[dIdx].category = e.target.value;
                              setDocumentsData({ ...documentsData, items: updated });
                            }}
                            className="text-xs h-8"
                            placeholder="Category"
                          />
                        </div>

                        <div className="sm:col-span-2 space-y-1">
                          <label className="text-[10px] font-bold text-muted-foreground uppercase sm:hidden">Est. Time</label>
                          <Input
                            value={doc.time}
                            onChange={e => {
                              const updated = [...documentsData.items];
                              updated[dIdx].time = e.target.value;
                              setDocumentsData({ ...documentsData, items: updated });
                            }}
                            className="text-xs h-8 font-mono"
                            placeholder="e.g. 5 min"
                          />
                        </div>

                        <div className="sm:col-span-2 flex items-center justify-between gap-2">
                          <div className="flex items-center gap-1.5">
                            <Switch
                              checked={doc.verified === true}
                              onCheckedChange={checked => {
                                const updated = [...documentsData.items];
                                updated[dIdx].verified = checked;
                                setDocumentsData({ ...documentsData, items: updated });
                              }}
                            />
                            <span className="text-[10px] font-bold text-emerald-600">
                              {doc.verified ? 'Verified' : 'Draft'}
                            </span>
                          </div>
                          <button
                            onClick={() => {
                              setDocumentsData({
                                ...documentsData,
                                items: documentsData.items.filter((_: any, i: number) => i !== dIdx)
                              });
                            }}
                            className="text-muted-foreground hover:text-red-500 p-1"
                            title="Delete Document"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </CardContent>
            </Card>
          )}

          {/* 1.2 Workflow Section Editor */}
          {subTabLanding === 'workflow' && (
            <Card className="border-border shadow-xs">
              <CardHeader>
                <CardTitle className="text-base font-bold flex items-center gap-2">
                  <Layers className="h-4 w-4 text-primary" />
                  Workflow Section (How It Works)
                </CardTitle>
                <CardDescription>Edit section title, subheadline, and step cards for vidhikai.com.</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                  <div className="space-y-1">
                    <label className="text-xs font-bold text-foreground">Section Tag</label>
                    <Input value={workflowData.tag} onChange={e => setWorkflowData({ ...workflowData, tag: e.target.value })} />
                  </div>
                  <div className="space-y-1 md:col-span-2">
                    <label className="text-xs font-bold text-foreground">Section Title</label>
                    <Input value={workflowData.title} onChange={e => setWorkflowData({ ...workflowData, title: e.target.value })} />
                  </div>
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-bold text-foreground">Section Subtitle</label>
                  <Textarea rows={2} value={workflowData.subtitle} onChange={e => setWorkflowData({ ...workflowData, subtitle: e.target.value })} />
                </div>

                <div className="pt-4 border-t border-border space-y-3">
                  <div className="flex items-center justify-between">
                    <h4 className="text-xs font-bold uppercase tracking-wider text-muted-foreground">Workflow Steps ({workflowData.steps?.length || 0})</h4>
                    <Button size="sm" variant="outline" className="h-7 text-xs font-bold gap-1 text-primary" onClick={() => {
                      const nextNum = String((workflowData.steps?.length || 0) + 1).padStart(2, '0');
                      setWorkflowData({ ...workflowData, steps: [...(workflowData.steps || []), { num: nextNum, title: 'New Step', desc: 'Description of the step...' }] });
                    }}><Plus className="h-3.5 w-3.5" /> Add Step</Button>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {workflowData.steps?.map((step: any, sIdx: number) => (
                      <div key={sIdx} className="p-3.5 border border-border rounded-xl bg-surface/50 space-y-2 relative">
                        <div className="flex items-center justify-between">
                          <Badge variant="outline" className="font-bold text-xs">{step.num}</Badge>
                          <button className="text-muted-foreground hover:text-red-500 text-xs p-1 font-bold" onClick={() => {
                            setWorkflowData({ ...workflowData, steps: workflowData.steps.filter((_: any, i: number) => i !== sIdx) });
                          }}>×</button>
                        </div>
                        <Input value={step.title} onChange={e => {
                          const updated = [...workflowData.steps];
                          updated[sIdx].title = e.target.value;
                          setWorkflowData({ ...workflowData, steps: updated });
                        }} className="font-bold text-xs h-8" placeholder="Step title" />
                        <Textarea rows={2} value={step.desc} onChange={e => {
                          const updated = [...workflowData.steps];
                          updated[sIdx].desc = e.target.value;
                          setWorkflowData({ ...workflowData, steps: updated });
                        }} className="text-xs" placeholder="Step description" />
                      </div>
                    ))}
                  </div>
                </div>
              </CardContent>
            </Card>
          )}

          {/* 1.3 Audience Section Editor */}
          {subTabLanding === 'audience' && (
            <Card className="border-border shadow-xs">
              <CardHeader>
                <CardTitle className="text-base font-bold flex items-center gap-2">
                  <User className="h-4 w-4 text-primary" />
                  Audience Section (Who It Is For)
                </CardTitle>
                <CardDescription>Edit target user group cards and section title.</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                  <div className="space-y-1">
                    <label className="text-xs font-bold text-foreground">Section Tag</label>
                    <Input value={audienceData.tag} onChange={e => setAudienceData({ ...audienceData, tag: e.target.value })} />
                  </div>
                  <div className="space-y-1 md:col-span-2">
                    <label className="text-xs font-bold text-foreground">Section Title</label>
                    <Input value={audienceData.title} onChange={e => setAudienceData({ ...audienceData, title: e.target.value })} />
                  </div>
                </div>

                <div className="pt-4 border-t border-border space-y-3">
                  <div className="flex items-center justify-between">
                    <h4 className="text-xs font-bold uppercase tracking-wider text-muted-foreground">Audience Cards ({audienceData.cards?.length || 0})</h4>
                    <Button size="sm" variant="outline" className="h-7 text-xs font-bold gap-1 text-primary" onClick={() => {
                      setAudienceData({ ...audienceData, cards: [...(audienceData.cards || []), { label: 'New Target Audience', desc: 'Description of target audience...' }] });
                    }}><Plus className="h-3.5 w-3.5" /> Add Audience Card</Button>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {audienceData.cards?.map((card: any, cIdx: number) => (
                      <div key={cIdx} className="p-3.5 border border-border rounded-xl bg-surface/50 space-y-2 relative">
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-bold text-primary">Card #{cIdx + 1}</span>
                          <button className="text-muted-foreground hover:text-red-500 text-xs p-1 font-bold" onClick={() => {
                            setAudienceData({ ...audienceData, cards: audienceData.cards.filter((_: any, i: number) => i !== cIdx) });
                          }}>×</button>
                        </div>
                        <Input value={card.label} onChange={e => {
                          const updated = [...audienceData.cards];
                          updated[cIdx].label = e.target.value;
                          setAudienceData({ ...audienceData, cards: updated });
                        }} className="font-bold text-xs h-8" placeholder="Audience label (e.g. Startups)" />
                        <Textarea rows={2} value={card.desc} onChange={e => {
                          const updated = [...audienceData.cards];
                          updated[cIdx].desc = e.target.value;
                          setAudienceData({ ...audienceData, cards: updated });
                        }} className="text-xs" placeholder="Audience card description" />
                      </div>
                    ))}
                  </div>
                </div>
              </CardContent>
            </Card>
          )}

          {/* 1.4 Testimonials Section Editor */}
          {subTabLanding === 'testimonials' && (
            <Card className="border-border shadow-xs">
              <CardHeader>
                <CardTitle className="text-base font-bold flex items-center gap-2">
                  <MessageSquare className="h-4 w-4 text-primary" />
                  Customer Reviews & Testimonials
                </CardTitle>
                <CardDescription>Edit customer reviews, quotes, company names, and featured highlight toggles.</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-1">
                  <label className="text-xs font-bold text-foreground">Section Title</label>
                  <Input value={testimonialsData.title} onChange={e => setTestimonialsData({ ...testimonialsData, title: e.target.value })} />
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-bold text-foreground">Section Subtitle</label>
                  <Textarea rows={2} value={testimonialsData.subtitle} onChange={e => setTestimonialsData({ ...testimonialsData, subtitle: e.target.value })} />
                </div>

                <div className="pt-4 border-t border-border space-y-3">
                  <div className="flex items-center justify-between">
                    <h4 className="text-xs font-bold uppercase tracking-wider text-muted-foreground">Review Cards ({testimonialsData.items?.length || 0})</h4>
                    <Button size="sm" variant="outline" className="h-7 text-xs font-bold gap-1 text-primary" onClick={() => {
                      const newT = { id: `t${Date.now()}`, name: 'New Customer', role: 'Founder', company: 'Tech Inc', text: 'Vidhik AI is an amazing platform...', avatar: 'NC', featured: false };
                      setTestimonialsData({ ...testimonialsData, items: [...(testimonialsData.items || []), newT] });
                    }}><Plus className="h-3.5 w-3.5" /> Add Review</Button>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    {testimonialsData.items?.map((item: any, tIdx: number) => (
                      <div key={tIdx} className={`p-4 border rounded-xl bg-surface/50 space-y-2.5 relative ${item.featured ? 'border-primary ring-1 ring-primary/20' : 'border-border'}`}>
                        <div className="flex items-center justify-between">
                          <Badge variant={item.featured ? 'default' : 'outline'} className="text-[10px]">
                            {item.featured ? 'Featured Center Card' : `Card #${tIdx + 1}`}
                          </Badge>
                          <button className="text-muted-foreground hover:text-red-500 text-xs p-1 font-bold" onClick={() => {
                            setTestimonialsData({ ...testimonialsData, items: testimonialsData.items.filter((_: any, i: number) => i !== tIdx) });
                          }}>×</button>
                        </div>

                        <div className="grid grid-cols-2 gap-2">
                          <Input value={item.name} onChange={e => {
                            const updated = [...testimonialsData.items];
                            updated[tIdx].name = e.target.value;
                            setTestimonialsData({ ...testimonialsData, items: updated });
                          }} className="font-bold text-xs h-7" placeholder="Name" />
                          <Input value={item.avatar} onChange={e => {
                            const updated = [...testimonialsData.items];
                            updated[tIdx].avatar = e.target.value;
                            setTestimonialsData({ ...testimonialsData, items: updated });
                          }} className="text-xs h-7 font-mono" placeholder="Initials (e.g. PS)" />
                        </div>

                        <div className="grid grid-cols-2 gap-2">
                          <Input value={item.role} onChange={e => {
                            const updated = [...testimonialsData.items];
                            updated[tIdx].role = e.target.value;
                            setTestimonialsData({ ...testimonialsData, items: updated });
                          }} className="text-xs h-7" placeholder="Role (e.g. Founder)" />
                          <Input value={item.company || ''} onChange={e => {
                            const updated = [...testimonialsData.items];
                            updated[tIdx].company = e.target.value;
                            setTestimonialsData({ ...testimonialsData, items: updated });
                          }} className="text-xs h-7" placeholder="Company (Optional)" />
                        </div>

                        <Textarea rows={3} value={item.text} onChange={e => {
                          const updated = [...testimonialsData.items];
                          updated[tIdx].text = e.target.value;
                          setTestimonialsData({ ...testimonialsData, items: updated });
                        }} className="text-xs" placeholder="Review quote text" />

                        <div className="flex items-center justify-between pt-1 border-t border-border">
                          <span className="text-[11px] font-semibold">Center Highlight</span>
                          <Switch checked={item.featured === true} onCheckedChange={checked => {
                            const updated = testimonialsData.items.map((it: any, i: number) => ({ ...it, featured: i === tIdx ? checked : false }));
                            setTestimonialsData({ ...testimonialsData, items: updated });
                          }} />
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </CardContent>
            </Card>
          )}

          {/* 1.5 FAQ Section Editor */}
          {subTabLanding === 'faq' && (
            <Card className="border-border shadow-xs">
              <CardHeader>
                <CardTitle className="text-base font-bold flex items-center gap-2">
                  <HelpCircle className="h-4 w-4 text-primary" />
                  Frequently Asked Questions (FAQ)
                </CardTitle>
                <CardDescription>Edit section title and question/answer accordion cards.</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-1">
                  <label className="text-xs font-bold text-foreground">Section Title</label>
                  <Input value={faqData.title} onChange={e => setFaqData({ ...faqData, title: e.target.value })} />
                </div>

                <div className="pt-4 border-t border-border space-y-3">
                  <div className="flex items-center justify-between">
                    <h4 className="text-xs font-bold uppercase tracking-wider text-muted-foreground">FAQ Q&A Items ({faqData.items?.length || 0})</h4>
                    <Button size="sm" variant="outline" className="h-7 text-xs font-bold gap-1 text-primary" onClick={() => {
                      setFaqData({ ...faqData, items: [...(faqData.items || []), { question: 'New Question?', answer: 'Answer details...' }] });
                    }}><Plus className="h-3.5 w-3.5" /> Add FAQ Item</Button>
                  </div>

                  <div className="space-y-3">
                    {faqData.items?.map((faqItem: any, fIdx: number) => (
                      <div key={fIdx} className="p-3.5 border border-border rounded-xl bg-surface/50 space-y-2">
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-bold text-primary">Question #{fIdx + 1}</span>
                          <button className="text-muted-foreground hover:text-red-500 text-xs p-1 font-bold" onClick={() => {
                            setFaqData({ ...faqData, items: faqData.items.filter((_: any, i: number) => i !== fIdx) });
                          }}>×</button>
                        </div>
                        <Input value={faqItem.question} onChange={e => {
                          const updated = [...faqData.items];
                          updated[fIdx].question = e.target.value;
                          setFaqData({ ...faqData, items: updated });
                        }} className="font-bold text-xs h-8" placeholder="Question" />
                        <Textarea rows={2} value={faqItem.answer} onChange={e => {
                          const updated = [...faqData.items];
                          updated[fIdx].answer = e.target.value;
                          setFaqData({ ...faqData, items: updated });
                        }} className="text-xs" placeholder="Answer" />
                      </div>
                    ))}
                  </div>
                </div>
              </CardContent>
            </Card>
          )}

          {/* 1.6 Navbar & Footer Section Editor */}
          {subTabLanding === 'navfooter' && (
            <Card className="border-border shadow-xs">
              <CardHeader>
                <CardTitle className="text-base font-bold flex items-center gap-2">
                  <LayoutGrid className="h-4 w-4 text-primary" />
                  Navbar & Footer Branding Controls
                </CardTitle>
                <CardDescription>Edit brand name, custom logo URL, footer tagline, copyright statement, and status bar text.</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <label className="text-xs font-bold text-foreground">Brand Name</label>
                    <Input value={navFooterData.brandName} onChange={e => setNavFooterData({ ...navFooterData, brandName: e.target.value })} placeholder="e.g. Vidhik AI" />
                  </div>
                  <div className="space-y-1.5">
                    <label className="text-xs font-bold text-foreground">Custom Logo Image URL</label>
                    <Input value={navFooterData.logoUrl} onChange={e => setNavFooterData({ ...navFooterData, logoUrl: e.target.value })} placeholder="https://.../logo.png (leave empty for default local logo)" />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-foreground">Footer Subtitle Tagline</label>
                  <Textarea rows={2} value={navFooterData.footerTagline} onChange={e => setNavFooterData({ ...navFooterData, footerTagline: e.target.value })} placeholder="Footer tagline copy..." />
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <label className="text-xs font-bold text-foreground">Copyright Statement</label>
                    <Input value={navFooterData.copyright} onChange={e => setNavFooterData({ ...navFooterData, copyright: e.target.value })} placeholder="© 2026 Vidhik AI. All rights reserved." />
                  </div>
                  <div className="space-y-1.5">
                    <label className="text-xs font-bold text-foreground">System Status Indicator Text</label>
                    <Input value={navFooterData.statusText} onChange={e => setNavFooterData({ ...navFooterData, statusText: e.target.value })} placeholder="e.g. All systems operational" />
                  </div>
                </div>

                {/* Footer Social Media Handles */}
                <div className="pt-4 border-t border-border space-y-3">
                  <div>
                    <h4 className="text-sm font-bold text-foreground flex items-center gap-2">
                      <span>Footer Social Media Handles</span>
                    </h4>
                    <p className="text-xs text-muted-foreground">
                      Configure your official social media profile URLs. Links will dynamically update on the live landing page footer and redirect visitors directly to your profiles.
                    </p>
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="space-y-1.5">
                      <label className="text-xs font-bold text-foreground">LinkedIn Profile URL</label>
                      <Input 
                        value={navFooterData.linkedinUrl || ''} 
                        onChange={e => setNavFooterData({ ...navFooterData, linkedinUrl: e.target.value })} 
                        placeholder="https://www.linkedin.com/company/vidhik-ai/" 
                      />
                    </div>
                    <div className="space-y-1.5">
                      <label className="text-xs font-bold text-foreground">Instagram Profile URL</label>
                      <Input 
                        value={navFooterData.instagramUrl || ''} 
                        onChange={e => setNavFooterData({ ...navFooterData, instagramUrl: e.target.value })} 
                        placeholder="https://www.instagram.com/vidhik_ai/" 
                      />
                    </div>
                    <div className="space-y-1.5">
                      <label className="text-xs font-bold text-foreground">YouTube Channel URL</label>
                      <Input 
                        value={navFooterData.youtubeUrl || ''} 
                        onChange={e => setNavFooterData({ ...navFooterData, youtubeUrl: e.target.value })} 
                        placeholder="https://www.youtube.com/@vidhikai" 
                      />
                    </div>
                    <div className="space-y-1.5">
                      <label className="text-xs font-bold text-foreground">Twitter / X Profile URL (Optional)</label>
                      <Input 
                        value={navFooterData.twitterUrl || ''} 
                        onChange={e => setNavFooterData({ ...navFooterData, twitterUrl: e.target.value })} 
                        placeholder="https://twitter.com/vidhikai" 
                      />
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          )}

          {/* 1.6b About Team & Developers Manager */}
          {subTabLanding === 'about-team' && (
            <Card className="border-border bg-surface shadow-sm">
              <CardHeader className="flex flex-row items-center justify-between gap-4">
                <div>
                  <CardTitle className="text-base">About Section — Team &amp; Developers</CardTitle>
                  <CardDescription>
                    Upload photos, edit names &amp; designations, or add extra team members shown on the About page.
                  </CardDescription>
                </div>
                <Button
                  type="button"
                  size="sm"
                  onClick={() => setAboutTeamData([...aboutTeamData, { name: 'New Team Member', role: 'Developer', imageUrl: '', linkedin: '', github: '' }])}
                  className="gap-1.5 text-xs bg-zinc-900 hover:bg-zinc-800 text-white shrink-0"
                >
                  <Plus className="h-3.5 w-3.5" /> Add Team Member
                </Button>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {aboutTeamData.map((member, idx) => (
                    <div key={idx} className="p-4 rounded-xl border border-border bg-background space-y-3">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-bold text-foreground">Member #{idx + 1}</span>
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          onClick={() => setAboutTeamData(aboutTeamData.filter((_, i) => i !== idx))}
                          className="h-7 px-2 text-xs text-rose-600 hover:text-rose-700 hover:bg-rose-50"
                        >
                          <Trash2 className="h-3.5 w-3.5 mr-1" /> Remove
                        </Button>
                      </div>

                      <div className="flex items-center gap-3">
                        <div className="w-16 h-16 rounded-xl border border-border bg-muted overflow-hidden shrink-0 flex items-center justify-center">
                          {member.imageUrl ? (
                            <img
                              src={member.imageUrl.startsWith('/api/uploads/') ? `${window.location.origin}${member.imageUrl}` : member.imageUrl}
                              alt={member.name}
                              className="w-full h-full object-cover object-top"
                            />
                          ) : (
                            <User className="h-6 w-6 text-muted-foreground" />
                          )}
                        </div>
                        <div className="flex-1 space-y-1.5">
                          <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-zinc-300 bg-white hover:bg-slate-50 text-xs font-semibold cursor-pointer">
                            <Upload className="h-3.5 w-3.5" />
                            <span>{uploadingMemberIdx === idx ? 'Uploading...' : 'Upload Photo'}</span>
                            <input
                              type="file"
                              accept="image/*"
                              className="hidden"
                              disabled={uploadingMemberIdx === idx}
                              onChange={async (e) => {
                                const file = e.target.files?.[0];
                                if (!file) return;
                                try {
                                  setUploadingMemberIdx(idx);
                                  const fd = new FormData();
                                  fd.append('file', file);
                                  const res = await api.post('/blogs/upload', fd, {
                                    headers: { 'Content-Type': 'multipart/form-data' }
                                  });
                                  const url = res.data?.url || res.data?.data?.url;
                                  if (url) {
                                    const next = [...aboutTeamData];
                                    next[idx] = { ...next[idx], imageUrl: url };
                                    setAboutTeamData(next);
                                    toast.success('Photo uploaded! Click Save All Changes to publish.');
                                  }
                                } catch {
                                  toast.error('Failed to upload photo');
                                } finally {
                                  setUploadingMemberIdx(null);
                                }
                              }}
                            />
                          </label>
                          <Input
                            value={member.imageUrl || ''}
                            onChange={e => {
                              const next = [...aboutTeamData];
                              next[idx] = { ...next[idx], imageUrl: e.target.value };
                              setAboutTeamData(next);
                            }}
                            placeholder="Or paste photo URL..."
                            className="h-8 text-xs"
                          />
                        </div>
                      </div>

                      <div className="grid grid-cols-2 gap-2">
                        <div className="space-y-1">
                          <label className="text-[11px] font-bold">Full Name</label>
                          <Input
                            value={member.name || ''}
                            onChange={e => {
                              const next = [...aboutTeamData];
                              next[idx] = { ...next[idx], name: e.target.value };
                              setAboutTeamData(next);
                            }}
                            className="h-8 text-xs"
                          />
                        </div>
                        <div className="space-y-1">
                          <label className="text-[11px] font-bold">Designation / Role</label>
                          <Input
                            value={member.role || ''}
                            onChange={e => {
                              const next = [...aboutTeamData];
                              next[idx] = { ...next[idx], role: e.target.value };
                              setAboutTeamData(next);
                            }}
                            className="h-8 text-xs"
                          />
                        </div>
                      </div>

                      <div className="grid grid-cols-2 gap-2">
                        <div className="space-y-1">
                          <label className="text-[11px] font-bold">LinkedIn URL</label>
                          <Input
                            value={member.linkedin || ''}
                            onChange={e => {
                              const next = [...aboutTeamData];
                              next[idx] = { ...next[idx], linkedin: e.target.value };
                              setAboutTeamData(next);
                            }}
                            className="h-8 text-xs"
                          />
                        </div>
                        <div className="space-y-1">
                          <label className="text-[11px] font-bold">GitHub URL</label>
                          <Input
                            value={member.github || ''}
                            onChange={e => {
                              const next = [...aboutTeamData];
                              next[idx] = { ...next[idx], github: e.target.value };
                              setAboutTeamData(next);
                            }}
                            className="h-8 text-xs"
                          />
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          )}

          {/* 1.7 Pricing Plans Manager */}
          {subTabLanding === 'pricing' && (
            <div className="space-y-6">
              <div className="flex items-center justify-between">
                <p className="text-xs text-muted-foreground">
                  Dynamically add, edit, or customize pricing packages shown on vidhikai.com and user checkout pages.
                </p>
                <Button
                  onClick={() => {
                    const newPlan = {
                      id: `plan-${Date.now()}`,
                      name: 'Custom Plan',
                      priceMonthly: 999,
                      priceYearly: 9990,
                      monthlyCredits: 300,
                      desc: 'New customized pricing plan',
                      features: ['300 Monthly AI Credits', 'Full Document Review', 'Priority Support'],
                      gradient: 'from-blue-500 to-indigo-600',
                      popular: false,
                      iconName: 'Shield',
                      cta: 'Choose Custom Plan',
                      disabled: false,
                      limits: { monthlyCredits: 300, maxChatWords: 10000, maxDocGenWords: 10000, maxDocReviewWords: 20000 }
                    };
                    setPricingPlans([...pricingPlans, newPlan]);
                  }}
                  variant="outline"
                  size="sm"
                  className="gap-2 font-bold text-primary"
                >
                  <Plus className="h-4 w-4" />
                  Add Pricing Plan
                </Button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                {pricingPlans.map((plan: any, idx: number) => (
                  <Card key={idx} className={`border ${plan.popular ? 'border-primary shadow-lg ring-1 ring-primary/30' : 'border-border'} relative`}>
                    {plan.popular && (
                      <div className="absolute -top-3 left-1/2 -translate-x-1/2 bg-primary text-primary-foreground text-[10px] font-extrabold uppercase px-3 py-0.5 rounded-full shadow-sm">
                        Most Popular
                      </div>
                    )}
                    <CardHeader className="pb-3">
                      <div className="flex items-center justify-between">
                        <Input
                          value={plan.name}
                          onChange={e => {
                            const updated = [...pricingPlans];
                            updated[idx].name = e.target.value;
                            setPricingPlans(updated);
                          }}
                          className="font-bold text-base h-8 w-36"
                        />
                        <button
                          onClick={() => {
                            const updated = pricingPlans.filter((_, i) => i !== idx);
                            setPricingPlans(updated);
                          }}
                          className="text-muted-foreground hover:text-red-500 p-1"
                          title="Delete Plan"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                      <Input
                        value={plan.desc}
                        onChange={e => {
                          const updated = [...pricingPlans];
                          updated[idx].desc = e.target.value;
                          setPricingPlans(updated);
                        }}
                        className="text-xs text-muted-foreground h-7 mt-1"
                        placeholder="Plan description..."
                      />
                    </CardHeader>

                    <CardContent className="space-y-4 text-xs">
                      <div className="grid grid-cols-2 gap-2 p-2.5 bg-muted/40 rounded-xl">
                        <div>
                          <label className="text-[10px] font-bold text-muted-foreground uppercase">Monthly (₹)</label>
                          <Input
                            type="number"
                            value={plan.priceMonthly}
                            onChange={e => {
                              const updated = [...pricingPlans];
                              updated[idx].priceMonthly = Number(e.target.value);
                              setPricingPlans(updated);
                            }}
                            className="h-7 font-bold text-xs"
                          />
                        </div>
                        <div>
                          <label className="text-[10px] font-bold text-muted-foreground uppercase">Monthly Credits</label>
                          <Input
                            type="number"
                            value={plan.monthlyCredits}
                            onChange={e => {
                              const updated = [...pricingPlans];
                              updated[idx].monthlyCredits = Number(e.target.value);
                              setPricingPlans(updated);
                            }}
                            className="h-7 font-bold text-xs"
                          />
                        </div>
                      </div>

                      <div className="space-y-1.5">
                        <div className="flex items-center justify-between">
                          <label className="text-[10px] font-bold text-muted-foreground uppercase">Plan Features</label>
                          <button
                            onClick={() => {
                              const updated = [...pricingPlans];
                              updated[idx].features = [...(updated[idx].features || []), 'New Feature Item'];
                              setPricingPlans(updated);
                            }}
                            className="text-[10px] font-bold text-primary hover:underline"
                          >
                            + Add Feature
                          </button>
                        </div>
                        {plan.features?.map((feat: string, fIdx: number) => (
                          <div key={fIdx} className="flex items-center gap-1.5">
                            <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600 shrink-0" />
                            <Input
                              value={feat}
                              onChange={e => {
                                const updated = [...pricingPlans];
                                updated[idx].features[fIdx] = e.target.value;
                                setPricingPlans(updated);
                              }}
                              className="h-7 text-xs flex-1"
                            />
                            <button
                              onClick={() => {
                                const updated = [...pricingPlans];
                                updated[idx].features = updated[idx].features.filter((_: any, i: number) => i !== fIdx);
                                setPricingPlans(updated);
                              }}
                              className="text-muted-foreground hover:text-red-500 p-0.5"
                            >
                              ×
                            </button>
                          </div>
                        ))}
                      </div>

                      <div className="flex items-center justify-between pt-2 border-t border-border">
                        <span className="text-[11px] font-semibold text-foreground">Mark as Most Popular</span>
                        <Switch
                          checked={plan.popular === true}
                          onCheckedChange={checked => {
                            const updated = pricingPlans.map((p, i) => ({
                              ...p,
                              popular: i === idx ? checked : false
                            }));
                            setPricingPlans(updated);
                          }}
                        />
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            </div>
          )}

          {/* 1.3 Public Lawyer Consultation Listings */}
          {subTabLanding === 'lawyers' && (
            <Card className="border-border shadow-xs">
              <CardHeader className="pb-3">
                <div className="flex items-center justify-between">
                  <div>
                    <CardTitle className="text-base font-bold flex items-center gap-2">
                      <User className="h-4 w-4 text-primary" />
                      Public Lawyer Consultation Cards (vidhikai.com)
                    </CardTitle>
                    <CardDescription>
                      Toggle which verified lawyers are displayed in the "Consult Top Lawyers" section on the landing page.
                    </CardDescription>
                  </div>
                  <Button variant="outline" size="sm" onClick={fetchLawyers} disabled={loadingLawyers} className="gap-1.5 text-xs">
                    <RefreshCw className={`h-3.5 w-3.5 ${loadingLawyers ? 'animate-spin' : ''}`} />
                    Refresh Lawyers
                  </Button>
                </div>
              </CardHeader>
              <CardContent>
                {loadingLawyers ? (
                  <div className="p-8 text-center text-xs text-muted-foreground">Loading approved lawyers...</div>
                ) : publicLawyers.length === 0 ? (
                  <div className="p-8 text-center text-xs text-muted-foreground">No approved lawyers found in database.</div>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {publicLawyers.map(lawyer => (
                      <div key={lawyer._id} className="p-4 border border-border rounded-xl bg-surface flex items-start justify-between gap-3">
                        <div className="flex items-start gap-3 min-w-0">
                          <div className="w-10 h-10 rounded-full bg-primary/10 text-primary font-bold flex items-center justify-center shrink-0">
                            {lawyer.fullName?.charAt(0) || 'L'}
                          </div>
                          <div className="min-w-0">
                            <h4 className="font-bold text-sm text-foreground truncate">{lawyer.fullName}</h4>
                            <p className="text-xs text-primary font-medium">{lawyer.expertise || 'Legal Practitioner'}</p>
                            <p className="text-[11px] text-muted-foreground">{lawyer.experience || 'Experienced'} • {lawyer.location || 'India'}</p>
                            <span className="text-[11px] font-bold text-emerald-600 mt-1 inline-block">
                              Fee: ₹{lawyer.hourlyRate || 500} / consult
                            </span>
                          </div>
                        </div>

                        <div className="flex flex-col items-end gap-2 shrink-0">
                          <span className="text-[10px] font-bold text-muted-foreground uppercase">Landing Page</span>
                          <Switch
                            checked={lawyer.showInConsultants !== false}
                            onCheckedChange={() => handleToggleLawyerVisibility(lawyer._id, lawyer.showInConsultants !== false)}
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          )}

          {/* 1.4 Top Banner Announcement */}
          {subTabLanding === 'banner' && (
            <Card className="border-border shadow-xs">
              <CardHeader>
                <CardTitle className="text-base font-bold flex items-center gap-2">
                  <Megaphone className="h-4 w-4 text-primary" />
                  Header Announcement Alert Bar (vidhikai.com)
                </CardTitle>
                <CardDescription>Display a prominent notification bar at the very top of the website.</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex items-center justify-between p-4 border border-border rounded-xl bg-surface">
                  <div>
                    <h4 className="text-sm font-semibold text-foreground">Enable Website Header Alert</h4>
                    <p className="text-xs text-muted-foreground">Show announcement bar at top of landing page</p>
                  </div>
                  <Switch
                    checked={landingBanner.active === true}
                    onCheckedChange={checked => setLandingBanner({ ...landingBanner, active: checked })}
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-foreground">Announcement Message</label>
                  <Input
                    value={landingBanner.message}
                    onChange={e => setLandingBanner({ ...landingBanner, message: e.target.value })}
                    placeholder="e.g. 🎉 Special Launch Offer: Get 50 Extra AI Credits..."
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-foreground">Target Link / Section Anchor</label>
                  <Input
                    value={landingBanner.link}
                    onChange={e => setLandingBanner({ ...landingBanner, link: e.target.value })}
                    placeholder="e.g. #pricing or /user/auth"
                  />
                </div>
              </CardContent>
            </Card>
          )}
        </div>
      )}

      {/* ========================================================================= */}
      {/* PANEL 2: USER PANEL & CREDIT SYSTEM                                       */}
      {/* ========================================================================= */}
      {mainTab === 'user' && (
        <div className="space-y-6 animate-in fade-in-50 duration-300">
          <div className="flex items-center justify-between border-b border-border pb-3">
            <div>
              <h3 className="text-lg font-bold text-foreground">User Panel & AI Credit Allocation Console</h3>
              <p className="text-xs text-muted-foreground">Configure AI credit consumption per action, extra credit packages, and feature toggles</p>
            </div>
            <Button
              onClick={() => {
                handleBulkSave([
                  { key: 'USER_CREDIT_COSTS', value: creditCosts, category: 'user_panel', description: 'Per-feature credit consumption rules' },
                  { key: 'EXTRA_CREDIT_PACKAGES', value: extraCreditPackages, category: 'user_panel', description: 'Extra credit top-up packages' },
                  { key: 'USER_ANNOUNCEMENT_BANNER', value: userBanner, category: 'user_panel', description: 'User panel notice banner' }
                ]);
              }}
              disabled={isSaving}
              className="bg-emerald-600 hover:bg-emerald-700 text-white font-bold gap-2 shadow-md"
            >
              <Save className="h-4 w-4" />
              <span>Save User Panel Settings</span>
            </Button>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* 2.1 Per-Feature Credit Consumption Rules */}
            <Card className="border-border shadow-xs">
              <CardHeader>
                <CardTitle className="text-base font-bold flex items-center gap-2">
                  <CreditCard className="h-4 w-4 text-primary" />
                  AI Feature Credit Consumption Matrix
                </CardTitle>
                <CardDescription>Set how many AI credits are deducted for each user action.</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex items-center justify-between p-3 border border-border rounded-xl bg-surface">
                  <div>
                    <h4 className="text-xs font-bold text-foreground">Document Generation</h4>
                    <p className="text-[11px] text-muted-foreground">Credits charged per document drafted</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <Input
                      type="number"
                      value={creditCosts.docGen}
                      onChange={e => setCreditCosts({ ...creditCosts, docGen: Number(e.target.value) })}
                      className="w-20 h-8 text-xs font-bold font-mono text-right"
                    />
                    <span className="text-xs text-muted-foreground font-semibold">credits</span>
                  </div>
                </div>

                <div className="flex items-center justify-between p-3 border border-border rounded-xl bg-surface">
                  <div>
                    <h4 className="text-xs font-bold text-foreground">Contract & Document Review</h4>
                    <p className="text-[11px] text-muted-foreground">Credits charged per document audit</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <Input
                      type="number"
                      value={creditCosts.docReview}
                      onChange={e => setCreditCosts({ ...creditCosts, docReview: Number(e.target.value) })}
                      className="w-20 h-8 text-xs font-bold font-mono text-right"
                    />
                    <span className="text-xs text-muted-foreground font-semibold">credits</span>
                  </div>
                </div>

                <div className="flex items-center justify-between p-3 border border-border rounded-xl bg-surface">
                  <div>
                    <h4 className="text-xs font-bold text-foreground">Legal Case Research</h4>
                    <p className="text-[11px] text-muted-foreground">Credits charged per citation search query</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <Input
                      type="number"
                      value={creditCosts.research}
                      onChange={e => setCreditCosts({ ...creditCosts, research: Number(e.target.value) })}
                      className="w-20 h-8 text-xs font-bold font-mono text-right"
                    />
                    <span className="text-xs text-muted-foreground font-semibold">credits</span>
                  </div>
                </div>

                <div className="flex items-center justify-between p-3 border border-border rounded-xl bg-surface">
                  <div>
                    <h4 className="text-xs font-bold text-foreground">Standard AI Legal Chat</h4>
                    <p className="text-[11px] text-muted-foreground">Credits charged per standard chat query</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <Input
                      type="number"
                      value={creditCosts.chat}
                      onChange={e => setCreditCosts({ ...creditCosts, chat: Number(e.target.value) })}
                      className="w-20 h-8 text-xs font-bold font-mono text-right"
                    />
                    <span className="text-xs text-muted-foreground font-semibold">credits</span>
                  </div>
                </div>

                <div className="flex items-center justify-between p-3 border border-border rounded-xl bg-surface">
                  <div>
                    <h4 className="text-xs font-bold text-foreground">High-Precision Extended Analysis</h4>
                    <p className="text-[11px] text-muted-foreground">Credits charged for deep legal reasoning</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <Input
                      type="number"
                      value={creditCosts.precisionChat}
                      onChange={e => setCreditCosts({ ...creditCosts, precisionChat: Number(e.target.value) })}
                      className="w-20 h-8 text-xs font-bold font-mono text-right"
                    />
                    <span className="text-xs text-muted-foreground font-semibold">credits</span>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* 2.2 Extra Credit Top-Up Packages */}
            <Card className="border-border shadow-xs">
              <CardHeader className="pb-3">
                <div className="flex items-center justify-between">
                  <div>
                    <CardTitle className="text-base font-bold flex items-center gap-2">
                      <Zap className="h-4 w-4 text-primary" />
                      Extra Credit Top-Up Packages
                    </CardTitle>
                    <CardDescription>Packages users can purchase to add non-expiring extra credits.</CardDescription>
                  </div>
                </div>
              </CardHeader>
              <CardContent className="space-y-3">
                {extraCreditPackages.map((pkg: any, idx: number) => (
                  <div key={idx} className="p-3 border border-border rounded-xl bg-surface flex items-center justify-between gap-3 text-xs">
                    <div className="flex items-center gap-2">
                      <Badge variant="outline" className="font-mono text-xs font-bold bg-primary/10 text-primary border-primary/20">
                        +{pkg.credits} Credits
                      </Badge>
                      <span className="font-semibold text-foreground">{pkg.desc || `${pkg.credits} Credits Top-up`}</span>
                    </div>

                    <div className="flex items-center gap-2">
                      <span className="text-[11px] font-bold text-muted-foreground">Price: ₹</span>
                      <Input
                        type="number"
                        value={pkg.price}
                        onChange={e => {
                          const updated = [...extraCreditPackages];
                          updated[idx].price = Number(e.target.value);
                          setExtraCreditPackages(updated);
                        }}
                        className="w-20 h-7 text-xs font-bold text-right"
                      />
                    </div>
                  </div>
                ))}
              </CardContent>
            </Card>
          </div>

          {/* 2.3 User Dashboard Broadcast Banner */}
          <Card className="border-border shadow-xs">
            <CardHeader>
              <CardTitle className="text-base font-bold flex items-center gap-2">
                <Megaphone className="h-4 w-4 text-primary" />
                User Dashboard Broadcast Notice
              </CardTitle>
              <CardDescription>Broadcast an alert message visible to all users upon logging into their dashboard.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-center justify-between p-4 border border-border rounded-xl bg-surface">
                <div>
                  <h4 className="text-sm font-semibold text-foreground">Enable Dashboard Announcement Bar</h4>
                  <p className="text-xs text-muted-foreground">Display banner across User Panel header</p>
                </div>
                <Switch
                  checked={userBanner.active === true}
                  onCheckedChange={checked => setUserBanner({ ...userBanner, active: checked })}
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-bold text-foreground">Broadcast Message Text</label>
                <Input
                  value={userBanner.message}
                  onChange={e => setUserBanner({ ...userBanner, message: e.target.value })}
                  placeholder="e.g. System Notice: New AI document templates added..."
                />
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      {/* ========================================================================= */}
      {/* PANEL 3: LAWYER PANEL CMS & CHAMBER RULES                                 */}
      {/* ========================================================================= */}
      {mainTab === 'lawyer' && (
        <div className="space-y-6 animate-in fade-in-50 duration-300">
          <div className="flex items-center justify-between border-b border-border pb-3">
            <div>
              <h3 className="text-lg font-bold text-foreground">Lawyer Panel & Consultation Rules Console</h3>
              <p className="text-xs text-muted-foreground">Manage platform commissions, payout thresholds, and lawyer portal announcements</p>
            </div>
            <Button
              onClick={() => {
                handleBulkSave([
                  { key: 'LAWYER_DASHBOARD_ANNOUNCEMENT', value: lawyerBanner.message, category: 'lawyer_panel', description: 'Lawyer portal announcement message' },
                  { key: 'LAWYER_ANNOUNCEMENT_BANNER', value: lawyerBanner, category: 'lawyer_panel', description: 'Lawyer banner config' }
                ]);
              }}
              disabled={isSaving}
              className="bg-emerald-600 hover:bg-emerald-700 text-white font-bold gap-2 shadow-md"
            >
              <Save className="h-4 w-4" />
              <span>Save Lawyer Panel Rules</span>
            </Button>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Financial Commission Rules */}
            <Card className="border-border shadow-xs">
              <CardHeader>
                <CardTitle className="text-base font-bold flex items-center gap-2">
                  <DollarSign className="h-4 w-4 text-emerald-600" />
                  Financial Commission & Tax Deduction Rules
                </CardTitle>
                <CardDescription>Configure platform fees deducted from lawyer consultations & milestone payouts.</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="p-4 border border-border rounded-xl bg-surface space-y-3">
                  <div className="flex items-center justify-between">
                    <div>
                      <h4 className="text-xs font-bold text-foreground">Base Platform Commission (%)</h4>
                      <p className="text-[11px] text-muted-foreground">Percentage retained by platform on consultations</p>
                    </div>
                    <span className="text-sm font-mono font-bold text-primary">
                      {getConfig('USER_LAWYER_BOOKING_BASE_COMMISSION_PERCENT', 15)}%
                    </span>
                  </div>
                  <Slider
                    value={[getConfig('USER_LAWYER_BOOKING_BASE_COMMISSION_PERCENT', 15)]}
                    max={50}
                    step={1}
                    onValueChange={val => handleSingleSave('USER_LAWYER_BOOKING_BASE_COMMISSION_PERCENT', val[0], 'lawyer_panel')}
                  />
                </div>

                <div className="p-4 border border-border rounded-xl bg-surface space-y-3">
                  <div className="flex items-center justify-between">
                    <div>
                      <h4 className="text-xs font-bold text-foreground">Tax Deducted at Source (TDS %)</h4>
                      <p className="text-[11px] text-muted-foreground">Statutory TDS rate applied on lawyer payouts</p>
                    </div>
                    <span className="text-sm font-mono font-bold text-primary">
                      {getConfig('LAWYER_PAYMENT_TDS_PERCENT', 10)}%
                    </span>
                  </div>
                  <Slider
                    value={[getConfig('LAWYER_PAYMENT_TDS_PERCENT', 10)]}
                    max={30}
                    step={1}
                    onValueChange={val => handleSingleSave('LAWYER_PAYMENT_TDS_PERCENT', val[0], 'lawyer_panel')}
                  />
                </div>
              </CardContent>
            </Card>

            {/* Lawyer Dashboard Notice */}
            <Card className="border-border shadow-xs">
              <CardHeader>
                <CardTitle className="text-base font-bold flex items-center gap-2">
                  <Megaphone className="h-4 w-4 text-primary" />
                  Lawyer Chamber Announcement Notice
                </CardTitle>
                <CardDescription>Banner notice displayed to lawyers on their chamber dashboard.</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex items-center justify-between p-4 border border-border rounded-xl bg-surface">
                  <div>
                    <h4 className="text-sm font-semibold text-foreground">Enable Lawyer Portal Banner</h4>
                    <p className="text-xs text-muted-foreground">Show announcement bar in lawyer chamber console</p>
                  </div>
                  <Switch
                    checked={lawyerBanner.active === true}
                    onCheckedChange={checked => setLawyerBanner({ ...lawyerBanner, active: checked })}
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-foreground">Notice Text Message</label>
                  <Textarea
                    rows={3}
                    value={lawyerBanner.message}
                    onChange={e => setLawyerBanner({ ...lawyerBanner, message: e.target.value })}
                    placeholder="e.g. Weekly payout cycles occur every Friday for all completed milestones..."
                  />
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* PANEL 4: SMTP & EMAIL DELIVERY                                            */}
      {/* ========================================================================= */}
      {mainTab === 'smtp' && (
        <div className="space-y-6 animate-in fade-in-50 duration-300">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-border pb-3">
            <div>
              <h3 className="text-lg font-bold text-foreground">Shared SMTP & Email Delivery Settings</h3>
              <p className="text-xs text-muted-foreground">
                Used dynamically by both User Panel and Lawyer Portal for Signup OTPs, Forgot Password, and Case Notifications. Overrides .env when set.
              </p>
            </div>
            <Button
              disabled={isSaving}
              onClick={async () => {
                setIsSaving(true);
                try {
                  await onUpdate('SMTP_CONFIG', {
                    host: smtpData.host.trim(),
                    port: Number(smtpData.port) || 465,
                    secure: Boolean(smtpData.secure),
                    user: smtpData.user.trim(),
                    pass: smtpData.pass.trim(),
                    from: smtpData.from.trim() || `"Vidhik AI" <${smtpData.user.trim()}>`
                  });
                  toast.success('SMTP configuration saved & transporter refreshed');
                } catch {
                  toast.error('Failed to save SMTP configuration');
                } finally {
                  setIsSaving(false);
                }
              }}
              className="gap-2 bg-zinc-900 hover:bg-zinc-800 text-white"
            >
              <Save className="h-4 w-4" />
              {isSaving ? 'Saving...' : 'Save SMTP Settings'}
            </Button>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <Card className="border-border shadow-xs">
              <CardHeader>
                <CardTitle className="text-base font-bold flex items-center gap-2">
                  <Mail className="h-4 w-4 text-primary" />
                  SMTP Server Credentials
                </CardTitle>
                <CardDescription>
                  If left blank, the backend automatically falls back to server .env SMTP_* variables.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <label className="text-xs font-bold text-foreground">SMTP Host</label>
                    <Input
                      value={smtpData.host}
                      onChange={e => setSmtpData({ ...smtpData, host: e.target.value })}
                      placeholder="smtp.gmail.com"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <label className="text-xs font-bold text-foreground">SMTP Port</label>
                    <Input
                      type="number"
                      value={smtpData.port}
                      onChange={e => {
                        const port = Number(e.target.value);
                        setSmtpData({ ...smtpData, port, secure: port === 465 });
                      }}
                      placeholder="465"
                    />
                  </div>
                </div>

                <div className="flex items-center justify-between p-3.5 border border-border rounded-xl bg-surface">
                  <div>
                    <h4 className="text-sm font-semibold text-foreground">Use SSL/TLS (Secure Port 465)</h4>
                    <p className="text-xs text-muted-foreground">Enable for port 465; disable for STARTTLS on port 587</p>
                  </div>
                  <Switch
                    checked={smtpData.secure === true}
                    onCheckedChange={checked => setSmtpData({ ...smtpData, secure: checked })}
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-foreground">SMTP Username / Email</label>
                  <Input
                    value={smtpData.user}
                    onChange={e => setSmtpData({ ...smtpData, user: e.target.value })}
                    placeholder="noreply@yourdomain.com"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-foreground">SMTP Password / App Password</label>
                  <Input
                    type="password"
                    value={smtpData.pass}
                    onChange={e => setSmtpData({ ...smtpData, pass: e.target.value })}
                    placeholder="Enter SMTP password or Gmail App Password"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-foreground">From Header (Optional)</label>
                  <Input
                    value={smtpData.from}
                    onChange={e => setSmtpData({ ...smtpData, from: e.target.value })}
                    placeholder='"Vidhik AI" <noreply@yourdomain.com>'
                  />
                </div>
              </CardContent>
            </Card>

            <Card className="border-border shadow-xs">
              <CardHeader>
                <CardTitle className="text-base font-bold flex items-center gap-2">
                  <Send className="h-4 w-4 text-primary" />
                  Live SMTP Diagnostics & Test Email
                </CardTitle>
                <CardDescription>
                  Save your settings first, then send a real test email to verify delivery and check for provider errors (such as Gmail daily limits or auth failures).
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-foreground">Recipient Test Email</label>
                  <div className="flex gap-2">
                    <Input
                      type="email"
                      value={testSmtpEmail}
                      onChange={e => setTestSmtpEmail(e.target.value)}
                      placeholder="your-email@example.com"
                    />
                    <Button
                      type="button"
                      disabled={testingSmtp || !testSmtpEmail.trim()}
                      onClick={async () => {
                        setTestingSmtp(true);
                        setSmtpTestResult(null);
                        try {
                          const res = await api.post('/auth/test-smtp', { email: testSmtpEmail.trim() });
                          setSmtpTestResult({ success: true, message: res.data?.message || 'Test email sent successfully!' });
                          toast.success('Test email delivered!');
                        } catch (err: any) {
                          const msg = err.response?.data?.error || err.response?.data?.message || 'SMTP test failed';
                          setSmtpTestResult({ success: false, message: msg });
                          toast.error(msg);
                        } finally {
                          setTestingSmtp(false);
                        }
                      }}
                      className="bg-zinc-900 hover:bg-zinc-800 text-white shrink-0"
                    >
                      {testingSmtp ? 'Sending...' : 'Send Test Email'}
                    </Button>
                  </div>
                </div>

                {smtpTestResult && (
                  <div className={`p-4 rounded-xl border text-xs font-medium ${
                    smtpTestResult.success
                      ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                      : 'bg-rose-50 border-rose-200 text-rose-800'
                  }`}>
                    <p className="font-bold mb-1">{smtpTestResult.success ? 'SMTP Delivery Succeeded' : 'SMTP Delivery Failed'}</p>
                    <p className="break-words">{smtpTestResult.message}</p>
                  </div>
                )}

                <div className="p-4 rounded-xl border border-amber-200 bg-amber-50/60 text-xs text-amber-900 space-y-1.5">
                  <p className="font-bold">Important Gmail / SMTP Note:</p>
                  <p>Free Gmail accounts have a strict 500/day sending limit (`550-5.4.5 Daily user sending limit exceeded`). For production reliability across Signup OTPs, Forgot Password, and Case Alerts, use a dedicated domain SMTP (e.g. Zoho Mail, Brevo, Amazon SES, Resend SMTP, or Google Workspace).</p>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      )}

      {/* Raw JSON Debug Accordion for Power Users */}
      <div className="mt-8 border border-border rounded-xl overflow-hidden bg-surface">
        <details className="group">
          <summary className="flex cursor-pointer items-center justify-between px-5 py-3.5 text-xs font-bold text-muted-foreground hover:bg-muted/40 transition-colors">
            <span className="flex items-center gap-2">
              <FileText className="h-4 w-4 text-primary" />
              Advanced Raw Configuration Inspector (JSON)
            </span>
            <span className="transition group-open:rotate-180">▼</span>
          </summary>
          <div className="p-5 border-t border-border space-y-3">
            <p className="text-xs text-muted-foreground">
              Inspect all raw system configuration key-value documents in MongoDB.
            </p>
            <div className="bg-slate-950 text-slate-100 p-4 rounded-xl overflow-x-auto font-mono text-[11px] max-h-96 leading-relaxed">
              <pre>{JSON.stringify(configs, null, 2)}</pre>
            </div>
          </div>
        </details>
      </div>
    </div>
  );
}
