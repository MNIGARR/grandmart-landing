/** Məcburi sahənin qırmızı ulduzu: bütün formalarda eyni görünür (stil: b2b.css .req); ekran oxuyucuya sahənin özündəki required/aria-required bəs edir */
export function Req() {
  return <span className="req" aria-hidden="true">*</span>;
}
