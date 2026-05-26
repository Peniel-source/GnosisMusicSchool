"use client";

import Link from 'next/link'
import { Plus, Edit, Trash2, Eye, EyeOff, MoreHorizontal } from 'lucide-react'
import { format } from 'date-fns'

export default function BlogTable({ posts }: { posts: any[] }) {
  return (
    <div className="space-y-10">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
        <div>
          <h1 className="text-3xl font-black text-[#063124] tracking-tight uppercase">Journal</h1>
          <p className="text-emerald-900/40 text-[13px] font-bold uppercase tracking-widest mt-1">
            Content management & blog publishing
          </p>
        </div>
        <Link 
          href="/admin/blog/new" 
          className="bg-[#063124] text-white px-6 py-2.5 rounded-2xl text-[11px] font-black uppercase tracking-widest flex items-center gap-2 hover:opacity-90 transition-opacity shadow-lg shadow-emerald-900/10"
        >
          <Plus className="w-4 h-4" />
          Create Post
        </Link>
      </div>

      <div className="bg-white rounded-[2.5rem] border border-emerald-900/5 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-emerald-900/[0.02] border-b border-emerald-900/5">
                <th className="px-8 py-6 text-[10px] font-black uppercase tracking-[0.2em] text-emerald-900/30">Article details</th>
                <th className="px-8 py-6 text-[10px] font-black uppercase tracking-[0.2em] text-emerald-900/30">Author</th>
                <th className="px-8 py-6 text-[10px] font-black uppercase tracking-[0.2em] text-emerald-900/30">Release date</th>
                <th className="px-8 py-6 text-[10px] font-black uppercase tracking-[0.2em] text-emerald-900/30">Visibility</th>
                <th className="px-8 py-6 text-[10px] font-black uppercase tracking-[0.2em] text-emerald-900/30 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-emerald-900/5">
              {posts.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-8 py-20 text-center text-emerald-900/20 text-xs font-bold uppercase tracking-widest italic">
                    No articles found in repository
                  </td>
                </tr>
              ) : (
                posts.map((post) => (
                  <tr key={post.id} className="hover:bg-emerald-900/[0.01] transition-colors">
                    <td className="px-8 py-6">
                      <div className="flex items-center gap-4">
                        <div className="w-14 h-14 rounded-2xl bg-emerald-900/5 border border-emerald-900/5 overflow-hidden flex-shrink-0">
                          {post.image ? (
                             <img src={post.image} alt="" className="w-full h-full object-cover opacity-80" />
                          ) : (
                            <div className="w-full h-full flex items-center justify-center text-emerald-900/20">
                              <BookOpen className="w-6 h-6" />
                            </div>
                          )}
                        </div>
                        <div className="min-w-0">
                          <p className="font-black text-[#063124] text-sm uppercase tracking-tight truncate max-w-[240px] leading-tight">{post.title}</p>
                          <p className="text-[10px] font-bold text-emerald-900/30 uppercase tracking-widest mt-1.5 truncate max-w-[200px]">slug: {post.slug}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-8 py-6">
                      <p className="text-[#063124] font-black text-[11px] uppercase tracking-wider">{post.author}</p>
                      <p className="text-[10px] font-bold text-emerald-900/30 uppercase tracking-widest mt-1">{post.authorRole.split(',')[0]}</p>
                    </td>
                    <td className="px-8 py-6 text-[11px] text-emerald-900/40 font-bold uppercase tracking-widest">
                      {post.publishedAt ? format(new Date(post.publishedAt), 'MMM d, yyyy') : 'Scheduled'}
                    </td>
                    <td className="px-8 py-6">
                      {post.isPublished ? (
                        <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-[9px] uppercase font-black tracking-[0.15em] bg-emerald-50 text-emerald-700 border border-emerald-200">
                          <div className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                          Live
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-[9px] uppercase font-black tracking-[0.15em] bg-slate-50 text-slate-500 border border-slate-200">
                          <div className="w-1.5 h-1.5 rounded-full bg-slate-400" />
                          Draft
                        </span>
                      )}
                    </td>
                    <td className="px-8 py-6 text-right">
                      <div className="flex items-center justify-end gap-3">
                        <Link 
                          href={`/admin/blog/${post.id}/edit`}
                          className="bg-emerald-900/5 text-[#063124] p-2.5 rounded-xl hover:bg-[#063124] hover:text-white transition-all shadow-sm"
                        >
                          <Edit className="w-4 h-4" />
                        </Link>
                        <button className="text-emerald-900/20 hover:text-red-500 p-1">
                          <Trash2 className="w-4 h-4" />
                        </button>
                        <button className="text-emerald-900/20 hover:text-emerald-900 p-1">
                          <MoreHorizontal className="w-5 h-5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}
