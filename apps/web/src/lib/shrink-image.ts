const LONGEST_SIDE = 2_000;
const QUALITY = 0.82;

const encode = (canvas: HTMLCanvasElement, type: string) =>
  new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, type, QUALITY));

/**
 * A smaller copy of a picture, ready to upload: upright, at most 2000 px, and without the place and
 * camera details a phone stores in it. Other files, and pictures this browser cannot read, come
 * back unchanged, so the server can say what is wrong with them.
 */
export async function shrinkImage(file: File): Promise<File> {
  if (!file.type.startsWith("image/")) return file;
  const bitmap = await createImageBitmap(file, { imageOrientation: "from-image" }).catch(
    () => null,
  );
  if (!bitmap) return file;
  try {
    const scale = Math.min(1, LONGEST_SIDE / Math.max(bitmap.width, bitmap.height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.round(bitmap.width * scale));
    canvas.height = Math.max(1, Math.round(bitmap.height * scale));
    const context = canvas.getContext("2d");
    if (!context) return file;
    context.imageSmoothingQuality = "high";
    context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    let blob = await encode(canvas, "image/webp");
    if (blob?.type !== "image/webp") {
      // Safari cannot write WebP. JPEG has no transparency, so put white behind it.
      context.globalCompositeOperation = "destination-over";
      context.fillStyle = "#fff";
      context.fillRect(0, 0, canvas.width, canvas.height);
      blob = await encode(canvas, "image/jpeg");
    }
    if (!blob) return file;
    const name = file.name.replace(/\.[^.]*$/, "") || "picture";
    return new File([blob], `${name}.${blob.type === "image/webp" ? "webp" : "jpg"}`, {
      type: blob.type,
    });
  } finally {
    bitmap.close();
  }
}
