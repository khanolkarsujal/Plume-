import type { LifecycleStage } from "./types";

export interface WorkflowStepConfig {
  step: number;
  label: LifecycleStage;
  href: "/" | "/confirmation" | "/repair" | "/validation";
  previousFallback?: "/";
}

export const WORKFLOW_STEPS: readonly WorkflowStepConfig[] = [
  { step: 1, label: "Indication", href: "/" },
  { step: 2, label: "Confirmation", href: "/confirmation" },
  { step: 3, label: "Repair", href: "/repair" },
  { step: 4, label: "Validation", href: "/validation" },
] as const;

export const PREVIOUS_STAGE_FALLBACK: Record<
  LifecycleStage,
  { href: "/" | "/confirmation" | "/repair"; label: string }
> = {
  Indication: { href: "/", label: "Stay on Indication" },
  Confirmation: { href: "/", label: "Go to Indication" },
  Repair: { href: "/confirmation", label: "Go to Confirmation" },
  Validation: { href: "/repair", label: "Go to Repair" },
};

export function getWorkflowStepByPathname(pathname: string): LifecycleStage {
  return (
    WORKFLOW_STEPS.find((step) => step.href === pathname)?.label ?? "Indication"
  );
}
