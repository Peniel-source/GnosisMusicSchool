"use client";

import { format } from 'date-fns'
import Link from 'next/link'
import { 
  ArrowLeft, 
  CheckCircle, 
  PauseCircle, 
  XCircle, 
  CreditCard,
  User,
  Music,
  Phone,
  Mail,
  Clock
} from 'lucide-react'
import { updateEnrollmentStatus, recordIntroPayment } from '@/app/actions/enrollment'

export default function EnrollmentDetailView({ enrollment }: { enrollment: any }) {
  const student = enrollment.student
  const user = student.user
  const guardian = student.guardian

  return (
    <div className="space-y-8 max-w-4xl">
      <Link 
        href="/admin/enrollments" 
        className="inline-flex items-center gap-2 text-sm text-slate-500 hover:text-primary transition-colors font-medium"
      >
        <ArrowLeft className="w-4 h-4" /> Back to Enrollments
      </Link>

      <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div>
          <h1 className="text-3xl font-bold text-slate-900">
            {student.firstName} {student.lastName}
          </h1>
          <p className="text-slate-500 mt-1 flex items-center gap-2">
            <Music className="w-4 h-4" />
            {enrollment.instrument.name} Enrollment
          </p>
        </div>
        <div className="flex flex-wrap gap-3">
          {enrollment.status === 'SUBMITTED' && (
            <form action={async () => {
              await recordIntroPayment(enrollment.id, 'MOBILE_MONEY', 'PENDING_OFFLINE')
            }}>
              <button className="bg-purple-600 text-white px-4 py-2 rounded-lg flex items-center gap-2 hover:opacity-90 font-bold text-sm">
                <CreditCard className="w-4 h-4" />
                Record Intro Payment
              </button>
            </form>
          )}
          
          {(enrollment.status === 'SUBMITTED' || enrollment.status === 'INTRO_BOOKED') && (
            <form action={async () => {
              await updateEnrollmentStatus(enrollment.id, 'ACTIVE')
            }}>
              <button className="bg-green-600 text-white px-4 py-2 rounded-lg flex items-center gap-2 hover:opacity-90 font-bold text-sm">
                <CheckCircle className="w-4 h-4" />
                Activate Enrollment
              </button>
            </form>
          )}

          {enrollment.status === 'ACTIVE' && (
            <form action={async () => {
              await updateEnrollmentStatus(enrollment.id, 'PAUSED')
            }}>
              <button className="bg-amber-500 text-white px-4 py-2 rounded-lg flex items-center gap-2 hover:opacity-90 font-bold text-sm">
                <PauseCircle className="w-4 h-4" />
                Pause
              </button>
            </form>
          )}

          {(enrollment.status !== 'CANCELLED') && (
            <form action={async () => {
              await updateEnrollmentStatus(enrollment.id, 'CANCELLED')
            }}>
              <button className="bg-red-50 text-red-600 border border-red-200 px-4 py-2 rounded-lg flex items-center gap-2 hover:bg-red-100 font-bold text-sm">
                <XCircle className="w-4 h-4" />
                Cancel
              </button>
            </form>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
        <div className="md:col-span-2 space-y-8">
          <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
            <h3 className="font-bold text-lg mb-4 flex items-center gap-2">
              <Clock className="w-5 h-5 text-primary" />
              Enrollment Details
            </h3>
            <dl className="grid grid-cols-2 gap-y-4 text-sm">
              <div>
                <dt className="text-slate-500 font-medium">Status</dt>
                <dd className="mt-1">
                  <span className="bg-primary/10 text-primary px-2.5 py-1 rounded-full text-xs font-black uppercase tracking-wider">
                    {enrollment.status}
                  </span>
                </dd>
              </div>
              <div>
                <dt className="text-slate-500 font-medium">Monthly Fee</dt>
                <dd className="mt-1 font-bold text-slate-900">GHS {Number(enrollment.monthlyFee).toFixed(2)}</dd>
              </div>
              <div>
                <dt className="text-slate-500 font-medium">Frequency</dt>
                <dd className="mt-1 font-bold text-slate-900">{enrollment.plan} session{enrollment.plan > 1 ? 's' : ''} per week</dd>
              </div>
              <div>
                <dt className="text-slate-500 font-medium">Lesson Mode</dt>
                <dd className="mt-1 font-bold text-slate-900 capitalize">{enrollment.mode.toLowerCase().replace('_', ' ')}</dd>
              </div>
              <div>
                <dt className="text-slate-500 font-medium">Submitted On</dt>
                <dd className="mt-1 font-bold text-slate-900">{format(new Date(enrollment.createdAt), 'PPPP')}</dd>
              </div>
              <div>
                <dt className="text-slate-500 font-medium">Start Date</dt>
                <dd className="mt-1 font-bold text-slate-900">
                  {enrollment.startDate ? format(new Date(enrollment.startDate), 'PPPP') : 'Not started'}
                </dd>
              </div>
            </dl>
          </div>

          <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
            <h3 className="font-bold text-lg mb-4 flex items-center gap-2">
              <CreditCard className="w-5 h-5 text-purple-600" />
              Recent Payments
            </h3>
            {enrollment.payments.length === 0 ? (
              <p className="text-center py-8 text-slate-400 text-sm">No payments recorded for this enrollment.</p>
            ) : (
              <div className="space-y-3">
                {enrollment.payments.map((payment: any) => (
                  <div key={payment.id} className="flex items-center justify-between p-3 rounded-xl bg-slate-50 border border-slate-100">
                    <div>
                      <p className="font-bold text-slate-900 text-sm">
                        {payment.currency} {Number(payment.amount).toFixed(2)}
                      </p>
                      <p className="text-xs text-slate-500">
                        {format(new Date(payment.createdAt), 'MMM d, yyyy')} · {payment.method}
                      </p>
                    </div>
                    <span className={`text-[10px] uppercase font-black px-2 py-0.5 rounded-md ${
                      payment.status === 'PAID' ? 'bg-green-100 text-green-700' : 'bg-amber-100 text-amber-700'
                    }`}>
                      {payment.status}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        <div className="space-y-8">
          <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
            <h3 className="font-bold text-lg mb-4 flex items-center gap-2">
              <User className="w-5 h-5 text-blue-600" />
              Contact Info
            </h3>
            <div className="space-y-4 text-sm">
              <div className="flex items-start gap-3">
                <Mail className="w-4 h-4 text-slate-400 mt-0.5" />
                <div>
                  <p className="text-slate-500 text-xs">Email</p>
                  <p className="font-bold text-slate-900">{user.email}</p>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <Phone className="w-4 h-4 text-slate-400 mt-0.5" />
                <div>
                  <p className="text-slate-500 text-xs">Phone</p>
                  <p className="font-bold text-slate-900">{user.phone || 'Not provided'}</p>
                </div>
              </div>
              <div>
                <p className="text-slate-500 text-xs mb-1">Date of Birth</p>
                <p className="font-bold text-slate-900">
                  {student.dateOfBirth ? format(new Date(student.dateOfBirth), 'MMM d, yyyy') : 'Not provided'}
                </p>
              </div>
            </div>
          </div>

          {guardian && (
            <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
              <h3 className="font-bold text-lg mb-4 flex items-center gap-2">
                <User className="w-5 h-5 text-teal-600" />
                Guardian Info
              </h3>
              <div className="space-y-4 text-sm">
                <div>
                  <p className="text-slate-500 text-xs">Full Name</p>
                  <p className="font-bold text-slate-900">{guardian.firstName} {guardian.lastName}</p>
                </div>
                <div className="flex items-start gap-3">
                  <Mail className="w-4 h-4 text-slate-400 mt-0.5" />
                  <div>
                    <p className="text-slate-500 text-xs">Email</p>
                    <p className="font-bold text-slate-900">{guardian.email}</p>
                  </div>
                </div>
                <div className="flex items-start gap-3">
                  <Phone className="w-4 h-4 text-slate-400 mt-0.5" />
                  <div>
                    <p className="text-slate-500 text-xs">Phone</p>
                    <p className="font-bold text-slate-900">{guardian.phone}</p>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
