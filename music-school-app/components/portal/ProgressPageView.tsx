"use client";

import { format } from 'date-fns'
import { Award, Star, User, Quote, TrendingUp } from 'lucide-react'

export default function ProgressPageView({ groupedNotes, notesCount }: any) {
  return (
    <div className="space-y-12">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
        <div>
          <h1 className="text-4xl font-black text-[#063124] tracking-tight uppercase">Progress</h1>
          <p className="text-emerald-900/40 text-[13px] font-bold uppercase tracking-widest mt-1">
            Learning milestones & instructor evaluations
          </p>
        </div>
        <div className="bg-[#063124] text-white px-6 py-2.5 rounded-2xl text-[11px] font-black uppercase tracking-widest flex items-center gap-2 shadow-lg shadow-emerald-900/10">
          <Award className="w-4 h-4 text-emerald-400" />
          Level 1 Progressing
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-8">
        <div className="bg-white p-8 rounded-[2.5rem] border border-emerald-900/5 shadow-sm">
           <div className="flex items-center gap-3 text-emerald-900/40 mb-6">
            <div className="p-3 bg-amber-50 text-amber-600 rounded-2xl">
              <Star className="w-5 h-5" />
            </div>
            <p className="text-[11px] font-black uppercase tracking-widest">Skill Level</p>
          </div>
          <p className="text-3xl font-black text-[#063124] tracking-tight uppercase">Intermediate</p>
        </div>

        <div className="bg-white p-8 rounded-[2.5rem] border border-emerald-900/5 shadow-sm">
           <div className="flex items-center gap-3 text-emerald-900/40 mb-6">
            <div className="p-3 bg-emerald-50 text-emerald-600 rounded-2xl">
              <TrendingUp className="w-5 h-5" />
            </div>
            <p className="text-[11px] font-black uppercase tracking-widest">Growth Rate</p>
          </div>
          <p className="text-3xl font-black text-[#063124] tracking-tight">+14% <span className="text-sm text-emerald-900/30">vs Last Term</span></p>
        </div>

        <div className="bg-white p-8 rounded-[2.5rem] border border-emerald-900/5 shadow-sm">
           <div className="flex items-center gap-3 text-emerald-900/40 mb-6">
            <div className="p-3 bg-blue-50 text-blue-600 rounded-2xl">
              <Award className="w-5 h-5" />
            </div>
            <p className="text-[11px] font-black uppercase tracking-widest">Certificates</p>
          </div>
          <p className="text-3xl font-black text-[#063124] tracking-tight">02 <span className="text-sm text-emerald-900/30">Earned</span></p>
        </div>
      </div>

      <div className="space-y-16">
        {Object.entries(groupedNotes).map(([term, termNotes]: any) => (
          <section key={term} className="space-y-8">
            <div className="flex items-center gap-4 px-4">
               <h2 className="text-sm font-black text-emerald-900/20 uppercase tracking-[0.3em]">{term}</h2>
               <div className="h-px flex-1 bg-emerald-900/5" />
            </div>

            <div className="grid grid-cols-1 gap-8">
              {termNotes.map((note: any) => (
                <div key={note.id} className="bg-white p-8 rounded-[2.5rem] border border-emerald-900/5 shadow-sm relative overflow-hidden group">
                  <div className="absolute top-0 right-0 p-8 text-emerald-900/[0.03] -z-0">
                    <Quote className="w-24 h-24 rotate-180" />
                  </div>
                  
                  <div className="relative z-10">
                    <p className="text-lg font-black text-[#063124] leading-relaxed uppercase tracking-tight max-w-3xl mb-8">
                      {note.content}
                    </p>

                    <div className="flex items-center justify-between pt-6 border-t border-emerald-900/5">
                      <div className="flex items-center gap-4">
                        <div className="w-12 h-12 rounded-2xl bg-emerald-900/5 flex items-center justify-center border border-emerald-900/5">
                          <User className="w-6 h-6 text-emerald-900/20" />
                        </div>
                        <div>
                          <p className="text-xs font-black text-[#063124] uppercase tracking-widest leading-none">
                            Instr. {note.instructor.firstName} {note.instructor.lastName}
                          </p>
                          <p className="text-[10px] font-bold text-emerald-500 uppercase mt-1.5">Expert Evaluation</p>
                        </div>
                      </div>
                      <div className="text-right">
                         <p className="text-[10px] font-black text-emerald-900/30 uppercase tracking-[0.15em]">Recorded On</p>
                         <p className="text-xs font-black text-[#063124] uppercase tracking-tight mt-1">{format(new Date(note.createdAt), 'MMMM d, yyyy')}</p>
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </section>
        ))}

        {notesCount === 0 && (
          <div className="bg-white rounded-[2.5rem] border border-emerald-900/5 p-20 text-center">
             <div className="w-20 h-20 bg-emerald-900/5 rounded-[2rem] flex items-center justify-center mx-auto mb-6">
                <Star className="w-10 h-10 text-emerald-900/10" />
             </div>
             <p className="text-emerald-900/30 text-sm font-black uppercase tracking-widest">Your progress journey is just beginning.</p>
          </div>
        )}
      </div>
    </div>
  )
}
