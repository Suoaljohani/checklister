import { cx } from "@/lib/utils";

/** Arabic first, with its English companion. Many of the nurses read only one of the two. */
export function Bi({ ar, en, stack, className }: { ar: React.ReactNode; en: React.ReactNode; stack?: boolean; className?: string }) {
  return (
    <span className={cx(stack ? "flex flex-col" : "inline-flex flex-wrap items-baseline justify-center gap-x-2", className)}>
      <span>{ar}</span>
      <span lang="en" className={cx("en text-[0.8em]", stack && "self-start")}>
        {en}
      </span>
    </span>
  );
}
