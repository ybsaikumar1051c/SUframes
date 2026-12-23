import { useSite } from '../context/SiteContext'
import { LegalPage } from './PrivacyPolicy.jsx'

const FALLBACK = `## Services
We provide professional video editing services as described on our website. The exact scope of each project is agreed before work begins.

## Quotations and payment
Prices are shown as a guide. A final quotation is shared after reviewing your requirements. An advance payment may be required before editing starts, with the balance due before final delivery.

## Revisions
Each package includes the number of revisions stated. Additional revisions or changes in scope may be charged separately.

## Delivery
We aim to meet all agreed deadlines. Delivery times start once we receive all footage, assets and the advance payment.

## Content ownership
You retain ownership of your footage. You confirm you have the rights to all material you send us. We may showcase completed work in our portfolio unless you ask us not to.

## Cancellations
Advance payments for work already started are non-refundable. Please contact us as early as possible if you need to cancel.

## Contact
For any questions about these terms, please reach out using the contact details on our website.`

export default function Terms() {
  const { settings } = useSite()
  return <LegalPage title="Terms & Conditions" text={settings.terms_conditions} fallback={FALLBACK} />
}
