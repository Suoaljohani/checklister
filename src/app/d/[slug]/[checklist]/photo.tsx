"use client";

import { useRef } from "react";
import { AnimatePresence, motion } from "motion/react";
import { Camera, RotateCcw } from "lucide-react";
import { Bi } from "@/components/bi";
import { EASE } from "@/components/motion";

const LONGEST_SIDE = 1600;
const MAX_LENGTH = 850_000;

/** Shrinks a camera photo to a JPEG the server accepts. */
async function compress(file: File) {
  const url = URL.createObjectURL(file);
  try {
    const img = new Image();
    img.src = url;
    await img.decode();
    const scale = Math.min(1, LONGEST_SIDE / Math.max(img.naturalWidth, img.naturalHeight));
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(img.naturalWidth * scale);
    canvas.height = Math.round(img.naturalHeight * scale);
    canvas.getContext("2d")!.drawImage(img, 0, 0, canvas.width, canvas.height);
    let quality = 0.75;
    let out = canvas.toDataURL("image/jpeg", quality);
    while (out.length > MAX_LENGTH && quality > 0.3) out = canvas.toDataURL("image/jpeg", (quality -= 0.15));
    return out;
  } finally {
    URL.revokeObjectURL(url);
  }
}

/** Hidden camera input. Phones open the rear camera directly. */
export function useCamera(onPhoto: (jpeg: string) => void) {
  const ref = useRef<HTMLInputElement>(null);
  const input = (
    <input
      ref={ref}
      type="file"
      accept="image/*"
      capture="environment"
      hidden
      onChange={async (e) => {
        const file = e.target.files?.[0];
        e.target.value = "";
        if (file) onPhoto(await compress(file));
      }}
    />
  );
  return { open: () => ref.current?.click(), input };
}

/** "Take a photo" while one is needed, then the photo itself with a way to retake it. */
export function PhotoSlot({ needed, src, onOpen }: { needed: boolean; src?: string; onOpen: () => void }) {
  return (
    <AnimatePresence initial={false} mode="wait">
      {src ? (
        <motion.div
          key="photo"
          initial={{ opacity: 0, scale: 0.96 }}
          animate={{ opacity: 1, scale: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.28, ease: EASE }}
          className="mt-3 flex items-center gap-3"
        >
          {/* eslint-disable-next-line @next/next/no-img-element -- a data URL taken on this phone */}
          <img src={src} alt="الصورة المرفقة" className="h-16 w-16 rounded-[16px] rounded-ss-[5px] object-cover" />
          <span className="flex-1 text-[14px] font-semibold text-green">
            <Bi ar="الصورة مرفقة" en="Photo attached" />
          </span>
          <button type="button" className="btn btn-ghost btn-sm tap" onClick={onOpen}>
            <RotateCcw className="h-4 w-4" /> إعادة
          </button>
        </motion.div>
      ) : needed ? (
        <motion.button
          key="take"
          type="button"
          initial={{ opacity: 0, y: -6 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.22, ease: EASE }}
          className="btn btn-primary tap mt-3 w-full"
          onClick={onOpen}
        >
          <Camera className="h-5 w-5" /> <Bi ar="التقط الصورة" en="Take photo" />
        </motion.button>
      ) : null}
    </AnimatePresence>
  );
}
