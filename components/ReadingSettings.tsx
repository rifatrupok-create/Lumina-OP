"use client";

import React, { useState, useEffect } from "react";
import { createPortal } from "react-dom";
import { Settings, X } from "lucide-react";
import {
  loadReadingPreferences,
  saveReadingPreferences,
  type FontFamily,
  type ReadingPreferences,
} from "@/lib/preferences";

const FONT_OPTIONS: { value: FontFamily; label: string; description: string }[] = [
  { value: "system", label: "System UI", description: "Clean & fast (default)" },
  { value: "inter", label: "Inter", description: "Modern & highly readable" },
  { value: "serif", label: "Georgia", description: "Classic for long reading" },
  { value: "mono", label: "Monospace", description: "Technical / code-like" },
];

const DEFAULTS: ReadingPreferences = { fontFamily: "system", fontSize: 1.0 };

export function ReadingSettings() {
  const [isOpen, setIsOpen] = useState(false);
  // Prevents SSR mismatch — portal only runs client-side
  const [mounted, setMounted] = useState(false);
  const [prefs, setPrefs] = useState(() => loadReadingPreferences());

  useEffect(() => setMounted(true), []);

  useEffect(() => {
    saveReadingPreferences(prefs);
  }, [prefs]);

  // Lock body scroll while open
  useEffect(() => {
    if (isOpen) {
      document.body.style.overflow = "hidden";
    } else {
      document.body.style.overflow = "";
    }
    return () => { document.body.style.overflow = ""; };
  }, [isOpen]);

  const updateFont = (font: FontFamily) => setPrefs(p => ({ ...p, fontFamily: font }));
  const updateSize = (size: number) =>
    setPrefs(p => ({ ...p, fontSize: Math.max(0.85, Math.min(1.35, size)) }));

  // The modal is portalled to document.body so it escapes the header's
  // backdrop-filter stacking context (which would trap position:fixed otherwise).
  const modal = (
    <div
      className="fixed inset-0 bg-black/50 z-[400] flex items-end sm:items-center sm:justify-center sm:p-4"
      onClick={() => setIsOpen(false)}
    >
      <div
        className="bg-[var(--color-card)] border border-[var(--color-border)] rounded-t-3xl sm:rounded-3xl w-full sm:max-w-md max-h-[92vh] flex flex-col overflow-hidden shadow-2xl"
        onClick={e => e.stopPropagation()}
      >
        {/* Drag handle — mobile only */}
        <div className="sm:hidden flex justify-center pt-3 pb-1 shrink-0">
          <div className="w-10 h-1 rounded-full bg-[var(--color-border)]" />
        </div>

        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-[var(--color-border)] shrink-0">
          <div>
            <div className="font-semibold text-lg">Reading Preferences</div>
            <div className="text-sm text-[var(--color-muted)]">Customize text for any screen</div>
          </div>
          <button
            onClick={() => setIsOpen(false)}
            className="p-2.5 -mr-1.5 rounded-full hover:bg-[var(--color-border)] text-[var(--color-muted)] hover:text-[var(--color-text)] transition"
            aria-label="Close reading preferences"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Scrollable content */}
        <div className="overflow-y-auto px-6 py-6 flex-1">

          {/* Font Family */}
          <div className="mb-6">
            <div className="text-sm font-medium mb-3 text-[var(--color-muted)]">Font</div>
            <div className="grid grid-cols-2 gap-2.5">
              {FONT_OPTIONS.map(option => (
                <button
                  key={option.value}
                  onClick={() => updateFont(option.value)}
                  className={`p-3.5 rounded-2xl border text-left transition active:scale-[0.97] ${
                    prefs.fontFamily === option.value
                      ? "border-[var(--color-accent)] bg-[var(--color-accent)]/5"
                      : "border-[var(--color-border)] hover:border-[var(--color-accent)]/40"
                  }`}
                >
                  <div className="font-medium text-sm">{option.label}</div>
                  <div className="text-xs text-[var(--color-muted)] mt-0.5">{option.description}</div>
                </button>
              ))}
            </div>
          </div>

          {/* Font Size */}
          <div className="mb-4">
            <div className="flex items-center justify-between text-sm font-medium mb-3 text-[var(--color-muted)]">
              <span>Text Size</span>
              <span className="tabular-nums font-semibold text-[var(--color-text)]">
                {Math.round(prefs.fontSize * 100)}%
              </span>
            </div>

            <div className="flex items-center gap-3">
              <button
                onClick={() => updateSize(prefs.fontSize - 0.08)}
                className="min-w-[44px] h-11 rounded-xl border border-[var(--color-border)] hover:bg-[var(--color-border)] active:bg-[var(--color-border)] transition text-sm flex items-center justify-center"
                aria-label="Decrease text size"
              >
                A
              </button>

              <input
                type="range"
                min="0.85"
                max="1.35"
                step="0.02"
                value={prefs.fontSize}
                onChange={e => updateSize(parseFloat(e.target.value))}
                className="flex-1 accent-[var(--color-accent)] h-2"
              />

              <button
                onClick={() => updateSize(prefs.fontSize + 0.08)}
                className="min-w-[44px] h-11 rounded-xl border border-[var(--color-border)] hover:bg-[var(--color-border)] active:bg-[var(--color-border)] transition text-base font-bold flex items-center justify-center"
                aria-label="Increase text size"
              >
                A
              </button>
            </div>

            <div className="flex justify-between text-[10px] text-[var(--color-muted)] mt-1.5 px-1">
              <span>Smaller</span>
              <span>Larger</span>
            </div>
          </div>

          <p className="text-xs text-[var(--color-muted)] mt-4 leading-relaxed">
            Changes apply instantly and are remembered on this device.
          </p>

          <div className="mt-4 flex justify-end">
            <button
              onClick={() => {
                setPrefs(DEFAULTS);
                saveReadingPreferences(DEFAULTS);
              }}
              className="text-sm text-[var(--color-muted)] hover:text-red-500 px-3 py-1 transition"
            >
              Reset to defaults
            </button>
          </div>
        </div>

        {/* Done button — full-width on mobile only */}
        <div className="sm:hidden px-6 pb-6 pt-2 shrink-0 border-t border-[var(--color-border)]">
          <button
            onClick={() => setIsOpen(false)}
            className="w-full py-3.5 rounded-2xl bg-[var(--color-text)] text-[var(--color-card)] font-medium text-sm active:scale-[0.98] transition"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <>
      <button
        onClick={() => setIsOpen(true)}
        className="flex items-center gap-2 px-3 sm:px-3.5 h-9 text-sm rounded-full border border-[var(--color-border)] hover:bg-[var(--color-card)] active:bg-[var(--color-border)] transition"
        title="Reading preferences"
        aria-label="Open reading preferences"
      >
        <Settings className="w-4 h-4" />
        <span className="hidden sm:inline">Reading</span>
      </button>

      {/* Portal escapes the header's backdrop-filter stacking context */}
      {mounted && isOpen && createPortal(modal, document.body)}
    </>
  );
}
