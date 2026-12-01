import mongoose, { Schema, Document } from 'mongoose';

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

export interface IBlogPost extends Document {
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
    authorAvatar: string;
    readTime: string;
    status: 'published' | 'draft';
    isFeatured: boolean;
    publishedAt: Date;
    views: number;
    createdBy?: mongoose.Types.ObjectId;
    createdAt: Date;
    updatedAt: Date;
}

const BlogImageSchema = new Schema<IBlogImage>(
    {
        url: { type: String, required: true, trim: true },
        caption: { type: String, default: '', trim: true }
    },
    { _id: false }
);

const BlogArticleLinkSchema = new Schema<IBlogArticleLink>(
    {
        title: { type: String, required: true, trim: true },
        url: { type: String, required: true, trim: true },
        description: { type: String, default: '', trim: true }
    },
    { _id: false }
);

const BlogAttachmentSchema = new Schema<IBlogAttachment>(
    {
        name: { type: String, required: true, trim: true },
        url: { type: String, required: true, trim: true },
        size: { type: Number, default: 0 },
        mimeType: { type: String, default: '', trim: true }
    },
    { _id: false }
);

const BlogPostSchema = new Schema<IBlogPost>(
    {
        title: { type: String, required: true, trim: true },
        slug: { type: String, required: true, unique: true, index: true, trim: true },
        excerpt: { type: String, default: '', trim: true },
        content: { type: String, required: true },
        category: { type: String, default: 'Legal Insights', trim: true, index: true },
        tags: { type: [String], default: [] },
        coverImage: { type: String, default: '', trim: true },
        images: { type: [BlogImageSchema], default: [] },
        articleLinks: { type: [BlogArticleLinkSchema], default: [] },
        attachments: { type: [BlogAttachmentSchema], default: [] },
        authorName: { type: String, default: 'Vidhik AI Editorial Team', trim: true },
        authorRole: { type: String, default: 'Legal Research Desk', trim: true },
        authorAvatar: { type: String, default: '', trim: true },
        readTime: { type: String, default: '3 min read', trim: true },
        status: { type: String, enum: ['published', 'draft'], default: 'published', index: true },
        isFeatured: { type: Boolean, default: false },
        publishedAt: { type: Date, default: Date.now, index: true },
        views: { type: Number, default: 0 },
        createdBy: { type: Schema.Types.ObjectId, ref: 'User' }
    },
    { timestamps: true }
);

BlogPostSchema.index({ title: 'text', excerpt: 'text', content: 'text', tags: 'text', category: 'text' });

const BlogPost = mongoose.model<IBlogPost>('BlogPost', BlogPostSchema);

export default BlogPost;
