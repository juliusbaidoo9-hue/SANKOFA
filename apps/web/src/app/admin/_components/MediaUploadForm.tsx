"use client";

import { useState } from "react";
import { MAX_IMAGE_UPLOAD_BYTES, type MediaAsset } from "@sankofa/contracts";
import { ApiError, apiFetch } from "../_lib/api";
import { useSession } from "../_lib/session";

/** Upload one photo with its credit, alt text and licence confirmation (editorial rule 6). */
export function MediaUploadForm({ onUploaded }: { onUploaded: (asset: MediaAsset) => void }) {
  const { getToken } = useSession();
  const [file, setFile] = useState<File | null>(null);
  const [credit, setCredit] = useState("");
  const [alt, setAlt] = useState("");
  const [licensed, setLicensed] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string[] | null>(null);
  const [inputKey, setInputKey] = useState(0);

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    if (!file) return;
    if (file.size > MAX_IMAGE_UPLOAD_BYTES)
      return setError(["That photo is over 8 MB. Use a smaller one."]);
    const form = new FormData();
    form.set("file", file);
    form.set("credit", credit);
    form.set("alt", alt);
    if (licensed) form.set("confirmLicensed", "true");
    setBusy(true);
    setError(null);
    try {
      const asset = await apiFetch<MediaAsset>(getToken, "/admin/media", { method: "POST", form });
      onUploaded(asset);
      setFile(null);
      setCredit("");
      setAlt("");
      setLicensed(false);
      setInputKey((k) => k + 1);
    } catch (e) {
      setError(e instanceof ApiError && e.lines.length ? e.lines : [(e as Error).message]);
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit}>
      {error && (
        <div className="notice notice-error" role="alert">
          {error.map((l) => (
            <div key={l}>{l}</div>
          ))}
        </div>
      )}
      <label className="field">
        <span>
          Photo <span className="hint">JPEG, PNG or WebP, up to 8 MB. Saved as a small WebP.</span>
        </span>
        <input
          key={inputKey}
          className="input"
          type="file"
          accept="image/jpeg,image/png,image/webp"
          required
          onChange={(e) => setFile(e.target.files?.[0] ?? null)}
        />
      </label>
      <div className="row">
        <label className="field">
          <span>
            Credit <span className="hint">photographer or source, and licence</span>
          </span>
          <input
            className="input"
            value={credit}
            maxLength={160}
            required
            placeholder="Photo: Ama Mensah / licensed"
            onChange={(e) => setCredit(e.target.value)}
          />
        </label>
        <label className="field">
          <span>
            Alt text <span className="hint">what the photo shows, for screen readers</span>
          </span>
          <input
            className="input"
            value={alt}
            maxLength={200}
            required
            placeholder="A trader arranging tomatoes at a market stall"
            onChange={(e) => setAlt(e.target.value)}
          />
        </label>
      </div>
      <label className="check">
        <input
          type="checkbox"
          checked={licensed}
          required
          onChange={(e) => setLicensed(e.target.checked)}
        />
        This is a real photo we are licensed to use (or public domain). It is not AI-generated.
      </label>
      <button className="btn btn-primary" disabled={busy || !file} style={{ marginTop: 8 }}>
        {busy ? "Uploading…" : "Upload photo"}
      </button>
    </form>
  );
}
