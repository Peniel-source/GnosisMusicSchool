/**
 * School-wide contact details and social links, used by the footer and the
 * Privacy / Terms pages.
 *
 * Social links: paste the full URL of each profile (e.g.
 * "https://www.instagram.com/yourpage"). Any link left as "" stays hidden,
 * so an icon only appears on the site once it has a real address.
 */
export const site = {
  name: "Gnosis Fundamental Music Academy",
  email: "adamselisha2015@yahoo.com",
  phones: [
    { display: "026 541 0878", tel: "+233265410878" },
    { display: "054 760 3878", tel: "+233547603878" },
  ],
  address: "Paris Villa, Teshie Tsuibleoo, Lekma Agblezaa Road, Accra, Ghana",
  social: {
    facebook: "",
    instagram: "",
    youtube: "",
    tiktok: "",
    whatsapp: "", // e.g. "https://wa.me/233265410878"
  },
} as const;

export type SocialKey = keyof typeof site.social;
