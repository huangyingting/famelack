import { NextRequest, NextResponse } from "next/server";
import { modeDirectory } from "@/lib/catalog";
import type { Mode } from "@/lib/catalog";

export const dynamic = "force-dynamic";
const modes = new Set(["tv", "radio", "webcam"]);

export async function GET(request: NextRequest) {
  const params = request.nextUrl.searchParams;
  const mode = params.get("mode");
  if (!mode || !modes.has(mode)) return NextResponse.json({ error: "Invalid mode" }, { status: 400 });
  const country = params.get("country");
  const category = params.get("category");
  if (country && !/^[A-Za-z]{2}$/.test(country)) return NextResponse.json({ error: "Invalid country" }, { status: 400 });
  if (category && !/^[a-z-]+$/.test(category)) return NextResponse.json({ error: "Invalid category" }, { status: 400 });
  const directory = modeDirectory(mode as Mode);
  const resource = country ? `countries/${country.toLowerCase()}.json` : category ? `categories/${category}.json` : "countries_metadata.json";
  try {
    const response = await fetch(`https://data.famelack.com/${directory}/${resource}`, { next: { revalidate: 300 }, signal: AbortSignal.timeout(8500) });
    if (!response.ok) return NextResponse.json({ error: "The directory is currently unavailable." }, { status: response.status === 404 ? 404 : 502 });
    return NextResponse.json(await response.json(), { headers: { "Cache-Control": "public, max-age=300, stale-while-revalidate=600" } });
  } catch {
    return NextResponse.json({ error: "Could not reach the live directory. Please try again." }, { status: 502 });
  }
}
