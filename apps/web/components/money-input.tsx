"use client";
import { useLayoutEffect, useRef, useState } from "react";
import { formatMoneyInput, moneyCaretPosition, moneyDigits, moneyInputError } from "@/lib/money-input";

export function MoneyInput({
  name,
  defaultValue,
  required = false,
  onValueChange,
}: {
  name: string;
  defaultValue?: string | number;
  required?: boolean;
  onValueChange?: (digits: string) => void;
}) {
  const [value, setValue] = useState(() => formatMoneyInput(String(defaultValue ?? "")));
  const inputRef = useRef<HTMLInputElement>(null);
  const caret = useRef<number | null>(null);
  useLayoutEffect(() => {
    const input = inputRef.current;
    if (!input) return;
    input.setCustomValidity(moneyInputError(value));
    if (caret.current != null) {
      input.setSelectionRange(caret.current, caret.current);
      caret.current = null;
    }
  }, [value]);

  return (
    <>
      <input
        ref={inputRef}
        className="input"
        type="text"
        inputMode="numeric"
        autoComplete="off"
        required={required}
        value={value}
        onChange={(event) => {
          const input = event.currentTarget;
          const entered = input.value;
          const next = formatMoneyInput(entered);
          const selection = input.selectionStart ?? entered.length;
          const position = /^\d*$/.test(moneyDigits(entered))
            ? moneyCaretPosition(next, moneyDigits(entered.slice(0, selection)).length)
            : selection;
          input.setCustomValidity(moneyInputError(next));
          caret.current = position;
          setValue(next);
          onValueChange?.(moneyDigits(next));
          // Removing only a comma can leave state unchanged; restore the display and caret too.
          if (next === value) {
            input.value = next;
            input.setSelectionRange(position, position);
            caret.current = null;
          }
        }}
        onKeyDown={(event) => {
          const input = event.currentTarget;
          const start = input.selectionStart;
          if (start == null || start !== input.selectionEnd) return;
          if (event.key === "Backspace" && input.value[start - 1] === ",")
            input.setSelectionRange(start - 1, start - 1);
          else if (event.key === "Delete" && input.value[start] === ",")
            input.setSelectionRange(start + 1, start + 1);
        }}
      />
      <input type="hidden" name={name} value={moneyDigits(value)} />
    </>
  );
}
