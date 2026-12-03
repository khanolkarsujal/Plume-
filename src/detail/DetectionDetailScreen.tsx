import { ArrowLeft } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  fetchAssumptions,
  fetchDetection,
  postLifecycleEntry,
  resetAssumptions,
  runTriage,
  saveAssumptions,
  updateNotificationDelay,
} from '../lib/api';
import type { AddLifecyclePayload } from '../lib/demoStub';
import { formatUtcDateTime } from '../lib/format';
import type {
  Assumption,
  AssumptionKey,
  Detection,
  TriageResult,
} from '../lib/types';
import { useUiState } from '../lib/uiState';
import { LifecycleSection } from '../lifecycle/LifecycleSection';
import { AssumptionsInUseCard } from '../triage/AssumptionsInUseCard';
import { RecommendationPanel } from '../triage/RecommendationPanel';
import { Layout } from '../ui/Layout';
import { Notice, SimulatedTag, SourceAttribution } from '../ui/Provenance';
import { StageBadge } from '../ui/StageBadge';
import { ExportCard } from './ExportCard';
import { NotificationDelayCard } from './NotificationDelayCard';
import { SourceContextCard } from './SourceContextCard';
import { SourceDataCard } from './SourceDataCard';
import { StageStepper } from './StageStepper';

export function DetectionDetailScreen() {
  const { id } = useParams<{ id: string }>();
  const decodedId = id ? decodeURIComponent(id) : '';
  const { showToast } = useUiState();

  const [detection, setDetection] = useState<Detection | null>(null);
  const [assumptions, setAssumptions] = useState<Assumption[]>([]);
  const [triage, setTriage] = useState<TriageResult | null>(null);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);
  const [triageError, setTriageError] = useState<string | null>(null);
  const [savingDelay, setSavingDelay] = useState(false);
  const [savingAssumptions, setSavingAssumptions] = useState(false);
  const [announcement, setAnnouncement] = useState('');

  const loadTriage = useCallback(
    async (record: Detection, currentAssumptions: Assumption[]) => {
      setTriageError(null);
      try {
        const result = await runTriage(record, currentAssumptions);
        setTriage(result);
        return result;
      } catch {
        setTriageError("We couldn't calculate a recommendation.");
        return null;
      }
    },
    [],
  );

  useEffect(() => {
    let active = true;
    const loadAll = async () => {
      setLoading(true);
      setNotFound(false);
      try {
        const [record, loadedAssumptions] = await Promise.all([
          fetchDetection(decodedId),
          fetchAssumptions(),
        ]);
        if (!active) return;
        if (!record) {
          setNotFound(true);
          return;
        }
        setDetection(record);
        setAssumptions(loadedAssumptions);
        await loadTriage(record, loadedAssumptions);
      } finally {
        if (active) setLoading(false);
      }
    };
    void loadAll();
    return () => {
      active = false;
    };
  }, [decodedId, loadTriage]);

  const handleSaveDelay = async (delayDays: number) => {
    if (!detection) return;
    setSavingDelay(true);
    try {
      const updated = await updateNotificationDelay(detection.id, delayDays);
      setDetection(updated);
      const nextTriage = await loadTriage(updated, assumptions);
      if (nextTriage) {
        setAnnouncement(
          `Notification delay updated. Recommendation is ${nextTriage.recommendation}.`,
        );
      }
      showToast('Notification delay updated');
    } finally {
      setSavingDelay(false);
    }
  };

  const handleRecalculateAssumptions = async (
    updates: Array<{ key: AssumptionKey; value: number }>,
  ) => {
    if (!detection) return;
    setSavingAssumptions(true);
    try {
      const updatedAssumptions = await saveAssumptions(updates);
      setAssumptions(updatedAssumptions);
      const nextTriage = await loadTriage(detection, updatedAssumptions);
      if (nextTriage) {
        setAnnouncement(
          `Recommendation changed to ${nextTriage.recommendation}.`,
        );
      }
      showToast('Assumptions updated');
    } finally {
      setSavingAssumptions(false);
    }
  };

  const handleResetAssumptions = async () => {
    if (!detection) return;
    setSavingAssumptions(true);
    try {
      const defaults = await resetAssumptions();
      setAssumptions(defaults);
      const nextTriage = await loadTriage(detection, defaults);
      if (nextTriage) {
        setAnnouncement(
          `Assumptions reset. Recommendation is ${nextTriage.recommendation}.`,
        );
      }
      showToast('Assumptions updated');
    } finally {
      setSavingAssumptions(false);
    }
  };

  const handleAddLifecycleEntry = async (payload: AddLifecyclePayload) => {
    if (!detection) return;
    const updated = await postLifecycleEntry(detection.id, payload);
    setDetection(updated);

    const toastLabel = {
      dispatch: 'Dispatch decision saved',
      confirmation: 'Confirmation saved',
      repair: 'Repair saved',
      validation: 'Follow-up survey saved',
    }[payload.entryType];
    showToast(toastLabel);
  };

  return (
    <Layout maxWidthClass="max-w-[1200px]">
      <div className="no-print mb-4">
        <Link
          to="/"
          className="inline-flex items-center gap-1.5 text-[15px] font-medium text-accent hover:underline"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          <span>Back to map</span>
        </Link>
      </div>

      {loading ? (
        <div className="space-y-4">
          <h1 className="font-mono text-[24px] font-bold text-ink break-all">
            {decodedId || 'Detection'}
          </h1>
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-[1.5fr_1fr]">
            <div className="h-80 animate-pulse rounded-lg border border-line bg-surface-soft" />
            <div className="h-80 animate-pulse rounded-lg border border-line bg-surface-soft" />
          </div>
        </div>
      ) : notFound || !detection ? (
        <div className="rounded-lg border border-line bg-surface-card p-6">
          <h1 className="text-[28px] font-bold text-ink">Detection</h1>
          <Notice variant="error" lead="Not found." className="mt-4">
            We couldn&apos;t find this detection.
          </Notice>
          <Link
            to="/"
            className="mt-4 inline-flex h-10 items-center rounded bg-ink px-4 text-[16px] font-medium text-white hover:bg-ink-hover"
          >
            Back to map
          </Link>
        </div>
      ) : (
        <div className="space-y-6">
          {/* S2.1 Header and stepper */}
          <div>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h1 className="font-mono text-[24px] font-bold leading-tight text-ink break-all sm:text-[28px]">
                {detection.id}
              </h1>
              <div className="flex flex-wrap items-center gap-2">
                <StageBadge stage={detection.stage} />
                {detection.hasSimulatedEntries && <SimulatedTag />}
              </div>
            </div>

            <p className="mt-2 text-[15px] text-ink">
              {detection.gas} &middot; {detection.instrument} &middot; Observed{' '}
              <span className="font-mono">
                {formatUtcDateTime(detection.observedAtUtc)}
              </span>
            </p>

            <SourceAttribution
              dataSource={detection.dataSource}
              plumeId={detection.id}
              fetchedAtUtc={detection.fetchedAtUtc}
              className="mt-1"
            />

            <StageStepper detection={detection} />
          </div>

          {/* S2.2 (left 60%) and S2.3 (right 40%) */}
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-[1.5fr_1fr] lg:items-start">
            <div className="space-y-6">
              <SourceDataCard detection={detection} />
              <SourceContextCard detection={detection} />
              <NotificationDelayCard
                observedAtUtc={detection.observedAtUtc}
                delayDays={detection.simulatedNotificationDelayDays}
                saving={savingDelay}
                onSave={handleSaveDelay}
              />
            </div>

            <div className="space-y-6">
              <RecommendationPanel
                triage={triage}
                error={triageError}
                announcement={announcement}
                onRetry={() => void loadTriage(detection, assumptions)}
              />
              <AssumptionsInUseCard
                assumptions={assumptions}
                saving={savingAssumptions}
                onRecalculate={handleRecalculateAssumptions}
                onReset={handleResetAssumptions}
              />
            </div>
          </div>

          {/* S2.4 Lifecycle log & Timeline */}
          <LifecycleSection
            detection={detection}
            onAddEntry={handleAddLifecycleEntry}
          />

          {/* S2.5 Export */}
          <ExportCard detectionId={detection.id} />
        </div>
      )}
    </Layout>
  );
}
