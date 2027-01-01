"use client";

import { useSettings } from "@/components/SchoolSettings";
import Link from "next/link";
import { motion } from "framer-motion";
import { CheckCircle2 } from "lucide-react";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import PageStage from "@/components/story/PageStage";
import { hoursLabel, type Settings } from "@/lib/settings";
import SectionWrapper from "@/components/SectionWrapper";

const tiersFor = ({ fees }: Settings) => [
  {
    name: "Once a Week",
    price: fees.once,
    usd: fees.onceUsd,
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
    highlight: false,
  },
  {
    name: "Twice a Week",
    price: fees.twice,
    usd: fees.twiceUsd,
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
    highlight: true,
  },
];

const faqsFor = ({ hours }: Settings) => [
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
    a: `We offer Weekend School at our Teshie studio (Saturday ${hoursLabel(hours.saturday)}, Sunday ${hoursLabel(hours.sunday)}). Home Tuition is available on weekdays, and Online Classes are available both weekdays and weekends. Students attend once or twice (or more) per week.`,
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
  const settings = useSettings();
  const tiers = tiersFor(settings), faqs = faqsFor(settings);
  return (
    <>
      <PageStage
        title="One fee, every instrument"
        lead="No hidden costs and no long contracts. Choose how many times a week you want to play."
        shape="Lead Guitar"
      />

      {/* Membership Tiers */}
      <SectionWrapper variant="default">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          className="text-center mb-14"
        >
          <h2 className="headline text-foreground mb-4">Monthly Fees</h2>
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
                  ? "bg-gradient-to-b from-primary/10 to-primary/5 border-primary/50 shadow-lg"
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
                {tier.usd && <p className="text-xs text-muted-foreground mt-1">≈ {tier.usd} USD/month</p>}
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
                    ? "bg-brass text-brass-foreground hover:bg-brass-light"
                    : "border border-primary/50 text-primary hover:bg-primary/10"
                }`}
              >
                {tier.cta}
              </Link>
            </motion.div>
          ))}
        </div>
      </SectionWrapper>

      {/* Why the fees are low */}
      <section data-stage className="stage py-24 lg:py-32">
        <div className="mx-auto grid max-w-7xl gap-10 px-4 sm:px-6 lg:grid-cols-[1fr_1.2fr] lg:gap-20 lg:px-8">
          <h2 className="headline text-foreground">Moderate fees with a sacrificial heart</h2>
          <div>
            <p className="max-w-[56ch] text-lg leading-relaxed text-foreground/80">
              Our fees are kept moderate because our mandate is sacrificial. This is not about profit. We are privileged to be a partner in God&apos;s kingdom, and we find greater fulfilment in imparting musical skills to people than in anything else. We also welcome partners and sponsors who share our vision.
            </p>
            <ul className="mt-8 grid gap-x-8 border-t border-border sm:grid-cols-2">
              {["All instruments same price", "Ages 6 and above", "Weekend studio classes", "Weekday home tuition", "Online available"].map((f) => (
                <li key={f} className="border-b border-border py-3 text-foreground">{f}</li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      {/* FAQ */}
      <SectionWrapper variant="surface">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          className="text-center mb-12"
        >
          <h2 className="headline text-foreground mb-4">Frequently Asked Questions</h2>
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
