import { Search, X } from "lucide-react";
import * as React from "react";
import { cn } from "@/lib/utils";

export interface ComponentSearchProps
  extends Omit<React.InputHTMLAttributes<HTMLInputElement>, "size"> {
  onClear?: () => void;
  showClear?: boolean;
  containerClassName?: string;
}

const ComponentSearch = React.forwardRef<HTMLInputElement, ComponentSearchProps>(
  (
    {
      className,
      containerClassName,
      onClear,
      showClear = false,
      type = "text",
      ...props
    },
    ref
  ) => {
    return (
      <div
        className={cn(
          "group relative flex h-[38px] w-full items-center rounded-lg border border-slate-200 bg-white px-3 transition-[border-color,box-shadow] duration-150 ease-out focus-within:border-[#D95F18]/70 focus-within:ring-2 focus-within:ring-[#DCEFE6]",
          containerClassName
        )}
      >
        <Search
          className="mr-2 h-4 w-4 shrink-0 text-slate-400 transition-colors duration-150 group-focus-within:text-[#D95F18]"
          aria-hidden="true"
        />
        <input
          ref={ref}
          type={type}
          className={cn(
            "h-full w-full min-w-0 bg-transparent text-[13px] font-normal text-slate-900 placeholder:text-slate-400 focus:outline-none disabled:cursor-not-allowed disabled:opacity-50",
            showClear && "pr-6",
            className
          )}
          {...props}
        />
        {showClear && onClear && (
          <button
            type="button"
            onClick={onClear}
            aria-label="Clear search"
            className="absolute right-2 inline-flex h-5 w-5 items-center justify-center rounded text-zinc-400 transition-colors duration-150 hover:bg-zinc-100 hover:text-zinc-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D95F18]/30"
          >
            <X className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        )}
      </div>
    );
  }
);

ComponentSearch.displayName = "ComponentSearch";

export { ComponentSearch };
