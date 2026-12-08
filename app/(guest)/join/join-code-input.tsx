"use client";

import { useState } from "react";
import { fieldControlClass } from "@/components/ff/field";
import { formatJoinCodeInput } from "@/lib/join-code/code";
import { cn } from "@/lib/utils";

/**
 * Formats as the guest types (`K7Q-M4X`). Without JavaScript it is an ordinary text input and
 * the server tidies the value instead, so older phones still work.
 */
export function JoinCodeInput({ defaultValue, invalid, describedBy }: { defaultValue: string; invalid: boolean; describedBy?: string }) {
  const [value, setValue] = useState(defaultValue);
  return (
    <input
      id="code"
      name="code"
      type="text"
      inputMode="text"
      autoCapitalize="characters"
      autoCorrect="off"
      autoComplete="off"
      spellCheck={false}
      enterKeyHint="go"
      maxLength={9}
      required
      value={value}
      onChange={(e) => setValue(formatJoinCodeInput(e.target.value))}
      placeholder="K7Q-M4X"
      aria-invalid={invalid || undefined}
      aria-describedby={describedBy}
      className={cn(
        fieldControlClass,
        "h-14 px-4 text-center font-sans text-[24px] font-bold tracking-[0.18em] tabular-nums uppercase",
      )}
    />
  );
}
