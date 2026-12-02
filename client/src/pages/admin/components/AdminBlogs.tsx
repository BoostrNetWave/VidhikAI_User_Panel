import React, { useState, useEffect, useMemo, useRef } from 'react';
import ReactQuill from 'react-quill';
import 'react-quill/dist/quill.snow.css';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import { Switch } from '@/components/ui/switch';
import { Label } from '@/components/ui/label';
import {
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
    DialogDescription,
} from '@/components/ui/dialog';
import {
    BookOpen,
    Plus,
    Edit3,
    Trash2,
    Eye,
    Search,
    Upload,
    Image as ImageIcon,
    Link2,
    Paperclip,
    Calendar,
    Clock,
    Star,
    CheckCircle2,
    ArrowLeft,
    ExternalLink,
    RefreshCw,
    FileText,
    Code2,
    Send,
    X,
    Loader2,
    User,
    Tag
} from 'lucide-react';
import { toast } from 'sonner';
import {
    blogService,
    IBlogPost,
    IBlogImage,
    IBlogArticleLink,
    IBlogAttachment,
    resolveAdminAssetUrl,
    normalizeHtmlForAdminEditor
} from '@/services/blogService';

const PRESET_CATEGORIES = [
    'Legal Insights',
    'Legal Tech',
    'Corporate Law',
    'Contract Intelligence',
    'Compliance & Tax',
    'Startup Advisory',
    'Case Studies',
    'Product Updates',
    'AI & Law'
];

function formatExactDateTime(iso?: string): string {
    if (!iso) return '—';
    const d = new Date(iso);
    if (isNaN(d.getTime())) return '—';
    return d.toLocaleString('en-IN', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
        hour12: true
    });
}

function toDatetimeLocalValue(iso?: string): string {
    const d = iso ? new Date(iso) : new Date();
    const valid = isNaN(d.getTime()) ? new Date() : d;
    const pad = (n: number) => String(n).padStart(2, '0');
    return `${valid.getFullYear()}-${pad(valid.getMonth() + 1)}-${pad(valid.getDate())}T${pad(valid.getHours())}:${pad(valid.getMinutes())}`;
}

