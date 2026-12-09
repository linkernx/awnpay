"use client";

import { useEffect, useRef, useState, type ChangeEvent } from "react";

const TYPES = ["image/png", "image/jpeg", "image/webp"];

/** Order screenshot picker with preview and clear size / type errors. */
export function ScreenshotInput({
  name,
  maxBytes,
  labels,
}: {
  name: string;
  maxBytes: number;
  labels: { choose: string; change: string; hint: string; tooBig: string; badType: string };
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [fileName, setFileName] = useState("");
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const form = inputRef.current?.form;
    if (!form) return;
    const onReset = () => {
      setPreview(null);
      setFileName("");
      setError(null);
    };
    form.addEventListener("reset", onReset);
    return () => form.removeEventListener("reset", onReset);
  }, []);

  useEffect(() => {
    return () => {
      if (preview) URL.revokeObjectURL(preview);
    };
  }, [preview]);

  function onChange(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    setError(null);
    if (!file) {
      setPreview(null);
      setFileName("");
      return;
    }
    if (!TYPES.includes(file.type) || file.size > maxBytes) {
      setError(TYPES.includes(file.type) ? labels.tooBig : labels.badType);
      event.target.value = "";
      setPreview(null);
      setFileName("");
      return;
    }
    setFileName(file.name);
    setPreview(URL.createObjectURL(file));
  }

  return (
    <div>
      <label className="flex cursor-pointer items-center gap-3 rounded-xl border-2 border-dashed border-slate-300 bg-slate-50 p-3 transition hover:border-awn-400 hover:bg-awn-50/40">
        {preview ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={preview} alt="" className="h-16 w-16 rounded-lg bg-white object-cover shadow-sm" />
        ) : (
          <span className="inline-flex h-16 w-16 shrink-0 items-center justify-center rounded-lg bg-white text-awn-600 shadow-sm">
            <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden>
              <rect x="3" y="5" width="18" height="14" rx="2" />
              <circle cx="9" cy="10" r="1.6" />
              <path d="M21 16l-5-5-8 8" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </span>
        )}
        <span className="min-w-0 flex-1">
          <span className="block text-sm font-semibold text-awn-700">{preview ? labels.change : labels.choose}</span>
          <span className="block truncate text-xs text-slate-500">{fileName || labels.hint}</span>
        </span>
        <input ref={inputRef} type="file" name={name} accept="image/png,image/jpeg,image/webp" className="sr-only" onChange={onChange} />
      </label>
      {error ? (
        <p role="alert" className="mt-1.5 text-xs font-medium text-red-600">
          {error}
        </p>
      ) : null}
    </div>
  );
}
