"use client";

import { useState } from 'react'
import { Type, Image as ImageIcon, Save, CheckCircle, AlertCircle } from 'lucide-react'
import { updatePageContent } from '@/app/actions/cms'

export default function PageContentEditor({ item }: { item: any }) {
  const [content, setContent] = useState(item.content)
  const [status, setStatus] = useState<'idle' | 'saving' | 'success' | 'error'>('idle')

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault()
    setStatus('saving')
    
    const result = await updatePageContent(item.id, content)
    
    if (result.success) {
      setStatus('success')
      setTimeout(() => setStatus('idle'), 2000)
    } else {
      setStatus('error')
    }
  }

  return (
    <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm flex flex-col h-full">
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2">
          <div className="p-1.5 bg-slate-50 rounded-lg border border-slate-100">
            {item.sectionKey.includes('image') ? (
              <ImageIcon className="w-4 h-4 text-slate-400" />
            ) : (
              <Type className="w-4 h-4 text-slate-400" />
            )}
          </div>
          <span className="text-xs font-black uppercase tracking-widest text-slate-400">
            {item.sectionKey.replace('-', ' ')}
          </span>
        </div>
        
        {status === 'success' && (
          <span className="text-[10px] font-bold text-green-600 flex items-center gap-1 animate-in fade-in">
            <CheckCircle className="w-3 h-3" /> Saved
          </span>
        )}
        {status === 'error' && (
          <span className="text-[10px] font-bold text-red-600 flex items-center gap-1 animate-in shake">
            <AlertCircle className="w-3 h-3" /> Error
          </span>
        )}
      </div>
      
      <form onSubmit={handleSave} className="flex-1 flex flex-col gap-4">
        <textarea 
          value={content}
          onChange={(e) => setContent(e.target.value)}
          rows={3}
          className="w-full flex-1 p-3 text-sm bg-slate-50 border border-slate-100 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary/20 transition-all font-medium text-slate-700 leading-relaxed resize-none"
        />
        <button 
          type="submit"
          disabled={status === 'saving' || content === item.content}
          className={`self-end px-4 py-2 rounded-lg flex items-center gap-2 transition-all font-bold text-xs shadow-sm ${
            content === item.content 
              ? 'bg-slate-100 text-slate-400 cursor-not-allowed' 
              : 'bg-slate-900 text-white hover:opacity-90 active:scale-95'
          }`}
        >
          <Save className="w-3.5 h-3.5" />
          {status === 'saving' ? 'Saving...' : 'Save Changes'}
        </button>
      </form>
    </div>
  )
}
