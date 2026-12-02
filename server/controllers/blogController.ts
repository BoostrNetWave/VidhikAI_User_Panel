import { Request, Response } from 'express';
import BlogPost from '../models/BlogPost';
import { saveFileToGridFS } from '../utils/gridfsStorage';

function toSlug(input: string): string {
    return input
        .toLowerCase()
        .trim()
        .replace(/[^\w\s-]/g, '')
        .replace(/[\s_-]+/g, '-')
        .replace(/^-+|-+$/g, '') || `blog-${Date.now()}`;
}

async function ensureUniqueSlug(baseTitleOrSlug: string, excludeId?: string): Promise<string> {
    const base = toSlug(baseTitleOrSlug);
    let candidate = base;
    let counter = 2;

    while (true) {
        const query: any = { slug: candidate };
        if (excludeId) {
            query._id = { $ne: excludeId };
        }
        const existing = await BlogPost.findOne(query).select('_id').lean();
        if (!existing) return candidate;
        candidate = `${base}-${counter}`;
        counter += 1;
    }
}

function computeReadTime(htmlOrText: string): string {
    const plain = (htmlOrText || '').replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim();
    if (!plain) return '1 min read';
    const wordCount = plain.split(' ').filter(Boolean).length;
    const mins = Math.max(1, Math.ceil(wordCount / 200));
    return `${mins} min read`;
}

function buildExcerpt(excerpt: string | undefined, content: string): string {
    if (excerpt && excerpt.trim()) return excerpt.trim();
    const plain = (content || '').replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim();
    if (plain.length <= 180) return plain;
    return `${plain.slice(0, 177).trim()}...`;
}

function normalizeTags(tags: unknown): string[] {
    if (Array.isArray(tags)) {
        return tags.map(t => String(t).trim()).filter(Boolean);
    }
    if (typeof tags === 'string') {
        return tags.split(',').map(t => t.trim()).filter(Boolean);
    }
    return [];
}

/**
 * Normalize upload URLs so they always route through /api/uploads/<filename>,
 * which Nginx proxies cleanly to Express/GridFS in production.
 */
export function normalizeUploadUrl(url?: string): string {
    if (!url) return '';
    const trimmed = String(url).trim();
    if (!trimmed) return '';

    // Rewrite relative /uploads/foo or /user/uploads/foo or /user/api/uploads/foo -> /api/uploads/foo
    const relMatch = trimmed.match(/^\/(?:user\/)?(?:api\/)?uploads\/(.+)$/i);
    if (relMatch) {
        return `/api/uploads/${relMatch[1]}`;
    }

    // Rewrite absolute URLs pointing to user.vidhikai.com/uploads/... -> https://user.vidhikai.com/api/uploads/...
    const absMatch = trimmed.match(/^(https?:\/\/[^/]+)\/(?:user\/)?uploads\/(.+)$/i);
    if (absMatch && !absMatch[1].includes('/api')) {
        return `${absMatch[1]}/api/uploads/${absMatch[2]}`;
    }

    return trimmed;
}

export function normalizeHtmlUploadUrls(html?: string): string {
    if (!html) return '';
    return String(html).replace(
        /(src|href)=["']((?:https?:\/\/[^/"']+)?\/(?:user\/)?uploads\/[^"']+)["']/gi,
        (_match, attr, rawUrl) => `${attr}="${normalizeUploadUrl(rawUrl)}"`
    );
}

function normalizeBlogForResponse(blog: any) {
    if (!blog) return blog;
    return {
        ...blog,
        coverImage: normalizeUploadUrl(blog.coverImage),
        content: normalizeHtmlUploadUrls(blog.content),
        images: Array.isArray(blog.images)
            ? blog.images.map((img: any) => ({ ...img, url: normalizeUploadUrl(img?.url) }))
            : [],
        attachments: Array.isArray(blog.attachments)
            ? blog.attachments.map((att: any) => ({ ...att, url: normalizeUploadUrl(att?.url) }))
            : []
    };
}

function setNoCacheHeaders(res: Response) {
    res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, proxy-revalidate');
    res.setHeader('Pragma', 'no-cache');
    res.setHeader('Expires', '0');
}

// @desc    Get all published blog posts (Public)
// @route   GET /api/blogs/public
export const getPublicBlogs = async (req: Request, res: Response) => {
    try {
        setNoCacheHeaders(res);
        const { category, search, tag } = req.query;

        const filter: any = { status: 'published' };
        if (category && category !== 'All') {
            filter.category = String(category);
        }
        if (tag) {
            filter.tags = String(tag);
        }
        if (search && String(search).trim()) {
            const q = String(search).trim();
            filter.$or = [
                { title: { $regex: q, $options: 'i' } },
                { excerpt: { $regex: q, $options: 'i' } },
                { category: { $regex: q, $options: 'i' } },
                { tags: { $regex: q, $options: 'i' } }
            ];
        }

        const blogs = await BlogPost.find(filter)
            .sort({ isFeatured: -1, publishedAt: -1, createdAt: -1 })
            .lean();

        const categories = await BlogPost.distinct('category', { status: 'published' });

        res.json({
            blogs: blogs.map(normalizeBlogForResponse),
            categories: categories.filter(Boolean).sort()
        });
    } catch (error) {
        console.error('[Blog] Error fetching public blogs:', error);
        res.status(500).json({ message: 'Failed to load blog articles' });
    }
};

