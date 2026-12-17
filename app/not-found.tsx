"use client";

import { useEffect } from "react";
import { getMode, getRoute, sitePath, stripBasePath } from "@/lib/catalog";

export default function NotFound() {
  useEffect(() => {
    const parts = stripBasePath(window.location.pathname).split("/").filter(Boolean);
    if (parts.length < 2 || !["tv", "radio", "webcams"].includes(parts[0])) return;
    const mode = getMode(parts[0]);
    const country = parts[1] === "countries" ? parts[2] : parts[1];
    const channel = parts[1] === "countries" ? parts[3] : parts[2];
    if (!/^[a-z]{2}$/i.test(country) || !channel || !/^[A-Za-z0-9_-]+$/.test(channel)) return;
    const params = new URLSearchParams(window.location.search);
    params.set("channel", channel);
    window.location.replace(`${sitePath(`${getRoute(mode)}/${country.toLowerCase()}`)}?${params}`);
  }, []);

  return <main style={{ padding: 28, color: "white" }}><h1>Page not found</h1><a href={sitePath("/")}>Back to Famelack</a></main>;
}
