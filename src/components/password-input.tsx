"use client";

import { Check, Eye, EyeOff, X } from "lucide-react";
import { useId, useState } from "react";

import {
  InputGroup,
  InputGroupAddon,
  InputGroupButton,
  InputGroupInput,
} from "@/components/ui/input-group";
import {
  Progress,
  ProgressLabel,
  ProgressValue,
} from "@/components/ui/progress";
import { cn } from "@/lib/utils";

export const PASSWORD_RULES = [
  { label: "Minimum 8 caractere", test: (value: string) => value.length >= 8 },
  {
    label: "O literă mare (A–Z)",
    test: (value: string) => /[A-Z]/.test(value),
  },
  {
    label: "O literă mică (a–z)",
    test: (value: string) => /[a-z]/.test(value),
  },
  { label: "O cifră (0–9)", test: (value: string) => /\d/.test(value) },
  {
    label: "Un caracter special (!@#…)",
    test: (value: string) => /[^A-Za-z0-9]/.test(value),
  },
] as const;

/** True when the password meets every rule in PASSWORD_RULES. */
export function isStrongPassword(value: string) {
  return PASSWORD_RULES.every((rule) => rule.test(value));
}

// Full class names (not built from parts) so Tailwind picks them up.
function strength(passed: number) {
  if (passed <= 2) {
    return {
      label: "Slabă",
      bar: "[&_[data-slot=progress-indicator]]:bg-brand",
      text: "text-brand",
    };
  }
  if (passed <= 4) {
    return {
      label: "Medie",
      bar: "[&_[data-slot=progress-indicator]]:bg-warning",
      text: "text-warning",
    };
  }
  return {
    label: "Puternică",
    bar: "[&_[data-slot=progress-indicator]]:bg-success",
    text: "text-success",
  };
}

type PasswordInputProps = Omit<
  React.ComponentProps<typeof InputGroupInput>,
  "type" | "value" | "onChange"
> & {
  value: string;
  onValueChange: (value: string) => void;
  /** Show the strength bar and the checklist of rules under the input. */
  showRequirements?: boolean;
  /** Extra classes for the InputGroup wrapper (height, radius, background). */
  groupClassName?: string;
};

/** Password field with a show/hide toggle and an optional strength meter. */
export function PasswordInput({
  value,
  onValueChange,
  showRequirements = false,
  groupClassName,
  id,
  ...props
}: PasswordInputProps) {
  const [visible, setVisible] = useState(false);
  const fallbackId = useId();
  const inputId = id ?? fallbackId;
  const requirementsId = `${inputId}-requirements`;

  const results = PASSWORD_RULES.map((rule) => ({
    label: rule.label,
    passed: rule.test(value),
  }));
  const passed = results.filter((result) => result.passed).length;
  const level = strength(passed);

  return (
    <div className="flex flex-col gap-3">
      <InputGroup className={groupClassName}>
        <InputGroupInput
          id={inputId}
          type={visible ? "text" : "password"}
          value={value}
          onChange={(event) => onValueChange(event.target.value)}
          aria-describedby={showRequirements ? requirementsId : undefined}
          {...props}
        />
        <InputGroupAddon align="inline-end" className="pr-2">
          <InputGroupButton
            size="icon-sm"
            className="rounded-full"
            onClick={() => setVisible((current) => !current)}
            aria-label={visible ? "Ascunde parola" : "Arată parola"}
            aria-pressed={visible}
            title={visible ? "Ascunde parola" : "Arată parola"}
          >
            {visible ? <EyeOff /> : <Eye />}
          </InputGroupButton>
        </InputGroupAddon>
      </InputGroup>

      {showRequirements && (
        <div id={requirementsId} className="flex flex-col gap-3">
          <Progress
            value={value ? (passed / PASSWORD_RULES.length) * 100 : 0}
            // a fixed locale: the server and the browser must format the
            // percentage the same way ("0 %"), or hydration fails
            locale="ro-RO"
            getAriaValueText={(percent) =>
              value ? `${percent}, ${level.label}` : percent
            }
            aria-label="Puterea parolei"
            className={cn("gap-1.5", level.bar)}
          >
            <ProgressLabel className="text-xs text-muted-foreground">
              Puterea parolei
            </ProgressLabel>
            <ProgressValue
              className={cn("text-xs font-semibold", value && level.text)}
            >
              {() => (value ? level.label : "—")}
            </ProgressValue>
          </Progress>

          <ul
            className="grid gap-1.5 text-xs sm:grid-cols-2"
            aria-live="polite"
          >
            {results.map((result) => (
              <li
                key={result.label}
                className={cn(
                  "flex items-center gap-1.5 transition-colors",
                  result.passed ? "text-success" : "text-muted-foreground",
                )}
              >
                {result.passed ? (
                  <Check className="size-3.5 shrink-0" aria-hidden />
                ) : (
                  <X className="size-3.5 shrink-0" aria-hidden />
                )}
                <span>
                  {result.label}
                  <span className="sr-only">
                    {result.passed ? " – îndeplinit" : " – lipsește"}
                  </span>
                </span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
