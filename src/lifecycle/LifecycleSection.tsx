import { useState, type FormEvent } from 'react';
import { formatUtcDate, hasConfirmedActiveLeak } from '../lib/format';
import type { AddLifecyclePayload } from '../lib/demoStub';
import type {
  ConfirmationOutcome,
  Detection,
  InspectionMethod,
  RepairComplexity,
  ValidationResult,
} from '../lib/types';
import { Notice, SimulatedTag } from '../ui/Provenance';
import { STAGE_STYLES, StageGlyph } from '../ui/StageGlyph';

interface LifecycleSectionProps {
  detection: Detection;
  onAddEntry: (payload: AddLifecyclePayload) => Promise<void>;
}

export function LifecycleSection({
  detection,
  onAddEntry,
}: LifecycleSectionProps) {
  const [crewSent, setCrewSent] = useState(true);
  const [dispatchDate, setDispatchDate] = useState('2026-09-24');
  const [inspectionMethod, setInspectionMethod] =
    useState<InspectionMethod>('Optical gas imaging');
  const [dispatchNotes, setDispatchNotes] = useState('');

  const [confirmationOutcome, setConfirmationOutcome] =
    useState<ConfirmationOutcome>('Confirmed active leak');
  const [confirmationDate, setConfirmationDate] = useState('2026-09-24');
  const [confirmationNotes, setConfirmationNotes] = useState('');

  const [repairDescription, setRepairDescription] = useState('');
  const [repairDate, setRepairDate] = useState('2026-09-30');
  const [repairComplexity, setRepairComplexity] =
    useState<RepairComplexity>('Simple');
  const [repairNotes, setRepairNotes] = useState('');

  const [validationResult, setValidationResult] = useState<ValidationResult>(
    'No emission found after the repair',
  );
  const [validationDate, setValidationDate] = useState('');
  const [validationNotes, setValidationNotes] = useState('');

  const [submitting, setSubmitting] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);

  const confirmedLeakExists = hasConfirmedActiveLeak(detection);
  const repairExists =
    detection.stage === 'Repair' || detection.stage === 'Validation';

  const validationDisabledReason = !repairExists
    ? 'Record a repair before logging a follow-up survey.'
    : !validationDate.trim()
      ? 'Add a follow-up survey date to continue.'
      : null;

  const submitEntry = async (
    key: string,
    payload: AddLifecyclePayload,
    onSuccess?: () => void,
  ) => {
    setFormError(null);
    setSubmitting(key);
    try {
      await onAddEntry(payload);
      onSuccess?.();
    } catch (err) {
      setFormError(
        err instanceof Error ? err.message : 'Unable to save entry.',
      );
    } finally {
      setSubmitting(null);
    }
  };

  return (
    <div className="space-y-6">
      <section
        aria-labelledby="lifecycle-log-heading"
        className="no-print overflow-hidden rounded-lg border border-line bg-surface-card"
      >
        <div className="simulated-hatch flex flex-wrap items-center justify-between gap-2 border-b border-line px-5 py-3">
          <h2
            id="lifecycle-log-heading"
            className="text-[20px] font-semibold text-ink"
          >
            Lifecycle log
          </h2>
          <SimulatedTag />
        </div>

        <div className="space-y-5 p-5">
          <p className="text-[14px] text-ink-muted">
            All entries in this demo are simulated. Nothing here is a real
            field result.
          </p>

          {formError && (
            <Notice variant="error" lead="Entry blocked.">
              {formError}
            </Notice>
          )}

          {/* 1. Dispatch decision */}
          <details open className="rounded border border-line p-4">
            <summary className="cursor-pointer text-[16px] font-semibold text-ink">
              1. Dispatch decision
            </summary>
            <form
              onSubmit={(e: FormEvent) => {
                e.preventDefault();
                void submitEntry('dispatch', {
                  entryType: 'dispatch',
                  date: dispatchDate,
                  crewSent,
                  inspectionMethod,
                  notes: dispatchNotes,
                });
              }}
              className="mt-4 space-y-3"
            >
              <fieldset>
                <legend className="text-[15px] font-medium text-ink">
                  Was a crew sent?
                </legend>
                <div className="mt-1.5 flex items-center gap-4 text-[15px]">
                  <label className="inline-flex items-center gap-2">
                    <input
                      type="radio"
                      name="crewSent"
                      checked={crewSent}
                      onChange={() => setCrewSent(true)}
                    />
                    <span>Yes</span>
                  </label>
                  <label className="inline-flex items-center gap-2">
                    <input
                      type="radio"
                      name="crewSent"
                      checked={!crewSent}
                      onChange={() => setCrewSent(false)}
                    />
                    <span>No</span>
                  </label>
                </div>
              </fieldset>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="dispatch-date"
                    className="block text-[14px] font-medium text-ink"
                  >
                    Date
                  </label>
                  <input
                    id="dispatch-date"
                    type="date"
                    value={dispatchDate}
                    onChange={(e) => setDispatchDate(e.target.value)}
                    className="mt-1 h-10 w-full rounded border border-line-strong bg-surface-card px-3 text-[15px] text-ink"
                  />
                </div>

                <div>
                  <label
                    htmlFor="dispatch-method"
                    className="block text-[14px] font-medium text-ink"
                  >
                    Inspection method
                  </label>
                  <select
                    id="dispatch-method"
                    value={inspectionMethod}
                    onChange={(e) =>
                      setInspectionMethod(e.target.value as InspectionMethod)
                    }
                    className="mt-1 h-10 w-full rounded border border-line-strong bg-surface-card px-3 text-[15px] text-ink"
                  >
                    <option value="Optical gas imaging">
                      Optical gas imaging
                    </option>
                    <option value="Handheld detector">Handheld detector</option>
                    <option value="Other">Other</option>
                  </select>
                </div>
              </div>

              <div>
                <label
                  htmlFor="dispatch-notes"
                  className="block text-[14px] font-medium text-ink"
                >
                  Notes
                </label>
                <input
                  id="dispatch-notes"
                  type="text"
                  value={dispatchNotes}
                  onChange={(e) => setDispatchNotes(e.target.value)}
                  placeholder="Optional notes on dispatch decision"
                  className="mt-1 h-10 w-full rounded border border-line-strong bg-surface-card px-3 text-[15px] text-ink"
                />
              </div>

              <p className="text-[14px] text-ink-muted">
                Saving records the decision. It does not confirm a leak.
              </p>

              <button
                type="submit"
                disabled={submitting === 'dispatch' || !dispatchDate}
                className="inline-flex h-10 items-center rounded border border-line-strong bg-surface-card px-4 text-[15px] font-medium text-ink hover:bg-surface-soft disabled:cursor-not-allowed disabled:bg-surface-pressed disabled:text-ink-muted"
              >
                {submitting === 'dispatch'
                  ? 'Saving...'
                  : 'Save dispatch decision'}
              </button>
            </form>
          </details>

          {/* 2. Confirmation result */}
          <details open className="rounded border border-line p-4">
            <summary className="cursor-pointer text-[16px] font-semibold text-ink">
              2. Confirmation result
            </summary>
            <form
              onSubmit={(e: FormEvent) => {
                e.preventDefault();
                void submitEntry('confirmation', {
                  entryType: 'confirmation',
                  date: confirmationDate,
                  confirmationOutcome,
                  notes: confirmationNotes,
                });
              }}
              className="mt-4 space-y-3"
            >
              <fieldset>
                <legend className="text-[15px] font-medium text-ink">
                  Outcome
                </legend>
                <div className="mt-1.5 grid grid-cols-1 gap-2 sm:grid-cols-2 text-[15px]">
                  {(
                    [
                      'Confirmed active leak',
                      'Not active at the time of the visit',
                      'False positive',
                      'Unable to determine',
                    ] as ConfirmationOutcome[]
                  ).map((option) => (
                    <label
                      key={option}
                      className="inline-flex items-center gap-2"
                    >
                      <input
                        type="radio"
                        name="confirmationOutcome"
                        checked={confirmationOutcome === option}
                        onChange={() => setConfirmationOutcome(option)}
                      />
                      <span>{option}</span>
                    </label>
                  ))}
                </div>
              </fieldset>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="confirmation-date"
                    className="block text-[14px] font-medium text-ink"
                  >
                    Date
                  </label>
                  <input
                    id="confirmation-date"
                    type="date"
                    value={confirmationDate}
                    onChange={(e) => setConfirmationDate(e.target.value)}
                    className="mt-1 h-10 w-full rounded border border-line-strong bg-surface-card px-3 text-[15px] text-ink"
                  />
                </div>
                <div>
                  <label
                    htmlFor="confirmation-notes"
                    className="block text-[14px] font-medium text-ink"
                  >
                    Notes
                  </label>
                  <input
                    id="confirmation-notes"
                    type="text"
                    value={confirmationNotes}
                    onChange={(e) => setConfirmationNotes(e.target.value)}
                    placeholder="Optional field observation notes"
                    className="mt-1 h-10 w-full rounded border border-line-strong bg-surface-card px-3 text-[15px] text-ink"
                  />
                </div>
              </div>

              <p className="text-[14px] text-ink-muted">
                Saving moves the record to Confirmation. &ldquo;Not
                active&rdquo; leaves it unresolved and counts for nothing.
              </p>

              <button
                type="submit"
                disabled={submitting === 'confirmation' || !confirmationDate}
                className="inline-flex h-10 items-center rounded border border-line-strong bg-surface-card px-4 text-[15px] font-medium text-ink hover:bg-surface-soft disabled:cursor-not-allowed disabled:bg-surface-pressed disabled:text-ink-muted"
              >
                {submitting === 'confirmation'
                  ? 'Saving...'
                  : 'Save confirmation'}
              </button>
            </form>
          </details>

          {/* 3. Repair */}
          <details open className="rounded border border-line p-4">
            <summary className="cursor-pointer text-[16px] font-semibold text-ink">
              3. Repair
            </summary>
            <form
              onSubmit={(e: FormEvent) => {
                e.preventDefault();
                void submitEntry(
                  'repair',
                  {
                    entryType: 'repair',
                    date: repairDate,
                    repairDescription,
                    repairComplexity,
                    notes: repairNotes,
                  },
                  () => {
                    setRepairDescription('');
                    setRepairNotes('');
                  },
                );
              }}
              className="mt-4 space-y-3"
            >
              <div>
                <label
                  htmlFor="repair-description"
                  className="block text-[14px] font-medium text-ink"
                >
                  What was repaired
                </label>
                <input
                  id="repair-description"
                  type="text"
                  value={repairDescription}
                  onChange={(e) => setRepairDescription(e.target.value)}
                  placeholder="e.g., Replaced valve seal"
                  className="mt-1 h-10 w-full rounded border border-line-strong bg-surface-card px-3 text-[15px] text-ink"
                />
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="repair-date"
                    className="block text-[14px] font-medium text-ink"
                  >
                    Date
                  </label>
                  <input
                    id="repair-date"
                    type="date"
                    value={repairDate}
                    onChange={(e) => setRepairDate(e.target.value)}
                    className="mt-1 h-10 w-full rounded border border-line-strong bg-surface-card px-3 text-[15px] text-ink"
                  />
                </div>

                <fieldset>
                  <legend className="text-[14px] font-medium text-ink">
                    Complexity
                  </legend>
                  <div className="mt-2.5 flex items-center gap-4 text-[15px]">
                    {(['Simple', 'Complex'] as RepairComplexity[]).map(
                      (level) => (
                        <label
                          key={level}
                          className="inline-flex items-center gap-2"
                        >
                          <input
                            type="radio"
                            name="repairComplexity"
                            checked={repairComplexity === level}
                            onChange={() => setRepairComplexity(level)}
                          />
                          <span>{level}</span>
                        </label>
                      ),
                    )}
                  </div>
                </fieldset>
              </div>

              <div>
                <label
                  htmlFor="repair-notes"
                  className="block text-[14px] font-medium text-ink"
                >
                  Notes
                </label>
                <input
                  id="repair-notes"
                  type="text"
                  value={repairNotes}
                  onChange={(e) => setRepairNotes(e.target.value)}
                  placeholder="Optional repair notes"
                  className="mt-1 h-10 w-full rounded border border-line-strong bg-surface-card px-3 text-[15px] text-ink"
                />
              </div>

              <p className="text-[14px] text-ink-muted">
                Saving moves the record to Repair. Validation is still required.
              </p>

              <div className="flex flex-wrap items-center gap-3">
                <button
                  type="submit"
                  disabled={
                    submitting === 'repair' ||
                    !confirmedLeakExists ||
                    !repairDescription.trim() ||
                    !repairDate
                  }
                  className="inline-flex h-10 items-center rounded border border-line-strong bg-surface-card px-4 text-[15px] font-medium text-ink hover:bg-surface-soft disabled:cursor-not-allowed disabled:bg-surface-pressed disabled:text-ink-muted"
                >
                  {submitting === 'repair' ? 'Saving...' : 'Save repair'}
                </button>
                {!confirmedLeakExists ? (
                  <span className="text-[14px] text-ink-muted">
                    Confirm an active leak to log a repair.
                  </span>
                ) : !repairDescription.trim() ? (
                  <span className="text-[14px] text-ink-muted">
                    Describe what was repaired to continue.
                  </span>
                ) : null}
              </div>
            </form>
          </details>

          {/* 4. Follow-up survey (validation) */}
          <details open className="rounded border border-line p-4">
            <summary className="cursor-pointer text-[16px] font-semibold text-ink">
              4. Follow-up survey (validation)
            </summary>
            <form
              onSubmit={(e: FormEvent) => {
                e.preventDefault();
                void submitEntry('validation', {
                  entryType: 'validation',
                  date: validationDate,
                  validationResult,
                  notes: validationNotes,
                });
              }}
              className="mt-4 space-y-3"
            >
              <fieldset>
                <legend className="text-[15px] font-medium text-ink">
                  Result
                </legend>
                <div className="mt-1.5 space-y-1.5 text-[15px]">
                  {(
                    [
                      'No emission found after the repair',
                      'Emission still present',
                      'Unable to determine',
                    ] as ValidationResult[]
                  ).map((option) => (
                    <label key={option} className="flex items-center gap-2">
                      <input
                        type="radio"
                        name="validationResult"
                        checked={validationResult === option}
                        onChange={() => setValidationResult(option)}
                      />
                      <span>{option}</span>
                    </label>
                  ))}
                </div>
              </fieldset>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="validation-date"
                    className="block text-[14px] font-medium text-ink"
                  >
                    Date
                  </label>
                  <input
                    id="validation-date"
                    type="date"
                    value={validationDate}
                    onChange={(e) => setValidationDate(e.target.value)}
                    className="mt-1 h-10 w-full rounded border border-line-strong bg-surface-card px-3 text-[15px] text-ink"
                  />
                </div>
                <div>
                  <label
                    htmlFor="validation-notes"
                    className="block text-[14px] font-medium text-ink"
                  >
                    Notes
                  </label>
                  <input
                    id="validation-notes"
                    type="text"
                    value={validationNotes}
                    onChange={(e) => setValidationNotes(e.target.value)}
                    placeholder="Optional survey notes"
                    className="mt-1 h-10 w-full rounded border border-line-strong bg-surface-card px-3 text-[15px] text-ink"
                  />
                </div>
              </div>

              <p className="text-[14px] text-ink-muted">
                Only this entry moves the record to Validation. A repair alone
                never does.
              </p>

              <div className="flex flex-wrap items-center gap-3">
                <button
                  type="submit"
                  disabled={
                    submitting === 'validation' ||
                    validationDisabledReason !== null
                  }
                  className="inline-flex h-10 items-center rounded border border-line-strong bg-surface-card px-4 text-[15px] font-medium text-ink hover:bg-surface-soft disabled:cursor-not-allowed disabled:bg-surface-pressed disabled:text-ink-muted"
                >
                  {submitting === 'validation'
                    ? 'Saving...'
                    : 'Save follow-up survey'}
                </button>
                {validationDisabledReason && (
                  <span className="text-[14px] text-ink-muted">
                    {validationDisabledReason}
                  </span>
                )}
              </div>
            </form>
          </details>
        </div>
      </section>

      {/* Timeline (F23) */}
      <section
        aria-labelledby="timeline-heading"
        className="rounded-lg border border-line bg-surface-card p-5"
      >
        <h2
          id="timeline-heading"
          className="text-[20px] font-semibold text-ink"
        >
          Timeline
        </h2>

        <ol className="mt-4 space-y-5">
          {/* Initial Indication from public source */}
          <li className="relative flex gap-3 pb-1">
            <span className={`mt-1 ${STAGE_STYLES.Indication.textClass}`}>
              <StageGlyph stage="Indication" size={14} />
            </span>
            <div className="flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-mono text-[14px] font-medium text-ink">
                  {formatUtcDate(detection.observedAtUtc)}
                </span>
                <span className="text-[15px] font-semibold text-ink">
                  Indication
                </span>
              </div>
              <p className="mt-1 text-[14px] text-ink-muted">
                Observed by {detection.instrument}. Published{' '}
                {detection.publishedAtUtc
                  ? formatUtcDate(detection.publishedAtUtc)
                  : 'not provided'}
                . Source: {detection.dataSource}.
              </p>
            </div>
          </li>

          {detection.lifecycleEntries.map((entry) => {
            const style = STAGE_STYLES[entry.stage];
            return (
              <li key={entry.id} className="relative flex gap-3 pb-1">
                <span className={`mt-1 ${style.textClass}`}>
                  <StageGlyph stage={entry.stage} size={14} />
                </span>
                <div className="flex-1">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-[14px] font-medium text-ink">
                        {entry.date}
                      </span>
                      <span className="text-[15px] font-semibold text-ink">
                        {entry.entryType === 'dispatch'
                          ? 'Dispatch decision'
                          : entry.stage}
                      </span>
                    </div>
                    {entry.isSimulated && <SimulatedTag />}
                  </div>

                  <div className="mt-1 space-y-1 text-[14px] text-ink">
                    {entry.entryType === 'dispatch' && (
                      <p>
                        Crew sent: {entry.crewSent ? 'yes' : 'no'}. Method:{' '}
                        {entry.inspectionMethod ?? 'not specified'}.
                      </p>
                    )}

                    {entry.entryType === 'confirmation' && (
                      <>
                        <p>Outcome: {entry.confirmationOutcome}.</p>
                        {entry.confirmationOutcome ===
                          'Not active at the time of the visit' && (
                          <p className="text-ink-muted">
                            The record stays unresolved. No reduction is
                            counted.
                          </p>
                        )}
                      </>
                    )}

                    {entry.entryType === 'repair' && (
                      <>
                        <p>
                          Repair recorded: {entry.repairDescription}. Complexity:{' '}
                          {entry.repairComplexity}.
                        </p>
                        <p className="text-ink-muted">
                          Validation still required.
                        </p>
                      </>
                    )}

                    {entry.entryType === 'validation' && (
                      <>
                        <p>Follow-up survey: {entry.validationResult}.</p>
                        <p className="text-ink-muted">
                          {entry.validationResult ===
                          'No emission found after the repair'
                            ? 'Validated by follow-up survey. Counts toward impact estimate: Yes (simulated).'
                            : 'Follow-up survey recorded. Counts toward impact estimate: No.'}
                        </p>
                      </>
                    )}

                    {entry.notes && (
                      <p className="text-ink-muted">Notes: {entry.notes}</p>
                    )}
                  </div>
                </div>
              </li>
            );
          })}

          {detection.stage !== 'Validation' && (
            <li className="relative flex gap-3 text-ink-muted">
              <span className="mt-1">
                <StageGlyph stage="Validation" size={14} />
              </span>
              <div>
                <div className="flex items-center gap-2">
                  <span className="font-mono text-[14px]">(not yet)</span>
                  <span className="text-[15px] font-medium">Validation</span>
                </div>
                <p className="mt-1 text-[14px]">No follow-up survey entry.</p>
              </div>
            </li>
          )}
        </ol>
      </section>
    </div>
  );
}
