// Vercel names the new address as the site's own only once it also forwards visitors there.
const moved = process.env.SIDEFIND_API || process.env.SIDEFIND_FORWARD === "1";
export const site = (moved && process.env.SIDEFIND_SITE_ORIGIN) || "https://sidefind-music.vercel.app";
