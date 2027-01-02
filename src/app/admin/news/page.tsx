"use client";

import Link from "next/link";
import { useState } from "react";
import { ExternalLink, Eye, EyeOff, Film, ImageIcon, Pin, PinOff, Plus, Trash2, Type } from "lucide-react";
import { Bi } from "@/components/bi";
import { zoned } from "@/lib/utils";
import { useFeedback } from "../feedback";
import { List, Row } from "../list";
import { Empty, IconButton, LoadError, Page } from "../ui";
import { api, useData } from "../use-data";
import { Composer } from "./composer";
import { newsBackground } from "@/lib/news-background";

type Post = {
  id: string;
  kind: "image" | "video" | "text";
  caption: string;
  media_url: string;
  poster_url: string;
  bg: string;
  pinned: boolean;
  active: boolean;
  created_at: string;
};

const KIND = {
  image: { ar: "صورة", icon: ImageIcon },
  video: { ar: "فيديو", icon: Film },
  text: { ar: "نص", icon: Type },
} as const;

export default function NewsAdminPage() {
  const { ok, fail, confirm } = useFeedback();
  const { data, reload, setData, error } = useData<Post[]>("/api/admin/news");
  const [composing, setComposing] = useState(false);

  async function change(p: Post, patch: Partial<Post>, done: [ar: string, en: string]) {
    setData((all) => all?.map((x) => (x.id === p.id ? { ...x, ...patch } : x)) ?? null);
    try {
      await api(`/api/admin/news/${p.id}`, "PATCH", patch);
      ok(...done);
      // A pinned post moves to the top.
      if ("pinned" in patch) reload();
    } catch (e) {
      fail(e);
      reload();
    }
  }

  async function remove(p: Post) {
    const sure = await confirm({ title: "حذف الخبر؟", body: "يُحذف الخبر وصورته أو مقطعه نهائيًا. لإخفائه فقط استخدم زر العين.", ar: "حذف", en: "Delete", danger: true });
    if (!sure) return;
    try {
      await api(`/api/admin/news/${p.id}`, "DELETE");
      setData((all) => all?.filter((x) => x.id !== p.id) ?? null);
      ok("حُذف الخبر", "Post deleted");
    } catch (e) {
      fail(e);
    }
  }

  return (
    <Page
      ar="الأخبار"
      en="News"
      actions={
        <>
          <Link href="/news" target="_blank" className="btn btn-ghost tap">
            <ExternalLink className="h-5 w-5 -scale-x-100" strokeWidth={1.9} /> <Bi ar="عرض الصفحة" en="Open" />
          </Link>
          <button className="btn btn-primary tap" onClick={() => setComposing(true)}>
            <Plus className="h-5 w-5" /> <Bi ar="خبر جديد" en="New" />
          </button>
        </>
      }
    >
      {error && !data && <LoadError>تعذّر تحميل الأخبار. إذا كانت الخدمة جديدة فقد يلزم تحديث قاعدة البيانات رقم 0006.</LoadError>}
      {!data && !error && <div className="skeleton h-80" />}
      {data?.length === 0 && <Empty ar="أضف أول صورة أو فيديو أو خبر" en="Add the first post" />}
      <List className="grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 sm:gap-4">
        {data?.map((p) => (
          <Row key={p.id} off={!p.active} className="flex flex-col overflow-hidden p-2 [--r:32px]">
            <Cover p={p} />
            <div data-dim className="flex-1 px-2 pt-2.5">
              {p.kind !== "text" && (
                <p dir="auto" className="line-clamp-2 text-[14.5px] leading-snug">
                  {p.caption || "بدون وصف"}
                </p>
              )}
              <p className="num mt-1 text-[13px] text-ink-2">{zoned(p.created_at).date}</p>
            </div>
            <div className="flex justify-between gap-1 p-1 pt-2">
              <IconButton
                label={p.active ? "إخفاء الخبر" : "إظهار الخبر"}
                icon={p.active ? Eye : EyeOff}
                onClick={() => change(p, { active: !p.active }, p.active ? ["الخبر مخفي", "Hidden from staff"] : ["الخبر ظاهر", "Visible to staff"])}
              />
              <IconButton
                label={p.pinned ? "إلغاء التثبيت" : "تثبيت في الأعلى"}
                icon={p.pinned ? PinOff : Pin}
                onClick={() => change(p, { pinned: !p.pinned }, p.pinned ? ["أُلغي التثبيت", "Unpinned"] : ["ثُبّت في الأعلى", "Pinned"])}
              />
              <IconButton label="حذف الخبر" icon={Trash2} danger onClick={() => remove(p)} />
            </div>
          </Row>
        ))}
      </List>

      {composing && (
        <Composer
          onClose={() => setComposing(false)}
          onPosted={() => {
            setComposing(false);
            reload();
            ok("نُشر الخبر", "Posted");
          }}
        />
      )}
    </Page>
  );
}

function Cover({ p }: { p: Post }) {
  const { ar, icon: Icon } = KIND[p.kind];
  const still = p.kind === "image" ? p.media_url : p.poster_url;
  return (
    <div data-dim className="petal-shape relative aspect-[9/13] overflow-hidden bg-[#0b3357] text-white [--r:26px] [--tight:7px]">
      {still && (
        // eslint-disable-next-line @next/next/no-img-element -- signed links from storage, already sized
        <img src={still} alt="" loading="lazy" className="h-full w-full object-cover" />
      )}
      {p.kind === "video" && !still && <video src={p.media_url} muted className="h-full w-full object-cover" />}
      {p.kind === "text" && (
        <p dir="auto" className="grid h-full place-items-center p-4 text-center text-[15px] font-bold leading-relaxed" style={{ background: newsBackground(p.bg) }}>
          <span className="line-clamp-6">{p.caption}</span>
        </p>
      )}
      <span className="absolute inset-x-2 top-2 flex flex-wrap gap-1">
        <span className="tag bg-white text-ink">
          <Icon className="h-3.5 w-3.5 text-blue" /> {ar}
        </span>
        {p.pinned && (
          <span className="tag bg-white text-ink">
            <Pin className="h-3.5 w-3.5 text-blue" /> مثبت
          </span>
        )}
        {!p.active && (
          <span className="tag bg-white text-ink">
            <EyeOff className="h-3.5 w-3.5" /> مخفي
          </span>
        )}
      </span>
    </div>
  );
}
