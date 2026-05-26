import { getBlogPosts } from "@/lib/blog";
import { prisma } from "@/lib/prisma";
import HomeClient from "./HomeClient";

export default async function HomePage() {
  const posts = await getBlogPosts();
  
  // Fetch dynamic page content
  const content = await prisma.pageContent.findMany({
    where: { pageSlug: 'home', isActive: true }
  });

  // Convert array to useful object
  const homeContent = content.reduce((acc, item) => {
    acc[item.sectionKey] = item.content;
    return acc;
  }, {} as Record<string, string>);

  return <HomeClient initialPosts={posts} pageContent={homeContent} />;
}
