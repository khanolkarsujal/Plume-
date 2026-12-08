import type { EvidenceObservation, InvestigationRunResponse } from '@/types/investigation.types';
import type { FieldInspection, PostRepairRecord } from '@/types/repair.types';
import { parseNumber } from '@/utils/repair/repairEstimates';

export type GroundVerdict = 'resolved' | 'reduced' | 'not_reduced' | 'inconsistent' | 'insufficient';

export interface GroundResult {
    verdict: GroundVerdict;
    /** 'measured' when before/after numbers in the same unit exist, otherwise the technician's call. */
    basis: 'measured' | 'technician_report' | 'none';
    pre: number | null;
    post: number | null;
    unit: string | null;
    changePct: number | null;
    notes: string[];
}

export const evaluateGround = (inspection: FieldInspection, post: PostRepairRecord): GroundResult => {
    const pre = parseNumber(inspection.measurementValue);
    const after = parseNumber(post.measurementValue);
    const notes: string[] = [];
    const sameUnit = inspection.measurementUnit === post.measurementUnit;
    const comparable = pre !== null && after !== null && sameUnit && pre > 0;

    if (pre !== null && after !== null && !sameUnit) {
        notes.push(
            `Before (${inspection.measurementUnit}) and after (${post.measurementUnit}) use different units, so they were not compared.`
        );
    }
    if (pre === null) notes.push('No pre-repair field measurement was recorded.');
    if (after === null) notes.push('No post-repair measurement value was recorded.');

    const m1 = inspection.measurementMethod.trim().toLowerCase();
    const m2 = post.measurementMethod.trim().toLowerCase();
    if (comparable && m1 && m2 && m1 !== m2) {
        notes.push('Before and after used different measurement methods. Treat the comparison with caution.');
    }
    if (comparable && inspection.measurementUnit === 'ppmv') {
        notes.push('ppmv is a screening concentration. It shows the leak is smaller or gone, not the mass reduced.');
    }

    if (comparable) {
        const changePct = ((after! - pre!) / pre!) * 100;
        let verdict: GroundVerdict;
        if (after! < pre!) verdict = post.resolved === 'yes' ? 'resolved' : 'reduced';
        else verdict = post.resolved === 'yes' ? 'inconsistent' : 'not_reduced';
        if (verdict === 'inconsistent') {
            notes.push('The technician marked the leak resolved, but the measurement did not go down. Re-measure.');
        }
        return { verdict, basis: 'measured', pre, post: after, unit: post.measurementUnit, changePct, notes };
    }

    if (post.resolved === null) {
        return { verdict: 'insufficient', basis: 'none', pre, post: after, unit: null, changePct: null, notes };
    }
    const verdict: GroundVerdict =
        post.resolved === 'yes' ? 'resolved' : post.resolved === 'partial' ? 'reduced' : 'not_reduced';
    notes.push('This result is based on the technician\u2019s assessment only, without a measured before/after comparison.');
    return { verdict, basis: 'technician_report', pre, post: after, unit: null, changePct: null, notes };
};

export type SatelliteVerdict = 'not_checked' | 'detected_after_repair' | 'no_detection_after_repair' | 'no_data';

export interface SatelliteResult {
    verdict: SatelliteVerdict;
    afterRepair: EvidenceObservation[];
    latestObservationDate: string | null;
    sourceStatuses: { title: string; status: string; reason: string }[];
}

/** Observations strictly after the end of the repair-check day. */
export const evaluateSatellite = (
    result: InvestigationRunResponse | null,
    repairDate: string
): SatelliteResult => {
    if (!result) return { verdict: 'not_checked', afterRepair: [], latestObservationDate: null, sourceStatuses: [] };
    const sources = [result.sources.nasaEmit, result.sources.unepMars, result.sources.cmHistorical];
    const all = sources.flatMap(s => s.matches);
    const cutoff = Date.parse(`${repairDate}T23:59:59Z`);
    const afterRepair = all
        .filter(o => {
            const t = Date.parse(o.observationDate);
            return Number.isFinite(t) && t > cutoff;
        })
        .sort((a, b) => a.observationDate.localeCompare(b.observationDate));
    const latest = all.map(o => o.observationDate).filter(Boolean).sort().pop() ?? null;
    const sourceStatuses = sources.map(s => ({ title: s.title, status: s.status, reason: s.statusReason }));
    const anyUsable = sources.some(s => s.status !== 'Search failed' && s.status !== 'Data unavailable');

    let verdict: SatelliteVerdict;
    if (afterRepair.length > 0) verdict = 'detected_after_repair';
    else if (!anyUsable) verdict = 'no_data';
    else verdict = 'no_detection_after_repair';
    return { verdict, afterRepair, latestObservationDate: latest, sourceStatuses };
};

export type OverallOutcome = 'verified' | 'partly_verified' | 'not_verified' | 'needs_data';

export interface Overall {
    outcome: OverallOutcome;
    headline: string;
    recommendation: string;
}

export const overallOutcome = (ground: GroundResult, sat: SatelliteResult): Overall => {
    if (sat.verdict === 'detected_after_repair') {
        return {
            outcome: 'not_verified',
            headline: 'Emissions were detected near the site after the repair.',
            recommendation:
                'Re-inspect the site. The detection may come from the repaired equipment or another source within the search radius.',
        };
    }
    switch (ground.verdict) {
        case 'insufficient':
            return {
                outcome: 'needs_data',
                headline: 'Not enough post-repair information to validate.',
                recommendation: 'Record a post-repair measurement on the Repair screen.',
            };
        case 'not_reduced':
        case 'inconsistent':
            return {
                outcome: 'not_verified',
                headline: 'The repair is not verified at ground level.',
                recommendation: 'Re-inspect the equipment and repeat the repair or escalate to a specialist.',
            };
        case 'reduced':
            return {
                outcome: 'partly_verified',
                headline: 'Emissions are reduced but not confirmed resolved.',
                recommendation: 'Finish the repair or schedule a follow-up measurement.',
            };
        case 'resolved':
        default: {
            const measured = ground.basis === 'measured';
            const satNote =
                sat.verdict === 'no_detection_after_repair'
                    ? ' No satellite detection has been recorded since the repair.'
                    : sat.verdict === 'not_checked'
                      ? ' The satellite follow-up has not been checked yet.'
                      : ' Satellite follow-up data was unavailable.';
            return {
                outcome: measured ? 'verified' : 'partly_verified',
                headline: measured
                    ? `The leak is resolved at ground level by measurement.${satNote}`
                    : `The technician reports the leak resolved, without a measured comparison.${satNote}`,
                recommendation: measured
                    ? 'Close the leak record and keep the site in routine monitoring.'
                    : 'Take a quantified measurement to confirm, then close the leak record.',
            };
        }
    }
};
