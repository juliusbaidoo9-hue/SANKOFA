"use client";

import { ContentList } from "../_components/ContentList";

export default function InboxPage() {
  return (
    <ContentList
      aiOnly
      title="AI drafts inbox"
      sub="Drafts from the AI content pipeline. Nothing here reaches learners until a person checks the facts and an editor approves it."
      tabs={["DRAFT", "IN_REVIEW", "APPROVED", "ARCHIVED"]}
      initialStatus="DRAFT"
      emptyText="Nothing waiting. New AI drafts will appear here."
    />
  );
}
