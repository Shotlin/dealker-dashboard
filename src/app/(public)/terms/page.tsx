import Link from "next/link"
import { legalConfig } from "@/lib/legal-config"
import { PolicyContacts, PolicySection, PolicyTitle, publicMetadata } from "../legal-components"

export const metadata = publicMetadata(
  "Terms & Conditions",
  "Terms for using Dealkr as a customer, vendor or seller.",
  "/terms",
)

export default function TermsPage() {
  return (
    <article>
      <PolicyTitle title="Terms & Conditions" />
      <p>These terms apply when you use the Dealkr website or its customer or vendor app. {legalConfig.entityName} operates Dealkr.</p>

      <PolicySection id="eligibility" title="Eligibility and your account">
        <p>You must be at least 18 and able to enter into a contract. If you use Dealkr for a business, you must have authority to act for it. Keep your account and contact information accurate, keep your one-time verification codes private, and contact support if someone else accesses your account.</p>
      </PolicySection>

      <PolicySection id="marketplace" title="Dealkr’s role in the marketplace">
        <p>Dealkr connects buyers with independent sellers, vendors and repair shops. The seller or shop identified in the app is responsible for its listing and the goods or services it provides. Dealkr is the seller when the listing identifies the seller as <strong>Dealkr Official</strong>.</p>
      </PolicySection>

      <PolicySection id="orders" title="Orders, prices and taxes">
        <p>Review the seller, product condition, quantities, price, taxes, charges and total shown at checkout before ordering. Offers, stock and delivery options can change before your order is confirmed. If an item becomes unavailable or an order cannot be fulfilled, we may cancel the affected order or items and handle payments under the <Link href="/refund-policy">refund policy</Link>.</p>
      </PolicySection>

      <PolicySection id="payments" title="Payments and wallet">
        <p>Razorpay processes online payments. The methods you can use appear at checkout. Check the order status if a payment appears to have gone through but the order has yet to confirm.</p>
        <p>You can use your Dealkr wallet for eligible payments and auction fees. Wallet credits may include eligible top-ups and refunds. The app shows applicable limits and options. Wallet-to-wallet transfers are currently unavailable.</p>
      </PolicySection>

      <PolicySection id="delivery" title="Delivery">
        <p>Delivery depends on service availability at your address. Review the delivery options and estimates shown when ordering. Give an accurate address and contact number and follow any handover or verification instructions in the app. Use your order screen to track delivery and contact support if there is a problem.</p>
      </PolicySection>

      <PolicySection id="returns" title="Returns, refunds and cancellations">
        <p>The <Link href="/refund-policy">Returns, Refunds &amp; Cancellation Policy</Link> explains when you can request a return or cancellation, how we review your request and where a refund is sent.</p>
      </PolicySection>

      <PolicySection id="auctions" title="Auctions">
        <p>Review the auction listing and fee rules before joining. Where a registration fee applies, it is charged to your wallet. Place a bid only if you intend to buy. The app shows the required bid increment and the auction timing. An auction with a reserve can only produce a winner if the reserve is met.</p>
        <p>The winner’s registration fee is credited toward the purchase price. Pay the remaining amount by the deadline shown in the app. If you miss it, you may lose your registration fee and the item may be offered to another bidder. If you do not win, any fee refund is determined by the rules shown for that auction. If the auction is cancelled or the reserve is not met, the registration fee is returned to your wallet.</p>
      </PolicySection>

      <PolicySection id="devices" title="Sell your phone, exchange and repair">
        <p>You must own the device or have permission from the owner to submit it. Give accurate model, IMEI or serial number and condition details. We may reject stolen, blacklisted or ineligible devices. Follow the app’s instructions for preparing and handing over a device and for pickup or drop-off.</p>
        <p>Estimates and offers depend on the details you provide and can change after quality checks. If an inspection results in a revised price, follow the in-app steps to accept or decline it. A declined sale price may lead to the device being returned. For completed sales, choose one of the available payout methods in the app, which may include bank transfer, UPI or wallet credit. Exchange eligibility, credit and next steps depend on the programme shown for the transaction.</p>
        <p>For a repair, review the estimate, any advance and warranty terms before approving the work. A diagnostic fee may apply if you decline the estimate after inspection or the device cannot be repaired, subject to the terms shown for the request.</p>
      </PolicySection>

      <PolicySection id="vendors" title="Vendor and seller terms">
        <p>Complete required KYC and keep your identity, business, tax and payout details current. List only goods and services you are authorised to sell or provide. Keep your stock, prices, condition descriptions, warranty and return information accurate. Honour confirmed orders and cooperate with fulfilment, returns and disputes.</p>
        <p>Review fees, commissions and the payout terms shown in the vendor app. Payouts are subject to completed transactions, applicable deductions and settlement holds or adjustments. Do not list illegal, stolen, counterfeit, unsafe or recalled goods, or items otherwise prohibited by applicable law or the platform.</p>
      </PolicySection>

      <PolicySection id="conduct" title="Prohibited conduct">
        <p>Do not misuse payment or refund systems, impersonate others, submit false documents, manipulate bids or reviews, harass other users, access an account without authority, or interfere with the security or operation of the service.</p>
      </PolicySection>

      <PolicySection id="content" title="Intellectual property, reviews and user content">
        <p>Dealkr and its licensors retain their rights in the apps, website and branding. You may use them to access the service under these terms. You retain rights in content you submit and give us permission to use and display it as needed to run the service, show listings or reviews, and handle requests or disputes. Submit only content you have the right to share. We may remove content that violates these terms or applicable law.</p>
      </PolicySection>

      <PolicySection id="account-deletion" title="Suspension, termination and account deletion">
        <p>We may restrict or close an account for violations of these terms, suspected fraud, safety concerns or where legally required. You can request closure using <strong>Profile → Delete account</strong> in either app or through the <Link href="/delete-account">account deletion page</Link>. Before deleting, resolve open transactions, disputes or balances. The <Link href="/privacy#retention">Privacy Policy</Link> explains which records we keep.</p>
      </PolicySection>

      <PolicySection id="liability" title="Availability and limitation of liability">
        <p>Service availability can vary and estimated prices, delivery dates and repair timelines may change. Independent sellers and repair shops are responsible for their goods and work. To the extent permitted by law, Dealkr is not liable for indirect or consequential losses arising from use of the service. These terms preserve your statutory consumer rights and any liability that cannot be excluded under applicable law.</p>
      </PolicySection>

      <PolicySection id="disputes" title="Disputes, governing law and jurisdiction">
        <p>Indian law governs these terms. Subject to your statutory right to use an appropriate consumer or other forum, competent courts in {legalConfig.jurisdictionCity} have jurisdiction. Start by contacting support with the transaction reference and a description of the issue. If it remains unresolved, contact the Grievance Officer.</p>
      </PolicySection>

      <PolicySection id="changes" title="Changes to these terms">
        <p>We publish revisions here and update the date above. We provide additional notice when required by law.</p>
      </PolicySection>
      <PolicyContacts />
    </article>
  )
}
