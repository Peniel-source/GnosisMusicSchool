import { format } from 'date-fns'

export default function ProgressNotes({ notes }: { notes: any[] }) {
  return (
    <div className="bg-white rounded-xl border p-5">
      <h2 className="font-medium mb-4">Progress notes</h2>
      {notes.length === 0 ? (
        <p className="text-sm text-gray-400">No notes from your instructor yet.</p>
      ) : (
        <ul className="space-y-4">
          {notes.map(note => (
            <li key={note.id} className="border-l-2 border-gray-100 pl-3">
              <p className="text-sm">{note.content}</p>
              <p className="text-xs text-gray-400 mt-1">
                {note.instructor.firstName} {note.instructor.lastName}
                {note.term && ` · ${note.term}`}
                {' · '}{format(new Date(note.createdAt), 'MMM d, yyyy')}
              </p>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}