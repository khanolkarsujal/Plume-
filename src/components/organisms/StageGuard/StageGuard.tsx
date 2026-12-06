import Link from 'next/link';
import type { ReactNode } from 'react';
import {
    canAccessStage,
    getBlockingReason,
    type LifecycleRecord,
    type LifecycleStage
} from '@/lifecycle';
import { useLifecycleStore } from '@/store/useLifecycleStore/useLifecycleStore';

interface StageGuardProps {
    requiredStage: LifecycleStage;
    record?: LifecycleRecord | null;
    children: ReactNode;
}

const PREVIOUS_STAGE_HREF: Record<LifecycleStage, { href: string; label: string }> = {
    Indication: { href: '/', label: 'Go to Indication' },
    Confirmation: { href: '/', label: 'Go to Indication' },
    Repair: { href: '/confirmation', label: 'Go to Confirmation' },
    Validation: { href: '/repair', label: 'Go to Repair' }
};

export function StageGuard({
    requiredStage,
    record: propRecord,
    children
}: StageGuardProps) {
    const storeRecord = useLifecycleStore((state) => state.record);
    const record = propRecord !== undefined ? propRecord : storeRecord;
    if (canAccessStage(record, requiredStage)) {
        return <>{children}</>;
    }

    const reason =
        getBlockingReason(record, requiredStage) ??
        `Complete the previous stage before accessing ${requiredStage}.`;
    const fallback = PREVIOUS_STAGE_HREF[requiredStage];

    return (
        <section
            aria-labelledby='stage-blocked-heading'
            style={{
                maxWidth: '42rem',
                margin: '2rem auto',
                padding: '1.5rem',
                border: '1px solid #d1d5db',
                borderRadius: '0.5rem',
                backgroundColor: '#f9fafb'
            }}
        >
            <h1 id='stage-blocked-heading' style={{ marginTop: 0 }}>
                {requiredStage} stage is blocked
            </h1>
            <p>{reason}</p>
            <Link href={fallback.href}>{fallback.label}</Link>
        </section>
    );
}

export default StageGuard;
