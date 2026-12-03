import { Download, Printer } from 'lucide-react';
import { useState } from 'react';
import { fetchExportRecord } from '../lib/api';
import { useUiState } from '../lib/uiState';

export function ExportCard({ detectionId }: { detectionId: string }) {
  const { showToast } = useUiState();
  const [downloading, setDownloading] = useState(false);

  const handleDownloadJson = async () => {
    setDownloading(true);
    try {
      const record = await fetchExportRecord(detectionId);
      const blob = new Blob([JSON.stringify(record, null, 2)], {
        type: 'application/json',
      });
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement('a');
      anchor.href = url;
      anchor.download = `plume-${detectionId}.json`;
      document.body.appendChild(anchor);
      anchor.click();
      document.body.removeChild(anchor);
      URL.revokeObjectURL(url);
      showToast('JSON downloaded');
    } finally {
      setDownloading(false);
    }
  };

  return (
    <section
      aria-labelledby="export-heading"
      className="no-print rounded-lg border border-line bg-surface-card p-5"
    >
      <h2 id="export-heading" className="text-[20px] font-semibold text-ink">
        Export this record
      </h2>
      <p className="mt-2 text-[15px] text-ink-muted">
        Includes: source data and attribution, assumptions with evidence labels,
        recommendation and reasoning, decisions, every lifecycle entry,
        simulated flags and the current stage.
      </p>

      <div className="mt-4 flex flex-wrap items-center gap-3">
        <button
          type="button"
          onClick={() => void handleDownloadJson()}
          disabled={downloading}
          className="inline-flex h-10 items-center gap-2 rounded bg-ink px-4 text-[16px] font-medium text-white hover:bg-ink-hover disabled:cursor-not-allowed disabled:bg-surface-pressed disabled:text-ink-muted"
        >
          <Download className="h-4 w-4" aria-hidden="true" />
          <span>{downloading ? 'Preparing JSON...' : 'Download JSON'}</span>
        </button>

        <button
          type="button"
          onClick={() => window.print()}
          className="inline-flex h-10 items-center gap-2 rounded border border-line-strong bg-surface-card px-4 text-[16px] font-medium text-ink hover:bg-surface-soft"
        >
          <Printer className="h-4 w-4" aria-hidden="true" />
          <span>Print summary</span>
        </button>
      </div>

      <p className="mt-3 text-[14px] text-ink-muted">
        The export names Carbon Mapper as the source and marks simulated entries.
        It is designed to attach to a maintenance or workflow system you already
        use.
      </p>
    </section>
  );
}
