import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { allRoadmapSlugs, slugToRoadmap } from "@/lib/roadmap";
import RoadmapView from "./RoadmapView";

// Every instrument roadmap is known at build time, so build them all as static pages.
export const dynamicParams = false;

export function generateStaticParams() {
  return allRoadmapSlugs().map((slug) => ({ slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const roadmap = slugToRoadmap(slug);
  if (!roadmap) return {};
  return {
    title: `${roadmap.instrument} Roadmap | Gnosis Fundamental Music Academy`,
    description: roadmap.tagline,
  };
}

export default async function RoadmapPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  if (!slugToRoadmap(slug)) notFound();
  return <RoadmapView slug={slug} />;
}
