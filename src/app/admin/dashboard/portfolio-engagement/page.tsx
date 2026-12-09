import { redirect } from "next/navigation";
import { requireAdminSession } from "@/lib/requireAdmin";
import PortfolioEngagementClient from "./PortfolioEngagementClient";

export const dynamic = "force-dynamic";

export default async function PortfolioEngagementPage() {
  const session = await requireAdminSession();
  if (!session) {
    redirect("/admin/login");
  }

  return <PortfolioEngagementClient />;
}

