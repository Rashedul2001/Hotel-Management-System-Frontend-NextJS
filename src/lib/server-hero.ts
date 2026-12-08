const SERVER_API_URL =
  process.env.API_URL || process.env.NEXT_PUBLIC_API_URL || "http://localhost:5052";

/**
 * Fetches the active hero banner URL directly during Server-Side Rendering so
 * initial HTML already contains the updated Cloudinary image with zero flash.
 */
export async function fetchServerHeroImageUrl(): Promise<string | null> {
  try {
    const res = await fetch(`${SERVER_API_URL}/api/settings/hero`, {
      method: "GET",
      cache: "no-store",
      signal: AbortSignal.timeout(2500),
    });
    if (!res.ok) return null;
    const data = (await res.json()) as { imageUrl?: string | null };
    return data?.imageUrl?.trim() || null;
  } catch {
    return null;
  }
}
