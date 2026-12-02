import api from '../lib/api';

export interface IBlogImage {
    url: string;
    caption?: string;
}

export interface IBlogArticleLink {
    title: string;
    url: string;
    description?: string;
}

export interface IBlogAttachment {
    name: string;
    url: string;
    size?: number;
    mimeType?: string;
}

export interface IBlogPost {
    _id: string;
    title: string;
    slug: string;
    excerpt: string;
    content: string;
    category: string;
    tags: string[];
    coverImage: string;
    images: IBlogImage[];
    articleLinks: IBlogArticleLink[];
    attachments: IBlogAttachment[];
    authorName: string;
    authorRole: string;
    authorAvatar?: string;
    readTime: string;
    status: 'published' | 'draft';
    isFeatured: boolean;
    publishedAt: string;
    views: number;
    createdAt: string;
    updatedAt: string;
}

export type BlogPayload = Omit<IBlogPost, '_id' | 'views' | 'createdAt' | 'updatedAt' | 'slug'> & {
    slug?: string;
};

export function resolveAdminAssetUrl(url?: string): string {
    if (!url) return '';
    const trimmed = url.trim();
    if (!trimmed) return '';

    const apiEnv = import.meta.env.VITE_API_URL || '/api';
    const apiOrigin = /^https?:\/\//i.test(apiEnv) ? apiEnv.replace(/\/(user\/)?api\/?$/, '') : '';

    // Rewrite legacy /uploads/<file>, /user/uploads/<file>, /user/api/uploads/<file>, or /api/uploads/<file>
    const relMatch = trimmed.match(/^\/(?:user\/)?(?:api\/)?uploads\/(.+)$/i);
    if (relMatch) {
        return `${apiOrigin}/api/uploads/${relMatch[1]}`;
    }

    // Rewrite full URL pointing to /uploads/... without /api/ prefix
    const absMatch = trimmed.match(/^(https?:\/\/[^/]+)\/(?:user\/)?uploads\/(.+)$/i);
    if (absMatch && !absMatch[1].includes('/api')) {
        return `${absMatch[1]}/api/uploads/${absMatch[2]}`;
    }

    return trimmed;
}

export function normalizeHtmlForAdminEditor(html?: string): string {
    if (!html) return '';
    return html.replace(
        /(src|href)=["']((?:https?:\/\/[^/"']+)?\/(?:user\/)?uploads\/[^"']+)["']/gi,
        (_match, attr, rawUrl) => `${attr}="${resolveAdminAssetUrl(rawUrl)}"`
    );
}

export const blogService = {
    async getAllAdmin(): Promise<IBlogPost[]> {
        const res = await api.get('/blogs/admin/all');
        return Array.isArray(res.data) ? res.data : [];
    },

    async createBlog(payload: Partial<BlogPayload>): Promise<IBlogPost> {
        const res = await api.post('/blogs/admin', payload);
        return res.data;
    },

    async updateBlog(id: string, payload: Partial<BlogPayload>): Promise<IBlogPost> {
        const res = await api.put(`/blogs/admin/${id}`, payload);
        return res.data;
    },

    async deleteBlog(id: string): Promise<void> {
        await api.delete(`/blogs/admin/${id}`);
    },

    async uploadAsset(file: File): Promise<{
        url: string;
        filename: string;
        originalName: string;
        size: number;
        mimeType: string;
    }> {
        const formData = new FormData();
        formData.append('file', file);
        const res = await api.post('/blogs/admin/upload', formData);
        return res.data;
    }
};
