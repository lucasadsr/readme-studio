import { Studio } from "@/components/studio";
import { getApp } from "@/lib/server/app";

// The settings of the GitHub App are read when the page opens, not when the site is built
export const dynamic = "force-dynamic";

export default function Home() {
  return <Studio canPublish={getApp() !== null} />;
}
