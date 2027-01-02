"use client";

import { createContext, useCallback, useContext, useMemo, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { CircleAlert, CircleCheck } from "lucide-react";
import { Bi } from "@/components/bi";
import { Modal } from "@/components/modal";
import { EASE } from "@/components/motion";

type Toast = { id: number; ar: string; en?: string; bad?: boolean };
type Question = {
  title: string;
  body: React.ReactNode;
  ar: string;
  en: string;
  /** Deletes something for good. */
  danger?: boolean;
};
type Feedback = {
  ok: (ar: string, en: string) => void;
  fail: (e: unknown) => void;
  confirm: (q: Question) => Promise<boolean>;
};

const SHOWN_MS = 3200;
const FeedbackContext = createContext<Feedback>({ ok: () => {}, fail: () => {}, confirm: async () => false });

/** Short messages after an action, and the question before one that matters. */
export const useFeedback = () => useContext(FeedbackContext);

export function FeedbackProvider({ children }: { children: React.ReactNode }) {
  const [toasts, setToasts] = useState<Toast[]>([]);
  const [question, setQuestion] = useState<(Question & { resolve: (yes: boolean) => void }) | null>(null);

  const show = useCallback((t: Omit<Toast, "id">) => {
    const id = Date.now() + Math.random();
    setToasts((all) => [...all.slice(-2), { ...t, id }]);
    setTimeout(() => setToasts((all) => all.filter((x) => x.id !== id)), SHOWN_MS);
  }, []);

  const feedback = useMemo<Feedback>(
    () => ({
      ok: (ar, en) => show({ ar, en }),
      fail: (e) => show({ ar: e instanceof Error ? e.message : String(e), bad: true }),
      confirm: (q) => new Promise((resolve) => setQuestion({ ...q, resolve })),
    }),
    [show],
  );

  function answer(yes: boolean) {
    question?.resolve(yes);
    setQuestion(null);
  }

  return (
    <FeedbackContext.Provider value={feedback}>
      {children}

      <Modal
        open={!!question}
        onClose={() => answer(false)}
        title={question?.title}
        footer={
          <>
            <button className="btn btn-ghost tap" onClick={() => answer(false)}>
              <Bi ar="إلغاء" en="Cancel" />
            </button>
            <button className={question?.danger ? "btn btn-danger tap" : "btn btn-primary tap"} onClick={() => answer(true)}>
              {question && <Bi ar={question.ar} en={question.en} />}
            </button>
          </>
        }
      >
        <div className="text-[16px] leading-relaxed text-ink-2">{question?.body}</div>
      </Modal>

      <div className="pointer-events-none fixed inset-x-0 top-(--safe-t) z-60 flex flex-col items-center gap-2 px-4" role="status" aria-live="polite">
        <AnimatePresence initial={false}>
          {toasts.map((t) => (
            <motion.p
              key={t.id}
              layout="position"
              initial={{ opacity: 0, y: -22 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -14, transition: { duration: 0.2 } }}
              transition={{ duration: 0.36, ease: EASE }}
              className="glass-strong flex max-w-full items-center gap-2.5 py-3 pe-5 ps-4 text-[15px] font-semibold leading-snug [--r:24px] [--tight:7px]"
            >
              {t.bad ? <CircleAlert className="h-5 w-5 shrink-0 text-danger" /> : <CircleCheck className="h-5 w-5 shrink-0 text-green" />}
              {t.en ? <Bi ar={t.ar} en={t.en} /> : t.ar}
            </motion.p>
          ))}
        </AnimatePresence>
      </div>
    </FeedbackContext.Provider>
  );
}
