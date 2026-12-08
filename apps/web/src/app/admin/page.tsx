"use client";

import { ContentList } from "./_components/ContentList";

export default function ContentPage() {
  return (
    <ContentList
      title="Content"
      sub="Every card in the app. Write, review and schedule lessons, quizzes and dilemmas here."
      tabs={["DRAFT", "IN_REVIEW", "APPROVED", "SCHEDULED", "PUBLISHED", "ARCHIVED"]}
      showAll
      emptyText="No cards match. Try another filter, or create a new card."
    />
  );
}
