"use client";

import { useState } from "react";

import css from "./profile.module.css";

export function ProfileAvatar({ src, initials }: { src: string | null; initials: string }) {
  const [failed, setFailed] = useState(false);
  const showImg = Boolean(src) && !failed;

  return (
    <span className={`avatar lg ${css.bigAvatar}`}>
      {showImg ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={src!}
          alt=""
          className={css.avatarImg}
          referrerPolicy="no-referrer"
          onError={() => setFailed(true)}
        />
      ) : (
        <span>{initials}</span>
      )}
    </span>
  );
}
