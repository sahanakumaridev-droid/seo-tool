import { SITE_CONTACT } from '../data/revampContent'

/** Tap-to-dial using canonical site phone */
export default function PhoneLink({ className, children }) {
  return (
    <a className={className} href={`tel:${SITE_CONTACT.phoneTel}`}>
      {children || SITE_CONTACT.phone}
    </a>
  )
}