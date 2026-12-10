import { Router } from 'express';
import { protect } from '../middleware/authMiddleware';
import {
    createOrUpdateSignatureRequest,
    getSignatureRequestByDocument,
    getPublicSigningSession,
    submitPublicSignature
} from '../controllers/signatureController';

const router = Router();

// Protected endpoints for document owners
router.post('/requests', protect, createOrUpdateSignatureRequest);
router.get('/document/:documentId', protect, getSignatureRequestByDocument);

// Public endpoints for invited external signers (partners, clients, employees, etc.)
router.get('/public/:token', getPublicSigningSession);
router.post('/public/:token/sign', submitPublicSignature);

export default router;
