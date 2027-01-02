"use client";

import { useEffect, useRef, useState } from "react";
import { ImagePlus, LoaderCircle, SlidersHorizontal, Upload, X } from "lucide-react";
import { Bi } from "@/components/bi";
import { Modal } from "@/components/modal";
import { exportPhoto, loadPhoto, NO_EDITS, type Edits, type Photo } from "@/lib/photo-edit";
import { Swatches } from "../pickers";
import { DialogActions, Field, Group, Toggle } from "../ui";
import { api } from "../use-data";
import { PhotoEditor } from "./photo-editor";
import { upload, videoInfo } from "./upload";
import { newsBackground } from "@/lib/news-background";

const COLORS = ["#0f766e", "#1691D0", "#283A83", "#7A5AF8", "#E0475B", "#04A67A", "#E9A23B"] as const;
const MAX_VIDEO_MB = 50;
const MAX_VIDEO_SECONDS = 180;
const ACCEPTED = /^image\/(jpeg|png|webp|heic|heif)$|^video\/(mp4|webm|quicktime)$/;

/** A photo keeps its untouched file, so it can be edited again before posting. */
type Media = { file: File; kind: "image" | "video"; url: string; edits: Edits; edited?: Photo };

export function Composer({ onClose, onPosted }: { onClose: () => void; onPosted: () => void }) {
  const [media, setMedia] = useState<Media | null>(null);
  const [caption, setCaption] = useState("");
  const [bg, setBg] = useState<string>(COLORS[1]);
  const [pinned, setPinned] = useState(false);
  const [editing, setEditing] = useState(false);
  const [cover, setCover] = useState<number | null>(null);
  const [progress, setProgress] = useState(0);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const input = useRef<HTMLInputElement>(null);
  const url = media?.url;

  useEffect(() => () => void (url && URL.revokeObjectURL(url)), [url]);

  function choose(file: File | undefined) {
    setError("");
    if (!file) return;
    if (!ACCEPTED.test(file.type)) return setError("اختر صورة JPG أو PNG، أو فيديو MP4 أو MOV");
    const kind = file.type.startsWith("video/") ? "video" : "image";
    if (kind === "video" && file.size > MAX_VIDEO_MB * 1024 * 1024) return setError(`الفيديو أكبر من ${MAX_VIDEO_MB} ميجا، اختر مقطعًا أقصر`);
    setCover(null);
    setMedia({ file, kind, url: URL.createObjectURL(file), edits: NO_EDITS });
  }

  /** Uploads the files and returns what the post needs to know about them. */
  async function uploadMedia({ file, kind, edited }: Media) {
    if (kind === "image") {
      const photo = edited ?? (await exportPhoto(await loadPhoto(file), NO_EDITS));
      return { media_path: await upload(photo.blob, setProgress), width: photo.width, height: photo.height };
    }
    const info = await videoInfo(file, cover);
    if (info.duration > MAX_VIDEO_SECONDS) throw new Error("الفيديو أطول من 3 دقائق، قصّه ثم أعد المحاولة");
    const poster_path = info.cover ? await upload(info.cover) : "";
    return { media_path: await upload(file, setProgress), poster_path, width: info.width, height: info.height };
  }

  async function post() {
    setBusy(true);
    setError("");
    setProgress(0);
    try {
      const files = media ? await uploadMedia(media) : {};
      await api("/api/admin/news", "POST", { kind: media?.kind ?? "text", caption, pinned, bg, ...files });
      onPosted();
    } catch (e) {
      setError((e as Error).message);
      setBusy(false);
    }
  }

  return (
    <>
      <Modal
        open
        wide
        onClose={() => !busy && !editing && onClose()}
        title={<Bi ar="خبر جديد" en="New post" />}
        footer={
          <DialogActions error={error}>
            <button className="btn btn-ghost tap" onClick={onClose} disabled={busy}>
              <Bi ar="إلغاء" en="Cancel" />
            </button>
            <button className="btn btn-primary tap" onClick={post} disabled={busy || (!media && !caption.trim())}>
              {busy ? <LoaderCircle className="h-5 w-5 animate-spin" /> : <Upload className="h-5 w-5" />}
              {busy && progress > 0 && progress < 1 ? <span className="num">{Math.round(progress * 100)}%</span> : <Bi ar="نشر" en="Post" />}
            </button>
          </DialogActions>
        }
      >
        <div className="grid gap-5 sm:grid-cols-[230px_minmax(0,1fr)]">
          <div className="mx-auto w-full max-w-[230px]">
            <Preview media={media} caption={caption} bg={bg} busy={busy} onPick={() => input.current?.click()} cover={cover} onCover={setCover} />
            <input
              ref={input}
              type="file"
              accept="image/*,video/mp4,video/quicktime,video/webm"
              hidden
              onChange={(e) => {
                choose(e.target.files?.[0]);
                e.target.value = "";
              }}
            />
            {media && (
              <div className="mt-2.5 grid gap-2">
                {media.kind === "image" && (
                  <button type="button" className="btn btn-primary btn-sm tap" onClick={() => setEditing(true)} disabled={busy}>
                    <SlidersHorizontal className="h-4 w-4" /> <Bi ar="تعديل الصورة" en="Edit" />
                  </button>
                )}
                <button type="button" className="btn btn-ghost btn-sm tap" onClick={() => setMedia(null)} disabled={busy}>
                  <X className="h-4 w-4" /> <Bi ar="إزالة الملف" en="Remove" />
                </button>
              </div>
            )}
          </div>
          <div className="grid content-start gap-4">
            <Field ar={media ? "الوصف" : "نص الخبر"} en={media ? "Caption" : "Text"}>
              <textarea className="field" rows={media ? 5 : 7} dir="auto" maxLength={2000} value={caption} onChange={(e) => setCaption(e.target.value)} />
            </Field>
            {!media && (
              <Group ar="الخلفية" en="Background">
                <Swatches colors={COLORS} value={bg} onChange={setBg} />
              </Group>
            )}
            <Toggle ar="تثبيت في الأعلى" en="Pin to the top" checked={pinned} onChange={setPinned} />
            <p className="hint">الصور تُصغَّر تلقائيًا. الفيديو MP4 أو MOV حتى {MAX_VIDEO_MB} ميجا و3 دقائق، والطولي أجمل.</p>
          </div>
        </div>
      </Modal>
      {editing && media && (
        <PhotoEditor
          file={media.file}
          initial={media.edits}
          onClose={() => setEditing(false)}
          onSave={(edited, edits) => {
            setMedia({ ...media, edited, edits, url: URL.createObjectURL(edited.blob) });
            setEditing(false);
          }}
        />
      )}
    </>
  );
}

