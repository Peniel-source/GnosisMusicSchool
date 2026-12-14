/**
 * Reviews shown on the homepage ("What Our Community Says").
 *
 * Only add REAL reviews from students or parents who have agreed to be
 * quoted (e.g. copied from Google reviews, WhatsApp or a feedback form).
 * While this list is empty, the reviews section is hidden.
 *
 * Template:
 *   {
 *     name: "Ama K.",              // first name + initial is fine
 *     role: "Parent",              // Parent, Adult Student, Teen Student...
 *     rating: 5,                   // 1-5
 *     date: "Nov 2026",            // when they wrote it
 *     text: "Their exact words.",
 *     source: "Google",            // optional: where the review came from
 *   },
 */
export interface Testimonial {
  name: string;
  role: string;
  rating: number;
  date: string;
  text: string;
  source?: string;
}

export const testimonials: Testimonial[] = [];
