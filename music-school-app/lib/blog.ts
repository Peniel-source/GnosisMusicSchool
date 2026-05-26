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
  return prisma.blogPost.findMany({
    where: { isPublished: true },
    orderBy: { publishedAt: 'desc' }
  });
}

export async function getPostBySlug(slug: string) {
  return prisma.blogPost.findUnique({
    where: { slug }
  });
}
