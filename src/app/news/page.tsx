import { Suspense } from "react";
import { NewsFeed } from "./news-feed";

export const metadata = {
  title: "الأخبار",
  description: "أخبار قسم الطوارئ في مستشفى الحديثة العام",
};

export default function NewsPage() {
  return (
    <Suspense>
      <NewsFeed />
    </Suspense>
  );
}
