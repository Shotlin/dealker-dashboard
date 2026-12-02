import Link from "next/link"
import { PolicyContacts, PolicySection, PolicyTitle, publicMetadata, RetentionTable } from "../legal-components"
import DeletionForm from "./deletion-form"

export const metadata = publicMetadata(
  "Delete your account and data",
  "Delete your Dealkr customer or vendor account and learn which records are retained.",
  "/delete-account",
)

export default function DeleteAccountPage() {
  return (
    <article>
      <PolicyTitle title="Delete your account and data" />
      <p>You can permanently delete your Dealkr customer or vendor account in the app or on this page. Resolve any open orders, returns, disputes or other obligations first.</p>

      <PolicySection id="delete-in-app" title="Delete in the app">
        <ul>
          <li><strong>Customer app.</strong> Open <strong>Profile → Delete account</strong> and follow the prompts.</li>
          <li><strong>Vendor app.</strong> Open <strong>Profile → Delete account</strong> and follow the prompts.</li>
        </ul>
      </PolicySection>

      <PolicySection id="delete-online" title="Delete on this page">
        <p>Request a code using the mobile number linked to your account. Enter the 6-digit SMS code and confirm that you understand deletion is permanent. If we find something you need to resolve first, we’ll show you what to do after you verify the code.</p>
        <DeletionForm />
        <p>If you no longer have access to your number, <a href="#contact">contact support</a> for help verifying your account.</p>
      </PolicySection>

      <PolicySection id="retention" title="What we delete and what we keep">
        <p>When deletion is confirmed, your account closes and its sessions are revoked. The table explains which data is removed and which records we retain. See the <Link href="/privacy#data-deletion">Privacy Policy</Link> for your other data rights.</p>
        <RetentionTable />
      </PolicySection>
      <PolicyContacts />
    </article>
  )
}
