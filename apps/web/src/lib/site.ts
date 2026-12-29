/** Vercel fills in the public address, and a custom domain takes its place there without a change here. */
const host = process.env.VERCEL_PROJECT_PRODUCTION_URL || "readme-studio-app.vercel.app";

export const SITE_URL = `https://${host}`;
export const SITE_NAME = "README Studio";
export const REPO_URL = "https://github.com/lucasadsr/readme-studio";
export const SITE_DESCRIPTION =
  "Free GitHub profile README generator. Type your username, get animated cards with your stats, languages and projects, and publish them in one click.";
