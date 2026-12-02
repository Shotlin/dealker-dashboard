import Link from "next/link"
import Image from "next/image"
import type { ReactNode } from "react"
import { legalConfig } from "@/lib/legal-config"
import { publicLinks } from "@/lib/public-routes"
import { ContactLink, GrievanceContact } from "./legal-components"

export default function PublicLayout({ children }: { children: ReactNode }) {
  return (
    <div className="min-h-screen bg-white text-slate-800 print:min-h-0 print:text-black">
      <a href="#main-content" className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-2 focus:z-10 focus:bg-white focus:p-2">
        Skip to content
      </a>
      <header className="border-b border-slate-200 print:hidden">
        <div className="mx-auto flex max-w-5xl flex-col gap-4 px-5 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-8">
          <Link href="/about" className="flex w-fit items-center gap-2 text-xl font-bold tracking-tight text-slate-950">
            <Image src="/dealkr-mark.png" alt="" width={30} height={29} unoptimized />
            Dealkr
          </Link>
          <nav aria-label="Public pages" className="flex flex-wrap gap-x-5 gap-y-2 text-sm font-medium">
            {publicLinks.map(({ href, label }) => (
              <Link key={href} href={href} prefetch={false} className="rounded-sm py-1 hover:underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4">
                {label}
              </Link>
            ))}
          </nav>
        </div>
      </header>
      <main id="main-content" tabIndex={-1} className="mx-auto max-w-[76ch] px-5 py-10 text-base leading-7 sm:px-8 sm:py-14 print:max-w-none print:p-0 [&_h1]:text-4xl [&_h1]:font-bold [&_h1]:leading-tight [&_h1]:tracking-tight [&_h1]:text-slate-950 [&_h2]:mb-3 [&_h2]:mt-9 [&_h2]:scroll-mt-6 [&_h2]:text-xl [&_h2]:font-semibold [&_h2]:text-slate-950 print:[&_h2]:break-after-avoid [&_p]:my-3 [&_ul]:list-disc [&_ul]:pl-5 [&_ol]:list-decimal [&_ol]:pl-5 [&_li]:my-1 [&_a]:text-indigo-800 [&_a]:underline [&_a]:underline-offset-4">
        {children}
      </main>
      <footer className="border-t border-slate-200 bg-slate-50 print:mt-6 print:bg-white">
        <div className="mx-auto grid max-w-5xl gap-5 px-5 py-8 text-sm leading-6 sm:grid-cols-3 sm:px-8 [&_a]:underline [&_a]:underline-offset-4">
          <p className="font-semibold text-slate-950">{legalConfig.entityName}</p>
          <div>
            <p className="font-semibold text-slate-950">Support</p>
            <ContactLink type="mailto" value={legalConfig.supportEmail} /><br />
            <ContactLink type="tel" value={legalConfig.supportPhone} />
          </div>
          <div>
            <p className="font-semibold text-slate-950">Grievance Officer</p>
            <GrievanceContact />
          </div>
        </div>
      </footer>
    </div>
  )
}
