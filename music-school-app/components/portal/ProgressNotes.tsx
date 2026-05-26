import { format } from 'date-fns'
import { Award, User, Star } from 'lucide-react'

export default function ProgressNotes({ notes }: { notes: any[] }) {
  if (notes.length === 0) {
    return (
      <div className="text-center py-8 px-4">
        <div className="w-12 h-12 bg-gray-100 rounded-lg flex items-center justify-center mx-auto mb-3">
          <Star className="w-6 h-6 text-gray-400" />
        </div>
        <p className="text-gray-500 text-sm font-semibold">No instructor notes yet</p>
      </div>
    )
  }

  return (
    <div className="space-y-3">
      {notes.slice(0, 2).map(note => (
        <div key={note.id} className="border border-gray-200 rounded-lg p-4 hover:shadow-md transition-all">
          <div className="flex items-start gap-3 mb-3">
            <div className="w-10 h-10 bg-amber-100 rounded-lg flex items-center justify-center flex-shrink-0">
              <User className="w-5 h-5 text-amber-600" />
            </div>
            <div className="flex-1">
              <p className="text-sm font-bold text-gray-900">
                {note.instructor.firstName} {note.instructor.lastName}
              </p>
              <p className="text-xs text-gray-500">{format(new Date(note.createdAt), 'MMM d, yyyy')}</p>
            </div>
          </div>
          <p className="text-sm text-gray-700 leading-relaxed">{note.content}</p>
          {note.term && (
            <p className="text-xs font-semibold text-gray-500 mt-2 uppercase tracking-wide">Term: {note.term}</p>
          )}
        </div>
      ))}
      {notes.length > 2 && (
        <p className="text-center text-xs text-gray-500 pt-2">+{notes.length - 2} more notes</p>
      )}
    </div>
  )
}
