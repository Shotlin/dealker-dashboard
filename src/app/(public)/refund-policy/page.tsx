import { PolicyContacts, PolicySection, PolicyTitle, publicMetadata } from "../legal-components"

export const metadata = publicMetadata(
  "Returns, Refunds & Cancellation Policy",
  "Dealkr’s policy for cancelling orders, requesting returns and receiving refunds.",
  "/refund-policy",
)

export default function RefundPolicyPage() {
  return (
    <article>
      <PolicyTitle title="Returns, Refunds & Cancellation Policy" />
      <p>This policy applies to purchases through Dealkr. Check the product page and order screen for the terms that apply to your purchase.</p>

      <PolicySection id="cancellations" title="Order cancellations">
        <p>Use the cancellation option on your order screen when it is available. The automatic cancellation flow closes eligible unpaid orders before dispatch. If a payment has already been confirmed or the order has been dispatched, contact support to check your options. Check your order and payment status before placing a replacement order.</p>
        <p>If a paid order is cancelled and a refund is due, we issue it to the original payment method or your wallet as described below. An unpaid cash-on-delivery order has no payment to refund.</p>
      </PolicySection>

      <PolicySection id="returns" title="Return eligibility and how to request a return">
        <p>For a delivered order, start the request from the order screen within the return window shown in the app. The window runs from delivery. Select the affected items or the whole order, explain what happened and submit the evidence requested in the app. Check any item-specific terms shown when buying.</p>
        <p>We review your request and may arrange pickup or ask for more information. Pickup availability and any applicable terms are shown in the app. A quality check may verify the item, condition or included parts. If the inspection changes the proposed amount, review it and respond in the app. You can follow the status or respond to the decision through the return case.</p>
        <p>If an item is faulty, damaged or different from its description, report it through the order screen or contact support. This policy preserves your rights under applicable consumer law.</p>
      </PolicySection>

      <PolicySection id="refunds" title="Refund methods and timing">
        <ul>
          <li><strong>Online payments.</strong> When the approved destination is the original payment method, we submit the refund to Razorpay. For card, UPI and net banking payments, the time from processing to posting depends on Razorpay and your bank or payment provider. Check your refund status in the app and use the refund reference when asking for an update.</li>
          <li><strong>Dealkr wallet.</strong> An approved wallet refund appears in your Dealkr wallet once the credit is processed. Wallet credit can be the refund destination when there is no online payment to reverse, including an eligible paid cash-on-delivery order.</li>
        </ul>
        <p>The order screen shows the request outcome and refund destination. The review, pickup and inspection can occur before the refund is approved.</p>
      </PolicySection>

      <PolicySection id="used-devices" title="Used devices, sell and exchange transactions, and repairs">
        <p>For a used or refurbished device you bought, check the listing’s condition, warranty and return terms. If you are selling or exchanging your own device, use that request’s journey in the app. The final payout or exchange value may change after inspection. If a sale is declined or cancelled after pickup, follow the device return steps in the request. Where the buyer funded the purchase online, an eligible refund for a cancelled sale or price reduction goes back to the original Razorpay payment. Other funding methods are handled through the settlement process.</p>
        <p>For repairs, see the repair request for cancellation, estimate and warranty terms. A diagnostic fee may apply after inspection if you decline the estimate or the device is unrepairable.</p>
      </PolicySection>
      <PolicyContacts />
    </article>
  )
}
