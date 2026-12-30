import { NextResponse } from "next/server";
import { requireAdminSession } from "@/lib/requireAdmin";

export const dynamic = "force-dynamic";

interface NominatimAddress {
  city?: string;
  town?: string;
  village?: string;
  state_district?: string;
  state?: string;
  country?: string;
}

interface NominatimResult {
  place_id: number;
  display_name: string;
  address?: NominatimAddress;
}

export async function GET(request: Request) {
  const session = await requireAdminSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { searchParams } = new URL(request.url);
  const query = (searchParams.get("q") || "").trim();

  if (query.length < 2) {
    return NextResponse.json({ success: true, suggestions: [] });
  }

  try {
    const url = `https://nominatim.openstreetmap.org/search?format=json&addressdetails=1&limit=6&featuretype=city&q=${encodeURIComponent(
      query
    )}`;

    const res = await fetch(url, {
      headers: {
        "User-Agent": "AppsicaAdminPortal/1.0 (https://appsica.com)",
        "Accept-Language": "en",
      },
      cache: "no-store",
    });

    if (!res.ok) {
      return NextResponse.json({ success: true, suggestions: [] });
    }

    const data = (await res.json()) as NominatimResult[];
    const seen = new Set<string>();
    const suggestions: { label: string; full: string }[] = [];

    for (const item of data) {
      const addr = item.address || {};
      const locality =
        addr.city || addr.town || addr.village || addr.state_district || "";
      const state = addr.state || "";
      const country = addr.country || "";

      const parts = [locality, state && state !== locality ? state : "", country].filter(
        Boolean
      );
      const label =
        parts.length > 0
          ? parts.join(", ")
          : item.display_name.split(",").slice(0, 3).join(",").trim();

      if (label && !seen.has(label.toLowerCase())) {
        seen.add(label.toLowerCase());
        suggestions.push({ label, full: item.display_name });
      }
    }

    return NextResponse.json({ success: true, suggestions });
  } catch (error) {
    console.error("Geocode lookup failed:", error);
    return NextResponse.json({ success: true, suggestions: [] });
  }
}

