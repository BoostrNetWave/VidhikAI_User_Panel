import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '@/lib/api';
import { ShieldAlert, ArrowLeft, Clock } from 'lucide-react';
import { Button } from '@/components/ui/button';
import DashboardLayout from '@/layout/DashboardLayout';
import { UserNav } from '@/components/dashboard/UserNav';

export type UserFeatureKey =
    | 'document_generator'
    | 'document_review'
    | 'my_documents'
    | 'digital_signature'
    | 'legal_research'
    | 'lawyer_directory'
    | 'case_management'
    | 'live_consultations'
    | 'billing_plans'
    | 'support_tickets';

export type FeatureAccessMode = 'enabled' | 'coming_soon' | 'hidden';

const normalizeMode = (val: any): FeatureAccessMode => {
    if (val === 'coming_soon' || val === 'hidden' || val === 'enabled') return val;
    if (val === false) return 'hidden';
    return 'enabled';
};

interface FeatureAccessContextValue {
    userFeatures: Record<string, FeatureAccessMode | boolean>;
    lawyerFeatures: Record<string, FeatureAccessMode | boolean>;
    loading: boolean;
    getUserFeatureStatus: (key: UserFeatureKey | string) => FeatureAccessMode;
    isUserFeatureEnabled: (key: UserFeatureKey | string) => boolean;
    refreshFeatures: () => Promise<void>;
}

const FeatureAccessContext = createContext<FeatureAccessContextValue>({
    userFeatures: {},
    lawyerFeatures: {},
    loading: false,
    getUserFeatureStatus: () => 'enabled',
    isUserFeatureEnabled: () => true,
    refreshFeatures: async () => {},
});

export const FeatureAccessProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
    const [userFeatures, setUserFeatures] = useState<Record<string, FeatureAccessMode | boolean>>({});
    const [lawyerFeatures, setLawyerFeatures] = useState<Record<string, FeatureAccessMode | boolean>>({});
    const [loading, setLoading] = useState(true);

    const refreshFeatures = useCallback(async () => {
        try {
            const res = await api.get('/admin/public/features');
            if (res.data?.success && res.data?.data) {
                setUserFeatures(res.data.data.user || {});
                setLawyerFeatures(res.data.data.lawyer || {});
            }
        } catch {
            // Fail open to defaults if endpoint unreachable
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        refreshFeatures();

        const handleRefresh = () => {
            refreshFeatures();
        };
        window.addEventListener('focus', handleRefresh);
        window.addEventListener('feature_flags_updated', handleRefresh);
        return () => {
            window.removeEventListener('focus', handleRefresh);
            window.removeEventListener('feature_flags_updated', handleRefresh);
        };
    }, [refreshFeatures]);

    const getUserFeatureStatus = useCallback(
        (key: UserFeatureKey | string): FeatureAccessMode => normalizeMode(userFeatures[key]),
        [userFeatures]
    );

    // Visible in sidebar for both 'enabled' and 'coming_soon'
    const isUserFeatureEnabled = useCallback(
        (key: UserFeatureKey | string) => getUserFeatureStatus(key) !== 'hidden',
        [getUserFeatureStatus]
    );

    return (
        <FeatureAccessContext.Provider
            value={{
                userFeatures,
                lawyerFeatures,
                loading,
                getUserFeatureStatus,
                isUserFeatureEnabled,
                refreshFeatures,
            }}
        >
            {children}
        </FeatureAccessContext.Provider>
    );
};

export const useFeatureAccess = () => useContext(FeatureAccessContext);

export const FeatureGuard: React.FC<{
    featureKey: UserFeatureKey;
    children: React.ReactNode;
}> = ({ featureKey, children }) => {
    const { getUserFeatureStatus, loading } = useFeatureAccess();
    const navigate = useNavigate();

    const status = getUserFeatureStatus(featureKey);

    if (!loading && status === 'coming_soon') {
        return (
            <DashboardLayout userNav={<UserNav />}>
                <div className="min-h-[70vh] flex items-center justify-center p-6">
                    <div className="max-w-md w-full bg-white rounded-2xl border border-zinc-200 shadow-sm p-8 text-center space-y-4">
                        <div className="mx-auto w-12 h-12 rounded-full bg-zinc-100 border border-zinc-200 flex items-center justify-center text-zinc-900">
                            <Clock className="h-5 w-5" />
                        </div>
                        <div className="inline-block px-3 py-1 rounded-full bg-zinc-100 text-zinc-700 text-[11px] font-semibold uppercase tracking-wider">
                            Coming Soon
                        </div>
                        <h1 className="text-xl font-bold text-zinc-900">We're Working on This Feature</h1>
                        <p className="text-sm text-zinc-500 leading-relaxed">
                            This section is currently under development and will be available soon. Thank you for your patience.
                        </p>
                        <Button
                            type="button"
                            onClick={() => navigate('/dashboard')}
                            className="gap-2 bg-zinc-900 hover:bg-zinc-800 text-white rounded-xl"
                        >
                            <ArrowLeft className="h-4 w-4" />
                            Back to Dashboard
                        </Button>
                    </div>
                </div>
            </DashboardLayout>
        );
    }

    if (!loading && status === 'hidden') {
        return (
            <DashboardLayout userNav={<UserNav />}>
                <div className="min-h-[70vh] flex items-center justify-center p-6">
                    <div className="max-w-md w-full bg-white rounded-2xl border border-zinc-200 shadow-sm p-8 text-center space-y-4">
                        <div className="mx-auto w-12 h-12 rounded-full bg-zinc-100 border border-zinc-200 flex items-center justify-center text-zinc-900">
                            <ShieldAlert className="h-5 w-5" />
                        </div>
                        <h1 className="text-xl font-bold text-zinc-900">Feature Currently Unavailable</h1>
                        <p className="text-sm text-zinc-500 leading-relaxed">
                            This feature has been temporarily hidden by the platform administrator. Please check back later or use other available tools.
                        </p>
                        <Button
                            type="button"
                            onClick={() => navigate('/dashboard')}
                            className="gap-2 bg-zinc-900 hover:bg-zinc-800 text-white rounded-xl"
                        >
                            <ArrowLeft className="h-4 w-4" />
                            Back to Dashboard
                        </Button>
                    </div>
                </div>
            </DashboardLayout>
        );
    }

    return <>{children}</>;
};
