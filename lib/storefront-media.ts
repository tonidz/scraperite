import { randomUUID } from "node:crypto";
import { redirect } from "next/navigation";
import type { getSupabaseAdmin } from "@/lib/supabase/admin";

type Client = ReturnType<typeof getSupabaseAdmin>;

const bucket = "storefront-media";
const maxImageBytes = 2 * 1024 * 1024;

function imageType(bytes: Uint8Array) {
  if ([137, 80, 78, 71, 13, 10, 26, 10].every((byte, position) => bytes[position] === byte)) {
    return { extension: "png", mime: "image/png" };
  }
  if (bytes[0] === 255 && bytes[1] === 216 && bytes[2] === 255) {
    return { extension: "jpg", mime: "image/jpeg" };
  }
  if (String.fromCharCode(...Array.from(bytes.slice(0, 4))) === "RIFF" &&
      String.fromCharCode(...Array.from(bytes.slice(8, 12))) === "WEBP") {
    return { extension: "webp", mime: "image/webp" };
  }
  return null;
}

export function isImageUrl(url: string) {
  if (!url || url.length > 2048) return false;
  if (/^\/(?!\/)[^\s\\?#]+$/.test(url)) return true;
  try {
    const parsed = new URL(url);
    if (parsed.username || parsed.password) return false;
    if (parsed.protocol === "https:") return true;
    const localStorage = process.env.NEXT_PUBLIC_SUPABASE_URL;
    return process.env.NODE_ENV === "development" && parsed.protocol === "http:" && typeof localStorage === "string" &&
      ["localhost", "127.0.0.1", "[::1]"].includes(parsed.hostname) && parsed.origin === new URL(localStorage).origin;
  } catch {
    return false;
  }
}

export async function saveStorefrontImage(client: Client, form: FormData, urlField: string, folder: string, returnUrl: string) {
  const separator = returnUrl.includes("?") ? "&" : "?";
  const image = form.get("image_file");
  if (image && typeof image !== "string" && image.size > 0) {
    if (image.size > maxImageBytes) redirect(`${returnUrl}${separator}state=image`);
    const type = imageType(new Uint8Array(await image.slice(0, 12).arrayBuffer()));
    if (!type || type.mime !== image.type) redirect(`${returnUrl}${separator}state=image`);

    const path = `${folder}/${randomUUID()}.${type.extension}`;
    const storage = client.storage.from(bucket);
    const { error } = await storage.upload(path, image, { contentType: type.mime, cacheControl: "31536000" });
    if (error) redirect(`${returnUrl}${separator}state=error`);
    return storage.getPublicUrl(path).data.publicUrl;
  }

  const entry = form.get(urlField);
  const url = typeof entry === "string" ? entry.trim() : "";
  if (url && !isImageUrl(url)) redirect(`${returnUrl}${separator}state=image_url`);
  return url || null;
}
