import type { Metadata } from "next"
import type { ReactNode } from "react"
import { DEFAULT_PUBLIC_DOMAIN, LEGAL_PLACEHOLDER, legalConfig } from "@/lib/legal-config"
import { LEGAL_UPDATED_DATE, LEGAL_UPDATED_ISO, retentionRows } from "@/lib/legal-data"
import type { publicLinks } from "@/lib/public-routes"

export function publicMetadata(title: string, description: string, path: (typeof publicLinks)[number]["href"]): Metadata {
  const domain = legalConfig.publicDomain === LEGAL_PLACEHOLDER ? DEFAULT_PUBLIC_DOMAIN : legalConfig.publicDomain
  return {
    title: { absolute: `${title} | Dealkr` },
    description,
    alternates: { canonical: new URL(path, domain).href },
    robots: { index: true, follow: true },
    icons: { icon: "/dealkr-mark.png" },
  }
}

export function PolicyTitle({ title, date = LEGAL_UPDATED_DATE, iso = LEGAL_UPDATED_ISO }: { title: string; date?: string; iso?: string }) {
  return (
    <>
      <h1>{title}</h1>
      <p className="text-sm text-slate-600">Last updated <time dateTime={iso}>{date}</time></p>
    </>
  )
}

export function PolicySection({ id, title, children }: { id: string; title: string; children: ReactNode }) {
  return (
    <section aria-labelledby={id}>
      <h2 id={id}>{title}</h2>
      {children}
    </section>
  )
}

export function ContactLink({ value, type }: { value: string; type: "mailto" | "tel" }) {
  if (value === LEGAL_PLACEHOLDER) return <span>{value}</span>
  const destination = type === "tel" ? value.replace(/[^+\d]/g, "") : value
  return <a className="break-words" href={`${type}:${destination}`}>{value}</a>
}

export function SupportContact() {
  return (
    <>
      Email <ContactLink type="mailto" value={legalConfig.supportEmail} /> or call{" "}
      <ContactLink type="tel" value={legalConfig.supportPhone} />.
    </>
  )
}

export function GrievanceContact() {
  return (
    <>
      <strong>{legalConfig.grievanceOfficerName}</strong><br />
      <ContactLink type="mailto" value={legalConfig.grievanceEmail} /><br />
      <ContactLink type="tel" value={legalConfig.grievancePhone} />
    </>
  )
}

export function PolicyContacts() {
  return (
    <>
      <PolicySection id="grievance-officer" title="Grievance Officer">
        <p>Contact the Grievance Officer for privacy concerns or unresolved complaints.</p>
        <address className="not-italic"><GrievanceContact /></address>
      </PolicySection>
      <PolicySection id="contact" title="Contact">
        <p><SupportContact /></p>
        <address className="whitespace-pre-line not-italic">{legalConfig.entityName}{"\n"}{legalConfig.address}</address>
      </PolicySection>
    </>
  )
}

export function RetentionTable() {
  return (
    <table className="w-full table-fixed border-collapse text-left text-sm leading-relaxed">
      <caption className="sr-only">What we keep and why after account deletion</caption>
      <thead className="bg-slate-100 text-slate-950">
        <tr>
          <th scope="col" className="w-[37%] p-3 sm:w-1/3">Data</th>
          <th scope="col" className="p-3">What happens and why</th>
        </tr>
      </thead>
      <tbody>
        {retentionRows.map(({ data, duration, reason }) => (
          <tr key={data} className="border-b border-slate-200 align-top print:break-inside-avoid">
            <th scope="row" className="break-words p-3 font-semibold text-slate-950">{data}</th>
            <td className="p-3">
              <span className="block font-medium text-slate-950">{duration}</span>
              <span className="mt-1 block">{reason}</span>
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  )
}
