"use client";

import Link from "next/link";
import { AlertCircle, Clock, CalendarDays, ArrowRight, RefreshCw, MessageCircle, CheckCircle, Pause, XCircle, Music } from "lucide-react";
import { format } from "date-fns";

export default function PortalPendingView({ status, enrollment, student }: any) {
  if (status === "NO_ENROLLMENT") {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-50 via-white to-blue-50/30 flex items-center justify-center px-4">
        <div className="max-w-2xl mx-auto text-center">
          <div className="w-32 h-32 bg-blue-100 rounded-3xl flex items-center justify-center mx-auto mb-8 shadow-lg">
            <Music className="w-16 h-16 text-blue-600" />
          </div>
          <h1 className="text-5xl font-bold text-gray-900 mb-4">Start Your Journey</h1>
          <p className="text-xl text-gray-600 mb-8 leading-relaxed">
            Begin your musical education with Gnosis Music School. Choose your instrument and enroll today to get started.
          </p>
          <Link 
            href="/registration" 
            className="inline-flex items-center gap-2 bg-emerald-600 hover:bg-emerald-700 text-white px-8 py-4 rounded-lg text-lg font-semibold transition-all shadow-lg"
          >
            Enroll Now
            <ArrowRight className="w-5 h-5" />
          </Link>
        </div>
      </div>
    );
  }

  const isSubmitted = status === "SUBMITTED";
  const isIntroBooked = status === "INTRO_BOOKED";
  const isPaused = status === "PAUSED";
  const isCancelled = status === "CANCELLED";

  const statusConfig = {
    submitted: {
      icon: Clock,
      color: 'blue',
      bgColor: 'bg-blue-50',
      borderColor: 'border-blue-200',
      title: 'Your Enrollment is Under Review',
      subtitle: 'Processing Status',
      description: `Your enrollment for ${enrollment?.instrument?.name || 'Music'} is being reviewed by our admissions team. We'll contact you within 48 hours to confirm your lesson schedule and get you started.`,
      details: [
        { label: 'Status', value: 'Under Review' },
        { label: 'Expected Timeline', value: '24-48 hours' },
        { label: 'Next Step', value: 'Confirmation call/SMS' }
      ]
    },
    introBooked: {
      icon: CheckCircle,
      color: 'emerald',
      bgColor: 'bg-emerald-50',
      borderColor: 'border-emerald-200',
      title: 'Intro Lesson Scheduled',
      subtitle: 'Getting Ready',
      description: 'Congratulations! Your introductory lesson has been confirmed. Check your email for details about your first lesson, including the time, location, and what to bring.',
      details: [
        { label: 'Instrument', value: enrollment?.instrument?.name },
        { label: 'Status', value: 'Lesson Confirmed' },
        { label: 'Next Step', value: 'Attend your first lesson' }
      ]
    },
    paused: {
      icon: Pause,
      color: 'amber',
      bgColor: 'bg-amber-50',
      borderColor: 'border-amber-200',
      title: 'Your Account is Paused',
      subtitle: 'Temporarily On Hold',
      description: 'Your lessons are currently on hold. We\'re ready to help you get back on track whenever you\'re ready. Reach out to our support team to reactivate your enrollment.',
      details: [
        { label: 'Status', value: 'Paused' },
        { label: 'Reason', value: 'To be confirmed' },
        { label: 'Action', value: 'Contact support to resume' }
      ]
    },
    cancelled: {
      icon: XCircle,
      color: 'red',
      bgColor: 'bg-red-50',
      borderColor: 'border-red-200',
      title: 'Enrollment Cancelled',
      subtitle: 'Account Deactivated',
      description: 'Your enrollment has been deactivated. If this was unintended, please reach out to our support team. You can also re-enroll at any time.',
      details: [
        { label: 'Status', value: 'Cancelled' },
        { label: 'Option', value: 'Contact support' },
        { label: 'Or', value: 'Re-enroll anytime' }
      ]
    }
  };

  const config = statusConfig[isSubmitted ? 'submitted' : isIntroBooked ? 'introBooked' : isPaused ? 'paused' : 'cancelled'];
  const Icon = config.icon;

  const colorClasses = {
    blue: { text: 'text-blue-600', bg: 'bg-blue-100' },
    emerald: { text: 'text-emerald-600', bg: 'bg-emerald-100' },
    amber: { text: 'text-amber-600', bg: 'bg-amber-100' },
    red: { text: 'text-red-600', bg: 'bg-red-100' }
  };

  const colors = colorClasses[config.color];

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-white to-blue-50/30">
      <div className="max-w-4xl mx-auto px-4 py-12">
        
        {/* Header */}
        <div className="text-center mb-12">
          <h1 className="text-4xl font-bold text-gray-900 mb-2">{config.title}</h1>
          <p className="text-gray-600">{config.subtitle}</p>
        </div>

        {/* Main Status Card */}
        <div className={`${config.bgColor} rounded-3xl border-2 ${config.borderColor} p-8 md:p-12 mb-8 shadow-sm`}>
          <div className="flex flex-col md:flex-row md:items-start gap-8">
            {/* Icon */}
            <div className={`${colors.bg} rounded-2xl p-6 h-fit`}>
              <Icon className={`w-12 h-12 ${colors.text}`} />
            </div>

            {/* Content */}
            <div className="flex-1">
              <p className="text-lg text-gray-700 leading-relaxed mb-6">{config.description}</p>
              
              {/* Details Grid */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-8">
                {config.details.map((detail: any, idx: number) => (
                  <div key={idx} className="bg-white rounded-lg p-4 border border-gray-100">
                    <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-1">{detail.label}</p>
                    <p className="text-sm font-bold text-gray-900">{detail.value}</p>
                  </div>
                ))}
              </div>

              {/* Enrollment Details */}
              {enrollment && (
                <div className="bg-white rounded-lg p-4 border border-gray-100">
                  <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-3">Your Enrollment</p>
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                    <div>
                      <p className="text-xs text-gray-500 mb-1">Instrument</p>
                      <p className="text-sm font-bold text-gray-900">{enrollment.instrument?.name}</p>
                    </div>
                    <div>
                      <p className="text-xs text-gray-500 mb-1">Schedule</p>
                      <p className="text-sm font-bold text-gray-900">{enrollment.plan}x Weekly</p>
                    </div>
                    <div>
                      <p className="text-xs text-gray-500 mb-1">Mode</p>
                      <p className="text-sm font-bold text-gray-900">{enrollment.mode?.replace('_', ' ')}</p>
                    </div>
                    <div>
                      <p className="text-xs text-gray-500 mb-1">Monthly Fee</p>
                      <p className="text-sm font-bold text-gray-900">GHS {Number(enrollment.monthlyFee).toFixed(2)}</p>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="flex flex-col sm:flex-row gap-4 justify-center mb-12">
          <Link
            href="/contact"
            className="inline-flex items-center justify-center gap-2 bg-white border-2 border-gray-200 text-gray-900 px-6 py-3 rounded-lg font-semibold hover:bg-gray-50 transition-all"
          >
            <MessageCircle className="w-5 h-5" />
            Contact Support
          </Link>
          {!isCancelled && (
            <button
              onClick={() => window.location.reload()}
              className="inline-flex items-center justify-center gap-2 bg-emerald-600 hover:bg-emerald-700 text-white px-6 py-3 rounded-lg font-semibold transition-all shadow-lg"
            >
              <RefreshCw className="w-5 h-5" />
              Check Status
            </button>
          )}
          {isCancelled && (
            <Link
              href="/registration"
              className="inline-flex items-center justify-center gap-2 bg-emerald-600 hover:bg-emerald-700 text-white px-6 py-3 rounded-lg font-semibold transition-all shadow-lg"
            >
              <ArrowRight className="w-5 h-5" />
              Re-enroll
            </Link>
          )}
        </div>

        {/* FAQ Section */}
        <div className="bg-white rounded-2xl border border-gray-200 p-8 shadow-sm">
          <h2 className="text-2xl font-bold text-gray-900 mb-6">Quick Help</h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div>
              <p className="font-semibold text-gray-900 mb-2">How long does review take?</p>
              <p className="text-gray-600 text-sm">Usually 24-48 business hours. We'll contact you as soon as possible.</p>
            </div>
            <div>
              <p className="font-semibold text-gray-900 mb-2">How will I be notified?</p>
              <p className="text-gray-600 text-sm">You'll receive updates via email and SMS. Check your inbox regularly.</p>
            </div>
            <div>
              <p className="font-semibold text-gray-900 mb-2">Need to make changes?</p>
              <p className="text-gray-600 text-sm">Call us on 026 541 0878 or use the contact form below.</p>
            </div>
          </div>
        </div>

      </div>
    </div>
  );
}
