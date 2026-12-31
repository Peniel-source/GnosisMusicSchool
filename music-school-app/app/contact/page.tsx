"use client";

import { useState } from "react";
import { motion } from "framer-motion";
import { Phone, Mail, MapPin, Clock, CheckCircle2 } from "lucide-react";
import PageStage from "@/components/story/PageStage";
import { BotField, FormError, inputClass, labelClass, pressClass, Sending } from "@/components/forms/ui";
import SectionWrapper from "@/components/SectionWrapper";
import { submitNetlifyForm, SCHOOL_EMAIL, SCHOOL_PHONE_DISPLAY } from "@/lib/submitForm";

export default function ContactPage() {
  const [submitted, setSubmitted] = useState(false);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [botField, setBotField] = useState("");
  const [form, setForm] = useState({ name: "", email: "", phone: "", message: "" });

  function handleChange(e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) {
    setForm((prev) => ({ ...prev, [e.target.name]: e.target.value }));
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSending(true);
    setError(null);
    try {
      await submitNetlifyForm("contact", { ...form, "bot-field": botField });
      setSubmitted(true);
    } catch {
      setError(
        `Sorry, your message couldn't be sent. Please try again, or call ${SCHOOL_PHONE_DISPLAY} / email ${SCHOOL_EMAIL}.`,
      );
    } finally {
      setSending(false);
    }
  }

  return (
    <>
      <PageStage
        title="Talk to us"
        lead="Questions about programs, schedules or fees? We reply within one business day."
        shape="Voicing"
      />

      <SectionWrapper variant="default">
        <div className="grid grid-cols-1 items-start lg:grid-cols-[1.2fr_1fr] gap-12 lg:gap-16">
          {/* Form */}
          <motion.div
            initial={{ opacity: 0, y: 24 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.5 }}
            className="bg-surface border border-border rounded-2xl p-6 sm:p-10"
          >
            {submitted ? (
              <div className="flex flex-col items-center justify-center h-full py-16 text-center">
                <div className="w-16 h-16 rounded-full bg-primary/10 border border-primary/30 flex items-center justify-center mb-5">
                  <CheckCircle2 className="w-8 h-8 text-primary" />
                </div>
                <h3 className="font-heading font-semibold text-3xl tracking-tight text-foreground mb-3">Message sent</h3>
                <p className="text-muted-foreground">Thanks for reaching out. We&apos;ve received your message and will get back to you within one business day.</p>
              </div>
            ) : (
              <>
                <h2 className="font-heading font-semibold text-3xl tracking-tight text-foreground mb-6">Send us a message</h2>
                <form onSubmit={handleSubmit} className="space-y-4">
                  <BotField value={botField} onChange={setBotField} />
                  <div className="grid sm:grid-cols-2 gap-4">
                    <div>
                      <label htmlFor="name" className={labelClass}>Full name</label>
                      <input
                        type="text"
                        id="name"
                        name="name"
                        required
                        value={form.name}
                        onChange={handleChange}
                        placeholder="Jane Smith"
                        className={inputClass}
                      />
                    </div>
                    <div>
                      <label htmlFor="phone" className={labelClass}>Phone</label>
                      <input
                        type="tel"
                        id="phone"
                        name="phone"
                        value={form.phone}
                        onChange={handleChange}
                        placeholder="026 000 0000"
                        className={inputClass}
                      />
                    </div>
                  </div>
                  <div>
                    <label htmlFor="email" className={labelClass}>Email address</label>
                    <input
                      type="email"
                      id="email"
                        name="email"
                      required
                      value={form.email}
                      onChange={handleChange}
                      placeholder="jane@example.com"
                      className={inputClass}
                    />
                  </div>
                  <div>
                    <label htmlFor="message" className={labelClass}>Message</label>
                    <textarea
                      id="message"
                        name="message"
                      required
                      rows={5}
                      value={form.message}
                      onChange={handleChange}
                      placeholder="Tell us about your goals, preferred instrument, or any questions you have..."
                      className={`${inputClass} resize-none`}
                    />
                  </div>
                  <FormError>{error}</FormError>
                  <button type="submit" disabled={sending} className={pressClass}>
                    <Sending busy={sending}>Send message</Sending>
                  </button>
                </form>
              </>
            )}
          </motion.div>

          {/* Contact Info */}
          <motion.div
            initial={{ opacity: 0, y: 24 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.5 }}
            className="space-y-6"
          >
            <div>
              <h2 className="font-heading font-semibold text-3xl tracking-tight text-foreground mb-6">Find us</h2>
              <div className="space-y-5">
                {[
                  { icon: Phone, label: "Phone", value: "026 541 0878\n054 760 3878", href: "tel:+233265410878" },
                  { icon: Mail, label: "Email", value: "adamselisha2015@yahoo.com", href: "mailto:adamselisha2015@yahoo.com" },
                  { icon: MapPin, label: "Address", value: "Paris Villa, Teshie Tsuibleoo\nLekma Agblezaa Road", href: null },
                ].map(({ icon: Icon, label, value, href }) => (
                  <div key={label} className="flex items-start gap-4 p-4 bg-background border border-border rounded-xl">
                    <div className="w-10 h-10 rounded-lg bg-primary/10 border border-primary/20 flex items-center justify-center shrink-0">
                      <Icon className="w-5 h-5 text-primary" />
                    </div>
                    <div>
                      <p className="text-sm text-muted-foreground mb-0.5">{label}</p>
                      {href ? (
                        <a href={href} className="text-sm text-foreground hover:text-primary transition-colors whitespace-pre-line">{value}</a>
                      ) : (
                        <p className="text-sm text-foreground whitespace-pre-line">{value}</p>
                      )}
                    </div>
                  </div>
                ))}

                <div className="flex items-start gap-4 p-4 bg-background border border-border rounded-xl">
                  <div className="w-10 h-10 rounded-lg bg-primary/10 border border-primary/20 flex items-center justify-center shrink-0">
                    <Clock className="w-5 h-5 text-primary" />
                  </div>
                  <div>
                    <p className="text-sm text-muted-foreground mb-1.5">Studio Hours</p>
                    <div className="grid grid-cols-2 gap-x-4 gap-y-1 text-sm text-foreground">
                      <span className="text-muted-foreground">Mon – Fri</span><span>9:00 AM – 8:00 PM</span>
                      <span className="text-muted-foreground">Saturday</span><span>10:00 AM – 6:00 PM</span>
                      <span className="text-muted-foreground">Sunday</span><span>10:00 AM – 6:00 PM</span>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Map */}
            <div className="rounded-2xl overflow-hidden border border-border h-56">
              <iframe
                src="https://www.google.com/maps?q=Paris+Villa,+Teshie+Tsuibleoo,+Lekma+Agblezaa+Road,+Accra,+Ghana&output=embed"
                width="100%"
                height="100%"
                style={{ border: 0 }}
                allowFullScreen
                loading="lazy"
                referrerPolicy="no-referrer-when-downgrade"
                title="Gnosis Fundamental Music Academy location"
              />
            </div>
          </motion.div>
        </div>
      </SectionWrapper>
    </>
  );
}
