"use client";

import Link from "next/link";
import { motion } from "framer-motion";
import { CheckCircle2, ArrowRight, Sparkles } from "lucide-react";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import SectionWrapper from "@/components/SectionWrapper";

const tiers = [
  {
    name: "Once a Week",
    price: 450,
    usd: "$39.34",
    badge: null,
    description: "Ideal for students building consistent habits and steady musical progress.",
    features: [
      "One 2-hour session per week",
      "All instruments (Piano, Guitar, Bass, Drums, Saxophone, Voicing)",
      "One-on-one & group class options",
      "Weekend studio or weekday home tuition",
      "Online classes available",
      "Annual performance showcases",
    ],
    cta: "Enrol Now",
    href: "/registration",
    payPlan: "monthly-1x",
    highlight: false,
  },
  {
    name: "Twice a Week",
    price: 700,
    usd: "$61.19",
    badge: "Most Progress",
    description: "For students who are serious about their musical journey and want to advance faster.",
    features: [
      "Two 2-hour sessions per week",
      "All instruments (Piano, Guitar, Bass, Drums, Saxophone, Voicing)",
      "One-on-one & group class options",
      "Weekend studio or weekday home tuition",
      "Online classes available",
      "Annual performance showcases",
      "Faster skill development",
    ],
    cta: "Enrol Now",
    href: "/registration",
    payPlan: "monthly-2x",
    highlight: true,
  },
];

const faqs = [
  {
    q: "What age can students start at Gnosis?",
    a: "We admit students from age six (6) and above. Our classes are grouped by age: Special Class (ages 6–12), Royal Class (ages 13–20), and Executive Class (21 and above), so every student learns alongside peers at a similar stage.",
  },
  {
    q: "What instruments do you teach?",
    a: "We teach Piano, Lead Guitar, Bass Guitar, Drums, Saxophone, and Voicing (singing). All instruments are offered at the same monthly fee — there is no premium for one instrument over another.",
  },
  {
    q: "What are the class schedule options?",
    a: "We offer Weekend School at our Teshie studio — Saturdays 8am–6pm and Sundays 12:30pm–5pm. Home Tuition is available on weekdays, and Online Classes are available both weekdays and weekends. Students attend once or twice (or more) per week.",
  },
  {
    q: "How long is each session?",
    a: "Each session spans two hours. We engage learners in one-on-one sessions as well as group classes, giving students both personalised attention and the benefit of learning alongside peers.",
  },
  {
    q: "Are there performance opportunities?",
    a: "Yes. Our annual programs — Children in Worship (June) and Carol Service (December) — are major opportunities for students to exhibit their skills and gain stage experience. Students also participate in periodic workshops alongside experienced musicians.",
  },
  {
    q: "Why are the fees so moderate?",
    a: "Our mandate is sacrificial — Gnosis is not a profit-making venture. We are privileged to partner in developing musical talent in our community, and we believe imparting skills changes lives. We also welcome partners and sponsors who share our vision.",
  },
];

