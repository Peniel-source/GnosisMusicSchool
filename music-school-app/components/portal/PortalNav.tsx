'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { signOut } from '@/app/actions/auth'

const links = [
  { href: '/portal', label: 'Dashboard' },
  { href: '/portal/sessions', label: 'My Sessions' },
  { href: '/portal/progress', label: 'Progress' },
  { href: '/portal/payments', label: 'Payments' },
  { href: '/portal/events', label: 'Events' },
]

export default function PortalNav({ user }: { user: any }) {
  const pathname = usePathname()

  return (
    <nav className="bg-white border-b">
      <div className="max-w-5xl mx-auto px-4 flex items-center justify-between h-16">
        <div className="flex items-center gap-6">
          <span className="font-semibold text-lg">Gnosis</span>
          <div className="flex gap-4">
            {links.map(link => (
              <Link
                key={link.href}
                href={link.href}
                className={`text-sm ${
                  pathname === link.href
                    ? 'text-black font-medium'
                    : 'text-gray-500 hover:text-black'
                }`}
              >
                {link.label}
              </Link>
            ))}
          </div>
        </div>
        <div className="flex items-center gap-4">
          <span className="text-sm text-gray-500">{user.email}</span>
          <form action={signOut}>
            <button className="text-sm text-gray-500 hover:text-black">
              Sign out
            </button>
          </form>
        </div>
      </div>
    </nav>
  )
}