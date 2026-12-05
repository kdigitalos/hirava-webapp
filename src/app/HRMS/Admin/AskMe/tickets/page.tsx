import { Suspense } from "react";

import { AskMeTicketsView } from "./_components/ask-me-tickets-view";

export default function AskMeTicketsPage() {
  return (
    <Suspense
      fallback={
        <div className="empty">Loading…</div>
      }
    >
      <AskMeTicketsView />
    </Suspense>
  );
}
