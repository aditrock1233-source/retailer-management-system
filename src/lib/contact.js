export const telHref = (p) => 'tel:' + String(p || '').replace(/[^\d+]/g, '')
export function waHref(p, text) {
  let d = String(p || '').replace(/\D/g, '')
  if (d.length === 10) d = '91' + d // default to India
  return 'https://wa.me/' + d + (text ? '?text=' + encodeURIComponent(text) : '')
}
