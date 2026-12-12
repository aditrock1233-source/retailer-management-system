import { inrPlain } from './money.js'
import { waHref } from './contact.js'

export const DEFAULT_TEMPLATE =
  'Namaste {name}, a gentle reminder from {business}. Your pending balance is {amount}. Please arrange the payment at your earliest convenience. Thank you!'

export const reminderText = (tpl, { name, paise, business }) =>
  tpl.replaceAll('{name}', name).replaceAll('{amount}', inrPlain(paise)).replaceAll('{business}', business || 'us')

// WhatsApp link with the reminder already typed in
export const reminderHref = (r, paise, settings) =>
  waHref(r.whatsapp || r.phone, reminderText(settings.template, { name: r.contact_person || r.name, paise, business: settings.business }))
