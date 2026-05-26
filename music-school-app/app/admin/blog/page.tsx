import { prisma } from '@/lib/prisma'
import BlogTable from '@/components/admin/BlogTable'

async function getPosts() {
  return prisma.blogPost.findMany({
    orderBy: { createdAt: 'desc' }
  })
}

export default async function AdminBlogPage() {
  const posts = await getPosts()

  return <BlogTable posts={posts} />
}
