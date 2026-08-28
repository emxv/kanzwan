"use client";

import { useEffect, useId, useRef, useState, type ReactNode } from "react";

export interface DropdownOption<T> {
  value: T;
  label: ReactNode;
}

/**
 * Custom-styled replacement for a native <select> — browsers render the
 * native option list with unstyleable OS chrome, which reads as dated next
 * to the rest of the UI. This is a plain button + floating listbox with
 * basic keyboard support (Arrow keys, Enter/Space, Escape, outside-click).
 *
 * `className` sizes the outer wrapper; it does NOT widen the inner
 * `<button>`, since the button has no width of its own by default (most
 * call sites — the quantity picker, the currency switcher — want it
 * content-sized). To make the visible control actually fill its container
 * (e.g. to match a field next to it), pass `buttonClassName="w-full"` too.
 *
 * `renderTrigger` lets the collapsed button show something different from
 * the option's own `label` (e.g. the currency switcher shows a full name +
 * symbol per option in the open list, but only the symbol once collapsed).
 * Defaults to the selected option's `label`, unchanged from before.
 */
export function Dropdown<T>({
  value,
  options,
  onChange,
  ariaLabel,
  className = "",
  buttonClassName = "",
  renderTrigger,
}: {
  value: T;
  options: DropdownOption<T>[];
  onChange: (value: T) => void;
  ariaLabel?: string;
  className?: string;
  buttonClassName?: string;
  renderTrigger?: (selected: DropdownOption<T> | undefined) => ReactNode;
}) {
  const [open, setOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(() => Math.max(0, options.findIndex((o) => o.value === value)));
  const rootRef = useRef<HTMLDivElement>(null);
  const listId = useId();

  useEffect(() => {
    if (!open) return;
    function handleClick(e: MouseEvent) {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClick);
    return () => document.removeEventListener("mousedown", handleClick);
  }, [open]);

  const selectedIndex = options.findIndex((o) => o.value === value);
  const selected = options[selectedIndex];

  function selectOption(index: number) {
    const opt = options[index];
    if (opt) onChange(opt.value);
    setOpen(false);
  }

  function handleKeyDown(e: React.KeyboardEvent) {
    if (!open) {
      if (e.key === "ArrowDown" || e.key === "ArrowUp" || e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        setActiveIndex(selectedIndex >= 0 ? selectedIndex : 0);
        setOpen(true);
      }
      return;
    }
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setActiveIndex((i) => Math.min(options.length - 1, i + 1));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActiveIndex((i) => Math.max(0, i - 1));
    } else if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      selectOption(activeIndex);
    } else if (e.key === "Escape") {
      e.preventDefault();
      setOpen(false);
    }
  }

  return (
    <div ref={rootRef} className={`relative ${className}`}>
      <button
        type="button"
        onClick={() => {
          setActiveIndex(selectedIndex >= 0 ? selectedIndex : 0);
          setOpen((o) => !o);
        }}
        onKeyDown={handleKeyDown}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={listId}
        aria-label={ariaLabel}
        className={`flex items-center justify-between gap-2 rounded-lg border border-border bg-surface px-3.5 py-2.5 text-sm shadow-sm transition-colors hover:border-brand focus:outline-none focus:ring-2 focus:ring-brand/40 ${buttonClassName}`}
      >
        <span>{renderTrigger ? renderTrigger(selected) : selected?.label}</span>
        <svg
          aria-hidden="true"
          viewBox="0 0 24 24"
          className={`h-4 w-4 shrink-0 text-muted transition-transform duration-150 ${open ? "rotate-180" : ""}`}
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
        >
          <path strokeLinecap="round" strokeLinejoin="round" d="M6 9l6 6 6-6" />
        </svg>
      </button>

      {open && (
        <ul
          id={listId}
          role="listbox"
          aria-label={ariaLabel}
          className="absolute z-20 mt-2 max-h-60 min-w-full overflow-auto rounded-xl border border-border bg-surface p-1.5 shadow-lg"
        >
          {options.map((opt, i) => (
            <li
              key={String(opt.value)}
              role="option"
              aria-selected={opt.value === value}
              onMouseEnter={() => setActiveIndex(i)}
              onClick={() => selectOption(i)}
              className={`cursor-pointer whitespace-nowrap rounded-lg px-3 py-2.5 text-sm transition-colors ${
                opt.value === value
                  ? "bg-brand/10 font-medium text-brand-dark"
                  : i === activeIndex
                    ? "bg-background"
                    : ""
              }`}
            >
              {opt.label}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
