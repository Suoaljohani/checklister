import { api } from "../use-data";

type Target = { path: string; url: string; method: "PUT"; headers: Record<string, string> };
type Progress = (fraction: number) => void;

const COVER_EDGE = 1080;
const SEEK_TIMEOUT_MS = 3000;

/** Size and length of a video, and a cover image taken from it at the chosen second. */
export async function videoInfo(file: File, coverAt: number | null) {
  const url = URL.createObjectURL(file);
  try {
    const v = document.createElement("video");
    v.muted = true;
    v.playsInline = true;
    v.preload = "auto";
    v.src = url;
    await new Promise<void>((done, failed) => {
      v.onloadedmetadata = () => done();
      v.onerror = () => failed(new Error("تعذّرت قراءة هذا الفيديو، استخدم صيغة MP4"));
    });
    v.currentTime = coverAt ?? Math.min(0.5, (v.duration || 1) / 2);
    await new Promise<void>((done) => {
      v.onseeked = () => done();
      setTimeout(done, SEEK_TIMEOUT_MS);
    });
    const scale = Math.min(1, COVER_EDGE / Math.max(v.videoWidth, v.videoHeight, 1));
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.round(v.videoWidth * scale));
    canvas.height = Math.max(1, Math.round(v.videoHeight * scale));
    canvas.getContext("2d")!.drawImage(v, 0, 0, canvas.width, canvas.height);
    const cover = await new Promise<Blob | null>((done) => canvas.toBlob(done, "image/jpeg", 0.8));
    return { width: v.videoWidth, height: v.videoHeight, duration: v.duration, cover };
  } finally {
    URL.revokeObjectURL(url);
  }
}

/** XMLHttpRequest, because fetch does not report how much was sent. */
function send(target: Target, body: Blob, onProgress?: Progress) {
  return new Promise<void>((done, failed) => {
    const x = new XMLHttpRequest();
    const fail = () => failed(new Error("لم يكتمل الرفع، تأكد من الشبكة وحاول مرة أخرى"));
    x.open(target.method, target.url);
    for (const [name, value] of Object.entries(target.headers)) x.setRequestHeader(name, value);
    x.upload.onprogress = (e) => e.lengthComputable && onProgress?.(e.loaded / e.total);
    x.onload = () => (x.status >= 200 && x.status < 300 ? done() : fail());
    x.onerror = fail;
    x.send(body);
  });
}

/** Uploads straight to storage and returns the path to save with the post. */
export async function upload(blob: Blob, onProgress?: Progress) {
  const target = await api<Target>("/api/admin/news/upload-url", "POST", { contentType: blob.type, size: blob.size });
  await send(target, blob, onProgress);
  return target.path;
}
