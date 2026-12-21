import { createClient } from "@/lib/supabase/client";

async function compressImageToBlob(
  file: File,
  maxSize = 320
): Promise<{ blob: Blob; dataUrl: string }> {
  const objectUrl = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = (err) => reject(err);
      el.src = objectUrl;
    });

    const scale = Math.min(1, maxSize / Math.max(img.width, img.height));
    const targetW = Math.max(1, Math.round(img.width * scale));
    const targetH = Math.max(1, Math.round(img.height * scale));

    const canvas = document.createElement("canvas");
    canvas.width = targetW;
    canvas.height = targetH;
    const ctx = canvas.getContext("2d");
    if (!ctx) {
      throw new Error("Canvas context unavailable");
    }
    ctx.drawImage(img, 0, 0, targetW, targetH);

    const mimeType = "image/webp";
    const dataUrl = canvas.toDataURL(mimeType, 0.86);
    const blob = await new Promise<Blob>((resolve, reject) => {
      canvas.toBlob(
        (b) => (b ? resolve(b) : reject(new Error("Failed to encode image"))),
        mimeType,
        0.86
      );
    });

    return { blob, dataUrl };
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

export async function uploadStudentAvatar(file: File): Promise<string> {
  const { blob, dataUrl } = await compressImageToBlob(file, 320);

  try {
    const supabase = createClient();
    const filePath = `students/${Date.now()}-${Math.random()
      .toString(36)
      .slice(2, 8)}.webp`;

    const { error } = await supabase.storage
      .from("avatars")
      .upload(filePath, blob, {
        contentType: "image/webp",
        cacheControl: "31536000",
        upsert: false,
      });

    if (!error) {
      const { data } = supabase.storage.from("avatars").getPublicUrl(filePath);
      if (data?.publicUrl) {
        return data.publicUrl;
      }
    }
  } catch {
    // Fall back to compressed Data URL if storage upload fails
  }

  return dataUrl;
}
