import * as React from "react"
import { Slot } from "@radix-ui/react-slot"
import { cva, type VariantProps } from "class-variance-authority"
import { Loader2 } from "lucide-react"

import { cn } from "@/lib/utils"

const buttonVariants = cva(
  "inline-flex items-center justify-center gap-1.5 whitespace-nowrap rounded-lg text-[13px] font-medium transition-[background-color,border-color,color,transform,box-shadow] duration-150 ease-out focus-visible:outline-none disabled:pointer-events-none disabled:bg-slate-100 disabled:text-slate-400 disabled:border-slate-200 disabled:shadow-none [&_svg]:pointer-events-none [&_svg]:size-4 [&_svg]:shrink-0",
  {
    variants: {
      variant: {
        default:
          "bg-[#D95F18] text-white shadow-[0_1px_2px_rgba(154,61,9,0.22)] hover:bg-[#C25112] active:scale-[0.985] active:bg-[#AD470E] focus-visible:ring-2 focus-visible:ring-[#D95F18]/40 focus-visible:ring-offset-1",
        secondary:
          "border border-[#A9CDBD] bg-[#DCEFE6] text-[#1E293B] shadow-[0_1px_2px_rgba(15,23,42,0.03)] hover:bg-[#CDE5DA] hover:border-[#94BFA9] active:scale-[0.985] active:bg-[#C0DDD0] focus-visible:ring-2 focus-visible:ring-[#A9CDBD] focus-visible:ring-offset-1",
        outline:
          "border border-slate-200 bg-white text-[#374151] shadow-[0_1px_2px_rgba(15,23,42,0.04)] hover:bg-[#DCEFE6]/50 hover:border-[#A9CDBD] hover:text-[#1E293B] active:scale-[0.985] active:bg-[#DCEFE6]/80 focus-visible:ring-2 focus-visible:ring-[#A9CDBD] focus-visible:ring-offset-1",
        ghost:
          "bg-transparent text-[#374151] hover:bg-[#DCEFE6]/55 hover:text-[#1E293B] active:scale-[0.985] active:bg-[#DCEFE6]/80 focus-visible:ring-2 focus-visible:ring-[#A9CDBD]",
        destructive:
          "bg-red-600 text-white shadow-sm hover:bg-red-700 active:scale-[0.985] active:bg-red-800 focus-visible:ring-2 focus-visible:ring-red-500/40 focus-visible:ring-offset-1",
        link: "text-[#374151] underline decoration-[#A9CDBD] underline-offset-4 hover:text-[#1E293B] focus-visible:ring-2 focus-visible:ring-[#A9CDBD]",
      },
      size: {
        default: "h-9 px-3.5",
        sm: "h-8 px-3 text-xs",
        lg: "h-10 px-5 text-sm",
        icon: "h-9 w-9 p-0",
        "icon-sm": "h-8 w-8 p-0",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  }
)

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {
  asChild?: boolean
  loading?: boolean
}

const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, asChild = false, loading = false, disabled, children, ...props }, ref) => {
    const Comp = asChild ? Slot : "button"
    return (
      <Comp
        className={cn(buttonVariants({ variant, size, className }))}
        ref={ref}
        disabled={disabled || loading}
        aria-busy={loading || undefined}
        {...props}
      >
        {loading && <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />}
        {children}
      </Comp>
    )
  }
)
Button.displayName = "Button"

export { Button, buttonVariants }
