import classNames from 'classnames';
import styles from './ProvenanceBadge.module.scss';

export type ProvenanceKind =
    | 'source'
    | 'model'
    | 'field'
    | 'simulated'
    | 'missing';

interface ProvenanceBadgeProps {
    kind: ProvenanceKind;
    label?: string;
}

const DEFAULTS: Record<ProvenanceKind, { symbol: string; text: string }> = {
    source: { symbol: '◈', text: 'Source data' },
    model: { symbol: '≈', text: 'Model estimate' },
    field: { symbol: '✓', text: 'Field-entered' },
    simulated: { symbol: '△', text: 'Simulated' },
    missing: { symbol: '—', text: 'Not provided' },
};

export function ProvenanceBadge({ kind, label }: ProvenanceBadgeProps) {
    const meta = DEFAULTS[kind];

    return (
        <span className={classNames(styles.badge, styles[kind])}>
            <span aria-hidden='true'>{meta.symbol}</span>
            <span>{label ?? meta.text}</span>
        </span>
    );
}
