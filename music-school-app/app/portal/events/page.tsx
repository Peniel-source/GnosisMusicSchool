import { getCurrentUser } from '@/lib/auth'
import { getStudentByUserId } from '@/lib/data/student'
import { prisma } from '@/lib/prisma'
import { redirect } from 'next/navigation'
import { format, isPast } from 'date-fns'

async function getStudentEvents(studentId: string) {
  const [registered, upcoming] = await Promise.all([
    // Events this student registered for
    prisma.eventRegistration.findMany({
      where: { studentId },
      include: { event: true },
      orderBy: { event: { date: 'asc' } }
    }),

    // All upcoming events (so student can see what's available)
    prisma.event.findMany({
      where: { date: { gte: new Date() } },
      orderBy: { date: 'asc' }
    })
  ])

  const registeredEventIds = new Set(registered.map(r => r.eventId))

  return {
    registered,
    unregistered: upcoming.filter(e => !registeredEventIds.has(e.id))
  }
}

const typeLabels: Record<string, string> = {
  annual_performance: 'Annual Performance',
  workshop: 'Workshop',
  open_mic: 'Open Mic',
}

export default async function EventsPage() {
  const user = await getCurrentUser()
  const student = await getStudentByUserId(user.id)
  if (!student) redirect('/login')

  const { registered, unregistered } = await getStudentEvents(student.id)

  const upcomingRegistered = registered.filter(r => !isPast(new Date(r.event.date)))
  const pastRegistered = registered.filter(r => isPast(new Date(r.event.date)))

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-semibold">Events</h1>
        <p className="text-gray-500 text-sm mt-1">
          Performances, workshops and school events
        </p>
      </div>

      {/* Registered upcoming */}
      <section>
        <h2 className="text-sm font-medium text-gray-500 uppercase tracking-wide mb-3">
          Your upcoming events
        </h2>
        {upcomingRegistered.length === 0 ? (
          <div className="bg-white rounded-xl border p-6 text-sm text-gray-400">
            You haven't registered for any upcoming events.
          </div>
        ) : (
          <div className="space-y-3">
            {upcomingRegistered.map(({ event, slot }) => (
              <div key={event.id} className="bg-white rounded-xl border p-5 flex items-center justify-between">
                <div>
                  <div className="flex items-center gap-2">
                    <p className="font-medium">{event.name}</p>
                    <span className="text-xs bg-purple-50 text-purple-700 px-2 py-0.5 rounded-full">
                      {typeLabels[event.type] || event.type}
                    </span>
                  </div>
                  <p className="text-sm text-gray-500 mt-0.5">
                    {format(new Date(event.date), 'EEEE, MMM d yyyy · h:mm a')}
                  </p>
                  <p className="text-xs text-gray-400">
                    {event.location}
                    {slot && ` · Slot: ${slot}`}
                  </p>
                </div>
                <span className="text-xs bg-green-50 text-green-700 px-3 py-1 rounded-full font-medium">
                  Registered
                </span>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Available to register */}
      {unregistered.length > 0 && (
        <section>
          <h2 className="text-sm font-medium text-gray-500 uppercase tracking-wide mb-3">
            Other upcoming events
          </h2>
          <div className="space-y-3">
            {unregistered.map(event => (
              <div key={event.id} className="bg-white rounded-xl border p-5 flex items-center justify-between">
                <div>
                  <div className="flex items-center gap-2">
                    <p className="font-medium">{event.name}</p>
                    <span className="text-xs bg-gray-100 text-gray-500 px-2 py-0.5 rounded-full">
                      {typeLabels[event.type] || event.type}
                    </span>
                  </div>
                  <p className="text-sm text-gray-500 mt-0.5">
                    {format(new Date(event.date), 'EEEE, MMM d yyyy · h:mm a')}
                  </p>
                  <p className="text-xs text-gray-400">{event.location}</p>
                </div>
                <span className="text-xs text-gray-400 border rounded-full px-3 py-1">
                  Contact school to register
                </span>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Past events */}
      {pastRegistered.length > 0 && (
        <section>
          <h2 className="text-sm font-medium text-gray-500 uppercase tracking-wide mb-3">
            Past events
          </h2>
          <div className="space-y-3">
            {pastRegistered.map(({ event, slot }) => (
              <div key={event.id} className="bg-white rounded-xl border p-5 flex items-center justify-between opacity-60">
                <div>
                  <p className="font-medium text-gray-700">{event.name}</p>
                  <p className="text-sm text-gray-400">
                    {format(new Date(event.date), 'MMM d, yyyy')} · {event.location}
                  </p>
                  {slot && <p className="text-xs text-gray-400">Slot: {slot}</p>}
                </div>
                <span className="text-xs bg-gray-50 text-gray-400 px-3 py-1 rounded-full">
                  Completed
                </span>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  )
}