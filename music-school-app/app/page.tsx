import { getBlogPosts } from "@/lib/blog";
import { prisma } from "@/lib/prisma";
import HomeClient from "./HomeClient";

export default async function HomePage() {
  const posts = await getBlogPosts();
  
  // Fetch dynamic page content with fallback
  let homeContent: Record<string, string> = {};
  
  try {
    const content = await prisma.pageContent.findMany({
      where: { pageSlug: 'home', isActive: true }
    });

    // Convert array to useful object
    homeContent = content.reduce((acc, item) => {
      acc[item.sectionKey] = item.content;
      return acc;
    }, {} as Record<string, string>);
  } catch (error) {
    // Log error but don't crash the page - use empty content fallback
    console.error('Failed to fetch page content:', error);
    // Page will render with default content from HomeClient
  }

  return <HomeClient initialPosts={posts} pageContent={homeContent} />;
}
