"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, type DragEvent } from "react";

type Labels = {
  drop: string;
  formats: string;
  uploadBtn: string;
  uploading: string;
  clear: string;
  remove: string;
  removing: string;
  confirmRemove: string;
  saved: string;
  removed: string;
  badType: string;
  tooBig: string;
  failed: string;
};
type Message = { type: "ok" | "error"; text: string } | null;
const MAX_BYTES = 8 * 1024 * 1024;

export function LogoUploader({ canRemove, labels }: { canRemove: boolean; labels: Labels }) {
  const router = useRouter();
  const inputRef = useRef<HTMLInputElement>(null);
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [busy, setBusy] = useState<"upload" | "delete" | null>(null);
  const [message, setMessage] = useState<Message>(null);
  const [dragging, setDragging] = useState(false);

  useEffect(() => {
    return () => {
      if (preview) URL.revokeObjectURL(preview);
    };
  }, [preview]);

  function choose(next: File | null) {
    setMessage(null);
    if (!next) return;
    if (!next.type.startsWith("image/")) return setMessage({ type: "error", text: labels.badType });
    if (next.size > MAX_BYTES) return setMessage({ type: "error", text: labels.tooBig });
    setFile(next);
    setPreview(URL.createObjectURL(next));
  }

  function clear() {
    setFile(null);
    setPreview(null);
    if (inputRef.current) inputRef.current.value = "";
  }

  async function send(kind: "upload" | "delete") {
    setBusy(kind);
    setMessage(null);
    try {
      let init: RequestInit = { method: "DELETE" };
      if (kind === "upload" && file) {
        const body = new FormData();
        body.append("file", file, file.name);
        init = { method: "POST", body };
      }
      const res = await fetch("/api/admin/brand/logo", { ...init, credentials: "same-origin" });
      const data = (await res.json().catch(() => ({}))) as { error?: string };
      if (!res.ok) throw new Error(data.error || labels.failed);
      setMessage({ type: "ok", text: kind === "delete" ? labels.removed : labels.saved });
      if (kind === "upload") clear();
      router.refresh();
    } catch (error) {
      setMessage({ type: "error", text: error instanceof Error ? error.message : labels.failed });
    } finally {
      setBusy(null);
    }
  }

  function onDrop(event: DragEvent<HTMLLabelElement>) {
    event.preventDefault();
    setDragging(false);
    choose(event.dataTransfer.files?.[0] ?? null);
  }

  return (
    <div className="space-y-4">
      {message ? (
        <div
          role={message.type === "error" ? "alert" : "status"}
          className={`rounded-xl border px-4 py-3 text-sm ${message.type === "error" ? "border-red-200 bg-red-50 text-red-700" : "border-awn-200 bg-awn-50 text-awn-800"}`}
        >
          {message.text}
        </div>
      ) : null}
      <label
        onDragOver={(e) => {
          e.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={onDrop}
        className={`flex cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed px-6 py-8 text-center transition ${
          dragging ? "border-awn-500 bg-awn-50" : "border-slate-300 bg-slate-50 hover:border-awn-400 hover:bg-awn-50/40"
        }`}
      >
        <input ref={inputRef} type="file" accept="image/png,image/jpeg,image/webp,image/svg+xml" className="sr-only" onChange={(e) => choose(e.target.files?.[0] ?? null)} />
        {preview ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={preview} alt="" className="max-h-40 w-auto rounded-lg bg-white object-contain p-2 shadow-sm" />
        ) : (
          <>
            <p className="text-sm font-semibold text-slate-800">{labels.drop}</p>
            <p className="mt-1 text-xs text-slate-500">{labels.formats}</p>
          </>
        )}
        {file ? <p className="mt-3 text-xs text-slate-600">{file.name}</p> : null}
      </label>
      <div className="flex flex-wrap gap-3">
        <button type="button" className="btn btn-primary" disabled={!file || busy !== null} onClick={() => send("upload")}>
          {busy === "upload" ? labels.uploading : labels.uploadBtn}
        </button>
        {file ? (
          <button type="button" className="btn btn-ghost" disabled={busy !== null} onClick={clear}>
            {labels.clear}
          </button>
        ) : null}
        {canRemove ? (
          <button
            type="button"
            className="btn btn-outline ml-auto"
            disabled={busy !== null}
            onClick={() => {
              if (window.confirm(labels.confirmRemove)) send("delete");
            }}
          >
            {busy === "delete" ? labels.removing : labels.remove}
          </button>
        ) : null}
      </div>
    </div>
  );
}
