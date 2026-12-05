"use client";

import { useState } from "react";

export function DashboardAvatar({ src, initials }: { src: string | null; initials: string }) {
  const [failed, setFailed] = useState(false);
  const showImg = Boolean(src) && !failed;

  // `.avatar lg` from the prototype; the welcome card restyles it (white ring on the gradient).
  return (
    <span className="avatar lg" style={{ overflow: "hidden" }}>
      {showImg ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={src!}
          alt=""
          style={{ width: "100%", height: "100%", objectFit: "cover" }}
          referrerPolicy="no-referrer"
          onError={() => setFailed(true)}
        />
      ) : initials ? (
        <span>{initials}</span>
      ) : (
        <svg width="28" height="28" fill="currentColor" viewBox="0 0 24 24" aria-hidden>
          <path d="M12 12c2.7 0 4.8-2.1 4.8-4.8S14.7 2.4 12 2.4 7.2 4.5 7.2 7.2 9.3 12 12 12zm0 2.4c-3.2 0-9.6 1.6-9.6 4.8v2.4h19.2v-2.4c0-3.2-6.4-4.8-9.6-4.8z" />
        </svg>
      )}
    </span>
  );
}
