"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";

import { HvIcon } from "@/features/hv/HvIcon";
import { toast } from "@/lib/toast";

import styles from "./profile.module.css";

export function ProfileAvatarUpload({
  initialPhotoUrl,
  initials,
}: {
  initialPhotoUrl: string | null;
  initials: string;
}) {
  const router = useRouter();
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [photoUrl, setPhotoUrl] = useState<string | null>(initialPhotoUrl);
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setPhotoUrl(initialPhotoUrl);
    setFailed(false);
  }, [initialPhotoUrl]);

  const pick = () => {
    if (busy) return;
    inputRef.current?.click();
  };

  const upload = async (file: File) => {
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) {
      toast.error("Photo must be 5MB or smaller");
      return;
    }
    setBusy(true);
    try {
      const fd = new FormData();
      fd.append("file", file);
      const res = await fetch("/api/my-profile/photo", { method: "POST", body: fd });
      if (!res.ok) {
        const t = await res.text().catch(() => "");
        throw new Error(t || `Upload failed (${res.status})`);
      }
      const j = (await res.json()) as { photoUrl: string | null };
      setPhotoUrl(j.photoUrl ? `${j.photoUrl}?t=${Date.now()}` : null);
      setFailed(false);
      toast.success("Profile photo updated");
      router.refresh();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Could not upload photo");
    } finally {
      setBusy(false);
      if (inputRef.current) inputRef.current.value = "";
    }
  };

  const remove = async () => {
    if (busy) return;
    if (!confirm("Remove your profile photo?")) return;
    setBusy(true);
    try {
      const res = await fetch("/api/my-profile/photo", { method: "DELETE" });
      if (!res.ok && res.status !== 204) {
        const t = await res.text().catch(() => "");
        throw new Error(t || `Remove failed (${res.status})`);
      }
      setPhotoUrl(null);
      setFailed(false);
      toast.success("Profile photo removed");
      router.refresh();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Could not remove photo");
    } finally {
      setBusy(false);
    }
  };

  const showImage = !!photoUrl && !failed;

  return (
    <div className={styles.photo}>
      <button
        type="button"
        onClick={pick}
        disabled={busy}
        aria-label="Change profile photo"
        className={styles.photoBtn}
      >
        {showImage ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={photoUrl as string}
            alt="Profile photo"
            onError={() => setFailed(true)}
          />
        ) : (
          <span>{initials}</span>
        )}

        <span className={styles.overlay}>
          <HvIcon name="upload" size={11} />
          {busy ? "Uploading…" : "Change"}
        </span>
      </button>

      {showImage && !busy ? (
        <button
          type="button"
          onClick={remove}
          aria-label="Remove profile photo"
          title="Remove photo"
          className={styles.remove}
        >
          <HvIcon name="trash" />
        </button>
      ) : null}

      <input
        ref={inputRef}
        type="file"
        accept="image/png,image/jpeg,image/webp"
        className={styles.hidden}
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (f) void upload(f);
        }}
      />
    </div>
  );
}
