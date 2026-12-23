"use client";
import { useState } from "react";
import { Eye, EyeOff } from "lucide-react";
import { cn } from "@/lib/utils";

type Props = Omit<React.ComponentProps<"input">, "placeholder"> & { label: string; id: string; invalid?: boolean };

/**
 * Outlined text field whose label sits inside like a placeholder and moves up
 * into the border when the field is focused or filled.
 * The input keeps a blank placeholder so `:placeholder-shown` tells us whether it is empty.
 */
export function FloatingInput({ label, id, className, invalid, type = "text", ...props }: Props) {
  const isPassword = type === "password";
  const [shown, setShown] = useState(false);
  const Icon = shown ? EyeOff : Eye;
  return (
    <div className="relative">
      <input
        id={id}
        type={isPassword && shown ? "text" : type}
        placeholder=" "
        aria-invalid={invalid || undefined}
        {...(isPassword ? { autoCapitalize: "none", autoCorrect: "off", spellCheck: false } : {})}
        {...props}
        className={cn(
          "peer block h-14 w-full rounded-lg border border-input bg-card px-4 text-[15px] text-foreground outline-none transition-[border-color,box-shadow]",
          "hover:border-muted-foreground/60 focus:border-primary focus:ring-1 focus:ring-primary",
          "aria-[invalid=true]:border-destructive aria-[invalid=true]:focus:ring-destructive",
          isPassword && "pr-12",
          className,
        )}
      />
      <label
        htmlFor={id}
        className={cn(
          "pointer-events-none absolute left-3 top-1/2 max-w-[calc(100%-2rem)] -translate-y-1/2 truncate bg-card px-1 text-[15px] leading-none text-muted-foreground transition-all duration-150 motion-reduce:transition-none",
          "peer-focus:top-0 peer-focus:text-[12.5px] peer-focus:font-medium peer-focus:text-primary",
          "peer-[:not(:placeholder-shown)]:top-0 peer-[:not(:placeholder-shown)]:text-[12.5px] peer-[:not(:placeholder-shown)]:font-medium",
          "peer-autofill:top-0 peer-autofill:text-[12.5px]",
          "peer-aria-[invalid=true]:text-destructive",
        )}
      >
        {label}
      </label>
      {isPassword && (
        <button
          type="button"
          onClick={() => setShown((s) => !s)}
          aria-label={shown ? "পাসওয়ার্ড লুকান" : "পাসওয়ার্ড দেখুন"}
          aria-pressed={shown}
          aria-controls={id}
          className="absolute inset-y-0 right-0 flex w-12 items-center justify-center rounded-r-lg text-muted-foreground hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <Icon className="size-[19px]" aria-hidden />
        </button>
      )}
    </div>
  );
}
