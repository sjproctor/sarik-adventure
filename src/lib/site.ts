// Central place for site-wide constants

export const site = {
  name: "Sarik's Adventures",
  description: "We sold everything we couldn't fit in a minivan and set out.",
  // Public origin, for absolute URLs where relative ones don't work (emails).
  // Use the www host directly: the apex domain 308-redirects to it.
  url: "https://www.sarikadventures.com",
};

export const navLinks = [
  { href: "/", label: "Home" },
  { href: "/#locations", label: "Locations" },
  { href: "/#musings", label: "Musings" },
  { href: "/contact", label: "Say Hi" },
];
