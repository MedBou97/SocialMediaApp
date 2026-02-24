import dayjs from "dayjs";
import relativeTime from "dayjs/plugin/relativeTime";
import updateLocale from "dayjs/plugin/updateLocale";
import "dayjs/locale/en";

dayjs.extend(relativeTime);
dayjs.extend(updateLocale);
dayjs.locale("en");

// short “x ago” strings
dayjs.updateLocale("en", {
  relativeTime: {
    future: "in %s",
    past: "%s ago",
    s: "now",
    m: "1m",
    mm: "%dm",
    h: "1h",
    hh: "%dh",
    d: "1d",
    dd: "%dd",
    M: "1mo",
    MM: "%dmo",
    y: "1y",
    yy: "%dy",
  },
});

// ✅ Never shows "now ago"
export const fromNowShort = (iso) => {
  const d = dayjs(iso);
  const base = d.fromNow(true); // no suffix (e.g., "now", "3m", "2d")
  if (base === "now") return "just now";
  return d.isAfter(dayjs()) ? `in ${base}` : `${base} ago`;
};

export const fromNowOrAbsolute = (iso) => {
  const d = dayjs(iso);
  return dayjs().diff(d, "day") < 30
    ? fromNowShort(iso)
    : d.format("HH:mm DD/MM/YY");
};
