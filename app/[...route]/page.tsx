import Explorer from "@/components/explorer";
import { CATEGORIES, FALLBACK_COUNTRIES, MODES, categoryKey } from "@/lib/catalog";

export function generateStaticParams() {
  const paths = ["about", "faq", "privacy", "feedback"].map((route) => ({ route: [route] }));
  for (const mode of MODES) {
    const collection = mode.id === "webcam" ? "webcams" : mode.id;
    paths.push({ route: [collection] });
    paths.push({ route: [collection, "favorites"] });
    paths.push({ route: [collection, "all"] });
    for (const country of [...FALLBACK_COUNTRIES, { code: "UK" }]) {
      const code = country.code.toLowerCase();
      paths.push({ route: [collection, code] }, { route: [collection, "countries", code] });
    }
    for (const category of CATEGORIES[mode.id]) {
      const key = categoryKey(category);
      paths.push({ route: [collection, key] }, { route: [collection, "categories", key] });
    }
  }
  return paths;
}

export default function RoutePage() {
  return <Explorer />;
}
