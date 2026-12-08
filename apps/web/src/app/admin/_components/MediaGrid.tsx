"use client";

import { useEffect, useState } from "react";
import type { MediaAsset } from "@sankofa/contracts";
import { apiFetch } from "../_lib/api";
import { useSession } from "../_lib/session";

interface MediaPage {
  items: MediaAsset[];
  total: number;
  page: number;
  pageSize: number;
}

/** Loads the photo library with search and paging; renders tiles through `renderTile`. */
export function useMediaLibrary(refreshKey: number) {
  const { getToken } = useSession();
  const [q, setQ] = useState("");
  const [query, setQuery] = useState("");
  const [page, setPage] = useState(1);
  const [data, setData] = useState<MediaPage | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const t = setTimeout(() => setQuery(q.trim()), 250);
    return () => clearTimeout(t);
  }, [q]);

  useEffect(() => {
    const params = new URLSearchParams({ page: String(page) });
    if (query) params.set("q", query);
    apiFetch<MediaPage>(getToken, `/admin/media?${params}`)
      .then((d) => (setData(d), setError(null)))
      .catch((e: Error) => setError(e.message));
  }, [getToken, query, page, refreshKey]);

  return { q, setQ: (v: string) => (setQ(v), setPage(1)), page, setPage, data, error };
}

export function MediaSearch({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  return (
    <input
      className="input"
      type="search"
      placeholder="Search alt text or credit"
      aria-label="Search photos"
      value={value}
      onChange={(e) => onChange(e.target.value)}
      style={{ maxWidth: 320, marginBottom: 16 }}
    />
  );
}

export function MediaThumb({ asset }: { asset: MediaAsset }) {
  return (
    // eslint-disable-next-line @next/next/no-img-element -- library thumbnails
    <img src={asset.url} alt={asset.alt} loading="lazy" />
  );
}
