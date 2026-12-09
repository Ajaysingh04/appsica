import { cookies } from "next/headers";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/authOptions";
import { apiError, apiSuccess } from "@/lib/apiResponse";
import {
  getPublicPortfolioEngagement,
  resolvePublishedProject,
} from "@/lib/portfolioEngagement";

export const dynamic = "force-dynamic";

type RouteParams = { params: Promise<{ slug: string }> };

export async function GET(_request: Request, { params }: RouteParams) {
  try {
    const { slug } = await params;
    const project = (await resolvePublishedProject(slug)) as any;
    if (!project) {
      return apiError("Project not found.", 404);
    }

    const [session, cookieStore] = await Promise.all([
      getServerSession(authOptions),
      cookies(),
    ]);
    const visitorId = cookieStore.get("appsica_visitor_id")?.value?.trim();

    const summaries = await getPublicPortfolioEngagement({
      userId: session?.user?.id,
      visitorId,
    });
    const found = summaries.find((s) => s.projectId === String(project._id));

    return apiSuccess({
      projectId: String(project._id),
      slug: project.slug,
      title: project.title,
      rating: found?.rating ?? 4.0,
      rank: found?.rank ?? 1,
      isTrending: found?.isTrending ?? false,
      isMostLiked: found?.isMostLiked ?? false,
      likedByMe: found?.likedByMe ?? false,
    });
  } catch (error: any) {
    return apiError(error?.message || "Failed to fetch project likes.", 500);
  }
}
