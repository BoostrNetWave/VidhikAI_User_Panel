import { Router, Request, Response, NextFunction } from 'express';
import multer from 'multer';
import path from 'path';
import fs from 'fs';
import { protect, adminOnly } from '../middleware/authMiddleware';
import {
    getPublicBlogs,
    getPublicBlogBySlugOrId,
    getAllBlogsAdmin,
    createBlogAdmin,
    updateBlogAdmin,
    deleteBlogAdmin,
    uploadBlogAssetAdmin
} from '../controllers/blogController';

const router = Router();

const uploadDir = path.join(process.cwd(), 'uploads');
if (!fs.existsSync(uploadDir)) {
    try {
        fs.mkdirSync(uploadDir, { recursive: true });
    } catch {}
}

const storage = multer.diskStorage({
    destination: (_req, _file, cb) => {
        cb(null, uploadDir);
    },
    filename: (_req, file, cb) => {
        const uniqueSuffix = `${Date.now()}-${Math.round(Math.random() * 1e9)}`;
        const safeExt = path.extname(file.originalname || '').replace(/[^a-zA-Z0-9.]/g, '');
        cb(null, `blog-${uniqueSuffix}${safeExt}`);
    }
});

const upload = multer({
    storage,
    limits: { fileSize: 25 * 1024 * 1024 }
});

const handleSingleUpload = (req: Request, res: Response, next: NextFunction) => {
    upload.single('file')(req, res, (err: any) => {
        if (err) {
            if (err.code === 'LIMIT_FILE_SIZE') {
                return res.status(400).json({ message: 'File size exceeds 25 MB limit' });
            }
            return res.status(400).json({ message: err?.message || 'File upload failed' });
        }
        next();
    });
};

// Public landing page routes
router.get('/public', getPublicBlogs);
router.get('/public/:slugOrId', getPublicBlogBySlugOrId);

// Admin blog management routes
router.get('/admin/all', protect, adminOnly, getAllBlogsAdmin);
router.post('/admin', protect, adminOnly, createBlogAdmin);
router.put('/admin/:id', protect, adminOnly, updateBlogAdmin);
router.delete('/admin/:id', protect, adminOnly, deleteBlogAdmin);
router.post('/admin/upload', protect, adminOnly, handleSingleUpload, uploadBlogAssetAdmin);

export default router;
