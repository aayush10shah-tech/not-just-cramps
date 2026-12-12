/** Content-Security-Policy for the built site. connect-src 'none': the page cannot send your log anywhere. */
export const CSP_DIRECTIVES: [string, string][] = [
  ['default-src', "'self'"],
  ['script-src', "'self'"],
  ['style-src', "'self' 'unsafe-inline'"],
  ['font-src', "'self' data:"],
  ['img-src', "'self' data: blob:"],
  ['connect-src', "'none'"],
  ['object-src', "'none'"],
  ['base-uri', "'self'"],
  ['form-action', "'none'"],
];
export const CSP = CSP_DIRECTIVES.map(([k, v]) => `${k} ${v}`).join('; ');
