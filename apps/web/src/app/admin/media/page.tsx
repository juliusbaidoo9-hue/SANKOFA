"use client";

import { useState } from "react";
import { MediaSearch, MediaThumb, useMediaLibrary } from "../_components/MediaGrid";
import { MediaUploadForm } from "../_components/MediaUploadForm";
import { ApiError, apiFetch } from "../_lib/api";
import { formatDateTime } from "../_lib/labels";
import { useMe, useSession } from "../_lib/session";

export default function MediaPage() {
  const me = useMe();
  const { getToken } = useSession();
  const [refresh, setRefresh] = useState(0);
  const [flash, setFlash] = useState<{ tone: string; text: string } | null>(null);
  const lib = useMediaLibrary(refresh);
  const pages = lib.data ? Math.max(1, Math.ceil(lib.data.total / lib.data.pageSize)) : 1;

  async function remove(id: string) {
    try {
      await apiFetch(getToken, `/admin/media/${id}`, { method: "DELETE" });
      setFlash({ tone: "ok", text: "Photo deleted." });
      setRefresh((r) => r + 1);
    } catch (e) {
      setFlash({ tone: "error", text: e instanceof ApiError ? e.message : "Couldn't delete it." });
    }
  }

  return (
    <>
      <div className="cms-head">
        <div>
          <h1>Photos</h1>
          <p className="cms-sub">
            Real, licensed photos of African businesses and places for cards. No AI-generated or
            stock-looking images. Every photo needs a credit and alt text.
          </p>
        </div>
      </div>

      {me.canEdit && (
        <section className="panel">
          <h2>Upload a photo</h2>
          <MediaUploadForm
            onUploaded={() => {
              setFlash({ tone: "ok", text: "Photo uploaded." });
              setRefresh((r) => r + 1);
            }}
          />
        </section>
      )}

      {flash && <div className={`notice notice-${flash.tone}`}>{flash.text}</div>}
      {lib.error && <div className="notice notice-error">{lib.error}</div>}
      <MediaSearch value={lib.q} onChange={lib.setQ} />

      {lib.data && lib.data.items.length === 0 ? (
        <div className="empty">No photos yet.</div>
      ) : (
        <div className="media-grid">
          {lib.data?.items.map((a) => (
            <div className="media-tile" key={a.id}>
              <MediaThumb asset={a} />
              <div className="meta">
                <span className="alt">{a.alt}</span>
                <span className="muted">{a.credit}</span>
                <span className="muted">
                  {a.width}×{a.height} · {Math.round(a.bytes / 1024)} KB ·{" "}
                  {a.usedBy ? `on ${a.usedBy} card${a.usedBy > 1 ? "s" : ""}` : "not used"}
                </span>
                <span className="muted">
                  {a.uploadedBy ?? "Unknown"} · {formatDateTime(a.createdAt)}
                </span>
              </div>
              {me.canEdit && a.usedBy === 0 && (
                <div className="actions">
                  <button className="btn btn-sm btn-danger" onClick={() => void remove(a.id)}>
                    Delete
                  </button>
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      {lib.data && pages > 1 && (
        <div className="pager">
          <button
            className="btn btn-sm"
            disabled={lib.page <= 1}
            onClick={() => lib.setPage(lib.page - 1)}
          >
            Previous
          </button>
          <span className="muted">
            Page {lib.page} of {pages}
          </span>
          <button
            className="btn btn-sm"
            disabled={lib.page >= pages}
            onClick={() => lib.setPage(lib.page + 1)}
          >
            Next
          </button>
        </div>
      )}
    </>
  );
}
