"use client";

import { useState } from "react";
import type { CardImage } from "../_lib/card-form";
import { MediaSearch, MediaThumb, useMediaLibrary } from "./MediaGrid";
import { MediaUploadForm } from "./MediaUploadForm";

/** Card image field: shows the chosen photo, lets the editor pick from the library or upload. */
export function ImagePicker({
  value,
  disabled,
  onChange,
}: {
  value: CardImage | null;
  disabled: boolean;
  onChange: (image: CardImage | null) => void;
}) {
  const [open, setOpen] = useState(false);
  const [mode, setMode] = useState<"library" | "upload">("library");
  const [refresh, setRefresh] = useState(0);
  const lib = useMediaLibrary(refresh);

  return (
    <div className="field">
      <span>
        Photo <span className="hint">optional, shown at the top of the card</span>
      </span>
      {value ? (
        <div className="card-image">
          {/* eslint-disable-next-line @next/next/no-img-element -- chosen photo preview */}
          <img src={value.url} alt={value.alt} />
          <div>
            <div>{value.alt}</div>
            <div className="muted">{value.credit}</div>
            {!disabled && (
              <div className="workflow-actions">
                <button type="button" className="btn btn-sm" onClick={() => setOpen(!open)}>
                  Change photo
                </button>
                <button
                  type="button"
                  className="btn btn-sm btn-quiet btn-danger"
                  onClick={() => onChange(null)}
                >
                  Remove
                </button>
              </div>
            )}
          </div>
        </div>
      ) : (
        !disabled && (
          <button type="button" className="btn btn-sm" onClick={() => setOpen(!open)}>
            Add a photo
          </button>
        )
      )}

      {open && !disabled && (
        <div className="picker">
          <div className="tabs" role="tablist">
            <button
              type="button"
              role="tab"
              aria-selected={mode === "library"}
              onClick={() => setMode("library")}
            >
              From the library
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={mode === "upload"}
              onClick={() => setMode("upload")}
            >
              Upload new
            </button>
          </div>
          {mode === "upload" ? (
            <MediaUploadForm
              onUploaded={(a) => {
                onChange({ id: a.id, url: a.url, alt: a.alt, credit: a.credit });
                setRefresh((r) => r + 1);
                setOpen(false);
              }}
            />
          ) : (
            <>
              <MediaSearch value={lib.q} onChange={lib.setQ} />
              {lib.data?.items.length === 0 && <p className="muted">No photos yet. Upload one.</p>}
              <div className="media-grid">
                {lib.data?.items.map((a) => (
                  <button
                    type="button"
                    className="media-tile"
                    key={a.id}
                    aria-pressed={value?.id === a.id}
                    onClick={() => {
                      onChange({ id: a.id, url: a.url, alt: a.alt, credit: a.credit });
                      setOpen(false);
                    }}
                  >
                    <MediaThumb asset={a} />
                    <div className="meta">
                      <span className="alt">{a.alt}</span>
                    </div>
                  </button>
                ))}
              </div>
            </>
          )}
        </div>
      )}
    </div>
  );
}