function formatFileSize(bytes?: number): string {
    if (!bytes || bytes <= 0) return '';
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function estimateReadTime(html: string): string {
    const plain = (html || '').replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim();
    if (!plain) return '1 min read';
    const words = plain.split(' ').filter(Boolean).length;
    return `${Math.max(1, Math.ceil(words / 200))} min read`;
}

function generateSlugPreview(text: string): string {
    return (text || '')
        .toLowerCase()
        .trim()
        .replace(/[^\w\s-]/g, '')
        .replace(/[\s_-]+/g, '-')
        .replace(/^-+|-+$/g, '');
}

const LANDING_BLOG_BASE = 'https://vidhikai.com/blog';

export function AdminBlogs() {
    const [blogs, setBlogs] = useState<IBlogPost[]>([]);
    const [loading, setLoading] = useState(true);
    const [mode, setMode] = useState<'list' | 'editor'>('list');
    const [editingId, setEditingId] = useState<string | null>(null);

    // List filters
    const [searchQuery, setSearchQuery] = useState('');
    const [statusFilter, setStatusFilter] = useState<'all' | 'published' | 'draft'>('all');
    const [categoryFilter, setCategoryFilter] = useState<string>('All');

    // Editor states
    const [title, setTitle] = useState('');
    const [slug, setSlug] = useState('');
    const [slugTouched, setSlugTouched] = useState(false);
    const [excerpt, setExcerpt] = useState('');
    const [content, setContent] = useState('');
    const [htmlSourceMode, setHtmlSourceMode] = useState(false);
    const [category, setCategory] = useState('Legal Insights');
    const [customCategory, setCustomCategory] = useState('');
    const [tagsInput, setTagsInput] = useState('');
    const [coverImage, setCoverImage] = useState('');
    const [images, setImages] = useState<IBlogImage[]>([]);
    const [articleLinks, setArticleLinks] = useState<IBlogArticleLink[]>([]);
    const [attachments, setAttachments] = useState<IBlogAttachment[]>([]);
    const [authorName, setAuthorName] = useState('Vidhik AI Editorial Team');
    const [authorRole, setAuthorRole] = useState('Legal Research Desk');
    const [readTime, setReadTime] = useState('');
    const [status, setStatus] = useState<'published' | 'draft'>('published');
    const [isFeatured, setIsFeatured] = useState(false);
    const [publishedAtLocal, setPublishedAtLocal] = useState(toDatetimeLocalValue());

    // Inline inputs for adding gallery/links/attachments
    const [newImageUrl, setNewImageUrl] = useState('');
    const [newImageCaption, setNewImageCaption] = useState('');
    const [newLinkTitle, setNewLinkTitle] = useState('');
    const [newLinkUrl, setNewLinkUrl] = useState('');
    const [newLinkDesc, setNewLinkDesc] = useState('');
    const [newAttName, setNewAttName] = useState('');
    const [newAttUrl, setNewAttUrl] = useState('');

    // Upload / save / preview states
    const [uploadingCover, setUploadingCover] = useState(false);
    const [uploadingGallery, setUploadingGallery] = useState(false);
    const [uploadingAttachment, setUploadingAttachment] = useState(false);
    const [saving, setSaving] = useState(false);
    const [previewOpen, setPreviewOpen] = useState(false);

    const quillRef = useRef<any>(null);

    const fetchBlogs = async () => {
        try {
            setLoading(true);
            const data = await blogService.getAllAdmin();
            setBlogs(data);
        } catch (error) {
            console.error('Error loading blogs:', error);
            toast.error('Failed to load blog posts');
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchBlogs();
    }, []);

    const resetEditor = () => {
        setEditingId(null);
        setTitle('');
        setSlug('');
        setSlugTouched(false);
        setExcerpt('');
        setContent('');
        setHtmlSourceMode(false);
        setCategory('Legal Insights');
        setCustomCategory('');
        setTagsInput('');
        setCoverImage('');
        setImages([]);
        setArticleLinks([]);
        setAttachments([]);
        setAuthorName('Vidhik AI Editorial Team');
        setAuthorRole('Legal Research Desk');
        setReadTime('');
        setStatus('published');
        setIsFeatured(false);
        setPublishedAtLocal(toDatetimeLocalValue());
        setNewImageUrl('');
        setNewImageCaption('');
        setNewLinkTitle('');
        setNewLinkUrl('');
        setNewLinkDesc('');
        setNewAttName('');
        setNewAttUrl('');
    };

    const openCreateNew = () => {
        resetEditor();
        setMode('editor');
    };

    const openEditBlog = (blog: IBlogPost) => {
        setEditingId(blog._id);
        setTitle(blog.title || '');
        setSlug(blog.slug || '');
        setSlugTouched(true);
        setExcerpt(blog.excerpt || '');
        setContent(normalizeHtmlForAdminEditor(blog.content || ''));
        setHtmlSourceMode(false);
        const cat = blog.category || 'Legal Insights';
        if (PRESET_CATEGORIES.includes(cat)) {
            setCategory(cat);
            setCustomCategory('');
        } else {
            setCategory('__custom__');
            setCustomCategory(cat);
        }
        setTagsInput(Array.isArray(blog.tags) ? blog.tags.join(', ') : '');
        setCoverImage(blog.coverImage || '');
        setImages(Array.isArray(blog.images) ? blog.images : []);
        setArticleLinks(Array.isArray(blog.articleLinks) ? blog.articleLinks : []);
        setAttachments(Array.isArray(blog.attachments) ? blog.attachments : []);
        setAuthorName(blog.authorName || 'Vidhik AI Editorial Team');
        setAuthorRole(blog.authorRole || 'Legal Research Desk');
        setReadTime(blog.readTime || '');
        setStatus(blog.status === 'draft' ? 'draft' : 'published');
        setIsFeatured(Boolean(blog.isFeatured));
        setPublishedAtLocal(toDatetimeLocalValue(blog.publishedAt || blog.createdAt));
        setNewImageUrl('');
        setNewImageCaption('');
        setNewLinkTitle('');
        setNewLinkUrl('');
        setNewLinkDesc('');
        setNewAttName('');
        setNewAttUrl('');
        setMode('editor');
    };

    // Custom Quill image handler -> uploads image to backend GridFS instead of base64
    const handleQuillImageUpload = () => {
        const input = document.createElement('input');
        input.setAttribute('type', 'file');
        input.setAttribute('accept', 'image/*');
        input.click();

        input.onchange = async () => {
            const file = input.files?.[0];
            if (!file) return;
            const toastId = toast.loading('Uploading image to article...');
            try {
                const uploaded = await blogService.uploadAsset(file);
                const editor = quillRef.current?.getEditor?.();
                if (editor) {
                    const range = editor.getSelection(true);
                    const index = range ? range.index : editor.getLength();
                    editor.insertEmbed(index, 'image', resolveAdminAssetUrl(uploaded.url));
                    editor.setSelection(index + 1);
                } else {
                    setContent((prev) => `${prev}<p><img src="${resolveAdminAssetUrl(uploaded.url)}" alt="${file.name}" /></p>`);
                }
                toast.success('Image inserted into article', { id: toastId });
            } catch (err: any) {
                toast.error(err?.response?.data?.message || 'Failed to upload image', { id: toastId });
            }
        };
    };

    const quillModules = useMemo(
        () => ({
            toolbar: {
                container: [
                    [{ header: [1, 2, 3, false] }],
                    ['bold', 'italic', 'underline', 'strike'],
                    [{ color: [] }, { background: [] }],
                    [{ list: 'ordered' }, { list: 'bullet' }],
                    ['blockquote', 'code-block'],
                    ['link', 'image'],
                    ['clean']
                ],
                handlers: {
                    image: handleQuillImageUpload
                }
            }
        }),
        []
    );

    const MAX_FILE_BYTES = 25 * 1024 * 1024;

    const handleUploadCover = async (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (!file) return;
        if (file.size > MAX_FILE_BYTES) {
            toast.error('Cover image must be 25 MB or smaller');
            e.target.value = '';
            return;
        }
        try {
            setUploadingCover(true);
            const res = await blogService.uploadAsset(file);
            setCoverImage(res.url);
            toast.success('Cover image uploaded');
        } catch (err: any) {
            toast.error(err?.response?.data?.message || 'Cover upload failed');
        } finally {
            setUploadingCover(false);
            e.target.value = '';
        }
    };

    const handleUploadGalleryImage = async (e: React.ChangeEvent<HTMLInputElement>) => {
        const files = Array.from(e.target.files || []);
        if (files.length === 0) return;
        const oversized = files.find((f) => f.size > MAX_FILE_BYTES);
        if (oversized) {
            toast.error(`${oversized.name} exceeds the 25 MB limit`);
            e.target.value = '';
            return;
        }
        try {
            setUploadingGallery(true);
            const uploadedItems: IBlogImage[] = [];
            for (const file of files) {
                const res = await blogService.uploadAsset(file);
                uploadedItems.push({ url: res.url, caption: '' });
            }
            setImages((prev) => [...prev, ...uploadedItems]);
            toast.success(`${uploadedItems.length} image(s) added`);
        } catch (err: any) {
            toast.error(err?.response?.data?.message || 'Image upload failed');
        } finally {
            setUploadingGallery(false);
            e.target.value = '';
        }
    };

    const handleUploadAttachment = async (e: React.ChangeEvent<HTMLInputElement>) => {
        const files = Array.from(e.target.files || []);
        if (files.length === 0) return;
        const oversized = files.find((f) => f.size > MAX_FILE_BYTES);
        if (oversized) {
            toast.error(`${oversized.name} exceeds the 25 MB limit`);
            e.target.value = '';
            return;
        }
        try {
            setUploadingAttachment(true);
            const uploadedItems: IBlogAttachment[] = [];
            for (const file of files) {
                const res = await blogService.uploadAsset(file);
                uploadedItems.push({
                    name: res.originalName || file.name,
                    url: res.url,
                    size: res.size,
                    mimeType: res.mimeType
                });
            }
            setAttachments((prev) => [...prev, ...uploadedItems]);
            toast.success(`${uploadedItems.length} attachment(s) uploaded`);
        } catch (err: any) {
            toast.error(err?.response?.data?.message || 'Attachment upload failed');
        } finally {
            setUploadingAttachment(false);
            e.target.value = '';
        }
    };

    const handleAddGalleryUrl = () => {
        if (!newImageUrl.trim()) {
            toast.error('Please enter an image URL');
            return;
        }
        setImages((prev) => [...prev, { url: newImageUrl.trim(), caption: newImageCaption.trim() }]);
        setNewImageUrl('');
        setNewImageCaption('');
    };

    const handleInsertImageIntoBody = (url: string, caption?: string) => {
        const imgUrl = resolveAdminAssetUrl(url);
        const editor = quillRef.current?.getEditor?.();
        if (editor && !htmlSourceMode) {
            const range = editor.getSelection(true);
            const index = range ? range.index : editor.getLength();
            editor.insertEmbed(index, 'image', imgUrl);
            if (caption) {
                editor.insertText(index + 1, `\n${caption}\n`);
            }
        } else {
            setContent((prev) => `${prev}\n<figure><img src="${imgUrl}" alt="${caption || title || 'Blog visual'}" />${caption ? `<figcaption>${caption}</figcaption>` : ''}</figure>`);
        }
        toast.success('Image inserted into article content');
    };

    const handleAddArticleLink = () => {
        if (!newLinkTitle.trim() || !newLinkUrl.trim()) {
            toast.error('Both link title and URL are required');
            return;
        }
        let normalizedUrl = newLinkUrl.trim();
        if (!/^https?:\/\//i.test(normalizedUrl) && !normalizedUrl.startsWith('/')) {
            normalizedUrl = `https://${normalizedUrl}`;
        }
        setArticleLinks((prev) => [
            ...prev,
            { title: newLinkTitle.trim(), url: normalizedUrl, description: newLinkDesc.trim() }
        ]);
        setNewLinkTitle('');
        setNewLinkUrl('');
        setNewLinkDesc('');
    };

    const handleAddExternalAttachment = () => {
        if (!newAttName.trim() || !newAttUrl.trim()) {
            toast.error('Attachment name and URL are required');
            return;
        }
        let normalizedUrl = newAttUrl.trim();
        if (!/^https?:\/\//i.test(normalizedUrl) && !normalizedUrl.startsWith('/')) {
            normalizedUrl = `https://${normalizedUrl}`;
        }
        setAttachments((prev) => [
            ...prev,
            { name: newAttName.trim(), url: normalizedUrl, size: 0, mimeType: '' }
        ]);
        setNewAttName('');
        setNewAttUrl('');
    };

    const handleSaveBlog = async (overrideStatus?: 'published' | 'draft') => {
        const finalStatus = overrideStatus || status;
        const resolvedCategory = category === '__custom__' ? (customCategory.trim() || 'Legal Insights') : category;

        if (!title.trim()) {
            toast.error('Please enter a blog heading/title');
            return;
        }
        const strippedContent = content.replace(/<[^>]*>/g, '').trim();
        const hasImagesInHtml = /<img\s/i.test(content);
        if (!strippedContent && !hasImagesInHtml) {
            toast.error('Please write some blog content before saving');
            return;
        }

        // Auto-include any pending filled gallery/link/attachment inputs if admin forgot to click Add
        const finalImages = [...images];
        if (newImageUrl.trim()) {
            finalImages.push({ url: newImageUrl.trim(), caption: newImageCaption.trim() });
        }

        const finalLinks = [...articleLinks];
        if (newLinkTitle.trim() && newLinkUrl.trim()) {
            let normalizedUrl = newLinkUrl.trim();
            if (!/^https?:\/\//i.test(normalizedUrl) && !normalizedUrl.startsWith('/')) {
                normalizedUrl = `https://${normalizedUrl}`;
            }
            finalLinks.push({ title: newLinkTitle.trim(), url: normalizedUrl, description: newLinkDesc.trim() });
        }

        const finalAttachments = [...attachments];
        if (newAttName.trim() && newAttUrl.trim()) {
            let normalizedAttUrl = newAttUrl.trim();
            if (!/^https?:\/\//i.test(normalizedAttUrl) && !normalizedAttUrl.startsWith('/')) {
                normalizedAttUrl = `https://${normalizedAttUrl}`;
            }
            finalAttachments.push({ name: newAttName.trim(), url: normalizedAttUrl, size: 0, mimeType: '' });
        }

        const payload = {
            title: title.trim(),
            slug: slug.trim() || undefined,
            excerpt: excerpt.trim(),
            content,
            category: resolvedCategory,
            tags: tagsInput.split(',').map((t) => t.trim()).filter(Boolean),
            coverImage: coverImage.trim(),
            images: finalImages,
            articleLinks: finalLinks,
            attachments: finalAttachments,
            authorName: authorName.trim() || 'Vidhik AI Editorial Team',
            authorRole: authorRole.trim() || 'Legal Research Desk',
            readTime: readTime.trim() || estimateReadTime(content),
            status: finalStatus,
            isFeatured,
            publishedAt: publishedAtLocal ? new Date(publishedAtLocal).toISOString() : new Date().toISOString()
        };

        try {
            setSaving(true);
            if (editingId) {
                const updated = await blogService.updateBlog(editingId, payload);
                setBlogs((prev) => prev.map((b) => (b._id === editingId ? updated : b)));
                toast.success(
                    finalStatus === 'published'
                        ? 'Blog updated & synced live to landing page!'
                        : 'Draft saved successfully'
                );
            } else {
                const created = await blogService.createBlog(payload);
                setBlogs((prev) => [created, ...prev]);
                toast.success(
                    finalStatus === 'published'
                        ? 'Blog published! Now live on Vidhik AI landing page.'
                        : 'Blog saved as draft'
                );
            }
            resetEditor();
            setMode('list');
        } catch (err: any) {
            toast.error(err?.response?.data?.message || 'Failed to save blog post');
        } finally {
            setSaving(false);
        }
    };

    const handleQuickToggleStatus = async (blog: IBlogPost) => {
        const nextStatus = blog.status === 'published' ? 'draft' : 'published';
        try {
            const updated = await blogService.updateBlog(blog._id, { status: nextStatus });
            setBlogs((prev) => prev.map((b) => (b._id === blog._id ? updated : b)));
            toast.success(nextStatus === 'published' ? 'Blog is now LIVE on landing page' : 'Blog moved to Drafts');
        } catch {
            toast.error('Failed to update blog status');
        }
    };

    const handleQuickToggleFeatured = async (blog: IBlogPost) => {
        try {
            const updated = await blogService.updateBlog(blog._id, { isFeatured: !blog.isFeatured });
            setBlogs((prev) => prev.map((b) => (b._id === blog._id ? updated : b)));
            toast.success(updated.isFeatured ? 'Pinned as Featured Story' : 'Removed from Featured');
        } catch {
            toast.error('Failed to update featured flag');
        }
    };

    const handleDeleteBlog = async (blog: IBlogPost) => {
        if (!window.confirm(`Delete "${blog.title}" permanently? This will remove it from the landing page immediately.`)) {
            return;
        }
        try {
            await blogService.deleteBlog(blog._id);
            setBlogs((prev) => prev.filter((b) => b._id !== blog._id));
            toast.success('Blog deleted');
        } catch {
            toast.error('Failed to delete blog');
        }
    };

    const categoriesInUse = useMemo(() => {
        const set = new Set<string>(['All']);
        blogs.forEach((b) => {
            if (b.category) set.add(b.category);
        });
        return Array.from(set);
    }, [blogs]);

    const filteredBlogs = useMemo(() => {
        return blogs.filter((b) => {
            if (statusFilter !== 'all' && b.status !== statusFilter) return false;
            if (categoryFilter !== 'All' && b.category !== categoryFilter) return false;
            if (searchQuery.trim()) {
                const q = searchQuery.toLowerCase();
                const match =
                    b.title?.toLowerCase().includes(q) ||
                    b.excerpt?.toLowerCase().includes(q) ||
                    b.category?.toLowerCase().includes(q) ||
                    b.authorName?.toLowerCase().includes(q) ||
                    (b.tags || []).some((t) => t.toLowerCase().includes(q));
                if (!match) return false;
            }
            return true;
        });
    }, [blogs, statusFilter, categoryFilter, searchQuery]);

    const stats = useMemo(() => {
        const total = blogs.length;
        const published = blogs.filter((b) => b.status === 'published').length;
        const drafts = total - published;
        const totalViews = blogs.reduce((acc, b) => acc + (b.views || 0), 0);
        return { total, published, drafts, totalViews };
    }, [blogs]);

    // ─── RENDER: EDITOR STUDIO ──────────────────────────────────────────────────
    if (mode === 'editor') {
        const activeCategoryLabel = category === '__custom__' ? (customCategory.trim() || 'Legal Insights') : category;
        const previewSlug = slug.trim() || generateSlugPreview(title) || 'your-article-slug';

        return (
            <div className="space-y-6 pb-12">
                {/* Top Action Bar */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-card border border-border rounded-xl p-4 shadow-sm">
                    <div className="flex items-center gap-3">
                        <Button
                            variant="outline"
                            size="sm"
                            onClick={() => {
                                resetEditor();
                                setMode('list');
                            }}
                            className="gap-1.5"
                        >
                            <ArrowLeft className="h-4 w-4" />
                            All Blogs
                        </Button>
                        <div>
                            <h2 className="text-lg font-bold tracking-tight">
                                {editingId ? 'Edit Blog Article' : 'Create New Blog Article'}
                            </h2>
                            <p className="text-xs text-muted-foreground">
                                Changes sync live with the public Vidhik AI Blog page upon saving.
                            </p>
                        </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                        <Button
                            variant="outline"
                            size="sm"
                            onClick={() => setPreviewOpen(true)}
                            className="gap-1.5"
                        >
                            <Eye className="h-4 w-4" />
                            Preview
                        </Button>
                        <Button
                            variant="outline"
                            size="sm"
                            disabled={saving}
                            onClick={() => handleSaveBlog('draft')}
                        >
                            Save as Draft
                        </Button>
                        <Button
                            size="sm"
                            disabled={saving}
                            onClick={() => handleSaveBlog('published')}
                            className="bg-violet-600 hover:bg-violet-700 text-white gap-1.5"
                        >
                            {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
                            {editingId ? 'Update & Publish Live' : 'Publish Blog Now'}
                        </Button>
                    </div>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
                    {/* Left Main Writing Area */}
                    <div className="lg:col-span-8 space-y-6">
                        {/* Heading & Summary Card */}
                        <Card className="border-border shadow-sm">
                            <CardHeader className="pb-3">
                                <CardTitle className="text-base font-bold">Article Heading & Overview</CardTitle>
                                <CardDescription className="text-xs">
                                    Craft an engaging headline, URL slug, and executive summary.
                                </CardDescription>
                            </CardHeader>
                            <CardContent className="space-y-4">
                                <div className="space-y-1.5">
                                    <Label className="text-xs font-bold">Blog Heading *</Label>
                                    <Input
                                        value={title}
                                        onChange={(e) => {
                                            const val = e.target.value;
                                            setTitle(val);
                                            if (!slugTouched) {
                                                setSlug(generateSlugPreview(val));
                                            }
                                        }}
                                        placeholder="e.g., Understanding the Digital Personal Data Protection Act for Indian Startups"
                                        className="h-11 text-base font-semibold"
                                    />
                                </div>

                                <div className="space-y-1.5">
                                    <div className="flex items-center justify-between">
                                        <Label className="text-xs font-bold">Permalink URL Slug</Label>
                                        <span className="text-[11px] text-muted-foreground font-mono">
                                            {LANDING_BLOG_BASE}/{previewSlug}
                                        </span>
                                    </div>
                                    <Input
                                        value={slug}
                                        onChange={(e) => {
                                            setSlugTouched(true);
                                            setSlug(e.target.value);
                                        }}
                                        placeholder="auto-generated-from-title"
                                        className="h-9 text-xs font-mono"
                                    />
                                </div>

                                <div className="space-y-1.5">
                                    <Label className="text-xs font-bold">Summary / Excerpt (shown on blog cards)</Label>
                                    <Textarea
                                        value={excerpt}
                                        onChange={(e) => setExcerpt(e.target.value)}
                                        rows={2}
                                        placeholder="Write a 1–2 sentence takeaway that invites readers to open the full article (auto-generated if left empty)..."
                                        className="text-sm resize-y"
                                    />
                                </div>
                            </CardContent>
                        </Card>

                        {/* Rich Content Editor */}
                        <Card className="border-border shadow-sm">
                            <CardHeader className="pb-3 flex flex-row items-center justify-between">
                                <div>
                                    <CardTitle className="text-base font-bold">Blog Content *</CardTitle>
                                    <CardDescription className="text-xs">
                                        Format headings, lists, quotes, hyperlinks, and inline images.
                                    </CardDescription>
                                </div>
                                <Button
                                    type="button"
                                    variant="outline"
                                    size="sm"
                                    onClick={() => setHtmlSourceMode((v) => !v)}
                                    className="h-8 text-xs gap-1.5"
                                >
                                    <Code2 className="h-3.5 w-3.5" />
                                    {htmlSourceMode ? 'Visual Editor' : 'HTML Source'}
                                </Button>
                            </CardHeader>
                            <CardContent>
                                {htmlSourceMode ? (
                                    <Textarea
                                        value={content}
                                        onChange={(e) => setContent(e.target.value)}
                                        rows={16}
                                        placeholder="<p>Write or paste HTML article content...</p>"
                                        className="font-mono text-xs leading-relaxed"
                                    />
                                ) : (
                                    <div className="blog-quill-wrapper rounded-lg overflow-hidden border border-input bg-background">
                                        <ReactQuill
                                            key={editingId || 'new-blog'}
                                            ref={quillRef}
                                            theme="snow"
                                            value={content}
                                            onChange={setContent}
                                            modules={quillModules}
                                            placeholder="Write your professional legal article here..."
                                            className="min-h-[340px]"
                                        />
                                    </div>
                                )}
                                <style>{`
                                    .blog-quill-wrapper .ql-toolbar {
                                        border: none;
                                        border-bottom: 1px solid hsl(var(--border));
                                        background: hsl(var(--muted) / 0.4);
                                    }
                                    .blog-quill-wrapper .ql-container {
                                        border: none;
                                        min-height: 320px;
                                        font-size: 15px;
                                        line-height: 1.7;
                                    }
                                    .blog-quill-wrapper .ql-editor {
                                        min-height: 320px;
                                    }
                                `}</style>
                            </CardContent>
                        </Card>

                        {/* Additional Images / Visual Gallery */}
                        <Card className="border-border shadow-sm">
                            <CardHeader className="pb-3 flex flex-row items-center justify-between gap-2">
                                <div>
                                    <CardTitle className="text-base font-bold flex items-center gap-2">
                                        <ImageIcon className="h-4 w-4 text-violet-600" />
                                        Article Images & Visual Gallery
                                    </CardTitle>
                                    <CardDescription className="text-xs">
                                        Upload diagrams, infographics, or photos. Insert directly into the body or display as an article gallery.
                                    </CardDescription>
                                </div>
                                <label className="cursor-pointer">
                                    <input
                                        type="file"
                                        accept="image/*"
                                        multiple
                                        className="hidden"
                                        onChange={handleUploadGalleryImage}
                                        disabled={uploadingGallery}
                                    />
                                    <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-primary text-primary-foreground text-xs font-medium hover:opacity-90">
                                        {uploadingGallery ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Upload className="h-3.5 w-3.5" />}
                                        Upload Images
                                    </span>
                                </label>
                            </CardHeader>
                            <CardContent className="space-y-4">
                                <div className="grid grid-cols-1 sm:grid-cols-12 gap-2">
                                    <Input
                                        value={newImageUrl}
                                        onChange={(e) => setNewImageUrl(e.target.value)}
                                        placeholder="Or paste external image URL (https://...)"
                                        className="sm:col-span-6 h-9 text-xs"
                                    />
                                    <Input
                                        value={newImageCaption}
                                        onChange={(e) => setNewImageCaption(e.target.value)}
                                        placeholder="Optional image caption"
                                        className="sm:col-span-4 h-9 text-xs"
                                    />
                                    <Button type="button" variant="outline" size="sm" onClick={handleAddGalleryUrl} className="sm:col-span-2 h-9 text-xs">
                                        Add URL
                                    </Button>
                                </div>

                                {images.length > 0 && (
                                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                                        {images.map((img, idx) => (
                                            <div key={idx} className="border border-border rounded-lg p-2.5 space-y-2 bg-muted/20">
                                                <div className="relative aspect-video rounded-md overflow-hidden bg-muted">
                                                    <img
                                                        src={resolveAdminAssetUrl(img.url)}
                                                        alt={img.caption || `Gallery ${idx + 1}`}
                                                        className="w-full h-full object-cover"
                                                    />
                                                    <button
                                                        type="button"
                                                        onClick={() => setImages((prev) => prev.filter((_, i) => i !== idx))}
                                                        className="absolute top-1.5 right-1.5 w-6 h-6 rounded-full bg-black/70 text-white flex items-center justify-center hover:bg-red-600"
                                                        title="Remove image"
                                                    >
                                                        <X className="h-3.5 w-3.5" />
                                                    </button>
                                                </div>
                                                <Input
                                                    value={img.caption || ''}
                                                    onChange={(e) => {
                                                        const next = [...images];
                                                        next[idx] = { ...next[idx], caption: e.target.value };
                                                        setImages(next);
                                                    }}
                                                    placeholder="Image caption..."
                                                    className="h-8 text-xs"
                                                />
                                                <Button
                                                    type="button"
                                                    variant="secondary"
                                                    size="sm"
                                                    onClick={() => handleInsertImageIntoBody(img.url, img.caption)}
                                                    className="w-full h-7 text-[11px]"
                                                >
                                                    Insert into Article Body
                                                </Button>
                                            </div>
                                        ))}
                                    </div>
                                )}
                            </CardContent>
                        </Card>

                        {/* Article Links & Downloadable Attachments */}
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                            {/* Article Reference Links */}
                            <Card className="border-border shadow-sm">
                                <CardHeader className="pb-3">
                                    <CardTitle className="text-base font-bold flex items-center gap-2">
                                        <Link2 className="h-4 w-4 text-blue-600" />
                                        Article Links & References
                                    </CardTitle>
                                    <CardDescription className="text-xs">
                                        Link statutory citations, related blogs, or external sources.
                                    </CardDescription>
                                </CardHeader>
                                <CardContent className="space-y-3">
                                    <div className="space-y-2 p-3 rounded-lg bg-muted/30 border border-border">
                                        <Input
                                            value={newLinkTitle}
                                            onChange={(e) => setNewLinkTitle(e.target.value)}
                                            placeholder="Link Title (e.g. MCA Official Notification)"
                                            className="h-8 text-xs"
                                        />
                                        <Input
                                            value={newLinkUrl}
                                            onChange={(e) => setNewLinkUrl(e.target.value)}
                                            placeholder="https://example.com/article"
                                            className="h-8 text-xs"
                                        />
                                        <Input
                                            value={newLinkDesc}
                                            onChange={(e) => setNewLinkDesc(e.target.value)}
                                            placeholder="Optional short note"
                                            className="h-8 text-xs"
                                        />
                                        <Button type="button" variant="outline" size="sm" onClick={handleAddArticleLink} className="w-full h-8 text-xs gap-1">
                                            <Plus className="h-3.5 w-3.5" />
                                            Add Reference Link
                                        </Button>
                                    </div>

                                    {articleLinks.map((lnk, idx) => (
                                        <div key={idx} className="flex items-start justify-between gap-2 p-2.5 rounded-lg border border-border bg-background text-xs">
                                            <div className="min-w-0">
                                                <p className="font-semibold truncate">{lnk.title}</p>
                                                <p className="text-blue-600 truncate text-[11px]">{lnk.url}</p>
                                                {lnk.description && <p className="text-muted-foreground text-[11px] mt-0.5">{lnk.description}</p>}
                                            </div>
                                            <button
                                                type="button"
                                                onClick={() => setArticleLinks((prev) => prev.filter((_, i) => i !== idx))}
                                                className="text-red-500 hover:text-red-700 p-1 shrink-0"
                                            >
                                                <Trash2 className="h-3.5 w-3.5" />
                                            </button>
                                        </div>
                                    ))}
                                </CardContent>
                            </Card>

                            {/* Downloadable Attachments */}
                            <Card className="border-border shadow-sm">
                                <CardHeader className="pb-3 flex flex-row items-center justify-between gap-2">
                                    <div>
                                        <CardTitle className="text-base font-bold flex items-center gap-2">
                                            <Paperclip className="h-4 w-4 text-emerald-600" />
                                            File Attachments
                                        </CardTitle>
                                        <CardDescription className="text-xs">
                                            Upload PDFs, DOCX, checklists, or attach file links.
                                        </CardDescription>
                                    </div>
                                    <label className="cursor-pointer shrink-0">
                                        <input
                                            type="file"
                                            multiple
                                            accept=".pdf,.doc,.docx,.xls,.xlsx,.ppt,.pptx,.txt,.csv,.zip,.png,.jpg,.jpeg"
                                            className="hidden"
                                            onChange={handleUploadAttachment}
                                            disabled={uploadingAttachment}
                                        />
                                        <span className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md bg-emerald-600 text-white text-xs font-medium hover:bg-emerald-700">
                                            {uploadingAttachment ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Upload className="h-3.5 w-3.5" />}
                                            Upload File
                                        </span>
                                    </label>
                                </CardHeader>
                                <CardContent className="space-y-3">
                                    <div className="space-y-2 p-3 rounded-lg bg-muted/30 border border-border">
                                        <Input
                                            value={newAttName}
                                            onChange={(e) => setNewAttName(e.target.value)}
                                            placeholder="Document Name (e.g. NDA Checklist PDF)"
                                            className="h-8 text-xs"
                                        />
                                        <Input
                                            value={newAttUrl}
                                            onChange={(e) => setNewAttUrl(e.target.value)}
                                            placeholder="External File URL (https://...)"
                                            className="h-8 text-xs"
                                        />
                                        <Button type="button" variant="outline" size="sm" onClick={handleAddExternalAttachment} className="w-full h-8 text-xs gap-1">
                                            <Plus className="h-3.5 w-3.5" />
                                            Add Attachment Link
                                        </Button>
                                    </div>

                                    {attachments.map((att, idx) => (
                                        <div key={idx} className="flex items-center justify-between gap-2 p-2.5 rounded-lg border border-border bg-background text-xs">
                                            <div className="flex items-center gap-2 min-w-0">
                                                <FileText className="h-4 w-4 text-emerald-600 shrink-0" />
                                                <div className="min-w-0">
                                                    <p className="font-semibold truncate">{att.name}</p>
                                                    <p className="text-[11px] text-muted-foreground truncate">
                                                        {att.size ? `${formatFileSize(att.size)} · ` : ''}{att.url}
                                                    </p>
                                                </div>
                                            </div>
                                            <button
                                                type="button"
                                                onClick={() => setAttachments((prev) => prev.filter((_, i) => i !== idx))}
                                                className="text-red-500 hover:text-red-700 p-1 shrink-0"
                                            >
                                                <Trash2 className="h-3.5 w-3.5" />
                                            </button>
                                        </div>
                                    ))}
                                </CardContent>
                            </Card>
                        </div>
                    </div>

                    {/* Right Metadata & Media Sidebar */}
                    <div className="lg:col-span-4 space-y-6">
                        {/* Publication Settings */}
                        <Card className="border-border shadow-sm">
                            <CardHeader className="pb-3">
                                <CardTitle className="text-base font-bold">Publishing & Visibility</CardTitle>
                            </CardHeader>
                            <CardContent className="space-y-4">
                                <div className="flex items-center justify-between p-3 rounded-lg bg-muted/40 border border-border">
                                    <div>
                                        <p className="text-xs font-bold">Publish Immediately</p>
                                        <p className="text-[11px] text-muted-foreground">
                                            {status === 'published' ? 'Visible live on landing page' : 'Saved privately as draft'}
                                        </p>
                                    </div>
                                    <Switch
                                        checked={status === 'published'}
                                        onCheckedChange={(checked) => setStatus(checked ? 'published' : 'draft')}
                                    />
                                </div>

                                <div className="flex items-center justify-between p-3 rounded-lg bg-amber-500/5 border border-amber-500/20">
                                    <div>
                                        <p className="text-xs font-bold flex items-center gap-1.5">
                                            <Star className="h-3.5 w-3.5 text-amber-500 fill-amber-500" />
                                            Featured Spotlight
                                        </p>
                                        <p className="text-[11px] text-muted-foreground">Highlight at top of Blog page</p>
                                    </div>
                                    <Switch checked={isFeatured} onCheckedChange={setIsFeatured} />
                                </div>

                                <div className="space-y-1.5">
                                    <Label className="text-xs font-bold flex items-center gap-1.5">
                                        <Calendar className="h-3.5 w-3.5 text-muted-foreground" />
                                        Publish Date & Time
                                    </Label>
                                    <Input
                                        type="datetime-local"
                                        value={publishedAtLocal}
                                        onChange={(e) => setPublishedAtLocal(e.target.value)}
                                        className="h-9 text-xs"
                                    />
                                </div>

                                <div className="space-y-1.5">
                                    <Label className="text-xs font-bold flex items-center gap-1.5">
                                        <Clock className="h-3.5 w-3.5 text-muted-foreground" />
                                        Estimated Read Time
                                    </Label>
                                    <Input
                                        value={readTime}
                                        onChange={(e) => setReadTime(e.target.value)}
                                        placeholder={`Auto (${estimateReadTime(content)})`}
                                        className="h-9 text-xs"
                                    />
                                </div>
                            </CardContent>
                        </Card>

                        {/* Cover Image Card */}
                        <Card className="border-border shadow-sm">
                            <CardHeader className="pb-3 flex flex-row items-center justify-between">
                                <CardTitle className="text-base font-bold">Cover Image</CardTitle>
                                {coverImage && (
                                    <Button
                                        type="button"
                                        variant="ghost"
                                        size="sm"
                                        onClick={() => setCoverImage('')}
                                        className="h-7 text-xs text-red-500 hover:text-red-700"
                                    >
                                        Remove
                                    </Button>
                                )}
                            </CardHeader>
                            <CardContent className="space-y-3">
                                {coverImage ? (
                                    <div className="relative aspect-video rounded-lg overflow-hidden border border-border bg-muted">
                                        <img
                                            src={resolveAdminAssetUrl(coverImage)}
                                            alt="Cover preview"
                                            className="w-full h-full object-cover"
                                        />
                                    </div>
                                ) : (
                                    <div className="aspect-video rounded-lg border border-dashed border-border bg-muted/30 flex flex-col items-center justify-center text-muted-foreground p-4 text-center">
                                        <ImageIcon className="h-7 w-7 mb-1.5 opacity-60" />
                                        <p className="text-xs font-medium">No cover image selected</p>
                                    </div>
                                )}

                                <label className="block cursor-pointer">
                                    <input
                                        type="file"
                                        accept="image/*"
                                        className="hidden"
                                        onChange={handleUploadCover}
                                        disabled={uploadingCover}
                                    />
                                    <span className="w-full inline-flex items-center justify-center gap-2 h-9 px-3 rounded-md border border-input bg-background hover:bg-muted text-xs font-semibold">
                                        {uploadingCover ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Upload className="h-3.5 w-3.5" />}
                                        {uploadingCover ? 'Uploading...' : 'Upload Cover Image'}
                                    </span>
                                </label>

                                <Input
                                    value={coverImage}
                                    onChange={(e) => setCoverImage(e.target.value)}
                                    placeholder="Or paste cover image URL..."
                                    className="h-8 text-xs"
                                />
                            </CardContent>
                        </Card>

                        {/* Taxonomy & Author Card */}
                        <Card className="border-border shadow-sm">
                            <CardHeader className="pb-3">
                                <CardTitle className="text-base font-bold">Category, Tags & Author</CardTitle>
                            </CardHeader>
                            <CardContent className="space-y-4">
                                <div className="space-y-1.5">
                                    <Label className="text-xs font-bold">Category</Label>
                                    <select
                                        value={category}
                                        onChange={(e) => setCategory(e.target.value)}
                                        className="w-full h-9 px-3 rounded-md border border-input bg-background text-xs font-medium"
                                    >
                                        {PRESET_CATEGORIES.map((cat) => (
                                            <option key={cat} value={cat}>
                                                {cat}
                                            </option>
                                        ))}
                                        <option value="__custom__">+ Custom Category</option>
                                    </select>
                                    {category === '__custom__' && (
                                        <Input
                                            value={customCategory}
                                            onChange={(e) => setCustomCategory(e.target.value)}
                                            placeholder="Enter custom category..."
                                            className="h-8 text-xs mt-1.5"
                                        />
                                    )}
                                </div>

                                <div className="space-y-1.5">
                                    <Label className="text-xs font-bold flex items-center gap-1.5">
                                        <Tag className="h-3.5 w-3.5 text-muted-foreground" />
                                        Tags (comma separated)
                                    </Label>
                                    <Input
                                        value={tagsInput}
                                        onChange={(e) => setTagsInput(e.target.value)}
                                        placeholder="e.g. DPDP Act, Contracts, Compliance"
                                        className="h-9 text-xs"
                                    />
                                </div>

                                <div className="space-y-1.5">
                                    <Label className="text-xs font-bold flex items-center gap-1.5">
                                        <User className="h-3.5 w-3.5 text-muted-foreground" />
                                        Author Name
                                    </Label>
                                    <Input
                                        value={authorName}
                                        onChange={(e) => setAuthorName(e.target.value)}
                                        placeholder="e.g. Vidhik AI Editorial Team"
                                        className="h-9 text-xs"
                                    />
                                </div>

                                <div className="space-y-1.5">
                                    <Label className="text-xs font-bold">Author Role / Title</Label>
                                    <Input
                                        value={authorRole}
                                        onChange={(e) => setAuthorRole(e.target.value)}
                                        placeholder="e.g. Senior Legal Counsel"
                                        className="h-9 text-xs"
                                    />
                                </div>
                            </CardContent>
                        </Card>
                    </div>
                </div>

                {/* Live Article Preview Modal */}
                <Dialog open={previewOpen} onOpenChange={setPreviewOpen}>
                    <DialogContent className="max-w-3xl max-h-[88vh] overflow-y-auto">
                        <DialogHeader>
                            <DialogTitle className="text-xl font-bold">{title || 'Untitled Blog Article'}</DialogTitle>
                            <DialogDescription className="text-xs flex flex-wrap items-center gap-3 pt-1">
                                <Badge variant="secondary">{activeCategoryLabel}</Badge>
                                <span>By {authorName}</span>
                                <span>·</span>
                                <span>{formatExactDateTime(publishedAtLocal ? new Date(publishedAtLocal).toISOString() : new Date().toISOString())}</span>
                                <span>·</span>
                                <span>{readTime || estimateReadTime(content)}</span>
                            </DialogDescription>
                        </DialogHeader>

                        <div className="space-y-5 pt-2">
                            {coverImage && (
                                <img
                                    src={resolveAdminAssetUrl(coverImage)}
                                    alt={title}
                                    className="w-full max-h-[320px] object-cover rounded-xl border border-border"
                                />
                            )}
                            {excerpt && (
                                <p className="text-sm text-muted-foreground italic border-l-2 border-violet-500 pl-3">
                                    {excerpt}
                                </p>
                            )}
                            <div
                                className="prose prose-sm sm:prose max-w-none dark:prose-invert break-words [overflow-wrap:anywhere]"
                                dangerouslySetInnerHTML={{ __html: normalizeHtmlForAdminEditor(content) || '<p>No content written yet.</p>' }}
                            />
                            {articleLinks.length > 0 && (
                                <div className="p-4 rounded-xl border border-border bg-muted/30 space-y-2">
                                    <p className="text-xs font-bold uppercase tracking-wider text-muted-foreground">Referenced Article Links</p>
                                    {articleLinks.map((l, i) => (
                                        <div key={i} className="text-xs">
                                            <span className="font-semibold text-blue-600">{l.title}</span> — <span className="text-muted-foreground">{l.url}</span>
                                        </div>
                                    ))}
                                </div>
                            )}
                            {attachments.length > 0 && (
                                <div className="p-4 rounded-xl border border-border bg-muted/30 space-y-2">
                                    <p className="text-xs font-bold uppercase tracking-wider text-muted-foreground">Attachments ({attachments.length})</p>
                                    {attachments.map((a, i) => (
                                        <div key={i} className="text-xs flex items-center gap-2">
                                            <FileText className="h-3.5 w-3.5 text-emerald-600" />
                                            <span className="font-medium">{a.name}</span>
                                            {a.size ? <span className="text-muted-foreground">({formatFileSize(a.size)})</span> : null}
                                        </div>
                                    ))}
                                </div>
                            )}
                        </div>
                    </DialogContent>
                </Dialog>
            </div>
        );
    }

    // ─── RENDER: BLOG LIST DASHBOARD ────────────────────────────────────────────
    return (
        <div className="space-y-6 pb-10">
            {/* Header */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                    <h1 className="text-2xl font-bold tracking-tight flex items-center gap-2.5">
                        <BookOpen className="h-6 w-6 text-violet-600" />
                        Blog & Editorial Management
                    </h1>
                    <p className="text-sm text-muted-foreground mt-1">
                        Publish legal articles, images, reference links, and downloadable attachments directly to the Vidhik AI Blog page.
                    </p>
                </div>

                <div className="flex items-center gap-2.5 shrink-0">
                    <Button variant="outline" size="sm" onClick={fetchBlogs} className="gap-1.5">
                        <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
                        Refresh
                    </Button>
                    <a
                        href={LANDING_BLOG_BASE}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 h-9 px-3 rounded-md border border-border bg-card text-xs font-semibold hover:bg-muted transition-colors"
                    >
                        <ExternalLink className="h-3.5 w-3.5" />
                        View Live Blog
                    </a>
                    <Button onClick={openCreateNew} className="bg-violet-600 hover:bg-violet-700 text-white gap-1.5">
                        <Plus className="h-4 w-4" />
                        Create New Blog
                    </Button>
                </div>
            </div>

            {/* KPI Summary Cards */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                <Card className="border-border shadow-xs">
                    <CardContent className="p-4 flex items-center justify-between">
                        <div>
                            <p className="text-xs text-muted-foreground font-medium">Total Articles</p>
                            <p className="text-2xl font-bold mt-1">{stats.total}</p>
                        </div>
                        <BookOpen className="h-8 w-8 text-violet-500/70" />
                    </CardContent>
                </Card>
                <Card className="border-border shadow-xs">
                    <CardContent className="p-4 flex items-center justify-between">
                        <div>
                            <p className="text-xs text-muted-foreground font-medium">Published Live</p>
                            <p className="text-2xl font-bold text-emerald-600 mt-1">{stats.published}</p>
                        </div>
                        <CheckCircle2 className="h-8 w-8 text-emerald-500/70" />
                    </CardContent>
                </Card>
                <Card className="border-border shadow-xs">
                    <CardContent className="p-4 flex items-center justify-between">
                        <div>
                            <p className="text-xs text-muted-foreground font-medium">Drafts</p>
                            <p className="text-2xl font-bold text-amber-600 mt-1">{stats.drafts}</p>
                        </div>
                        <Edit3 className="h-8 w-8 text-amber-500/70" />
                    </CardContent>
                </Card>
                <Card className="border-border shadow-xs">
                    <CardContent className="p-4 flex items-center justify-between">
                        <div>
                            <p className="text-xs text-muted-foreground font-medium">Total Reader Views</p>
                            <p className="text-2xl font-bold mt-1">{stats.totalViews}</p>
                        </div>
                        <Eye className="h-8 w-8 text-blue-500/70" />
                    </CardContent>
                </Card>
            </div>

            {/* Filter Toolbar */}
            <Card className="border-border shadow-xs">
                <CardContent className="p-4 flex flex-col md:flex-row gap-3 items-stretch md:items-center justify-between">
                    <div className="relative flex-1 max-w-md">
                        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                        <Input
                            value={searchQuery}
                            onChange={(e) => setSearchQuery(e.target.value)}
                            placeholder="Search blogs by heading, category, tags, author..."
                            className="pl-9 h-9 text-xs"
                        />
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                        {(['all', 'published', 'draft'] as const).map((st) => (
                            <Button
                                key={st}
                                size="sm"
                                variant={statusFilter === st ? 'default' : 'outline'}
                                onClick={() => setStatusFilter(st)}
                                className="h-8 text-xs capitalize"
                            >
                                {st}
                            </Button>
                        ))}
                        <select
                            value={categoryFilter}
                            onChange={(e) => setCategoryFilter(e.target.value)}
                            className="h-8 px-2.5 rounded-md border border-input bg-background text-xs font-medium"
                        >
                            {categoriesInUse.map((c) => (
                                <option key={c} value={c}>
                                    {c === 'All' ? 'All Categories' : c}
                                </option>
                            ))}
                        </select>
                    </div>
                </CardContent>
            </Card>

            {/* Blogs List */}
            {loading ? (
                <div className="flex items-center justify-center py-20">
                    <Loader2 className="h-8 w-8 animate-spin text-violet-600" />
                </div>
            ) : filteredBlogs.length === 0 ? (
                <Card className="border-dashed border-border">
                    <CardContent className="py-16 text-center space-y-3">
                        <BookOpen className="h-10 w-10 text-muted-foreground/50 mx-auto" />
                        <div>
                            <h3 className="text-base font-bold">
                                {blogs.length === 0 ? 'No blog posts published yet' : 'No matching blog posts'}
                            </h3>
                            <p className="text-xs text-muted-foreground mt-1 max-w-md mx-auto">
                                {blogs.length === 0
                                    ? 'Create your first legal article with rich text formatting, cover imagery, reference links, and downloadable resources.'
                                    : 'Try clearing your filters or search query.'}
                            </p>
                        </div>
                        {blogs.length === 0 && (
                            <Button onClick={openCreateNew} className="bg-violet-600 hover:bg-violet-700 text-white gap-1.5 mt-2">
                                <Plus className="h-4 w-4" />
                                Write First Blog
                            </Button>
                        )}
                    </CardContent>
                </Card>
            ) : (
                <div className="space-y-3">
                    {filteredBlogs.map((blog) => (
                        <Card key={blog._id} className="border-border hover:border-violet-300 transition-colors shadow-xs">
                            <CardContent className="p-4 flex flex-col md:flex-row gap-4 items-start md:items-center">
                                {/* Thumbnail */}
                                <div className="w-full md:w-40 h-24 rounded-lg overflow-hidden bg-gradient-to-br from-violet-100 to-indigo-100 border border-border shrink-0 flex items-center justify-center">
                                    {blog.coverImage ? (
                                        <img
                                            src={resolveAdminAssetUrl(blog.coverImage)}
                                            alt={blog.title}
                                            className="w-full h-full object-cover"
                                        />
                                    ) : (
                                        <BookOpen className="h-7 w-7 text-violet-500/60" />
                                    )}
                                </div>

                                {/* Details */}
                                <div className="flex-1 min-w-0 space-y-1.5">
                                    <div className="flex flex-wrap items-center gap-2">
                                        <Badge
                                            variant={blog.status === 'published' ? 'default' : 'secondary'}
                                            className={
                                                blog.status === 'published'
                                                    ? 'bg-emerald-600 hover:bg-emerald-700 text-[10px]'
                                                    : 'bg-amber-100 text-amber-800 text-[10px]'
                                            }
                                        >
                                            {blog.status === 'published' ? 'Published Live' : 'Draft'}
                                        </Badge>
                                        <Badge variant="outline" className="text-[10px]">
                                            {blog.category || 'Legal Insights'}
                                        </Badge>
                                        {blog.isFeatured && (
                                            <Badge className="bg-amber-500/15 text-amber-700 border border-amber-300 text-[10px] gap-1">
                                                <Star className="h-2.5 w-2.5 fill-amber-500" />
                                                Featured
                                            </Badge>
                                        )}
                                        <span className="text-[11px] text-muted-foreground flex items-center gap-1 ml-auto">
                                            <Clock className="h-3 w-3" />
                                            {formatExactDateTime(blog.publishedAt || blog.createdAt)}
                                        </span>
                                    </div>

                                    <h3 className="text-base font-bold text-foreground line-clamp-1">{blog.title}</h3>
                                    {blog.excerpt && (
                                        <p className="text-xs text-muted-foreground line-clamp-2">{blog.excerpt}</p>
                                    )}

                                    <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] text-muted-foreground pt-0.5">
                                        <span>By <strong className="text-foreground">{blog.authorName}</strong></span>
                                        <span>· {blog.readTime || '3 min read'}</span>
                                        <span>· {blog.views || 0} views</span>
                                        {blog.articleLinks?.length > 0 && (
                                            <span className="text-blue-600 font-medium">
                                                {blog.articleLinks.length} Link{blog.articleLinks.length > 1 ? 's' : ''}
                                            </span>
                                        )}
                                        {blog.attachments?.length > 0 && (
                                            <span className="text-emerald-600 font-medium">
                                                {blog.attachments.length} Attachment{blog.attachments.length > 1 ? 's' : ''}
                                            </span>
                                        )}
                                        {blog.updatedAt && blog.createdAt && new Date(blog.updatedAt).getTime() - new Date(blog.createdAt).getTime() > 60000 && (
                                            <span>· Edited: {formatExactDateTime(blog.updatedAt)}</span>
                                        )}
                                    </div>
                                </div>

                                {/* Actions */}
                                <div className="flex flex-wrap md:flex-col gap-2 shrink-0 w-full md:w-auto pt-2 md:pt-0 border-t md:border-t-0 border-border">
                                    <div className="flex items-center gap-1.5">
                                        <Button
                                            size="sm"
                                            variant="outline"
                                            onClick={() => openEditBlog(blog)}
                                            className="h-8 text-xs gap-1"
                                        >
                                            <Edit3 className="h-3.5 w-3.5" />
                                            Edit
                                        </Button>
                                        <Button
                                            size="sm"
                                            variant="outline"
                                            onClick={() => handleQuickToggleFeatured(blog)}
                                            className={`h-8 w-8 p-0 ${blog.isFeatured ? 'text-amber-500 border-amber-300 bg-amber-50' : ''}`}
                                            title={blog.isFeatured ? 'Unfeature' : 'Pin as Featured'}
                                        >
                                            <Star className={`h-3.5 w-3.5 ${blog.isFeatured ? 'fill-amber-500' : ''}`} />
                                        </Button>
                                        <Button
                                            size="sm"
                                            variant="outline"
                                            onClick={() => handleDeleteBlog(blog)}
                                            className="h-8 w-8 p-0 text-red-500 hover:text-red-700 hover:bg-red-50"
                                            title="Delete blog"
                                        >
                                            <Trash2 className="h-3.5 w-3.5" />
                                        </Button>
                                    </div>
                                    <Button
                                        size="sm"
                                        variant={blog.status === 'published' ? 'secondary' : 'default'}
                                        onClick={() => handleQuickToggleStatus(blog)}
                                        className="h-7 text-[11px]"
                                    >
                                        {blog.status === 'published' ? 'Move to Draft' : 'Publish Now'}
                                    </Button>
                                </div>
                            </CardContent>
                        </Card>
                    ))}
                </div>
            )}
        </div>
    );
}

export default AdminBlogs;
