import classNames from "classnames";
import Link from "next/link";
import { useRouter } from "next/router";
import {
  getBlockingReason,
  getStageNavStatus,
  getWorkflowStepByPathname,
  type LifecycleRecord,
  WORKFLOW_STEPS,
} from "@/lifecycle";
import { useLifecycleStore } from "@/store/useLifecycleStore/useLifecycleStore";
import styles from "./WorkflowNav.module.scss";

interface WorkflowNavProps {
  record?: LifecycleRecord | null;
}

const WorkflowNav = ({ record: propRecord }: WorkflowNavProps) => {
  const { pathname } = useRouter();
  const storeRecord = useLifecycleStore((state) => state.record);
  const record = propRecord !== undefined ? propRecord : storeRecord;
  const activeStep = getWorkflowStepByPathname(pathname);

  return (
    <nav className={styles.nav} aria-label="Workflow navigation">
      <ol className={styles.list}>
        {WORKFLOW_STEPS.map(({ step, label, href }, index) => {
          const isActive = pathname === href;
          const status = getStageNavStatus(record, label, activeStep);
          const isBlocked = status === "blocked";
          const blockingReason = isBlocked
            ? getBlockingReason(record, label)
            : null;

          const statusText =
            status === "completed"
              ? "Completed"
              : status === "current"
                ? "Current"
                : "Blocked";

          const statusSymbol =
            status === "completed" ? "✓" : status === "current" ? "●" : "⊘";

          return (
            <li key={href} className={styles.item}>
              {isBlocked ? (
                <span
                  className={classNames(styles.link, styles.isBlocked)}
                  aria-disabled="true"
                  title={blockingReason ?? "Stage blocked"}
                >
                  <span className={styles.badge} aria-hidden="true">
                    {statusSymbol}
                  </span>
                  <span className={styles.label}>
                    {step}. {label}
                  </span>
                  <span className={styles.statusText}>{statusText}</span>
                </span>
              ) : (
                <Link
                  href={href}
                  className={classNames(styles.link, {
                    [styles.isActive]: isActive,
                    [styles.isCompleted]: status === "completed",
                  })}
                  aria-current={isActive ? "step" : undefined}
                >
                  <span className={styles.badge} aria-hidden="true">
                    {statusSymbol}
                  </span>
                  <span className={styles.label}>
                    {step}. {label}
                  </span>
                  <span className={styles.statusText}>{statusText}</span>
                </Link>
              )}
              {index < WORKFLOW_STEPS.length - 1 && (
                <span className={styles.separator} aria-hidden="true">
                  /
                </span>
              )}
            </li>
          );
        })}
      </ol>
    </nav>
  );
};

export default WorkflowNav;
