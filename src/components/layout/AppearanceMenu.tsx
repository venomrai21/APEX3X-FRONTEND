import React, { useEffect, useRef, useState } from 'react';
import { Settings, Sun, Moon, Layers } from 'lucide-react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { ThemeMode, useApp } from '../../context/AppContext';

const THEME_OPTIONS: Array<{
  id: ThemeMode;
  label: string;
  description: string;
  icon: React.FC<{ className?: string }>;
  swatches: string[];
}> = [
  { id: 'light', label: 'Light', description: 'Cloud white & emerald', icon: Sun, swatches: ['#F7F8F6', '#FFFFFF', '#087F5B', '#8BAE9D'] },
  { id: 'dark', label: 'Dark', description: 'Midnight navy & champagne gold', icon: Moon, swatches: ['#101A2C', '#1C2A40', '#D6B46A', '#4D9A91'] },
  { id: 'premium', label: 'Premium', description: 'Obsidian & electric cyan', icon: Layers, swatches: ['#101318', '#1B2028', '#00D4FF', '#557CBA'] },
];

export const AppearanceMenu: React.FC = () => {
  const { theme, setTheme } = useApp();
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const itemRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const reduceMotion = useReducedMotion();

  useEffect(() => {
    if (!open) return;
    const handlePointerDown = (event: PointerEvent) => {
      if (rootRef.current && !rootRef.current.contains(event.target as Node)) setOpen(false);
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        setOpen(false);
        triggerRef.current?.focus();
      }
    };
    document.addEventListener('pointerdown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('pointerdown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [open]);

  const handleRadioKeyDown = (event: React.KeyboardEvent<HTMLButtonElement>, index: number) => {
    let nextIndex = index;
    if (event.key === 'ArrowDown' || event.key === 'ArrowRight') nextIndex = (index + 1) % THEME_OPTIONS.length;
    else if (event.key === 'ArrowUp' || event.key === 'ArrowLeft') nextIndex = (index - 1 + THEME_OPTIONS.length) % THEME_OPTIONS.length;
    else if (event.key === 'Home') nextIndex = 0;
    else if (event.key === 'End') nextIndex = THEME_OPTIONS.length - 1;
    else return;
    event.preventDefault();
    setTheme(THEME_OPTIONS[nextIndex].id);
    itemRefs.current[nextIndex]?.focus();
  };

  return (
    <div ref={rootRef} className="relative">
      <button
        ref={triggerRef}
        type="button"
        onClick={() => setOpen(value => !value)}
        aria-label="Appearance settings"
        aria-haspopup="true"
        aria-expanded={open}
        aria-controls="apex-appearance-panel"
        title="Appearance"
        className={`inline-flex h-8 w-8 items-center justify-center rounded-[var(--radius-sm)] border transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ring-brand)] ${open ? 'bg-[var(--accent-soft)] border-[var(--border-strong)] text-[var(--accent)]' : 'bg-[var(--surface)] border-[var(--border)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:border-[var(--border-strong)]'}`}
      >
        <Settings className={`w-4 h-4 transition-transform duration-200 ${open ? 'rotate-45' : ''}`} aria-hidden="true" />
      </button>
      <AnimatePresence>
        {open && (
          <motion.div
            id="apex-appearance-panel"
            role="dialog"
            aria-label="Appearance"
            initial={reduceMotion ? false : { opacity: 0, y: -6, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={reduceMotion ? undefined : { opacity: 0, y: -4, scale: 0.98 }}
            transition={reduceMotion ? { duration: 0 } : { duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
            className="absolute right-0 top-full mt-2 w-72 max-w-[calc(100vw-1.5rem)] rounded-[var(--radius-md)] border border-[var(--border)] bg-[var(--surface-elevated)] p-2 shadow-[var(--shadow-popover)] z-50"
          >
            <div className="px-2.5 pt-1.5 pb-2 border-b border-[var(--border-subtle)]">
              <p className="text-xs font-semibold text-[var(--text-primary)]">Appearance</p>
              <p className="text-[11px] text-[var(--text-muted)] mt-0.5">Select your visual theme</p>
            </div>
            <div role="radiogroup" aria-label="Theme selection" className="mt-2 space-y-1.5">
              {THEME_OPTIONS.map((option, index) => {
                const selected = theme === option.id;
                const Icon = option.icon;
                return (
                  <button
                    key={option.id}
                    ref={element => { itemRefs.current[index] = element; }}
                    type="button"
                    role="radio"
                    aria-checked={selected}
                    tabIndex={selected ? 0 : -1}
                    onClick={() => setTheme(option.id)}
                    onKeyDown={event => handleRadioKeyDown(event, index)}
                    className={`w-full flex items-center justify-between gap-3 rounded-[var(--radius-sm)] border px-2.5 py-2.5 text-left transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ring-brand)] ${selected ? 'border-[var(--border-strong)] bg-[var(--accent-soft)]' : 'border-transparent bg-transparent hover:bg-[var(--surface-2)] hover:border-[var(--border-subtle)]'}`}
                  >
                    <span className="flex min-w-0 items-center gap-2.5">
                      <span className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-[var(--radius-sm)] border ${selected ? 'border-[var(--accent)] bg-[var(--bg-brand)] text-[var(--text-on-brand)]' : 'border-[var(--border)] bg-[var(--surface)] text-[var(--text-secondary)]'}`} aria-hidden="true">
                        <Icon className="w-3.5 h-3.5" />
                      </span>
                      <span className="min-w-0">
                        <span className="flex items-center gap-2">
                          <span className={`text-xs font-semibold ${selected ? 'text-[var(--text-primary)]' : 'text-[var(--text-secondary)]'}`}>{option.label}</span>
                          <span className="inline-flex items-center gap-0.5" aria-hidden="true">
                            {option.swatches.map((hex, swatchIndex) => <span key={hex + swatchIndex} className="h-2.5 w-2.5 rounded-full border border-[var(--border)]" style={{ backgroundColor: hex }} />)}
                          </span>
                        </span>
                        <span className="block text-[10px] text-[var(--text-muted)] truncate mt-0.5">{option.description}</span>
                      </span>
                    </span>
                    <span aria-hidden="true" className={`relative inline-flex h-5 w-9 shrink-0 items-center rounded-full border ${selected ? 'bg-[var(--bg-brand)] border-[var(--bg-brand)]' : 'bg-[var(--surface-sunken)] border-[var(--border)]'}`}>
                      <span className={`inline-block h-3.5 w-3.5 rounded-full transition-transform duration-150 ${selected ? 'translate-x-[18px] bg-[var(--text-on-brand)]' : 'translate-x-[2px] bg-[var(--text-muted)]'}`} />
                    </span>
                  </button>
                );
              })}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
