import { useTheme } from "@/hooks/useTheme";
import { cn } from "@/lib/utils";
import { APP_NAME } from "@/utils/constants";

export type LogoVariant = "icon" | "lockup";
export type LogoSize = "xs" | "sm" | "md" | "lg" | "xl";
export type LogoTone = "dark" | "light";

export interface LogoProps {
  className?: string;
  /** "lockup" renders icon + "VELORIX SENTINEL" wordmark; "icon" renders the VS monogram only. */
  variant?: LogoVariant;
  /** Backwards-compatible alias: setting showWordmark={false} selects variant="icon". */
  showWordmark?: boolean;
  size?: LogoSize;
  /** Contrast polarity: "dark" (off-white + crimson on dark surfaces) or "light" (charcoal + crimson on light surfaces). */
  tone?: LogoTone;
  /** Decorative usage hides the mark and label from assistive technology (aria-hidden="true", alt=""). */
  decorative?: boolean;
  /** Accessible name / alt text override (defaults to "Velorix Sentinel"). */
  label?: string;
}

const sizeMap = {
  xs: { img: "size-6", text: "text-sm", gap: "gap-2" },
  sm: { img: "size-8", text: "text-base", gap: "gap-2.5" },
  md: { img: "size-9 sm:size-10", text: "text-base sm:text-lg", gap: "gap-2.5 sm:gap-3" },
  lg: { img: "size-12", text: "text-xl sm:text-2xl", gap: "gap-3" },
  xl: { img: "size-14", text: "text-2xl sm:text-3xl", gap: "gap-3.5" },
} as const;

export function Logo({
  className,
  variant,
  showWordmark = true,
  size = "md",
  tone,
  decorative = false,
  label = APP_NAME,
}: LogoProps) {
  const { resolvedTheme } = useTheme();
  const effectiveTone: LogoTone = tone ?? resolvedTheme;
  const effectiveVariant: LogoVariant = variant ?? (showWordmark === false ? "icon" : "lockup");
  const scale = sizeMap[size];
  const iconSrc =
    effectiveTone === "light" ? "/brand/vs-icon-dark-on-light.png" : "/brand/vs-icon.svg";

  return (
    <span
      className={cn("inline-flex max-w-full min-w-0 items-center", scale.gap, className)}
      aria-hidden={decorative ? "true" : undefined}
    >
      <img
        src={iconSrc}
        alt={decorative ? "" : label}
        aria-hidden={decorative ? "true" : undefined}
        decoding="async"
        className={cn("shrink-0 object-contain select-none", scale.img)}
      />
      {effectiveVariant === "lockup" && (
        <span
          aria-hidden="true"
          className={cn(
            "min-w-0 truncate font-display font-bold tracking-tight uppercase",
            scale.text,
            effectiveTone === "light" ? "text-[#12151A]" : "text-[#F4F3EE]",
          )}
        >
          Velorix{" "}
          <span className={effectiveTone === "light" ? "text-[#C71631]" : "text-primary-bright"}>
            Sentinel
          </span>
        </span>
      )}
    </span>
  );
}
