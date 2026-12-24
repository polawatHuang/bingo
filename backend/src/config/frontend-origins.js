export const VERCEL_FRONTEND_ORIGIN = 'https://bingodee.vercel.app';

export function getFrontendOrigins(config) {
  return [...new Set([config.FRONTEND_URL, VERCEL_FRONTEND_ORIGIN])];
}

export function isAllowedFrontendOrigin(origin, config) {
  return getFrontendOrigins(config).includes(origin);
}
