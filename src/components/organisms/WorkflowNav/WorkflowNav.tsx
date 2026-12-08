import Link from "next/link";
import { useRouter } from "next/router";
import { useCallback, useEffect, useRef, useState } from "react";
import { useIsomorphicLayoutEffect } from "@/hooks/useIsomorphicLayoutEffect";
import {
  NavigationMenu,
  NavigationMenuItem,
  NavigationMenuLink,
  NavigationMenuList,
} from "@/components/ui/navigation-menu";
import {
  getBlockingReason,
  getStageNavStatus,
  getWorkflowStepByPathname,
  type LifecycleRecord,
  WORKFLOW_STEPS,
} from "@/lifecycle";
import { cn } from "@/lib/utils";
import { useLifecycleStore } from "@/store/useLifecycleStore/useLifecycleStore";
import fonts from "@/utils/fonts";

interface WorkflowNavProps {
  record?: LifecycleRecord | null;
}

const WorkflowNav = ({ record: propRecord }: WorkflowNavProps) => {
  const { pathname } = useRouter();
  const storeRecord = useLifecycleStore((state) => state.record);
  const record = propRecord !== undefined ? propRecord : storeRecord;
  const activeStep = getWorkflowStepByPathname(pathname);

  const listRef = useRef<HTMLUListElement | null>(null);
  const itemRefs = useRef<Record<string, HTMLElement | null>>({});
  const [activePill, setActivePill] = useState<{
    left: number;
    width: number;
    visible: boolean;
  }>({ left: 0, width: 0, visible: false });

  const updateActivePill = useCallback(() => {
    const listEl = listRef.current;
    const activeEl = itemRefs.current[pathname];
    if (!listEl || !activeEl) {
      setActivePill((prev) =>
        prev.visible ? { ...prev, visible: false } : prev,
      );
      return;
    }

    const listRect = listEl.getBoundingClientRect();
    const activeRect = activeEl.getBoundingClientRect();
    const left = activeRect.left - listRect.left + listEl.scrollLeft;
    const width = activeRect.width;

    setActivePill({ left, width, visible: width > 0 });
  }, [pathname]);

  useIsomorphicLayoutEffect(() => {
    updateActivePill();
  }, [updateActivePill, record]);

  useEffect(() => {
    const listEl = listRef.current;
    if (!listEl || typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(() => updateActivePill());
    observer.observe(listEl);
    window.addEventListener("resize", updateActivePill);
    return () => {
      observer.disconnect();
      window.removeEventListener("resize", updateActivePill);
    };
  }, [updateActivePill]);

  return (
    <header
      className={cn(
        fonts.Inter.className,
        "relative z-40 flex h-12 w-full shrink-0 items-center justify-between gap-4 border-b border-zinc-200/80 bg-white px-4 sm:px-6",
      )}
    >
      {/* Left: Existing product brand */}
      <div className="flex shrink-0 items-center">
        <Link
          href="/"
          className="text-[15px] font-semibold tracking-[-0.02em] text-zinc-950 transition-colors duration-150 hover:text-zinc-700"
        >
          Plume
        </Link>
      </div>

      {/* Center: Grouped horizontal navigation (dead-center on desktop) */}
      <div className="min-w-0 flex-1 overflow-x-auto md:absolute md:left-1/2 md:flex-none md:-translate-x-1/2 md:overflow-visible">
        <NavigationMenu
          aria-label="Workflow navigation"
          className="mx-auto max-w-none justify-center"
        >
          <NavigationMenuList
            ref={listRef}
            className="relative flex w-max items-center gap-1 space-x-0"
          >
            <span
              aria-hidden="true"
              style={{
                width: `${activePill.width}px`,
                transform: `translateX(${activePill.left}px)`,
                opacity: activePill.visible ? 1 : 0,
              }}
              className="pointer-events-none absolute left-0 top-0 bottom-0 rounded-md bg-[#D95F18]/10 transition-[transform,width,opacity] duration-200 ease-out"
            />

            {WORKFLOW_STEPS.map(({ label, href }) => {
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

              return (
                <NavigationMenuItem
                  key={href}
                  ref={(el) => {
                    itemRefs.current[href] = el;
                  }}
                  className="relative z-10"
                >
                  {isBlocked ? (
                    <span
                      className="inline-flex h-8 select-none items-center rounded-md px-3 text-[13.5px] font-medium tracking-[-0.01em] text-zinc-400 cursor-not-allowed sm:px-3.5 sm:text-[14px]"
                      aria-disabled="true"
                      title={blockingReason ?? "Stage blocked"}
                    >
                      <span className="whitespace-nowrap">{label}</span>
                      <span className="sr-only">{statusText}</span>
                    </span>
                  ) : (
                    <Link href={href} legacyBehavior passHref>
                      <NavigationMenuLink
                        aria-current={isActive ? "step" : undefined}
                        className={cn(
                          "inline-flex h-8 items-center rounded-md px-3 text-[13.5px] font-medium tracking-[-0.01em] transition-colors duration-150 ease-out focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D95F18]/30 sm:px-3.5 sm:text-[14px]",
                          isActive
                            ? "text-[#9A3D09]"
                            : "text-zinc-600 hover:bg-[#D95F18]/[0.07] hover:text-zinc-950",
                        )}
                      >
                        <span className="whitespace-nowrap">{label}</span>
                        <span className="sr-only">{statusText}</span>
                      </NavigationMenuLink>
                    </Link>
                  )}
                </NavigationMenuItem>
              );
            })}
          </NavigationMenuList>
        </NavigationMenu>
      </div>

      {/* Right spacer */}
      <div className="hidden shrink-0 md:block" aria-hidden="true" />
    </header>
  );
};

export default WorkflowNav;
