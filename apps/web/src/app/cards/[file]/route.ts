import { pictureFiles } from "@/lib/gallery";

// The pictures are drawn once, when the site is built
export const dynamic = "force-static";
export const dynamicParams = false;
export const generateStaticParams = () => [...pictureFiles.keys()].map((file) => ({ file }));

export async function GET(_request: Request, { params }: RouteContext<"/cards/[file]">) {
  const svg = pictureFiles.get((await params).file);
  if (!svg) return new Response(null, { status: 404 });
  return new Response(svg, { headers: { "Content-Type": "image/svg+xml; charset=utf-8" } });
}
