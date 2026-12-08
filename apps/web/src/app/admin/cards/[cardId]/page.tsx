"use client";

import { use, useEffect, useState } from "react";
import type { AdminCard } from "@sankofa/contracts";
import { CardEditor } from "../../_components/CardEditor";
import { apiFetch } from "../../_lib/api";
import { useSession } from "../../_lib/session";

export default function EditCardPage({ params }: { params: Promise<{ cardId: string }> }) {
  const { cardId } = use(params);
  const { getToken } = useSession();
  const [card, setCard] = useState<AdminCard | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setCard(null);
    apiFetch<AdminCard>(getToken, `/admin/cards/${cardId}`)
      .then(setCard)
      .catch((e: Error) => setError(e.message));
  }, [cardId, getToken]);

  if (error) return <div className="notice notice-error">{error}</div>;
  if (!card) return <p className="muted">Loading…</p>;
  return <CardEditor key={card.id} card={card} />;
}
