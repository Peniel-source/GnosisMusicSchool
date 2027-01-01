import Link from "next/link";
import Image from "next/image";
import { Phone, Mail, MapPin } from "lucide-react";
import { getSettings } from "@/lib/settings-server";
import { openingHours, phoneLink } from "@/lib/settings";
import type { SocialKey } from "@/lib/site";
import { SocialIcon, socialLabels } from "@/components/SocialIcon";
import { portalEnabled } from "@/lib/portal/config";
import FooterProgramLink from "@/components/FooterProgramLink";

// The four classes on the homepage; each link opens its tab there.
const programs = [
  { label: "Special Class (6–12)", program: "kids" },
  { label: "Royal Class (13–20)", program: "teens" },
  { label: "Executive Class (21+)", program: "adults" },
  { label: "Private & Online", program: "private" },
];

// Each instrument links to its learning roadmap.
const instruments = [
  { label: "Piano", href: "/roadmap/piano" },
  { label: "Acoustic Guitar", href: "/roadmap/guitar-acoustic" },
  { label: "Lead Guitar", href: "/roadmap/lead-guitar" },
  { label: "Bass Guitar", href: "/roadmap/bass-guitar" },
  { label: "Drums", href: "/roadmap/drums" },
  { label: "Vocals", href: "/roadmap/vocals" },
  { label: "Saxophone", href: "/roadmap/saxophone" },
];

const explore = [
  { label: "About Us", href: "/about" },
  { label: "Our Instructors", href: "/about#instructors" },
  { label: "Pricing", href: "/pricing" },
  { label: "Events", href: "/events" },
  { label: "Play the Studio", href: "/studio" },
  { label: "Gallery", href: "/gallery" },
  { label: "Blog", href: "/#blog" },
  { label: "Book a Trial Lesson", href: "/book" },
  { label: "Enrol", href: "/registration" },
  { label: "Contact", href: "/contact" },
];

export default async function Footer() {
  const settings = await getSettings();
  const { contact } = settings;
  // Only profiles with an address are shown.
  const socials = (Object.entries(contact.social) as [SocialKey, string][]).filter(([, url]) => url.trim() !== "");
  return (
    <footer className="bg-surface border-t border-border">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-[1.2fr_1fr_1fr_1fr_1.4fr] gap-x-8 gap-y-12">
          {/* Brand */}
          <div className="col-span-2 md:col-span-3 lg:col-span-1">
            <Link href="/" className="flex items-center gap-2 mb-4">
              <div className="w-10 h-10 rounded-full overflow-hidden shrink-0">
                <Image
                  quality={90}
                  src="/favicon.ico"
                  alt="Gnosis Music School"
                  width={40}
                  height={40}
                  className="w-full h-full object-cover"
                />
              </div>
              <div>
                <p className="font-heading font-bold text-base text-foreground leading-tight">GNOSIS</p>
                <p className="text-[9px] tracking-widest text-primary uppercase">Music Academy</p>
              </div>
            </Link>
            <p className="text-sm text-muted-foreground leading-relaxed mb-6">
              Cultivating musical excellence and joyful expression for every student, at every age and stage of life.
            </p>
            {socials.length > 0 && (
              <div className="flex gap-3">
                {socials.map(([key, url]) => (
                  <a
                    key={key}
                    href={url}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={`Gnosis on ${socialLabels[key]}`}
                    className="w-9 h-9 rounded-full bg-surface-2 border border-border flex items-center justify-center text-muted-foreground hover:text-primary hover:border-primary/40 transition-colors"
                  >
                    <SocialIcon name={key} className="w-4 h-4" />
                  </a>
                ))}
              </div>
            )}
          </div>

          {/* Programs */}
          <div>
            <h4 className="font-heading font-semibold text-foreground mb-4">Programs</h4>
            <ul className="space-y-2">
              {programs.map((item) => (
                <li key={item.label}>
                  <FooterProgramLink program={item.program} className="text-sm text-muted-foreground hover:text-primary transition-colors">
                    {item.label}
                  </FooterProgramLink>
                </li>
              ))}
            </ul>
          </div>

          {/* Explore */}
          <div>
            <h4 className="font-heading font-semibold text-foreground mb-4">Explore</h4>
            <ul className="space-y-2">
              {explore.map((item) => (
                <li key={item.label}>
                  <Link href={item.href} className="text-sm text-muted-foreground hover:text-primary transition-colors">
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Instruments */}
          <div>
            <h4 className="font-heading font-semibold text-foreground mb-4">Instruments</h4>
            <ul className="space-y-2">
              {instruments.map((item) => (
                <li key={item.label}>
                  <Link href={item.href} className="text-sm text-muted-foreground hover:text-primary transition-colors">
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Contact */}
          <div className="col-span-2 md:col-span-1">
            <h4 className="font-heading font-semibold text-foreground mb-4">Contact</h4>
            <ul className="space-y-3">
              <li className="flex items-start gap-2 text-sm text-muted-foreground">
                <Phone className="w-4 h-4 text-primary shrink-0 mt-0.5" />
                <span>
                  {contact.phones.map((p) => <a key={p} href={`tel:${phoneLink(p)}`} className="hover:text-primary transition-colors block">{p}</a>)}
                </span>
              </li>
              <li className="flex items-start gap-2 text-sm text-muted-foreground">
                <Mail className="w-4 h-4 text-primary shrink-0 mt-0.5" />
                <a href={`mailto:${contact.email}`} className="hover:text-primary transition-colors [overflow-wrap:anywhere]">{contact.email}</a>
              </li>
              <li className="flex items-start gap-2 text-sm text-muted-foreground">
                <MapPin className="w-4 h-4 text-primary shrink-0 mt-0.5" />
                <span>{contact.address}</span>
              </li>
            </ul>
            <div className="mt-6">
              <p className="text-xs text-muted-foreground mb-1 font-medium uppercase tracking-wider">Studio Hours</p>
              {openingHours(settings).map((d) => <p key={d.days} className="text-sm text-muted-foreground">{d.days}: {d.hours}</p>)}
            </div>
          </div>
        </div>

        <div className="mt-12 pt-8 border-t border-border flex flex-col sm:flex-row items-center justify-between gap-4">
          <p className="text-xs text-muted-foreground">
            © {new Date().getFullYear()} Gnosis Music Academy. All rights reserved.
          </p>
          <div className="flex gap-4">
            {portalEnabled && (
              <Link href="/portal/login" className="text-xs text-muted-foreground hover:text-primary transition-colors">Sign in</Link>
            )}
            <Link href="/privacy" className="text-xs text-muted-foreground hover:text-primary transition-colors">Privacy Policy</Link>
            <Link href="/terms" className="text-xs text-muted-foreground hover:text-primary transition-colors">Terms of Service</Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
