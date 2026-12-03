import { Layout } from './Layout';

export function LimitationsScreen() {
  return (
    <Layout maxWidthClass="max-w-[720px]">
      <article className="rounded-lg border border-line bg-surface-card p-6 sm:p-8">
        <h1 className="text-[28px] font-bold leading-tight text-ink">
          Limitations and data sources
        </h1>

        <section className="mt-6 space-y-2">
          <h2 className="text-[20px] font-semibold text-ink">
            What the data means
          </h2>
          <ul className="list-disc space-y-2 pl-5 text-[16px] leading-relaxed text-ink">
            <li>
              Public data is released about 30 days after acquisition. Plume
              replays past detections and cannot triage live alerts.
            </li>
            <li>
              Locations are approximate and do not identify the exact leaking
              component.
            </li>
            <li>
              Detection data covers large emitters. Small leaks below satellite
              detection limits are not visible (Carbon Mapper lists a 90%
              probability of detection of roughly 90 to 180 kg/hr for Tanager
              under stated conditions).
            </li>
            <li>
              Instantaneous emission estimates reflect a single observation and
              are never scaled into annual or total figures.
            </li>
          </ul>
        </section>

        <section className="mt-6 space-y-2">
          <h2 className="text-[20px] font-semibold text-ink">
            What is simulated
          </h2>
          <ul className="list-disc space-y-2 pl-5 text-[16px] leading-relaxed text-ink">
            <li>The notification delay between observation and notice.</li>
            <li>Crew visits, confirmation outcomes, repairs and follow-up surveys.</li>
            <li>Default assumptions, which are labeled hypotheses until sourced.</li>
            <li>
              Shared demo note: anyone using this prototype can add simulated
              entries to the demo data, and a reset restores the demo set.
            </li>
          </ul>
        </section>

        <section className="mt-6 space-y-2">
          <h2 className="text-[20px] font-semibold text-ink">
            What Plume does not do
          </h2>
          <ul className="list-disc space-y-2 pl-5 text-[16px] leading-relaxed text-ink">
            <li>
              It does not detect methane, process satellite imagery or recompute
              emission rates.
            </li>
            <li>
              It does not dispatch crews or replace the lifecycle and
              maintenance software many operators already use. Plume is a
              prototype for the decision step and an exportable record.
            </li>
            <li>
              It never declares a leak confirmed, and never counts a methane
              reduction before a follow-up survey reaches Validation.
            </li>
          </ul>
        </section>

        <section className="mt-6 space-y-2">
          <h2 className="text-[20px] font-semibold text-ink">
            What is not yet proven
          </h2>
          <ul className="list-disc space-y-2 pl-5 text-[16px] leading-relaxed text-ink">
            <li>That operators lack tools for this decision step.</li>
            <li>Willingness to pay, or that AI is needed.</li>
            <li>
              That feedback from a methane measurement researcher (focused on
              oil and gas operators) applies to smaller operators, biogas plants
              or other sectors.
            </li>
          </ul>
        </section>

        <section className="mt-6 space-y-2 border-t border-line pt-5">
          <h2 className="text-[20px] font-semibold text-ink">
            Sources and credits
          </h2>
          <ul className="list-disc space-y-1.5 pl-5 text-[16px] leading-relaxed text-ink">
            <li>Carbon Mapper open data (non-commercial use).</li>
            <li>OpenStreetMap contributors (basemap tiles).</li>
            <li>UNEP IMEO Eye on Methane (backup dataset only if used).</li>
          </ul>
          <p className="pt-2 text-[14px] text-ink-muted">
            Non-commercial prototype created for Green Shift Hacks.
          </p>
        </section>
      </article>
    </Layout>
  );
}
