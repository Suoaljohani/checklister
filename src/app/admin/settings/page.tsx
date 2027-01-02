"use client";

import { useState } from "react";
import { Bi } from "@/components/bi";
import { Rise } from "@/components/motion";
import type { Settings } from "@/lib/types";
import { useFeedback } from "../feedback";
import { Field, LoadError, Page } from "../ui";
import { api, useData } from "../use-data";

const PASSWORD_MIN = 6;
const lines = (text: string) =>
  text
    .split("\n")
    .map((s) => s.trim())
    .filter(Boolean);

export default function SettingsPage() {
  const { data, error } = useData<Settings>("/api/admin/settings");
  return (
    <Page ar="الإعدادات" en="Settings">
      {error && !data && <LoadError />}
      {!data && !error && <div className="skeleton h-96" />}
      {data && (
        <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)] lg:gap-7">
          <ReportHeader saved={data} />
          <Password />
        </div>
      )}
    </Page>
  );
}

function ReportHeader({ saved }: { saved: Settings }) {
  const { ok, fail } = useFeedback();
  const [ar, setAr] = useState(saved.header_ar.join("\n"));
  const [en, setEn] = useState(saved.header_en.join("\n"));
  const [owner, setOwner] = useState(saved.copyright_owner);
  const [busy, setBusy] = useState(false);

  async function save(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    try {
      await api("/api/admin/settings", "PUT", { header_en: lines(en), header_ar: lines(ar), copyright_owner: owner });
      ok("حُفظت الإعدادات", "Settings saved");
    } catch (x) {
      fail(x);
    } finally {
      setBusy(false);
    }
  }

  return (
    <Rise>
      <form onSubmit={save} className="glass p-5 sm:p-7">
        <h2 className="section-title">
          <Bi ar="ترويسة التقارير" en="Report header" />
        </h2>
        <p className="hint mb-5">تُطبع أعلى كل ملف PDF و Word، كل سطر في صف.</p>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field ar="الجهة اليمنى بالعربي" en="Arabic, right side">
            <textarea className="field" dir="rtl" rows={5} value={ar} onChange={(e) => setAr(e.target.value)} />
          </Field>
          <Field ar="الجهة اليسرى بالإنجليزي" en="English, left side">
            <textarea className="field" dir="ltr" rows={5} value={en} onChange={(e) => setEn(e.target.value)} />
          </Field>
          <Field ar="صاحب الحقوق" en="Copyright owner" className="sm:col-span-2">
            <input className="field sm" dir="auto" value={owner} onChange={(e) => setOwner(e.target.value)} />
          </Field>
        </div>
        <button className="btn btn-primary tap mt-5" disabled={busy}>
          <Bi ar="حفظ" en="Save" />
        </button>
      </form>
    </Rise>
  );
}

function Password() {
  const { ok, fail } = useFeedback();
  const [password, setPassword] = useState("");
  const [repeat, setRepeat] = useState("");
  const [busy, setBusy] = useState(false);
  const differs = repeat.length > 0 && repeat !== password;

  async function save(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    try {
      await api("/api/admin/settings", "PUT", { new_password: password });
      setPassword("");
      setRepeat("");
      ok("تغيّرت كلمة المرور", "Password changed");
    } catch (x) {
      fail(x);
    } finally {
      setBusy(false);
    }
  }

  return (
    <Rise i={1}>
      <form onSubmit={save} className="glass grid gap-4 p-5 sm:p-7">
        <div>
          <h2 className="section-title">
            <Bi ar="كلمة مرور الإدارة" en="Admin password" />
          </h2>
          <p className="hint">{PASSWORD_MIN} أحرف على الأقل، وتُستخدم من الدخول القادم.</p>
        </div>
        <Field ar="الكلمة الجديدة" en="New password">
          <input type="password" dir="ltr" autoComplete="new-password" className="field sm" value={password} onChange={(e) => setPassword(e.target.value)} />
        </Field>
        <Field ar="أعد كتابتها" en="Repeat it">
          <input
            type="password"
            dir="ltr"
            autoComplete="new-password"
            className="field sm"
            value={repeat}
            aria-invalid={differs}
            aria-describedby="repeat-note"
            onChange={(e) => setRepeat(e.target.value)}
          />
        </Field>
        <p id="repeat-note" role="status" className="min-h-6 text-[14.5px] font-semibold text-danger">
          {differs && <Bi ar="الكلمتان غير متطابقتين" en="They don't match" className="justify-start!" />}
        </p>
        <button className="btn btn-primary tap" disabled={busy || password.length < PASSWORD_MIN || repeat !== password}>
          <Bi ar="تغيير كلمة المرور" en="Change" />
        </button>
      </form>
    </Rise>
  );
}
