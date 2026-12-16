import connectDB from "@/lib/mongodb";
import Project from "@/models/Project";
import { Metadata } from "next";
import { defaultPortfolio } from "@/lib/defaultData";
import PortfolioGridClient, { ProjectCardData } from "@/app/components/Portfolio/PortfolioGridClient";
import PortfolioHeroClient from "@/app/components/Portfolio/PortfolioHeroClient";

export const dynamic = "force-dynamic";
export const revalidate = 0;

export const metadata: Metadata = {
  title: "Portfolio & Case Studies | Appsica",
  description: "Explore our portfolio of selected client work across web, mobile, and cloud. Discover how Appsica builds scalable and maintainable digital solutions.",
  keywords: ["Appsica Portfolio", "Case Studies", "Software Projects", "Web Development Work"],
};

function formatLiveUrl(url?: string) {
  if (!url || !url.trim()) return "";
  const trimmed = url.trim();
  if (trimmed.startsWith("http://") || trimmed.startsWith("https://")) {
    return trimmed;
  }
  return `https://${trimmed}`;
}

const page = async () => {
  let projects: ProjectCardData[] = [];

  try {
    await connectDB();
    const docs = await Project.find({ published: { $ne: false }, isDemo: { $ne: true } })
      .sort({ order: 1, createdAt: -1 })
      .select("_id title slug summary coverImage images liveLink category playStoreUrl appStoreUrl apps techStack likesCount")
      .lean();

    if (docs && docs.length > 0) {
      projects = docs.map((item: any) => ({
        _id: String(item._id),
        title: item.title,
        slug: item.slug,
        summary: item.summary,
        coverImage: item.coverImage,
        images: item.images || [],
        liveLink: formatLiveUrl(item.liveLink),
        category: item.category || "",
        playStoreUrl: formatLiveUrl(item.playStoreUrl),
        appStoreUrl: formatLiveUrl(item.appStoreUrl),
        apps: Array.isArray(item.apps) ? item.apps : [],
        tag: (item.apps && item.apps.length > 1) ? `${item.apps.length} Apps Suite` : item.playStoreUrl ? "Google Play" : item.liveLink ? "Live App" : "Case Study",
        techStack: item.techStack || ["React", "Cloud", "Node.js"],
        likesCount: Number(item.likesCount) || 0,
      }));
    } else {
      projects = (defaultPortfolio || []).map((item) => ({
        title: item.title,
        slug: item.slug,
        summary: item.summary,
        coverImage: item.coverImage || item.image || "",
        images: item.images || [],
        liveLink: formatLiveUrl(item.liveLink),
        category: item.category || "",
        playStoreUrl: formatLiveUrl(item.playStoreUrl),
        appStoreUrl: formatLiveUrl(item.appStoreUrl),
        apps: Array.isArray(item.apps) ? item.apps : [],
        tag: (item.apps && item.apps.length > 1) ? `${item.apps.length} Apps Suite` : item.playStoreUrl ? "Google Play" : item.liveLink ? "Live App" : "Case Study",
        techStack: item.techStack || ["Next.js", "Tailwind", "Cloud"],
      }));
    }
  } catch {
    projects = (defaultPortfolio || []).map((item) => ({
      title: item.title,
      slug: item.slug,
      summary: item.summary,
      coverImage: item.coverImage || item.image || "",
      images: item.images || [],
      liveLink: formatLiveUrl(item.liveLink),
      category: item.category || "",
      playStoreUrl: formatLiveUrl(item.playStoreUrl),
      appStoreUrl: formatLiveUrl(item.appStoreUrl),
      apps: Array.isArray(item.apps) ? item.apps : [],
      tag: (item.apps && item.apps.length > 1) ? `${item.apps.length} Apps Suite` : item.playStoreUrl ? "Google Play" : item.liveLink ? "Live App" : "Case Study",
      techStack: item.techStack || ["Next.js", "Tailwind", "Cloud"],
    }));
  }

  return (
    <>
      <PortfolioHeroClient />
      <section id="projects-grid" className="bg-slate-950 py-16 relative border-t border-white/5">
        {/* Background ambient glows */}
        <div className="absolute top-1/2 left-1/4 w-[600px] h-[600px] bg-blue-600/10 rounded-full blur-[150px] pointer-events-none" />
        <div className="absolute inset-0 tech-grid-pattern opacity-20 pointer-events-none" />

        <div className="container mx-auto px-4 lg:max-w-7xl relative z-10">
          <PortfolioGridClient projects={projects} />
        </div>
      </section>
    </>
  );
};

export default page;