export default function PricingPage() {
  return (
    <>
      {/* Hero */}
      <section className="relative pt-32 pb-20 bg-background text-center overflow-hidden">
        <div className="absolute inset-0 pointer-events-none opacity-0 dark:opacity-100">
          <div className="absolute top-1/3 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[500px] h-[300px] rounded-full bg-primary/5 blur-[100px]" />
        </div>
        <div className="relative max-w-3xl mx-auto px-4 sm:px-6">
          <motion.span
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="inline-block bg-primary/10 border border-primary/30 text-primary text-xs font-semibold uppercase tracking-widest px-4 py-2 rounded-full mb-6"
          >
            Transparent Pricing
          </motion.span>
          <motion.h1
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
            className="font-heading font-black text-5xl lg:text-6xl text-foreground mb-5 leading-tight"
          >
            Invest in Your <span className="gradient-text">Musical Growth</span>
          </motion.h1>
          <motion.p
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 }}
            className="text-xl text-muted-foreground leading-relaxed"
          >
            No hidden fees. No long-term contracts. Just world-class music education at a price that makes sense.
          </motion.p>
        </div>
      </section>

      {/* Philosophy Card */}
      <SectionWrapper variant="surface">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          className="max-w-2xl mx-auto bg-gradient-to-br from-primary/10 to-primary/5 border border-primary/30 rounded-2xl p-8 text-center teal-glow"
        >
          <div className="inline-flex items-center gap-2 bg-primary/20 border border-primary/40 text-primary text-xs font-bold uppercase tracking-widest px-4 py-2 rounded-full mb-5">
            <Sparkles className="w-3.5 h-3.5" />
            Our Pricing Philosophy
          </div>
          <h2 className="font-heading font-black text-3xl text-foreground mb-4">Moderate Fees with a Sacrificial Heart</h2>
          <p className="text-muted-foreground mb-8 max-w-lg mx-auto leading-relaxed">
            Our fees are kept moderate because our mandate is sacrificial — this is not about profit. We are privileged to be a partner in God&apos;s kingdom, and we find greater fulfilment in imparting musical skills to people than in anything else. We also welcome partners and sponsors who share our vision.
          </p>
          <ul className="flex flex-col sm:flex-row flex-wrap gap-3 justify-center mb-8">
            {["All instruments same price", "Ages 6 and above", "Weekend studio classes", "Weekday home tuition", "Online available"].map((f) => (
              <li key={f} className="flex items-center gap-1.5 text-sm text-foreground/80">
                <CheckCircle2 className="w-4 h-4 text-primary shrink-0" /> {f}
              </li>
            ))}
          </ul>
          <Link
            href="/registration"
            className="inline-flex items-center gap-2 bg-primary text-primary-foreground font-bold text-lg px-10 py-4 rounded-full hover:opacity-90 transition-all"
          >
            Enrol Now <ArrowRight className="w-5 h-5" />
          </Link>
        </motion.div>
      </SectionWrapper>

      {/* Membership Tiers */}
      <SectionWrapper variant="default">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          className="text-center mb-14"
        >
          <h2 className="font-heading font-bold text-4xl lg:text-5xl text-foreground mb-4">Monthly Fees</h2>
          <p className="text-muted-foreground max-w-xl mx-auto">Same price for all instruments. Choose how many times a week you&apos;d like to attend.</p>
        </motion.div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-stretch max-w-3xl mx-auto w-full">
          {tiers.map((tier, i) => (
            <motion.div
              key={tier.name}
              initial={{ opacity: 0, y: 24 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: i * 0.12, duration: 0.5 }}
              className={`relative flex flex-col rounded-2xl p-8 border transition-all duration-300 ${
                tier.highlight
                  ? "bg-gradient-to-b from-primary/10 to-primary/5 border-primary/50 shadow-[0_0_40px_oklch(0.72_0.155_182/20%)]"
                  : "bg-surface border-border hover:border-primary/30"
              }`}
            >
              {tier.badge && (
                <div className="absolute -top-3.5 left-1/2 -translate-x-1/2">
                  <span className="inline-block bg-primary text-primary-foreground text-xs font-bold uppercase tracking-wider px-4 py-1.5 rounded-full">
                    {tier.badge}
                  </span>
                </div>
              )}
              <div className="mb-6">
                <h3 className="font-heading font-bold text-2xl text-foreground mb-1">{tier.name}</h3>
                <p className="text-sm text-muted-foreground mb-4">{tier.description}</p>
                <div className="flex items-end gap-1 flex-wrap">
                  <span className="font-heading font-black text-5xl text-primary">GH₵{tier.price}</span>
                  <span className="text-muted-foreground mb-1.5">/month</span>
                </div>
                <p className="text-xs text-muted-foreground mt-1">≈ {tier.usd} USD/month</p>
              </div>
              <ul className="space-y-2.5 mb-8 flex-1">
                {tier.features.map((f) => (
                  <li key={f} className="flex items-start gap-2 text-sm text-foreground/80">
                    <CheckCircle2 className="w-4 h-4 text-primary shrink-0 mt-0.5" />
                    {f}
                  </li>
                ))}
              </ul>
              <Link
                href={tier.href}
                className={`block text-center font-bold py-3 rounded-full transition-all ${
                  tier.highlight
                    ? "bg-primary text-primary-foreground teal-glow hover:opacity-90"
                    : "border border-primary/50 text-primary hover:bg-primary/10"
                }`}
              >
                {tier.cta}
              </Link>
              <Link
                href={`/pay?plan=${tier.payPlan}`}
                className="mt-3 block text-center text-sm font-semibold text-muted-foreground hover:text-primary transition-colors"
              >
                Already enrolled? Pay GH₵{tier.price} with MoMo
              </Link>
            </motion.div>
          ))}
        </div>
      </SectionWrapper>

      {/* FAQ */}
      <SectionWrapper variant="surface">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          className="text-center mb-12"
        >
          <h2 className="font-heading font-bold text-4xl text-foreground mb-4">Frequently Asked Questions</h2>
          <p className="text-muted-foreground max-w-xl mx-auto">Everything you need to know before booking.</p>
        </motion.div>
        <div className="max-w-3xl mx-auto">
          <Accordion className="space-y-3">
            {faqs.map((faq, i) => (
              <AccordionItem
                key={i}
                value={String(i)}
                className="bg-background border border-border rounded-xl px-6"
              >
                <AccordionTrigger className="font-heading font-semibold text-left text-foreground hover:text-primary hover:no-underline py-5">
                  {faq.q}
                </AccordionTrigger>
                <AccordionContent className="text-muted-foreground text-sm leading-relaxed pb-5">
                  {faq.a}
                </AccordionContent>
              </AccordionItem>
            ))}
          </Accordion>
        </div>
      </SectionWrapper>
    </>
  );
}