// @desc    Get a single published blog post by slug or ID (Public)
// @route   GET /api/blogs/public/:slugOrId
export const getPublicBlogBySlugOrId = async (req: Request, res: Response) => {
    try {
        setNoCacheHeaders(res);
        const { slugOrId } = req.params;

        // timestamps: false so incrementing view count does NOT overwrite updatedAt
        let blog = await BlogPost.findOneAndUpdate(
            { slug: slugOrId, status: 'published' },
            { $inc: { views: 1 } },
            { new: true, timestamps: false }
        ).lean();

        if (!blog && /^[0-9a-fA-F]{24}$/.test(slugOrId)) {
            blog = await BlogPost.findOneAndUpdate(
                { _id: slugOrId, status: 'published' },
                { $inc: { views: 1 } },
                { new: true, timestamps: false }
            ).lean();
        }

        if (!blog) {
            return res.status(404).json({ message: 'Blog article not found' });
        }

        const related = await BlogPost.find({
            status: 'published',
            _id: { $ne: blog._id }
        })
            .sort({ publishedAt: -1 })
            .limit(3)
            .select('title slug excerpt category coverImage publishedAt readTime authorName')
            .lean();

        res.json({
            blog: normalizeBlogForResponse(blog),
            related: related.map(normalizeBlogForResponse)
        });
    } catch (error) {
        console.error('[Blog] Error fetching single blog:', error);
        res.status(500).json({ message: 'Failed to load blog article' });
    }
};

// @desc    Get all blogs including drafts (Admin)
// @route   GET /api/blogs/admin/all
export const getAllBlogsAdmin = async (_req: Request, res: Response) => {
    try {
        setNoCacheHeaders(res);
        const blogs = await BlogPost.find({})
            .sort({ publishedAt: -1, updatedAt: -1, createdAt: -1 })
            .lean();
        res.json(blogs.map(normalizeBlogForResponse));
    } catch (error) {
        console.error('[Blog] Error fetching admin blogs:', error);
        res.status(500).json({ message: 'Failed to load blogs for admin' });
    }
};

// @desc    Create a new blog post (Admin)
// @route   POST /api/blogs/admin
export const createBlogAdmin = async (req: any, res: Response) => {
    try {
        const {
            title,
            slug,
            excerpt,
            content,
            category,
            tags,
            coverImage,
            images,
            articleLinks,
            attachments,
            authorName,
            authorRole,
            authorAvatar,
            readTime,
            status,
            isFeatured,
            publishedAt
        } = req.body;

        if (!title || !String(title).trim()) {
            return res.status(400).json({ message: 'Blog heading/title is required' });
        }
        if (!content || !String(content).trim()) {
            return res.status(400).json({ message: 'Blog content is required' });
        }

        const uniqueSlug = await ensureUniqueSlug(slug && String(slug).trim() ? slug : title);
        const cleanStatus = status === 'draft' ? 'draft' : 'published';
        const parsedPublishedAt = publishedAt ? new Date(publishedAt) : new Date();
        const normalizedContent = normalizeHtmlUploadUrls(String(content));

        const created = await BlogPost.create({
            title: String(title).trim(),
            slug: uniqueSlug,
            excerpt: buildExcerpt(excerpt, normalizedContent),
            content: normalizedContent,
            category: (category && String(category).trim()) || 'Legal Insights',
            tags: normalizeTags(tags),
            coverImage: normalizeUploadUrl(coverImage),
            images: Array.isArray(images)
                ? images.filter((img: any) => img?.url).map((img: any) => ({ ...img, url: normalizeUploadUrl(img.url) }))
                : [],
            articleLinks: Array.isArray(articleLinks)
                ? articleLinks.filter((lnk: any) => lnk?.title && lnk?.url)
                : [],
            attachments: Array.isArray(attachments)
                ? attachments.filter((att: any) => att?.name && att?.url).map((att: any) => ({ ...att, url: normalizeUploadUrl(att.url) }))
                : [],
            authorName: (authorName && String(authorName).trim()) || req.user?.fullName || 'Vidhik AI Editorial Team',
            authorRole: (authorRole && String(authorRole).trim()) || 'Legal Research Desk',
            authorAvatar: normalizeUploadUrl(authorAvatar),
            readTime: (readTime && String(readTime).trim()) || computeReadTime(normalizedContent),
            status: cleanStatus,
            isFeatured: Boolean(isFeatured),
            publishedAt: isNaN(parsedPublishedAt.getTime()) ? new Date() : parsedPublishedAt,
            createdBy: req.user?._id
        });

        res.status(201).json(normalizeBlogForResponse(created.toObject()));
    } catch (error: any) {
        console.error('[Blog] Error creating blog:', error);
        res.status(500).json({ message: error?.message || 'Failed to create blog post' });
    }
};

