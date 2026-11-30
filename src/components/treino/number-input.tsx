import { useEffect, useRef, useState } from "react";
export function NumericInput({
  value,
  onChange,
  label,
  decimal = false,
  className = "set-input",
}: {
  value: number;
  onChange: (value: number) => void;
  label: string;
  decimal?: boolean;
  className?: string;
}) {
  const formatted = () => String(Math.round(value * 10) / 10).replace(".", ",");
  const [draft, setDraft] = useState(formatted);
  const focused = useRef(false);
  useEffect(() => {
    if (!focused.current) setDraft(formatted());
  }, [value]);
  return (
    <input
      className={className}
      aria-label={label}
      inputMode={decimal ? "decimal" : "numeric"}
      value={draft}
      onFocus={() => {
        focused.current = true;
      }}
      onBlur={() => {
        focused.current = false;
        setDraft(formatted());
      }}
      onChange={(e) => {
        const text = e.target.value;
        if (!(decimal ? /^\d{0,5}([,.]\d{0,2})?$/ : /^\d{0,3}$/).test(text)) return;
        setDraft(text);
        const n = Number(text.replace(",", "."));
        if (Number.isFinite(n) && n >= 0) onChange(n);
      }}
    />
  );
}
