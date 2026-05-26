'use server'

import { prisma } from '@/lib/prisma'
import { revalidatePath } from 'next/cache'

export async function updatePageContent(id: string, content: string) {
  try {
    await prisma.pageContent.update({
      where: { id },
      data: { content }
    })
    
    revalidatePath('/admin/pages')
    revalidatePath('/')
    return { success: true }
  } catch (error) {
    console.error('Failed to update content:', error)
    return { error: 'Failed to update content' }
  }
}