// @desc    Update an existing blog post (Admin)
// @route   PUT /api/blogs/admin/:id
export const updateBlogAdmin = async (req: Request, res: Response) => {
    try {
        const { id } = req.params;
        const existing = await BlogPost.findById(id);
        if (!existing) {
            return res.status(404).json({ message: 'Blog post not found' });
        }

        const {
            title,
            slug,
            excerpt,
            content,
            category,
            tags,
            coverImage,
            images,
            articleLinks,
            attachments,
            authorName,
            authorRole,
            authorAvatar,
            readTime,
            status,
            isFeatured,
            publishedAt
        } = req.body;

        if (title !== undefined) {
            if (!String(title).trim()) {
                return res.status(400).json({ message: 'Blog heading/title cannot be empty' });
            }
            existing.title = String(title).trim();
        }

        if (slug !== undefined && String(slug).trim() && String(slug).trim() !== existing.slug) {
            existing.slug = await ensureUniqueSlug(String(slug), id);
        } else if (!existing.slug && existing.title) {
            existing.slug = await ensureUniqueSlug(existing.title, id);
        }

        if (content !== undefined) {
            if (!String(content).trim()) {
                return res.status(400).json({ message: 'Blog content cannot be empty' });
            }
            existing.content = normalizeHtmlUploadUrls(String(content));
            if (readTime === undefined || !String(readTime).trim()) {
                existing.readTime = computeReadTime(existing.content);
            }
        }

        if (excerpt !== undefined) {
            existing.excerpt = buildExcerpt(String(excerpt), existing.content);
        }
        if (category !== undefined) {
            existing.category = String(category).trim() || 'Legal Insights';
        }
        if (tags !== undefined) {
            existing.tags = normalizeTags(tags);
        }
        if (coverImage !== undefined) {
            existing.coverImage = normalizeUploadUrl(String(coverImage));
        }
        if (images !== undefined && Array.isArray(images)) {
            existing.images = images
                .filter((img: any) => img?.url)
                .map((img: any) => ({ ...img, url: normalizeUploadUrl(img.url) }));
        }
        if (articleLinks !== undefined && Array.isArray(articleLinks)) {
            existing.articleLinks = articleLinks.filter((lnk: any) => lnk?.title && lnk?.url);
        }
        if (attachments !== undefined && Array.isArray(attachments)) {
            existing.attachments = attachments
                .filter((att: any) => att?.name && att?.url)
                .map((att: any) => ({ ...att, url: normalizeUploadUrl(att.url) }));
        }
        if (authorName !== undefined) {
            existing.authorName = String(authorName).trim() || 'Vidhik AI Editorial Team';
        }
        if (authorRole !== undefined) {
            existing.authorRole = String(authorRole).trim() || 'Legal Research Desk';
        }
        if (authorAvatar !== undefined) {
            existing.authorAvatar = normalizeUploadUrl(String(authorAvatar));
        }
        if (readTime !== undefined && String(readTime).trim()) {
            existing.readTime = String(readTime).trim();
        }
        if (status !== undefined) {
            const prevStatus = existing.status;
            existing.status = status === 'draft' ? 'draft' : 'published';
            if (prevStatus === 'draft' && existing.status === 'published' && !publishedAt) {
                existing.publishedAt = new Date();
            }
        }
        if (isFeatured !== undefined) {
            existing.isFeatured = Boolean(isFeatured);
        }
        if (publishedAt !== undefined && publishedAt) {
            const d = new Date(publishedAt);
            if (!isNaN(d.getTime())) {
                existing.publishedAt = d;
            }
        }

        await existing.save();
        res.json(normalizeBlogForResponse(existing.toObject()));
    } catch (error: any) {
        console.error('[Blog] Error updating blog:', error);
        res.status(500).json({ message: error?.message || 'Failed to update blog post' });
    }
};

// @desc    Delete a blog post (Admin)
// @route   DELETE /api/blogs/admin/:id
export const deleteBlogAdmin = async (req: Request, res: Response) => {
    try {
        const { id } = req.params;
        const deleted = await BlogPost.findByIdAndDelete(id);
        if (!deleted) {
            return res.status(404).json({ message: 'Blog post not found' });
        }
        res.json({ message: 'Blog post deleted', id });
    } catch (error) {
        console.error('[Blog] Error deleting blog:', error);
        res.status(500).json({ message: 'Failed to delete blog post' });
    }
};

// @desc    Upload blog image or attachment (Admin)
// @route   POST /api/blogs/admin/upload
export const uploadBlogAssetAdmin = async (req: any, res: Response) => {
    try {
        if (!req.file) {
            return res.status(400).json({ message: 'No file uploaded' });
        }

        await saveFileToGridFS(req.file.filename, req.file.path, req.file.mimetype).catch(() => {});

        res.status(201).json({
            url: `/api/uploads/${req.file.filename}`,
            filename: req.file.filename,
            originalName: req.file.originalname,
            size: req.file.size,
            mimeType: req.file.mimetype
        });
    } catch (error: any) {
        console.error('[Blog] Asset upload error:', error);
        res.status(500).json({ message: error?.message || 'Failed to upload blog asset' });
    }
};
