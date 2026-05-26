import { prisma } from './prisma';

export type ContentBlock =
  | { type: "paragraph"; text: string }
  | { type: "heading"; text: string }
  | { type: "subheading"; text: string }
  | { type: "list"; items: string[] }
  | { type: "quote"; text: string; author?: string };

export type BlogPost = {
  id: string;
  slug: string;
  title: string;
  tag: string | null;
  image: string;
  excerpt: string;
  readingTime: string | null;
  author: string;
  authorRole: string;
  content: any; // Using any for JSON content compatibility
  publishedAt: Date | null;
  isPublished: boolean;
};

export async function getBlogPosts() {
  try {
    return await prisma.blogPost.findMany({
      where: { isPublished: true },
      orderBy: { publishedAt: 'desc' }
    });
  } catch (error) {
    console.error('Failed to fetch blog posts:', error);
    return []; // Return empty array on database error
  }
}

export async function getPostBySlug(slug: string) {
  try {
    return await prisma.blogPost.findUnique({
      where: { slug }
    });
  } catch (error) {
    console.error('Failed to fetch blog post:', error);
    return null; // Return null on database error
  }
}
