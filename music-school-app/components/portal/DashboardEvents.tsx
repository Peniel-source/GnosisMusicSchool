import { format } from 'date-fns'
import { BookOpen, MapPin, Calendar, ChevronRight } from 'lucide-react'
import Link from 'next/link'

export default function DashboardEvents({ events }: { events: any[] }) {
  const registeredEvents = events.filter(e => e.isRegistered)

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h2 className="font-black text-lg text-[#063124] uppercase tracking-tight flex items-center gap-3">
          <div className="p-2 bg-purple-50 text-purple-600 rounded-xl">
            <BookOpen className="w-5 h-5" />
          </div>
          Registered Events
        </h2>
        <Link href="/portal/events" className="text-[10px] font-black uppercase tracking-widest text-emerald-600 hover:text-emerald-700 transition-colors">
          Browse All →
        </Link>
      </div>

      <div className="bg-white rounded-[2.5rem] border border-emerald-900/5 shadow-sm overflow-hidden">
        {registeredEvents.length === 0 ? (
          <div className="text-center py-16 px-8">
            <div className="w-16 h-16 bg-emerald-900/5 rounded-[1.5rem] flex items-center justify-center mx-auto mb-4 border border-emerald-900/5">
               <BookOpen className="w-6 h-6 text-emerald-900/20" />
            </div>
            <p className="text-emerald-900/30 text-xs font-bold uppercase tracking-widest leading-relaxed">
              No registered events. <br/> Check the events tab to join!
            </p>
          </div>
        ) : (
          <div className="divide-y divide-emerald-900/5">
            {registeredEvents.map(event => (
              <div key={event.id} className="group relative flex items-center gap-6 p-6 hover:bg-emerald-900/[0.01] transition-all">
                <div className="flex-1 min-w-0">
                  <p className="text-[10px] font-black text-purple-600 uppercase tracking-widest mb-1">{event.type.replace('_', ' ')}</p>
                  <h3 className="text-sm font-black text-[#063124] uppercase tracking-tight truncate mb-2">
                    {event.name}
                  </h3>
                  
                  <div className="flex flex-wrap gap-y-1 gap-x-4 text-[11px] font-bold text-emerald-900/40 uppercase tracking-widest">
                    <span className="flex items-center gap-1.5">
                      <Calendar className="w-3 h-3" />
                      {format(new Date(event.date), 'MMM d')}
                    </span>
                    <span className="flex items-center gap-1.5">
                      <MapPin className="w-3 h-3" />
                      {event.location}
                    </span>
                  </div>
                </div>

                <Link 
                  href="/portal/events"
                  className="bg-emerald-900/5 text-[#063124] p-2.5 rounded-xl hover:bg-[#063124] hover:text-white transition-all shadow-sm"
                >
                  <ChevronRight className="w-4 h-4" />
                </Link>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
