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
    if (url.startsWith('http://') || url.startsWith('https://') || url.startsWith('blob:') || url.startsWith('data:')) {
        return url;
    }
    if (url.startsWith('/uploads/')) {
        const apiBase = (import.meta.env.VITE_API_URL || '').replace(/\/api\/?$/, '');
        return apiBase ? `${apiBase}${url}` : url;
    }
    return url;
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