type PreviewProps = { media: Media | null; caption: string; bg: string; busy: boolean; cover: number | null; onCover: (second: number) => void; onPick: () => void };

/** The post as staff will see it. Tap it to choose another file. */
function Preview({ media, caption, bg, busy, cover, onCover, onPick }: PreviewProps) {
  const video = useRef<HTMLVideoElement>(null);
  const [length, setLength] = useState(0);

  function showCover(second: number) {
    onCover(second);
    if (!video.current) return;
    video.current.pause();
    video.current.currentTime = second;
  }

  return (
    <>
      <button
        type="button"
        onClick={onPick}
        disabled={busy}
        className="petal-shape tap focus-ring relative grid aspect-[9/14] w-full place-items-center overflow-hidden text-white [--r:34px] [--tight:10px]"
        style={{ background: media ? "#0b3357" : newsBackground(bg) }}
        aria-label={media ? "تغيير الصورة أو الفيديو" : "إضافة صورة أو فيديو"}
      >
        {media?.kind === "image" && (
          // eslint-disable-next-line @next/next/no-img-element -- a file from this device
          <img src={media.url} alt="" className="absolute inset-0 h-full w-full object-contain" />
        )}
        {media?.kind === "video" && (
          <video
            ref={video}
            src={media.url}
            className="absolute inset-0 h-full w-full object-contain"
            muted
            autoPlay
            loop
            playsInline
            onLoadedMetadata={(e) => setLength(Number.isFinite(e.currentTarget.duration) ? e.currentTarget.duration : 0)}
          />
        )}
        {!media && (
          <span className="grid justify-items-center gap-3 p-5 text-center">
            {caption && (
              <span dir="auto" className="line-clamp-6 text-[17px] font-bold leading-relaxed">
                {caption}
              </span>
            )}
            <span className="flex items-center gap-2 rounded-[18px] rounded-ss-[6px] bg-white px-3.5 py-2 text-[14px] font-semibold text-ink">
              <ImagePlus className="h-5 w-5 text-blue" strokeWidth={1.9} /> صورة أو فيديو
            </span>
          </span>
        )}
      </button>
      {media?.kind === "video" && length > 0 && (
        <label className="mt-3 block">
          <span className="label mb-0!">
            <Bi ar="غلاف الفيديو" en="Cover" />
          </span>
          <input type="range" dir="ltr" min={0} max={Math.max(0, length - 0.1)} step={0.1} value={cover ?? Math.min(0.5, length / 2)} disabled={busy} onChange={(e) => showCover(Number(e.target.value))} />
        </label>
      )}
    </>
  );
}
