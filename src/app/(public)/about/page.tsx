import { legalConfig } from "@/lib/legal-config"
import { PolicyContacts, PolicySection, publicMetadata } from "../legal-components"

export const metadata = publicMetadata("About", "Learn about the Dealkr marketplace and how to contact us.", "/about")

export default function AboutPage() {
  return (
    <article>
      <h1>About Dealkr</h1>
      <p>{legalConfig.entityName} operates Dealkr, a marketplace for phones and electronics in India.</p>
      <PolicySection id="services" title="What you can do">
        <ul>
          <li>Buy phones, accessories and electronics from marketplace sellers.</li>
          <li>Bid on devices in live auctions.</li>
          <li>Request offers to sell or exchange an eligible device.</li>
          <li>Compare repair offers and arrange service with a repair shop.</li>
        </ul>
      </PolicySection>
      <PolicyContacts />
    </article>
  )
}
