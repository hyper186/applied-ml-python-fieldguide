import type { CourseModule } from "@/data/courseData";

export function accentBadge(accent: CourseModule["accent"]) {
  switch (accent) {
    case "sky":
      return "text-sky-300 bg-sky-500/15 border-sky-500/35";
    case "violet":
      return "text-violet-300 bg-violet-500/15 border-violet-500/35";
    case "emerald":
      return "text-emerald-300 bg-emerald-500/15 border-emerald-500/35";
    case "amber":
      return "text-amber-300 bg-amber-500/15 border-amber-500/35";
    case "rose":
      return "text-rose-300 bg-rose-500/15 border-rose-500/35";
    case "cyan":
      return "text-cyan-300 bg-cyan-500/15 border-cyan-500/35";
  }
}

export function accentBar(accent: CourseModule["accent"]) {
  switch (accent) {
    case "sky":
      return "bg-sky-400";
    case "violet":
      return "bg-violet-400";
    case "emerald":
      return "bg-emerald-400";
    case "amber":
      return "bg-amber-400";
    case "rose":
      return "bg-rose-400";
    case "cyan":
      return "bg-cyan-400";
  }
}
