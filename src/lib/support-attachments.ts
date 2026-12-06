export const SUPPORT_FILE_LIMIT = 3;
export const SUPPORT_UPLOAD_BYTES = 4 * 1024 * 1024;
export const SUPPORT_FILE_ACCEPT = ".png,.jpg,.jpeg,.gif,.webp,.pdf,.txt,.csv";

const imageTypes = new Set(["image/png", "image/jpeg", "image/gif", "image/webp"]);

export function canPreviewSupportFile(contentType: string) {
  return imageTypes.has(contentType);
}

export function supportFileSelectionError(files: readonly File[]) {
  if (files.length > SUPPORT_FILE_LIMIT) return "Attach up to 3 files.";
  if (files.some((file) => file.size === 0)) return "Remove any empty files before submitting.";
  if (files.reduce((total, file) => total + file.size, 0) > SUPPORT_UPLOAD_BYTES) return "Attachments must total 4 MB or less.";
  if (files.some(({ name }) => !SUPPORT_FILE_ACCEPT.split(",").some((extension) => name.toLowerCase().endsWith(extension)))) {
    return "Choose a PNG, JPG, GIF, WebP, PDF, TXT, or CSV file.";
  }
  return null;
}

export function supportFileContentType(name: string, bytes: Uint8Array): string | null {
  const extension = name.toLowerCase().split(".").at(-1);
  const signature = (offset: number, expected: number[]) => expected.every((value, i) => bytes[offset + i] === value);
  if (extension === "png" && signature(0, [137, 80, 78, 71, 13, 10, 26, 10])) return "image/png";
  if ((extension === "jpg" || extension === "jpeg") && signature(0, [255, 216, 255])) return "image/jpeg";
  if (extension === "gif" && (signature(0, [71, 73, 70, 56, 55, 97]) || signature(0, [71, 73, 70, 56, 57, 97]))) return "image/gif";
  if (extension === "webp" && signature(0, [82, 73, 70, 70]) && signature(8, [87, 69, 66, 80])) return "image/webp";
  if (extension === "pdf" && signature(0, [37, 80, 68, 70, 45])) return "application/pdf";
  if ((extension === "txt" || extension === "csv") && !bytes.some((byte) => byte < 32 && ![9, 10, 13].includes(byte))) {
    try {
      new TextDecoder("utf-8", { fatal: true }).decode(bytes);
      return extension === "txt" ? "text/plain" : "text/csv";
    } catch {
      return null;
    }
  }
  return null;
}
