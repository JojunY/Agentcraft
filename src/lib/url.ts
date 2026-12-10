const base = import.meta.env.BASE_URL.replace(/\/$/, '');
/** Build an internal link that works under any base path. */
export const u = (path = '') => `${base}/${path.replace(/^\//, '')}`;
