import React, { useState, useRef, useEffect, useCallback } from 'react';
import {
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import {
    PenTool,
    Users,
    Plus,
    Trash2,
    Check,
    Copy,
    Share2,
    Move,
    MousePointerClick,
    Mail,
    CheckCircle2,
    Clock,
    Loader2,
    Sparkles
} from "lucide-react";
import { toast } from "sonner";
import api from "@/lib/api";
import { formatToLegalHtml } from "@/components/documents/DocumentPreview";
import { DigitalSignatureModal, CapturedSignatureMeta } from "@/components/documents/DigitalSignatureModal";
import {
    PlacedSignatureField,
    extractSignatureOverlays,
    renderDocumentWithSignatureOverlays
} from "@/lib/signatureUtils";

interface ShareLinkInfo {
    fieldId: string;
    signerName: string;
    signerEmail?: string;
    role: string;
    label: string;
    status: string;
    signingUrl: string;
}

interface SignaturePlacementStudioProps {
    isOpen: boolean;
    onClose: () => void;
    documentId?: string;
    documentTitle: string;
    documentType?: string;
    documentContent: string;
    formData?: Record<string, any>;
    defaultOwnerName?: string;
    onApplyDocumentHtml: (updatedHtml: string, savedDocId?: string) => void;
}

const PARTY_ROLES = [
    { value: 'partner', label: 'Business Partner' },
    { value: 'client', label: 'Client' },
    { value: 'employee', label: 'Employee' },
    { value: 'authorized_member', label: 'Authorized Member' },
    { value: 'witness', label: 'Witness' },
    { value: 'party', label: 'Other Party' }
];

const PARTY_COLORS = [
    { border: 'border-emerald-500', bg: 'bg-emerald-50/95', badge: 'bg-emerald-600 text-white', text: 'text-emerald-900' },
    { border: 'border-amber-500', bg: 'bg-amber-50/95', badge: 'bg-amber-600 text-white', text: 'text-amber-900' },
    { border: 'border-purple-500', bg: 'bg-purple-50/95', badge: 'bg-purple-600 text-white', text: 'text-purple-900' },
    { border: 'border-rose-500', bg: 'bg-rose-50/95', badge: 'bg-rose-600 text-white', text: 'text-rose-900' },
];

const A4_PAGE_HEIGHT_PX = 1122;

export const SignaturePlacementStudio: React.FC<SignaturePlacementStudioProps> = ({
    isOpen,
    onClose,
    documentId,
    documentTitle,
    documentType = 'custom-document',
    documentContent,
    formData = {},
    defaultOwnerName = '',
    onApplyDocumentHtml
}) => {
    const [baseHtml, setBaseHtml] = useState('');
    const [fields, setFields] = useState<PlacedSignatureField[]>([]);
    const [ownerSigHtml, setOwnerSigHtml] = useState<string>('');
    const [ownerMeta, setOwnerMeta] = useState<CapturedSignatureMeta | null>(null);
    const [isCaptureOpen, setIsCaptureOpen] = useState(false);
    const [pendingApplyAfterCapture, setPendingApplyAfterCapture] = useState(false);

    // Click-to-place mode
    const [clickToPlaceFieldId, setClickToPlaceFieldId] = useState<string | null>(null);

    // New Party Form
    const [partyName, setPartyName] = useState('');
    const [partyRole, setPartyRole] = useState('partner');
    const [partyEmail, setPartyEmail] = useState('');
    const [sendEmails, setSendEmails] = useState(true);

    // Saving / Sharing
    const [isSaving, setIsSaving] = useState(false);
    const [shareLinks, setShareLinks] = useState<ShareLinkInfo[]>([]);
    const [copiedId, setCopiedId] = useState<string | null>(null);

    // Refs for dragging & page guide height
    const canvasRef = useRef<HTMLDivElement | null>(null);
    const scrollContainerRef = useRef<HTMLDivElement | null>(null);
    const [canvasHeight, setCanvasHeight] = useState(A4_PAGE_HEIGHT_PX);
    const [draggingFieldId, setDraggingFieldId] = useState<string | null>(null);
    const dragOffsetRef = useRef<{ offsetX: number; offsetY: number }>({ offsetX: 0, offsetY: 0 });

    // Initialize studio state when opened
    useEffect(() => {
        if (!isOpen) return;
        const formatted = formatToLegalHtml(documentContent || '');
        const { baseHtml: cleanBase, existingOverlays } = extractSignatureOverlays(formatted);
        setBaseHtml(cleanBase);
        setFields(existingOverlays);

        const existingOwnerSigned = existingOverlays.find(f => f.isOwner && f.status === 'signed' && f.signatureHtml);
        if (existingOwnerSigned?.signatureHtml) {
            setOwnerSigHtml(existingOwnerSigned.signatureHtml);
        }

        // Load existing signature request & share links if document is already saved
        if (documentId) {
            api.get(`/signatures/document/${documentId}`)
                .then((res) => {
                    const reqData = res.data?.data;
                    if (reqData?.fields?.length) {
                        const origin = `${window.location.origin}${window.location.pathname.startsWith('/user') ? '/user' : ''}`;
                        const links: ShareLinkInfo[] = reqData.fields
                            .filter((f: any) => !f.isOwner)
                            .map((f: any) => ({
                                fieldId: f.fieldId,
                                signerName: f.signerName,
                                signerEmail: f.signerEmail,
                                role: f.role,
                                label: f.label,
                                status: f.status,
                                signingUrl: `${origin}/sign/${f.signingToken}`
                            }));
                        setShareLinks(links);
                    } else {
                        setShareLinks([]);
                    }
                })
                .catch(() => setShareLinks([]));
        } else {
            setShareLinks([]);
        }
    }, [isOpen, documentContent, documentId]);

    // Measure canvas height for page break guides
    useEffect(() => {
        if (!isOpen) return;
        const el = canvasRef.current;
        if (!el) return;
        const updateHeight = () => {
            setCanvasHeight(Math.max(A4_PAGE_HEIGHT_PX, el.scrollHeight || A4_PAGE_HEIGHT_PX));
        };
        updateHeight();
        const observer = new ResizeObserver(updateHeight);
        observer.observe(el);
        return () => observer.disconnect();
    }, [isOpen, baseHtml, fields]);

    // Compute default Y% near current scroll viewport
    const getVisibleYPercentAndPage = () => {
        const scroller = scrollContainerRef.current;
        const canvas = canvasRef.current;
        if (!scroller || !canvas) return { yPercent: 75, pageNumber: 1 };
        const scrollTop = scroller.scrollTop;
        const viewCenter = scrollTop + Math.min(scroller.clientHeight * 0.45, 320);
        const totalH = Math.max(canvas.offsetHeight || A4_PAGE_HEIGHT_PX, A4_PAGE_HEIGHT_PX);
        const yPercent = Math.min(90, Math.max(4, (viewCenter / totalH) * 100));
        const pageNumber = Math.max(1, Math.floor(viewCenter / A4_PAGE_HEIGHT_PX) + 1);
        return { yPercent, pageNumber };
    };

    // Add owner's draggable signature box
    const handleAddOwnerBox = () => {
        const { yPercent, pageNumber } = getVisibleYPercentAndPage();
        const newField: PlacedSignatureField = {
            fieldId: `owner-${Date.now().toString(36)}`,
            role: 'owner',
            label: 'My Signature',
            signerName: ownerMeta?.signatoryName || defaultOwnerName || 'Authorized Signatory',
            isOwner: true,
            xPercent: 10,
            yPercent,
            pageNumber,
            status: ownerSigHtml ? 'signed' : 'pending',
            signatureHtml: ownerSigHtml || undefined,
            verificationId: ownerMeta?.verificationId
        };
        setFields(prev => [...prev, newField]);
        toast.info("Drag the blue 'My Signature' box to the exact spot you want to sign.");
    };

    // Add another party's draggable signature box
    const handleAddPartyBox = () => {
        if (!partyName.trim()) {
            toast.error("Please enter the party's name");
            return;
        }
        const roleObj = PARTY_ROLES.find(r => r.value === partyRole);
        const { yPercent, pageNumber } = getVisibleYPercentAndPage();
        const existingPartiesCount = fields.filter(f => !f.isOwner).length;
        const xOffset = existingPartiesCount % 2 === 0 ? 52 : 12;

        const newField: PlacedSignatureField = {
            fieldId: `party-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 5)}`,
            role: partyRole,
            label: roleObj?.label || 'Other Party',
            signerName: partyName.trim(),
            signerEmail: partyEmail.trim(),
            isOwner: false,
            xPercent: xOffset,
            yPercent,
            pageNumber,
            status: 'pending'
        };

        setFields(prev => [...prev, newField]);
        setPartyName('');
        setPartyEmail('');
        toast.success(`Added signature field for ${newField.signerName}. Drag it to the exact spot!`);
    };

    const handleRemoveField = (fieldId: string) => {
        setFields(prev => prev.filter(f => f.fieldId !== fieldId));
    };

    // Dragging handlers
    const startDrag = (e: React.MouseEvent | React.TouchEvent, fieldId: string) => {
        e.stopPropagation();
        const canvas = canvasRef.current;
        if (!canvas) return;
        const field = fields.find(f => f.fieldId === fieldId);
        if (!field) return;

        const rect = canvas.getBoundingClientRect();
        const clientX = 'touches' in e ? e.touches[0].clientX : e.clientX;
        const clientY = 'touches' in e ? e.touches[0].clientY : e.clientY;

        const currentLeftPx = (field.xPercent / 100) * rect.width;
        const currentTopPx = (field.yPercent / 100) * rect.height;

        dragOffsetRef.current = {
            offsetX: clientX - rect.left - currentLeftPx,
            offsetY: clientY - rect.top - currentTopPx
        };
        setDraggingFieldId(fieldId);
    };

    const handleMoveDrag = useCallback((clientX: number, clientY: number) => {
        if (!draggingFieldId || !canvasRef.current) return;
        const rect = canvasRef.current.getBoundingClientRect();
        if (rect.width === 0 || rect.height === 0) return;

        const rawLeft = clientX - rect.left - dragOffsetRef.current.offsetX;
        const rawTop = clientY - rect.top - dragOffsetRef.current.offsetY;

        const xPercent = Math.min(72, Math.max(2, (rawLeft / rect.width) * 100));
        const yPercent = Math.min(95, Math.max(1, (rawTop / rect.height) * 100));
        const pageNumber = Math.max(1, Math.floor(rawTop / A4_PAGE_HEIGHT_PX) + 1);

        setFields(prev =>
            prev.map(f =>
                f.fieldId === draggingFieldId
                    ? { ...f, xPercent, yPercent, pageNumber }
                    : f
            )
        );
    }, [draggingFieldId]);

    useEffect(() => {
        if (!draggingFieldId) return;
        const onMouseMove = (e: MouseEvent) => handleMoveDrag(e.clientX, e.clientY);
        const onTouchMove = (e: TouchEvent) => {
            if (e.touches[0]) handleMoveDrag(e.touches[0].clientX, e.touches[0].clientY);
        };
        const onEnd = () => setDraggingFieldId(null);

        window.addEventListener('mousemove', onMouseMove);
        window.addEventListener('mouseup', onEnd);
        window.addEventListener('touchmove', onTouchMove);
        window.addEventListener('touchend', onEnd);
        return () => {
            window.removeEventListener('mousemove', onMouseMove);
            window.removeEventListener('mouseup', onEnd);
            window.removeEventListener('touchmove', onTouchMove);
            window.removeEventListener('touchend', onEnd);
        };
    }, [draggingFieldId, handleMoveDrag]);

    // Click-to-place handler on document canvas
    const handleCanvasClick = (e: React.MouseEvent<HTMLDivElement>) => {
        if (!clickToPlaceFieldId || !canvasRef.current) return;
        const rect = canvasRef.current.getBoundingClientRect();
        const rawLeft = e.clientX - rect.left;
        const rawTop = e.clientY - rect.top;
        const xPercent = Math.min(72, Math.max(2, (rawLeft / rect.width) * 100));
        const yPercent = Math.min(95, Math.max(1, (rawTop / rect.height) * 100));
        const pageNumber = Math.max(1, Math.floor(rawTop / A4_PAGE_HEIGHT_PX) + 1);

        setFields(prev =>
            prev.map(f =>
                f.fieldId === clickToPlaceFieldId
                    ? { ...f, xPercent, yPercent, pageNumber }
                    : f
            )
        );
        setClickToPlaceFieldId(null);
        toast.success(`Signature box positioned on Page ${pageNumber}`);
    };

    // Persist document & signature fields to backend (auto-saves to My Documents)
    const persistToBackend = async (finalFields: PlacedSignatureField[], shouldSendEmails: boolean) => {
        setIsSaving(true);
        try {
            const finalHtml = renderDocumentWithSignatureOverlays(baseHtml, finalFields);
            const user = JSON.parse(localStorage.getItem('user_profile_data') || '{}');
            const userId = user._id || user.id;

            if (!userId) {
                // Local fallback if user profile not loaded
                onApplyDocumentHtml(finalHtml, documentId);
                toast.success("Signature applied to document!");
                return;
            }

            const clientOrigin = `${window.location.origin}${window.location.pathname.startsWith('/user') ? '/user' : ''}`;
            const res = await api.post('/signatures/requests', {
                documentId,
                userId,
                title: documentTitle || 'Legal Document',
                documentType,
                content: finalHtml,
                formData,
                fields: finalFields,
                sendEmails: shouldSendEmails,
                clientOrigin
            });

            if (res.data?.success) {
                const { documentId: savedId, shareLinks: returnedLinks, emailed } = res.data.data;
                setShareLinks(returnedLinks || []);
                onApplyDocumentHtml(finalHtml, savedId);

                if (returnedLinks?.length > 0) {
                    const emailMsg = emailed?.length ? ` & emailed ${emailed.length} invite(s)` : '';
                    toast.success(`Saved to My Documents${emailMsg}! Share links are ready.`);
                } else {
                    toast.success("Signed document saved to My Documents!");
                }
            }
        } catch (err: any) {
            console.error("Failed to save signature placement:", err);
            // Still update local document preview so user doesn't lose work
            const finalHtml = renderDocumentWithSignatureOverlays(baseHtml, finalFields);
            onApplyDocumentHtml(finalHtml, documentId);
            toast.error(err.response?.data?.message || "Applied locally, but failed to sync to My Documents.");
        } finally {
            setIsSaving(false);
        }
    };

    // Apply owner's signature into all placed Owner boxes
    const handleApplySignatures = async (sigHtmlOverride?: string, metaOverride?: CapturedSignatureMeta) => {
        const activeSigHtml = sigHtmlOverride || ownerSigHtml;
        const activeMeta = metaOverride || ownerMeta;
        const hasOwnerBoxes = fields.some(f => f.isOwner);

        // If user hasn't placed any box yet, create one automatically on current page & let them capture
        let workingFields = [...fields];
        if (!hasOwnerBoxes && workingFields.length === 0) {
            const { yPercent, pageNumber } = getVisibleYPercentAndPage();
            workingFields = [{
                fieldId: `owner-${Date.now().toString(36)}`,
                role: 'owner',
                label: 'My Signature',
                signerName: activeMeta?.signatoryName || defaultOwnerName || 'Authorized Signatory',
                isOwner: true,
                xPercent: 10,
                yPercent,
                pageNumber,
                status: activeSigHtml ? 'signed' : 'pending',
                signatureHtml: activeSigHtml || undefined,
                verificationId: activeMeta?.verificationId
            }];
            setFields(workingFields);
        }

        // If there are owner boxes but no captured signature yet, open capture modal
        if (workingFields.some(f => f.isOwner) && !activeSigHtml) {
            setPendingApplyAfterCapture(true);
            setIsCaptureOpen(true);
            return;
        }

        const updatedFields: PlacedSignatureField[] = workingFields.map(f => {
            if (f.isOwner && activeSigHtml) {
                return {
                    ...f,
                    signerName: activeMeta?.signatoryName || f.signerName,
                    status: 'signed',
                    signatureHtml: activeSigHtml,
                    verificationId: activeMeta?.verificationId || f.verificationId
                };
            }
            return f;
        });

        setFields(updatedFields);
        const hasOtherParties = updatedFields.some(f => !f.isOwner);
        await persistToBackend(updatedFields, hasOtherParties && sendEmails);
    };

    const handleCopyLink = (url: string, fieldId: string) => {
        navigator.clipboard.writeText(url);
        setCopiedId(fieldId);
        toast.success("Signing link copied to clipboard!");
        setTimeout(() => setCopiedId(null), 2000);
    };

    const totalPages = Math.max(1, Math.ceil(canvasHeight / A4_PAGE_HEIGHT_PX));
    const ownerBoxesCount = fields.filter(f => f.isOwner).length;
    const partyBoxesCount = fields.filter(f => !f.isOwner).length;

    return (
        <>
            <Dialog open={isOpen} onOpenChange={(open) => { if (!open) onClose(); }}>
                <DialogContent className="max-w-[96vw] w-[1320px] h-[94vh] flex flex-col p-0 overflow-hidden bg-slate-100 rounded-2xl shadow-2xl border border-slate-200">
                    {/* Header */}
                    <DialogHeader className="px-5 py-3.5 bg-white border-b flex flex-row items-center justify-between gap-4 shrink-0">
                        <div className="flex items-center gap-3 min-w-0">
                            <div className="p-2 bg-indigo-50 text-indigo-600 rounded-xl border border-indigo-100 shrink-0">
                                <PenTool className="h-5 w-5" />
                            </div>
                            <div className="min-w-0">
                                <DialogTitle className="text-base font-bold text-slate-900 truncate">
                                    Custom Signature Placement Studio
                                </DialogTitle>
                                <p className="text-xs text-slate-500 truncate">
                                    Drag signature boxes onto any page of <span className="font-semibold text-slate-700">{documentTitle}</span>, or assign fields to other parties.
                                </p>
                            </div>
                        </div>

                        <div className="flex items-center gap-2 pr-8 shrink-0">
                            <Button
                                type="button"
                                variant="outline"
                                size="sm"
                                onClick={onClose}
                                className="text-xs h-9"
                            >
                                Close
                            </Button>
                            <Button
                                type="button"
                                size="sm"
                                disabled={isSaving || fields.length === 0}
                                onClick={() => handleApplySignatures()}
                                className="text-xs h-9 gap-1.5 bg-indigo-600 hover:bg-indigo-700 text-white font-semibold shadow-sm"
                            >
                                {isSaving ? (
                                    <><Loader2 className="h-3.5 w-3.5 animate-spin" /> Saving...</>
                                ) : (
                                    <><Check className="h-3.5 w-3.5" /> Apply &amp; Save to My Documents</>
                                )}
                            </Button>
                        </div>
                    </DialogHeader>

                    {/* Studio Body */}
                    <div className="flex-1 flex flex-col lg:flex-row overflow-hidden">
                        {/* Left Controls Sidebar */}
                        <div className="w-full lg:w-[360px] bg-white border-b lg:border-b-0 lg:border-r border-slate-200 overflow-y-auto p-4 space-y-5 shrink-0">
                            {/* Section 1: Your Signature */}
                            <div className="space-y-3 p-3.5 rounded-xl bg-indigo-50/60 border border-indigo-100">
                                <div className="flex items-center justify-between">
                                    <span className="text-xs font-bold text-indigo-950 uppercase tracking-wider flex items-center gap-1.5">
                                        <PenTool className="h-3.5 w-3.5 text-indigo-600" />
                                        1. Your Signature
                                    </span>
                                    {ownerSigHtml && (
                                        <Badge className="bg-emerald-100 text-emerald-800 border-emerald-200 text-[10px]">
                                            Captured
                                        </Badge>
                                    )}
                                </div>

                                <div className="grid grid-cols-2 gap-2">
                                    <Button
                                        type="button"
                                        size="sm"
                                        variant="outline"
                                        onClick={handleAddOwnerBox}
                                        className="text-xs h-8.5 bg-white border-indigo-200 text-indigo-700 hover:bg-indigo-50 gap-1 font-semibold"
                                    >
                                        <Plus className="h-3.5 w-3.5" />
                                        Place Box ({ownerBoxesCount})
                                    </Button>
                                    <Button
                                        type="button"
                                        size="sm"
                                        variant="outline"
                                        onClick={() => {
                                            setPendingApplyAfterCapture(false);
                                            setIsCaptureOpen(true);
                                        }}
                                        className="text-xs h-8.5 bg-white border-slate-200 text-slate-700 hover:bg-slate-50 gap-1 font-semibold"
                                    >
                                        <Sparkles className="h-3.5 w-3.5 text-indigo-600" />
                                        {ownerSigHtml ? 'Edit Signature' : 'Draw / Type'}
                                    </Button>
                                </div>

                                <p className="text-[11px] text-indigo-800/80 leading-relaxed">
                                    Click <strong>Place Box</strong>, drag it to the exact spot on any page, then click <strong>Apply &amp; Save</strong>.
                                </p>
                            </div>

                            {/* Section 2: Add Other Parties */}
                            <div className="space-y-3 p-3.5 rounded-xl bg-slate-50 border border-slate-200">
                                <div className="flex items-center justify-between">
                                    <span className="text-xs font-bold text-slate-900 uppercase tracking-wider flex items-center gap-1.5">
                                        <Users className="h-3.5 w-3.5 text-emerald-600" />
                                        2. Other Parties ({partyBoxesCount})
                                    </span>
                                </div>

                                <div className="space-y-2">
                                    <div>
                                        <Label className="text-[11px] font-semibold text-slate-700">Party Name *</Label>
                                        <Input
                                            value={partyName}
                                            onChange={(e) => setPartyName(e.target.value)}
                                            placeholder="e.g. Priya Verma"
                                            className="h-8 text-xs mt-1 bg-white"
                                        />
                                    </div>
                                    <div className="grid grid-cols-2 gap-2">
                                        <div>
                                            <Label className="text-[11px] font-semibold text-slate-700">Role / Type</Label>
                                            <select
                                                value={partyRole}
                                                onChange={(e) => setPartyRole(e.target.value)}
                                                className="w-full h-8 text-xs mt-1 rounded-md border border-input bg-white px-2"
                                            >
                                                {PARTY_ROLES.map(r => (
                                                    <option key={r.value} value={r.value}>{r.label}</option>
                                                ))}
                                            </select>
                                        </div>
                                        <div>
                                            <Label className="text-[11px] font-semibold text-slate-700">Email (Optional)</Label>
                                            <Input
                                                type="email"
                                                value={partyEmail}
                                                onChange={(e) => setPartyEmail(e.target.value)}
                                                placeholder="party@email.com"
                                                className="h-8 text-xs mt-1 bg-white"
                                            />
                                        </div>
                                    </div>
                                    <Button
                                        type="button"
                                        size="sm"
                                        onClick={handleAddPartyBox}
                                        className="w-full h-8 text-xs gap-1.5 bg-emerald-600 hover:bg-emerald-700 text-white font-semibold"
                                    >
                                        <Plus className="h-3.5 w-3.5" />
                                        Add Party Signature Field
                                    </Button>
                                </div>

                                {partyBoxesCount > 0 && (
                                    <label className="flex items-center gap-2 text-[11px] text-slate-700 cursor-pointer pt-1">
                                        <input
                                            type="checkbox"
                                            checked={sendEmails}
                                            onChange={(e) => setSendEmails(e.target.checked)}
                                            className="rounded border-gray-300 text-indigo-600"
                                        />
                                        <Mail className="h-3.5 w-3.5 text-slate-500" />
                                        <span>Email signing invite to parties with email</span>
                                    </label>
                                )}
                            </div>

                            {/* Section 3: Placed Fields List */}
                            {fields.length > 0 && (
                                <div className="space-y-2">
                                    <span className="text-xs font-bold text-slate-800 uppercase tracking-wider">
                                        Placed Fields ({fields.length})
                                    </span>
                                    <div className="space-y-2">
                                        {fields.map((field) => {
                                            const linkInfo = shareLinks.find(l => l.fieldId === field.fieldId);
                                            return (
                                                <div
                                                    key={field.fieldId}
                                                    className="p-2.5 rounded-lg border border-slate-200 bg-white space-y-1.5 text-xs"
                                                >
                                                    <div className="flex items-center justify-between gap-2">
                                                        <div className="min-w-0">
                                                            <div className="font-semibold text-slate-900 truncate flex items-center gap-1.5">
                                                                {field.status === 'signed' ? (
                                                                    <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600 shrink-0" />
                                                                ) : (
                                                                    <Clock className="h-3.5 w-3.5 text-amber-500 shrink-0" />
                                                                )}
                                                                <span>{field.signerName}</span>
                                                            </div>
                                                            <div className="text-[10.5px] text-slate-500">
                                                                {field.label} • Page {field.pageNumber}
                                                            </div>
                                                        </div>
                                                        <div className="flex items-center gap-1 shrink-0">
                                                            <button
                                                                type="button"
                                                                title="Click on document to reposition"
                                                                onClick={() => {
                                                                    setClickToPlaceFieldId(field.fieldId);
                                                                    toast.info(`Click anywhere on the document to place ${field.signerName}'s field`);
                                                                }}
                                                                className={`p-1 rounded hover:bg-slate-100 ${clickToPlaceFieldId === field.fieldId ? 'bg-indigo-100 text-indigo-700' : 'text-slate-500'}`}
                                                            >
                                                                <MousePointerClick className="h-3.5 w-3.5" />
                                                            </button>
                                                            <button
                                                                type="button"
                                                                title="Remove field"
                                                                onClick={() => handleRemoveField(field.fieldId)}
                                                                className="p-1 rounded text-slate-400 hover:text-rose-600 hover:bg-rose-50"
                                                            >
                                                                <Trash2 className="h-3.5 w-3.5" />
                                                            </button>
                                                        </div>
                                                    </div>

                                                    {linkInfo && (
                                                        <div className="flex items-center gap-1.5 pt-1 border-t border-slate-100">
                                                            <input
                                                                readOnly
                                                                value={linkInfo.signingUrl}
                                                                className="flex-1 text-[10px] bg-slate-50 border border-slate-200 rounded px-2 py-1 text-slate-600 truncate"
                                                            />
                                                            <Button
                                                                type="button"
                                                                size="sm"
                                                                variant="outline"
                                                                onClick={() => handleCopyLink(linkInfo.signingUrl, field.fieldId)}
                                                                className="h-6 px-2 text-[10px] gap-1 shrink-0"
                                                            >
                                                                {copiedId === field.fieldId ? (
                                                                    <><Check className="h-3 w-3 text-emerald-600" /> Copied</>
                                                                ) : (
                                                                    <><Copy className="h-3 w-3" /> Copy</>
                                                                )}
                                                            </Button>
                                                        </div>
                                                    )}
                                                </div>
                                            );
                                        })}
                                    </div>
                                </div>
                            )}

                            {partyBoxesCount > 0 && (
                                <Button
                                    type="button"
                                    variant="outline"
                                    disabled={isSaving}
                                    onClick={() => persistToBackend(fields, sendEmails)}
                                    className="w-full text-xs h-9 gap-1.5 border-indigo-200 text-indigo-700 hover:bg-indigo-50 font-semibold"
                                >
                                    <Share2 className="h-3.5 w-3.5" />
                                    Save &amp; Generate Share Links
                                </Button>
                            )}
                        </div>

                        {/* Right A4 Document Interactive Canvas */}
                        <div
                            ref={scrollContainerRef}
                            className="flex-1 overflow-auto p-6 sm:p-10 bg-slate-200/70 bg-[radial-gradient(#cbd5e1_1px,transparent_1px)] [background-size:16px_16px]"
                        >
                            {clickToPlaceFieldId && (
                                <div className="sticky top-0 z-30 mb-3 mx-auto max-w-[794px] bg-indigo-600 text-white text-xs font-semibold px-4 py-2 rounded-lg shadow-lg flex items-center justify-between">
                                    <span>Click anywhere on the document to place the selected signature field</span>
                                    <button
                                        type="button"
                                        onClick={() => setClickToPlaceFieldId(null)}
                                        className="underline text-white/90 hover:text-white"
                                    >
                                        Cancel
                                    </button>
                                </div>
                            )}

                            <div
                                ref={canvasRef}
                                onClick={handleCanvasClick}
                                className={`relative bg-white shadow-[0_10px_40px_-10px_rgba(0,0,0,0.2)] w-[794px] min-h-[1122px] p-[25.4mm] mx-auto border border-gray-200 rounded-sm legal-preview-paper font-['Lora',serif] text-slate-900 select-none ${
                                    clickToPlaceFieldId ? 'cursor-crosshair' : ''
                                }`}
                            >
                                {/* Page Break Visual Guides */}
                                {Array.from({ length: totalPages }).map((_, idx) => (
                                    <div
                                        key={idx}
                                        style={{ top: `${idx * A4_PAGE_HEIGHT_PX}px` }}
                                        className="pointer-events-none absolute left-0 right-0 flex items-center justify-between px-3 z-10"
                                    >
                                        {idx > 0 && (
                                            <div className="w-full border-t border-dashed border-slate-300 relative">
                                                <span className="absolute right-2 -top-2.5 bg-slate-100 text-slate-500 text-[10px] font-sans font-semibold px-2 py-0.5 rounded border border-slate-200">
                                                    Page {idx + 1}
                                                </span>
                                            </div>
                                        )}
                                        {idx === 0 && (
                                            <span className="mt-2 bg-slate-100 text-slate-500 text-[10px] font-sans font-semibold px-2 py-0.5 rounded border border-slate-200">
                                                Page 1
                                            </span>
                                        )}
                                    </div>
                                ))}

                                {/* Document Content */}
                                <div
                                    className="prose prose-slate max-w-none legal-document-content pointer-events-none"
                                    dangerouslySetInnerHTML={{ __html: baseHtml }}
                                />

                                {/* Interactive Draggable Signature Boxes */}
                                {fields.map((field, idx) => {
                                    const color = field.isOwner
                                        ? { border: 'border-indigo-500', bg: 'bg-indigo-50/95', badge: 'bg-indigo-600 text-white', text: 'text-indigo-950' }
                                        : PARTY_COLORS[idx % PARTY_COLORS.length];

                                    return (
                                        <div
                                            key={field.fieldId}
                                            onMouseDown={(e) => startDrag(e, field.fieldId)}
                                            onTouchStart={(e) => startDrag(e, field.fieldId)}
                                            style={{
                                                left: `${field.xPercent}%`,
                                                top: `${field.yPercent}%`,
                                            }}
                                            className={`absolute z-30 min-w-[200px] max-w-[270px] rounded-xl border-2 ${color.border} ${color.bg} shadow-lg cursor-grab active:cursor-grabbing transition-shadow hover:shadow-xl font-sans`}
                                        >
                                            <div className={`px-2.5 py-1 flex items-center justify-between gap-2 rounded-t-[10px] ${color.badge} text-[10px] font-bold`}>
                                                <span className="flex items-center gap-1 truncate">
                                                    <Move className="h-3 w-3 shrink-0" />
                                                    {field.isOwner ? 'Your Signature' : field.label}
                                                </span>
                                                <button
                                                    type="button"
                                                    onMouseDown={(e) => e.stopPropagation()}
                                                    onClick={(e) => {
                                                        e.stopPropagation();
                                                        handleRemoveField(field.fieldId);
                                                    }}
                                                    className="hover:opacity-80 px-1"
                                                    title="Remove"
                                                >
                                                    &times;
                                                </button>
                                            </div>
                                            <div className="p-2.5">
                                                {field.status === 'signed' && field.signatureHtml ? (
                                                    <div
                                                        className="pointer-events-none scale-90 origin-top-left"
                                                        dangerouslySetInnerHTML={{ __html: field.signatureHtml }}
                                                    />
                                                ) : (
                                                    <div className={`text-xs font-semibold ${color.text}`}>
                                                        <div>{field.signerName}</div>
                                                        <div className="text-[10px] font-normal opacity-75 mt-0.5">
                                                            Drag to exact position • Page {field.pageNumber}
                                                        </div>
                                                    </div>
                                                )}
                                            </div>
                                        </div>
                                    );
                                })}
                            </div>
                        </div>
                    </div>
                </DialogContent>
            </Dialog>

            {/* Signature Capture Modal */}
            <DigitalSignatureModal
                isOpen={isCaptureOpen}
                onClose={() => {
                    setIsCaptureOpen(false);
                    setPendingApplyAfterCapture(false);
                }}
                hidePlacementSelector={true}
                submitLabel={pendingApplyAfterCapture ? "Apply Signature" : "Save Signature"}
                defaultName={ownerMeta?.signatoryName || defaultOwnerName}
                onInsertSignature={(sigHtml, _slotId, meta) => {
                    setOwnerSigHtml(sigHtml);
                    if (meta) setOwnerMeta(meta);
                    setFields(prev =>
                        prev.map(f =>
                            f.isOwner
                                ? {
                                      ...f,
                                      signerName: meta?.signatoryName || f.signerName,
                                      status: 'signed',
                                      signatureHtml: sigHtml,
                                      verificationId: meta?.verificationId
                                  }
                                : f
                        )
                    );
                    if (pendingApplyAfterCapture) {
                        setPendingApplyAfterCapture(false);
                        handleApplySignatures(sigHtml, meta);
                    }
                }}
            />
        </>
    );
};

export default SignaturePlacementStudio;
