export const EMAIL = "ethala.app@gmail.com";
export const HANDLE = "@ethala.dz";
export const INSTAGRAM = "https://www.instagram.com/ethala.dz/";
export const TOPICS = {
  faq: "/help",
  contact: "/contact",
  services: "/services",
  how: "/how-it-works",
  about: "/about",
  terms: "/terms",
  privacy: "/privacy",
  legal: "/legal",
} as const;
export type Topic = keyof typeof TOPICS;
export const shortTopics = ["contact", "services", "how", "about", "owners", "sitters"] as const;
export type ShortTopic = (typeof shortTopics)[number];
export const topicAt = (path: string) => (Object.keys(TOPICS) as Topic[]).find((key) => TOPICS[key] === path.replace(/\/$/, ""));
