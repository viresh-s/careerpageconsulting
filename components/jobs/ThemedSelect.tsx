import {
  type KeyboardEvent,
  type ReactNode,
  useEffect,
  useId,
  useRef,
  useState,
} from 'react';
import { CaretDown, Check } from '@phosphor-icons/react';

interface ThemedSelectProps {
  id: string;
  value: string;
  options: readonly string[];
  placeholder: string;
  icon?: ReactNode;
  hasError?: boolean;
  onChange: (value: string) => void;
  onBlur?: () => void;
}

export default function ThemedSelect({
  id,
  value,
  options,
  placeholder,
  icon,
  hasError = false,
  onChange,
  onBlur,
}: ThemedSelectProps) {
  const [open, setOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(() => {
    const idx = options.indexOf(value);
    return idx >= 0 ? idx : 0;
  });
  const containerRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const listboxId = useId();

  useEffect(() => {
    if (!open) return;
    function handleOutsideClick(event: MouseEvent) {
      if (
        containerRef.current &&
        event.target instanceof Node &&
        !containerRef.current.contains(event.target)
      ) {
        setOpen(false);
        onBlur?.();
      }
    }
    document.addEventListener('mousedown', handleOutsideClick);
    return () => document.removeEventListener('mousedown', handleOutsideClick);
  }, [open, onBlur]);

  function openMenu() {
    const currentIdx = options.indexOf(value);
    setActiveIndex(currentIdx >= 0 ? currentIdx : 0);
    setOpen(true);
  }

  function selectOption(option: string) {
    onChange(option);
    setOpen(false);
    buttonRef.current?.focus();
  }

  function handleKeyDown(e: KeyboardEvent<HTMLButtonElement>) {
    if (!open) {
      if (
        e.key === 'ArrowDown' ||
        e.key === 'ArrowUp' ||
        e.key === 'Enter' ||
        e.key === ' '
      ) {
        e.preventDefault();
        openMenu();
      }
      return;
    }

    if (e.key === 'Escape') {
      e.preventDefault();
      setOpen(false);
      buttonRef.current?.focus();
    } else if (e.key === 'ArrowDown') {
      e.preventDefault();
      setActiveIndex((prev) => (prev + 1) % options.length);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActiveIndex((prev) => (prev - 1 + options.length) % options.length);
    } else if (e.key === 'Home') {
      e.preventDefault();
      setActiveIndex(0);
    } else if (e.key === 'End') {
      e.preventDefault();
      setActiveIndex(options.length - 1);
    } else if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      const target = options[activeIndex];
      if (target) selectOption(target);
    } else if (e.key === 'Tab') {
      setOpen(false);
    }
  }

  const activeOptionId = open ? `${listboxId}-opt-${activeIndex}` : undefined;

  return (
    <div
      ref={containerRef}
      className="group relative"
      onBlur={(e) => {
        if (
          e.relatedTarget instanceof Node &&
          containerRef.current?.contains(e.relatedTarget)
        ) {
          return;
        }
        if (open) setOpen(false);
        onBlur?.();
      }}
    >
      {icon && (
        <span
          aria-hidden="true"
          className={`pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 transition-colors ${
            open ? 'text-blue-700' : 'text-slate-400 group-focus-within:text-blue-700'
          }`}
        >
          {icon}
        </span>
      )}

      <button
        ref={buttonRef}
        id={id}
        type="button"
        role="combobox"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={listboxId}
        aria-activedescendant={activeOptionId}
        aria-invalid={hasError || undefined}
        onClick={() => (open ? setOpen(false) : openMenu())}
        onKeyDown={handleKeyDown}
        className={`flex h-10 w-full items-center justify-between rounded-xl border bg-white ${
          icon ? 'pl-10' : 'pl-3.5'
        } pr-10 text-left text-base sm:text-sm transition-all duration-150 cursor-pointer focus:outline-none focus:ring-4 ${
          hasError
            ? 'border-red-400 bg-red-50/20 focus:border-red-500 focus:ring-red-500/10'
            : open
              ? 'border-slate-900 ring-4 ring-blue-700/10'
              : 'border-slate-200 hover:border-slate-300 focus:border-slate-900 focus:ring-blue-700/10'
        }`}
      >
        <span className={`truncate ${value ? 'text-slate-900' : 'text-slate-400'}`}>
          {value || placeholder}
        </span>
      </button>

      <CaretDown
        size={16}
        aria-hidden="true"
        className={`pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 transition-all duration-150 ${
          open
            ? 'rotate-180 text-blue-700'
            : 'text-slate-500 group-focus-within:text-blue-700'
        }`}
      />

      {open && (
        <ul
          id={listboxId}
          role="listbox"
          tabIndex={-1}
          className="jobs-scroll overscroll-contain absolute left-0 right-0 top-[calc(100%+6px)] z-40 max-h-56 sm:max-h-60 overflow-y-auto rounded-2xl border border-slate-200 bg-white p-1.5 shadow-[0_20px_50px_-18px_rgba(7,66,201,0.28)]"
        >
          {options.map((option, index) => {
            const isSelected = option === value;
            const isActive = index === activeIndex;
            return (
              <li
                key={option}
                id={`${listboxId}-opt-${index}`}
                role="option"
                aria-selected={isSelected}
                onMouseEnter={() => setActiveIndex(index)}
                onMouseDown={(e) => {
                  e.preventDefault();
                  selectOption(option);
                }}
                className={`flex cursor-pointer items-center justify-between gap-2 rounded-xl px-3 py-2 text-[13px] transition-colors ${
                  isSelected
                    ? 'bg-blue-50 font-semibold text-blue-800'
                    : isActive
                      ? 'bg-slate-100 text-slate-900'
                      : 'text-slate-700 hover:bg-slate-100'
                }`}
              >
                <span className="truncate">{option}</span>
                {isSelected && (
                  <Check
                    size={14}
                    weight="bold"
                    className="shrink-0 text-blue-700"
                    aria-hidden="true"
                  />
                )}
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
