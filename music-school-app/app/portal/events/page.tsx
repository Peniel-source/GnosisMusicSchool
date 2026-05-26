import { getCurrentUser } from '@/lib/auth'
import { getStudentByUserId } from '@/lib/data/student'
import { prisma } from '@/lib/prisma'
import { redirect } from 'next/navigation'
import EventsView from '@/components/portal/EventsView'

async function getEvents(studentId: string) {
  const [allEvents, registrations] = await Promise.all([
    prisma.event.findMany({
      orderBy: { date: 'asc' }
    }),
    prisma.eventRegistration.findMany({
      where: { studentId }
    })
  ])

  return allEvents.map(event => ({
    ...event,
    isRegistered: registrations.some(r => r.eventId === event.id),
    slot: registrations.find(r => r.eventId === event.id)?.slot
  }))
}

export default async function EventsPage() {
  const user = await getCurrentUser()
  const student = await getStudentByUserId(user.id)
  if (!student) redirect('/login')

  const events = await getEvents(student.id)

  return <EventsView events={events} />
}
