import { cookies } from "next/headers";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/authOptions";
import { apiError, apiSuccess } from "@/lib/apiResponse";
import { getPublicPortfolioEngagement } from "@/lib/portfolioEngagement";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const [session, cookieStore] = await Promise.all([
      getServerSession(authOptions),
      cookies(),
    ]);
    const visitorId = cookieStore.get("appsica_visitor_id")?.value?.trim();

    const engagement = await getPublicPortfolioEngagement({
      userId: session?.user?.id,
      visitorId,
    });
    return apiSuccess({ engagement });
  } catch (error: any) {
    return apiError(
      error?.message || "Failed to fetch portfolio engagement.",
      500
    );
  }
}
