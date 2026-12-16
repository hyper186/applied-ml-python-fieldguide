"use client";

import { useCallback, useEffect, useState } from "react";
import { COURSE_MODULES, type ModuleId } from "@/data/courseData";

export type Route =
  | { view: "overview" }
  | { view: "pitfalls" }
  | { view: "module"; id: ModuleId };

const MODULE_IDS = new Set<string>(COURSE_MODULES.map((m) => m.id));

export function parseHash(hash: string): Route {
  const parts = hash.replace(/^#\/?/, "").split("/").filter(Boolean);
  if (parts[0] === "pitfalls") return { view: "pitfalls" };
  if (parts[0] === "module" && parts[1] && MODULE_IDS.has(parts[1])) {
    return { view: "module", id: parts[1] as ModuleId };
  }
  return { view: "overview" };
}

export function routeToHash(route: Route): string {
  switch (route.view) {
    case "overview":
      return "#/";
    case "pitfalls":
      return "#/pitfalls";
    case "module":
      return `#/module/${route.id}`;
  }
}

/**
 * Hash-based routing so every module has a shareable URL, the browser Back
 * button works, and a refresh keeps the learner where they were — while the
 * site stays a single static page on Vercel.
 */
export function useHashRoute() {
  const [route, setRoute] = useState<Route>({ view: "overview" });

  useEffect(() => {
    const sync = () => setRoute(parseHash(window.location.hash));
    sync();
    window.addEventListener("hashchange", sync);
    return () => window.removeEventListener("hashchange", sync);
  }, []);

  const navigate = useCallback((next: Route) => {
    const hash = routeToHash(next);
    if (window.location.hash !== hash) {
      window.location.hash = hash; // pushes a history entry; hashchange updates state
    } else {
      setRoute(next);
    }
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    window.scrollTo({ top: 0, behavior: reduce ? "auto" : "smooth" });
  }, []);

  return { route, navigate };
}
