import Link from "next/link"
import { legalConfig } from "@/lib/legal-config"
import { PolicyContacts, PolicySection, PolicyTitle, publicMetadata, RetentionTable } from "../legal-components"

export const metadata = publicMetadata(
  "Privacy Policy",
  "How Dealkr handles personal data on its website and in the customer and vendor apps.",
  "/privacy",
)

const contents = [
  ["who-we-are", "Who we are"],
  ["data-we-collect", "What we collect"],
  ["how-we-use-data", "How and why we use data"],
  ["consent", "Your consent"],
  ["sharing", "Who we share data with"],
  ["retention", "What we keep and why"],
  ["security", "Security"],
  ["your-rights", "Your rights and choices"],
  ["data-deletion", "Delete your account and data"],
  ["children", "Children"],
  ["cookies", "Cookies and browser storage"],
  ["changes", "Changes to this policy"],
  ["grievance-officer", "Grievance Officer"],
  ["contact", "Contact"],
] as const

export default function PrivacyPage() {
  return (
    <article>
      <PolicyTitle title="Privacy Policy" date="31 December 2026" iso="2026-12-31" />
      <p>This policy covers the Dealkr website, customer app, and vendor and seller app.</p>
      <nav aria-label="On this page" className="my-6 border-l-2 border-indigo-200 bg-slate-50 px-5 py-4 print:hidden">
        <p className="font-semibold text-slate-950">On this page</p>
        <ul className="sm:columns-2">
          {contents.map(([id, label]) => <li key={id} className="break-inside-avoid"><a href={`#${id}`}>{label}</a></li>)}
        </ul>
      </nav>

      <PolicySection id="who-we-are" title="Who we are">
        <p>{legalConfig.entityName} operates Dealkr and is responsible for the personal data we process. Our registered address is {legalConfig.address}.</p>
      </PolicySection>

      <PolicySection id="data-we-collect" title="What we collect">
        <ul>
          <li><strong>Account and verification.</strong> Your mobile number, verification code and sign-in records, and profile details you provide, such as your name, email, date of birth and profile photo.</li>
          <li><strong>Addresses and location.</strong> Addresses and PIN codes you enter for delivery or pickup. If you grant device location permission, we use your location to help find your address and show available services or nearby shops.</li>
          <li><strong>Devices and uploaded files.</strong> Details you enter for selling, exchanging or repairing a device, including its model, IMEI or serial number, condition, reported problems and the photos or files you submit.</li>
          <li><strong>Orders, payments and wallet.</strong> Purchase and auction records, order and delivery details, invoices, refund status, payment method and transaction references, wallet balances and ledger entries. Razorpay processes online payments. Dealkr does not store your full card number or UPI PIN. We collect bank or UPI payout details where you choose a payout method that requires them.</li>
          <li><strong>Selling your phone.</strong> To protect both sides, a seller is asked for a photo ID (front, and back for Aadhaar), a live selfie and the phone’s bill or invoice. The vendor assigned to buy the phone can see them.</li>
          <li><strong>Vendor verification.</strong> Business and contact details, identity and business documents you submit for KYC, tax details where applicable, and bank and payout information.</li>
          <li><strong>Support and messages.</strong> The messages, reviews, photos and attachments you submit through support or when using marketplace features.</li>
          <li><strong>Notifications, usage and diagnostics.</strong> Push notification tokens, app and device information, usage events such as searches, product views and checkout activity, and diagnostic information such as crash reports. The customer app uses Firebase Analytics and Crashlytics to understand usage, app stability and performance.</li>
        </ul>
      </PolicySection>

      <PolicySection id="how-we-use-data" title="How and why we use data">
        <p>We use your data to verify sign-in, operate the marketplace, process payments and payouts, deliver orders, handle returns, manage auctions and device requests, verify vendors and provide support. We use usage data and diagnostics to improve the service, and transaction and verification records to detect fraud, resolve disputes and meet legal obligations.</p>
        <p>Under India’s Digital Personal Data Protection Act, 2023, we give notice of the purposes for which we process your data and ask for your consent where required. We also process data for uses permitted by law, including meeting legal obligations. You can take back consent in the app or by contacting us, and change device permissions in your device settings. If a feature needs the data you choose to withhold, that feature may become unavailable. Withdrawal applies to future processing based on consent and does not affect earlier lawful processing or required recordkeeping.</p>
      </PolicySection>

      <PolicySection id="consent" title="Your consent">
        <p>The app shows a short notice in English or Hindi and asks you to agree to these terms and this policy and to confirm that you are 18 or older. The boxes start empty. We record what you agreed to, the policy version, the language and the time.</p>
        <p>Offers and reminders are a separate, optional choice. You can turn them off at any time in <strong>Profile → Privacy &amp; my data</strong>. Messages about your orders, payments, security and account are still sent.</p>
      </PolicySection>

      <PolicySection id="sharing" title="Who we share data with">
        <ul>
          <li><strong>Sellers, vendors, repair shops and couriers.</strong> We share the contact, order or device details needed for a quote, order, repair, delivery, pickup or return. Courier partners such as Delhivery, Shiprocket and Porter receive the name, phone number, address and parcel details needed where they carry a shipment.</li>
          <li><strong>Razorpay.</strong> Processes online payments and refunds and may process payouts where enabled.</li>
          <li><strong>Firebase and Google.</strong> Firebase provides push delivery, usage analytics and crash reporting where used. If you choose to open directions in Google Maps, the destination is passed to Google Maps.</li>
          <li><strong>Cloudinary.</strong> Hosts supported media and uploads. Certain device and verification evidence is handled through private storage.</li>
          <li><strong>SMS provider.</strong> We send the mobile number and verification message through the configured SMS service, such as 2Factor.in, to deliver your code.</li>
          <li><strong>Ola Maps.</strong> Helps find and resolve addresses and coordinates when you use map and address features.</li>
          <li><strong>Authorities.</strong> We may disclose data to law enforcement or other authorities when legally required.</li>
        </ul>
        <p>Some service providers may store or process data outside India. Any such processing is subject to applicable law and transfer restrictions.</p>
      </PolicySection>

      <PolicySection id="retention" title="What we keep and why">
        <p>We keep personal data while we need it to provide the service, resolve open issues or meet legal obligations. After account deletion, the following applies.</p>
        <RetentionTable />
      </PolicySection>

      <PolicySection id="security" title="Security">
        <p>We use one-time codes with limits on how many can be sent and tried, role-based access controls, and restricted links for private device evidence. We keep security logs to detect and investigate misuse. If a personal data breach affects you, we will tell you without delay and report it to the Data Protection Board of India and CERT-In as the law requires. We restrict access to sensitive payout and verification information to people who need it. If you suspect misuse of your account, contact support promptly.</p>
      </PolicySection>

      <PolicySection id="your-rights" title="Your rights and choices">
        <p>Subject to applicable law, you can ask for access to a summary of your personal data and how it is used or shared. You can ask us to correct, complete, update or erase it, withdraw consent, nominate someone to exercise your rights in the event of death or incapacity, and seek grievance redressal. You can also raise a complaint with the Data Protection Board of India where applicable, after using our grievance process.</p>
        <p>In the customer or vendor app, open <strong>Profile → Privacy &amp; my data</strong> to see a summary of your data, turn offers off, name a nominee, and send a request or complaint. You can also <a href="#contact">contact support</a> or the <a href="#grievance-officer">Grievance Officer</a>. We may verify your identity first, and we reply within 90 days at the latest.</p>
      </PolicySection>

      <PolicySection id="data-deletion" title="Delete your account and data">
        <p>Open <strong>Profile → Delete account</strong> in the customer or vendor app, or use the <Link href="/delete-account">account deletion page</Link> to verify the mobile number linked to your account and request deletion. Resolve any open transactions or balances first. The <a href="#retention">retention table</a> explains which records we keep.</p>
      </PolicySection>

      <PolicySection id="children" title="Children">
        <p>Dealkr is for people aged 18 or older. Minors must not create an account or submit personal data. Contact us if you believe a minor has provided personal data.</p>
      </PolicySection>

      <PolicySection id="cookies" title="Cookies and browser storage">
        <p>The public policy pages can be read without signing in. The website can use cookies and browser storage for site functions, such as saving appearance preferences and maintaining sessions in signed-in areas. You can clear or block cookies and browser storage in your browser settings. Some website features may then be unavailable.</p>
      </PolicySection>

      <PolicySection id="changes" title="Changes to this policy">
        <p>We publish revisions here and update the date at the top. We provide additional notice and request consent for changes where required by law.</p>
      </PolicySection>
      <PolicyContacts />
    </article>
  )
}
