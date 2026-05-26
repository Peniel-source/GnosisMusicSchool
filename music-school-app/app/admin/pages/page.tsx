import { prisma } from '@/lib/prisma'
import PageContentEditor from '@/components/admin/PageContentEditor'

async function getPageContents() {
  return prisma.pageContent.findMany({
    orderBy: [
      { pageSlug: 'asc' },
      { sectionKey: 'asc' }
    ]
  })
}

export default async function AdminPagesPage() {
  const contents = await getPageContents()
  
  // Group by page
  const pages = contents.reduce((acc, item) => {
    if (!acc[item.pageSlug]) acc[item.pageSlug] = []
    acc[item.pageSlug].push(item)
    return acc
  }, {} as Record<string, typeof contents>)

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Page Content Management</h1>
        <p className="text-slate-500 mt-1">Edit text and links across your public website.</p>
      </div>

      <div className="space-y-12">
        {Object.entries(pages).map(([slug, items]) => (
          <section key={slug} className="space-y-4">
            <div className="flex items-center gap-2 border-b border-slate-200 pb-2">
              <h2 className="text-lg font-bold text-slate-900 capitalize">{slug} Page</h2>
            </div>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {items.map((item) => (
                <PageContentEditor key={item.id} item={item} />
              ))}
            </div>
          </section>
        ))}
      </div>
    </div>
  )
}
