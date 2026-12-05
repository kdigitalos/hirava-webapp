export function publicPhotoUrl(relPath: string | null | undefined): string | null {
  return relPath?.trim() ? `/api/uploads/${relPath.trim().replace(/^\/+/, "")}` : null;
}
