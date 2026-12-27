/**
 * @fileoverview Helpers for dish photos: client-side image compression (so
 * uploads fit comfortably in Firestore on the free Spark tier with no Storage
 * billing needed), URL validation, and free online photo search via Wikimedia Commons.
 */

const MAX_UPLOAD_DIMENSION = 640;
const MAX_DATA_URL_BYTES = 450 * 1024; // Safety margin below Firestore's 1 MiB doc limit.

/** Validated result returned by {@link searchOnlineFoodPhotos}. */
export interface OnlinePhotoResult {
  id: string;
  title: string;
  thumbUrl: string;
  imageUrl: string;
}

/** Accepts `https://`, `http://`, or safe raster `data:image/...` URLs. */
export const isValidImageUrl = (raw: string): boolean => {
  const url = raw.trim();
  if (!url) return true;
  if (/^data:image\/(jpeg|jpg|png|webp);base64,/i.test(url)) {
    return url.length <= MAX_DATA_URL_BYTES * 1.4;
  }
  try {
    const parsed = new URL(url);
    return parsed.protocol === "https:" || parsed.protocol === "http:";
  } catch {
    return false;
  }
};

/** True when `imageUrl` is already stored permanently inside Firebase Firestore (data URL). */
export const isSavedInFirebase = (url?: string): boolean =>
  Boolean(url && /^data:image\/(jpeg|jpg|png|webp);base64,/i.test(url.trim()));

/**
 * Downloads an external image URL (when the host allows CORS), resizes and
 * compresses it via {@link compressImageFile}, and returns a permanent JPEG
 * data URL ready to store inside Firestore so link rot never breaks the menu.
 */
export async function downloadAndCompressImageUrl(
  rawUrl: string,
): Promise<string> {
  const url = rawUrl.trim();
  if (!url) throw new Error("Please enter an image URL first.");
  if (isSavedInFirebase(url)) return url;

  if (!isValidImageUrl(url)) {
    throw new Error("Please enter a valid http(s) image URL.");
  }

  let res: Response;
  try {
    res = await fetch(url, { mode: "cors" });
  } catch {
    throw new Error(
      "CORS_BLOCKED",
    );
  }

  if (!res.ok) {
    if (res.status === 429) {
      throw new Error(
        "That photo host is temporarily rate-limiting requests. Wait a few seconds, or right-click → Copy Image and paste it with Ctrl+V / Cmd+V.",
      );
    }
    throw new Error(`Could not download image (HTTP ${res.status}).`);
  }

  const blob = await res.blob();
  if (!blob.type.startsWith("image/")) {
    throw new Error(
      "That link did not return an image file. Make sure you copied a direct image URL.",
    );
  }

  const file = new File([blob], "dish-photo.jpg", { type: blob.type });
  return compressImageFile(file);
}

/** Builds a Google Images search link for the given dish name. */
export const getGoogleImagesUrl = (query: string): string =>
  `https://www.google.com/search?tbm=isch&q=${encodeURIComponent(`${query.trim()} dish food`)}`;

/**
 * Resizes and compresses a selected image file into a lightweight JPEG data URL
 * so it can be stored directly inside the Firestore `menuItems` document without
 * requiring Firebase Storage or Blaze billing.
 */
export async function compressImageFile(file: File): Promise<string> {
  if (!file.type.startsWith("image/")) {
    throw new Error("Please select an image file (JPG, PNG, or WebP).");
  }

  const objectUrl = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error("Could not read that image file."));
      el.src = objectUrl;
    });

    const scale = Math.min(
      1,
      MAX_UPLOAD_DIMENSION / Math.max(img.naturalWidth || 1, img.naturalHeight || 1),
    );
    const width = Math.max(1, Math.round(img.naturalWidth * scale));
    const height = Math.max(1, Math.round(img.naturalHeight * scale));

    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext("2d");
    if (!ctx) {
      throw new Error("Could not process image in this browser.");
    }

    // Paint a white background first so transparent PNGs convert cleanly to JPEG.
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, width, height);
    ctx.drawImage(img, 0, 0, width, height);

    let dataUrl = canvas.toDataURL("image/jpeg", 0.78);
    if (dataUrl.length > MAX_DATA_URL_BYTES) {
      dataUrl = canvas.toDataURL("image/jpeg", 0.58);
    }
    if (dataUrl.length > MAX_DATA_URL_BYTES * 1.4) {
      throw new Error(
        "This image is still too large after compression. Please try a smaller photo.",
      );
    }

    return dataUrl;
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

interface WikimediaPage {
  pageid?: number;
  title?: string;
  imageinfo?: Array<{
    url?: string;
    thumburl?: string;
    mime?: string;
  }>;
}

/**
 * Searches Wikimedia Commons (free, CORS-enabled, no API key needed) for food
 * photos matching `query` and returns up to 8 JPEG/PNG/WebP results.
 */
export async function searchOnlineFoodPhotos(
  query: string,
): Promise<OnlinePhotoResult[]> {
  const trimmed = query.trim();
  if (!trimmed) return [];

  const params = new URLSearchParams({
    action: "query",
    generator: "search",
    gsrnamespace: "6",
    gsrlimit: "12",
    gsrsearch: `${trimmed} food`,
    prop: "imageinfo",
    iiprop: "url|mime",
    iiurlwidth: "480",
    format: "json",
    origin: "*",
  });

  const res = await fetch(
    `https://commons.wikimedia.org/w/api.php?${params.toString()}`,
  );
  if (!res.ok) {
    throw new Error("Could not search online photos right now.");
  }

  const data = (await res.json()) as {
    query?: { pages?: Record<string, WikimediaPage> };
  };

  const pages = Object.values(data.query?.pages || {});
  const results: OnlinePhotoResult[] = [];

  for (const page of pages) {
    const info = page.imageinfo?.[0];
    if (!info) continue;
    const mime = info.mime || "";
    if (!/^image\/(jpeg|png|webp)$/i.test(mime)) continue;
    const thumb = info.thumburl || info.url;
    if (!thumb) continue;

    results.push({
      id: String(page.pageid || thumb),
      title: (page.title || trimmed).replace(/^File:/i, ""),
      thumbUrl: thumb,
      imageUrl: thumb,
    });
    if (results.length >= 8) break;
  }

  return results;
}
