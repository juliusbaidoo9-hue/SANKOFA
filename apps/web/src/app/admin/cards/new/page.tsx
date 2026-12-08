"use client";

import { useSearchParams } from "next/navigation";
import { Suspense } from "react";
import { CardTypeSchema } from "@sankofa/contracts";
import { CardEditor } from "../../_components/CardEditor";
import { useMe } from "../../_lib/session";

function NewCard() {
  const me = useMe();
  const type = CardTypeSchema.safeParse(useSearchParams().get("type"));
  if (!me.canEdit) return <div className="empty">Only editors and admins can create cards.</div>;
  return <CardEditor card={null} initialType={type.success ? type.data : undefined} />;
}

export default function NewCardPage() {
  return (
    <Suspense>
      <NewCard />
    </Suspense>
  );
}
