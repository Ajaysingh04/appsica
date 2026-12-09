import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/authOptions";
import { apiError, apiSuccess } from "@/lib/apiResponse";
import { getPublicPortfolioEngagement } from "@/lib/portfolioEngagement";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const session = await getServerSession(authOptions);
    const engagement = await getPublicPortfolioEngagement(session?.user?.id);
    return apiSuccess({ engagement });
  } catch (error: any) {
    return apiError(
      error?.message || "Failed to fetch portfolio engagement.",
      500
    );
  }
}

