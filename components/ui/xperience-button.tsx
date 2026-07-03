import * as React from "react";
import { Loader2 } from "lucide-react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

// XperienceButton — the product action button, themed by the semantic tokens so
// it reads correctly in Obsidian, Dawn and Midnight. Variants:
//  - primary   coral -> warm-orange, strong but not neon
//  - secondary transparent surface with a clear border
//  - ghost     text-led, pairs with a trailing arrow
//  - signal    reserved high-value action; spectral border, animated on
//              hover/focus/active only (see .xp-btn-signal in globals.css)
// Standards: >=44px target (default), visible focus, disabled + loading states,
// trailing icon shifts only on hover (motion-safe).
const xperienceButtonVariants = cva(
  "group/xbtn relative inline-flex shrink-0 select-none items-center justify-center gap-2 font-medium whitespace-nowrap outline-none transition duration-150 ease-out will-change-transform focus-visible:ring-2 focus-visible:ring-[var(--focus-ring)] focus-visible:ring-offset-2 focus-visible:ring-offset-transparent active:scale-[0.98] motion-reduce:active:scale-100 disabled:pointer-events-none disabled:opacity-50 [&_svg]:pointer-events-none [&_svg]:shrink-0",
  {
    variants: {
      variant: {
        primary: "xp-btn-primary shadow-sm",
        secondary:
          "border-border-strong text-foreground hover:bg-surface-muted border bg-transparent",
        ghost: "text-foreground hover:text-accent-coral bg-transparent",
        signal: "xp-btn-signal border border-transparent",
      },
      size: {
        sm: "h-9 gap-1.5 px-4 text-sm",
        md: "h-11 px-5 text-sm",
        lg: "h-12 px-6 text-[15px]",
      },
      pill: {
        true: "rounded-full",
        false: "rounded-lg",
      },
    },
    defaultVariants: { variant: "primary", size: "md", pill: false },
  },
);

export interface XperienceButtonProps
  extends Omit<React.ButtonHTMLAttributes<HTMLButtonElement>, "color">,
    VariantProps<typeof xperienceButtonVariants> {
  loading?: boolean;
  /** Icon rendered before the label (icon-led buttons). */
  leadingIcon?: React.ReactNode;
  /** Icon rendered after the label; shifts a little on hover. */
  trailingIcon?: React.ReactNode;
}

export const XperienceButton = React.forwardRef<HTMLButtonElement, XperienceButtonProps>(
  function XperienceButton(
    { className, variant, size, pill, loading = false, leadingIcon, trailingIcon, disabled, children, type, ...props },
    ref,
  ) {
    return (
      <button
        ref={ref}
        type={type ?? "button"}
        data-slot="xperience-button"
        disabled={disabled || loading}
        aria-busy={loading || undefined}
        className={cn(xperienceButtonVariants({ variant, size, pill }), className)}
        style={{ touchAction: "manipulation" }}
        {...props}
      >
        {loading ? (
          <Loader2 className="h-4 w-4 animate-spin" aria-hidden />
        ) : (
          leadingIcon && <span className="inline-flex">{leadingIcon}</span>
        )}
        {children}
        {trailingIcon && !loading && (
          <span className="inline-flex transition-transform duration-200 motion-safe:group-hover/xbtn:translate-x-0.5">
            {trailingIcon}
          </span>
        )}
      </button>
    );
  },
);
