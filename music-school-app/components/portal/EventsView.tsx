"use client";

import { format } from 'date-fns'
import { Calendar, MapPin, Music, Award, BookOpen, Users, ArrowRight } from 'lucide-react'

export default function EventsView({ events }: { events: any[] }) {
  const registeredCount = events.filter(e => e.isRegistered).length

  return (
    <div className="space-y-12 animate-in fade-in duration-700">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
        <div>
          <h1 className="text-4xl font-black text-[#063124] tracking-tight uppercase">Events</h1>
          <p className="text-emerald-900/40 text-[13px] font-bold uppercase tracking-widest mt-1">
            Performances, workshops & community recitals
          </p>
        </div>
        <div className="bg-[#063124] text-white px-6 py-2.5 rounded-2xl text-[11px] font-black uppercase tracking-widest flex items-center gap-2 shadow-lg shadow-emerald-900/10">
          <BookOpen className="w-4 h-4 text-emerald-400" />
          {registeredCount} Registered Events
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-10">
        {events.map((event) => (
          <div key={event.id} className="bg-white rounded-[2.5rem] border border-emerald-900/5 shadow-sm overflow-hidden group hover:shadow-xl hover:shadow-emerald-900/5 transition-all">
            <div className="p-8">
              <div className="flex items-start justify-between mb-8">
                <div className="w-16 h-16 bg-emerald-900/5 rounded-2xl flex items-center justify-center border border-emerald-900/5 shadow-inner">
                  {event.type === 'annual_performance' ? (
                    <Award className="w-8 h-8 text-emerald-600" />
                  ) : event.type === 'workshop' ? (
                    <Music className="w-8 h-8 text-blue-600" />
                  ) : (
                    <Users className="w-8 h-8 text-purple-600" />
                  )}
                </div>
                <div className="text-right">
                  <p className="text-xs font-black text-emerald-900/30 uppercase tracking-[0.2em] mb-1">{event.type.replace('_', ' ')}</p>
                  {event.isRegistered && (
                    <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-xl bg-emerald-50 text-emerald-700 text-[9px] font-black uppercase tracking-widest border border-emerald-100">
                       <div className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                       Registered
                    </span>
                  )}
                </div>
              </div>

              <h2 className="text-2xl font-black text-[#063124] uppercase tracking-tight mb-4 group-hover:text-emerald-600 transition-colors">
                {event.name}
              </h2>
              <p className="text-[13px] text-emerald-900/60 leading-relaxed font-bold uppercase tracking-tight mb-8">
                {event.description}
              </p>

              <div className="grid grid-cols-2 gap-6 mb-8 pt-8 border-t border-emerald-900/5">
                <div className="space-y-1">
                  <p className="text-[10px] font-black text-emerald-900/30 uppercase tracking-widest">Date & Time</p>
                  <p className="text-[11px] font-black text-[#063124] uppercase tracking-tight flex items-center gap-2">
                    <Calendar className="w-3.5 h-3.5 text-emerald-500" />
                    {format(new Date(event.date), 'MMM d, yyyy · h:mm a')}
                  </p>
                </div>
                <div className="space-y-1">
                  <p className="text-[10px] font-black text-emerald-900/30 uppercase tracking-widest">Location</p>
                  <p className="text-[11px] font-black text-[#063124] uppercase tracking-tight flex items-center gap-2">
                    <MapPin className="w-3.5 h-3.5 text-emerald-500" />
                    {event.location}
                  </p>
                </div>
              </div>

              <div className="flex items-center justify-between">
                {event.slot ? (
                   <div className="bg-emerald-900/5 px-4 py-2 rounded-xl">
                      <p className="text-[9px] font-black text-emerald-900/30 uppercase tracking-widest">Your Slot</p>
                      <p className="text-xs font-black text-[#063124] uppercase">{event.slot}</p>
                   </div>
                ) : <div />}
                
                <button className="bg-[#063124] text-white px-8 py-3 rounded-2xl text-[11px] font-black uppercase tracking-widest flex items-center gap-2 hover:opacity-90 transition-opacity shadow-lg shadow-emerald-900/20">
                  {event.isRegistered ? 'View Details' : 'Register Now'}
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>
        ))}

        {events.length === 0 && (
          <div className="col-span-full bg-white rounded-[2.5rem] border border-emerald-900/5 p-20 text-center">
             <div className="w-20 h-20 bg-emerald-900/5 rounded-[2rem] flex items-center justify-center mx-auto mb-6">
                <BookOpen className="w-10 h-10 text-emerald-900/10" />
             </div>
             <p className="text-emerald-900/30 text-sm font-black uppercase tracking-widest">No upcoming events at the moment.</p>
          </div>
        )}
      </div>
    </div>
  )
}
