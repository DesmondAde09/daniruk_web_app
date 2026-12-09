import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { PublicLayout } from './PublicLayout';

type PolicySection = {
  id: string;
  title: string;
  content: ReactNode;
};

function PolicyPage({
  eyebrow,
  title,
  introduction,
  sections,
}: {
  eyebrow: string;
  title: string;
  introduction: string;
  sections: PolicySection[];
}) {
  return (
    <PublicLayout>
      <header className="public-legal-hero">
        <div className="public-container">
          <span className="eyebrow">{eyebrow}</span>
          <h1>{title}</h1>
          <p>{introduction}</p>
          <span className="public-legal-hero__date">Last updated: December 2026</span>
        </div>
      </header>
      <div className="public-container public-legal-layout">
        <aside>
          <nav aria-label={`${title} contents`}>
            <strong>On this page</strong>
            {sections.map((section) => <a key={section.id} href={`#${section.id}`}>{section.title}</a>)}
          </nav>
        </aside>
        <article className="public-legal-content">
          {sections.map((section) => (
            <section id={section.id} key={section.id}>
              <h2>{section.title}</h2>
              {section.content}
            </section>
          ))}
          <div className="public-legal-contact">
            <h2>Questions about this notice?</h2>
            <p>Contact Daniruk at <a href="mailto:support@danirukexchange.com">support@danirukexchange.com</a>. You can also visit our <Link to="/support">support page</Link>.</p>
          </div>
        </article>
      </div>
    </PublicLayout>
  );
}

const termsSections: PolicySection[] = [
  {
    id: 'agreement',
    title: 'About these terms',
    content: (
      <>
        <p>These Terms of Use govern your access to the Daniruk website, account, gift-card trading features, NGN wallet, transfers, and enabled bill-payment services. By creating an account or using a service, you agree to these terms and the Privacy Notice. If you do not agree, do not use the service.</p>
        <p>Service availability, supported gift cards, transaction limits, and providers can change. Additional terms shown for a particular feature form part of your agreement for that feature. We may update these terms as the product or applicable law changes; material changes will be communicated through reasonable product or account channels where required.</p>
      </>
    ),
  },
  {
    id: 'eligibility',
    title: 'Eligibility and your account',
    content: (
      <>
        <p>You must be at least 18 years old, have legal capacity to enter a binding agreement, and use the service in compliance with applicable law. Daniruk is designed for eligible users in Nigeria and supports Nigerian Naira services. Access from another location does not mean the service is authorised or available there.</p>
        <p>Provide accurate registration information, keep it current, and protect your password and one-time codes. You are responsible for activity authorised through your account. Do not share your credentials, use another person’s account, or create accounts to evade limits or controls. Tell support promptly if you suspect unauthorised access.</p>
      </>
    ),
  },
  {
    id: 'identity-verification',
    title: 'Identity verification and limits',
    content: (
      <>
        <p>We may require know-your-customer (KYC) information before enabling an account, service, or transaction limit. Depending on the requirement, this can include your BVN, NIN, a supported identity document, and a selfie, together with your name, date of birth, address, and other verification details.</p>
        <p>Verification may be pending, approved, rejected, or require resubmission. Providing information does not guarantee approval or access to a particular limit. We may decline unclear, inconsistent, expired, or unverifiable information and may use authorised verification providers where enabled. You confirm that information you submit belongs to you and is authentic.</p>
      </>
    ),
  },
  {
    id: 'gift-cards',
    title: 'Gift-card trading and review states',
    content: (
      <>
        <p>You may submit only supported gift cards that you lawfully own and are entitled to trade. The catalogue, quote, requested card images, region, denomination, and value range shown in your account apply to that submission. A quote is not a completed trade.</p>
        <p>After confirmation, a trade enters review and may be recorded as pending, approved, declined, failed, or another clearly described operational state. Naira wallet credit follows approval, not submission. Review can involve card validity, ownership indicators, image quality, duplicate use, fraud checks, and operational reconciliation. No fixed approval or payout time is guaranteed by these terms.</p>
        <p>If a submission is declined, we will provide an available status or reason through the product. Do not resubmit a card that has already been redeemed, traded, or disputed. Reversals or adjustments may be necessary where a credit was made in error, a transaction is fraudulent, or a provider reverses an outcome, subject to applicable law and a clear transaction record.</p>
      </>
    ),
  },
  {
    id: 'wallet-transactions',
    title: 'Wallet, transfers, and bill payments',
    content: (
      <>
        <p>Your NGN wallet displays available balance and transaction information supplied through enabled account systems. It is not a representation that Daniruk is a traditional bank or that every wallet function is always available. You must review the recipient, bank, phone number, meter, plan, amount, and fees before confirming a transaction.</p>
        <p>Transfers, airtime, data, and electricity payments depend on enabled providers, banks, networks, distributors, and service availability. Pending means an outcome has not been finally confirmed; it does not mean successful settlement. Failed or reversed transactions may require reconciliation. Contact support with the transaction reference rather than repeatedly submitting a payment whose status is unclear.</p>
        <p>Flights is an upcoming feature only. Flight search, reservation, ticketing, and booking payment are not currently offered.</p>
      </>
    ),
  },
  {
    id: 'providers',
    title: 'Third-party providers',
    content: (
      <>
        <p>Enabled features may depend on third-party payment processors, banks, identity-verification services, communications providers, mobile networks, electricity distributors, and bill-payment aggregators. Paystack-type payment processors and VTpass-type bill-payment providers are examples of the relevant provider categories; this wording does not assert that a particular named company processes every transaction or that an integration is active in every environment.</p>
        <p>Provider outages, maintenance, network failures, verification delays, limits, and reversals can affect availability and outcome. Their own terms and privacy practices may also apply. We do not promise uninterrupted provider availability or a successful result before the final status is known.</p>
      </>
    ),
  },
  {
    id: 'prohibited-activity',
    title: 'Prohibited activity',
    content: (
      <>
        <p>You must not use Daniruk for fraud, theft, money laundering, terrorist financing, sanctions evasion, unauthorised gambling, deception, or any unlawful activity. You must not interfere with the service, probe security without authorisation, introduce malicious code, scrape at disruptive volume, impersonate another person, or abuse support and disputes.</p>
        <p>Prohibited gift-card activity includes submitting stolen, fraudulently obtained, purchased without authority, counterfeit, altered, already redeemed, previously traded, duplicated, or otherwise invalid cards or images. You must not manipulate quotes, conceal a card’s history, use another person’s identity, or open multiple accounts to bypass review or limits.</p>
      </>
    ),
  },
  {
    id: 'fees',
    title: 'Quotes, fees, and taxes',
    content: (
      <>
        <p>Applicable gift-card rates, quotes, service charges, transfer fees, and provider charges will be shown in the relevant quote or review screen before you confirm. Review that screen carefully. Rates and availability may change between submissions, and an earlier quote is not a promise for a later trade.</p>
        <p>You are responsible for any taxes or statutory charges applicable to your activity. If a fee or material transaction detail is unclear, do not confirm; contact support first. Any adjustment, refund, or reversal is handled according to the actual transaction status, provider outcome, and applicable law.</p>
      </>
    ),
  },
  {
    id: 'suspension-termination',
    title: 'Suspension and termination',
    content: (
      <>
        <p>You may request account closure through support, subject to identity verification and resolution of pending transactions, disputes, obligations, and any required record retention. Closure does not erase records that must lawfully be retained.</p>
        <p>We may restrict, suspend, or close access where reasonably necessary for security, suspected fraud, unlawful use, material breach, non-cooperation with required verification, provider restrictions, or legal obligations. Where lawful and practicable, we will communicate the restriction and available review or appeal route. Remaining legitimate balances and pending activity must be reconciled rather than treated as automatically forfeited.</p>
      </>
    ),
  },
  {
    id: 'liability',
    title: 'Service availability and responsibility',
    content: (
      <>
        <p>We aim to present clear information and safeguard the service, but no online system is infallible. To the extent permitted by Nigerian law, Daniruk is not responsible for losses caused by inaccurate details you provide, your failure to protect credentials, unlawful card submissions, or independent third-party failures outside our reasonable control.</p>
        <p>Nothing in these terms excludes rights or liabilities that cannot lawfully be excluded. If you believe a transaction is wrong, contact support promptly with its reference and relevant evidence so it can be investigated.</p>
      </>
    ),
  },
  {
    id: 'law-contact',
    title: 'Governing law and contact',
    content: (
      <>
        <p>These terms are governed by the laws of the Federal Republic of Nigeria. Parties should first attempt to resolve a complaint through Daniruk support. Courts or dispute-resolution bodies with jurisdiction in Nigeria may hear disputes, subject to any non-waivable consumer rights and applicable law.</p>
        <p>Questions and complaints can be sent to <a href="mailto:support@danirukexchange.com">support@danirukexchange.com</a>. These product policies do not guarantee Apple App Store or Google Play approval; platform review and availability decisions remain independent.</p>
      </>
    ),
  },
];

const privacySections: PolicySection[] = [
  {
    id: 'scope',
    title: 'Scope and controller context',
    content: (
      <>
        <p>This Privacy Notice explains how Daniruk handles personal information through its website, accounts, gift-card trading, NGN wallet, transfers, enabled bill payments, support, and related operations in Nigeria. It applies when you browse the public site, create an account, submit information, transact, or contact us.</p>
        <p>Daniruk Exchange, operating in Nigeria, is the data controller for the account and service information described in this notice. Our privacy and representative contact is <a href="mailto:support@danirukexchange.com">support@danirukexchange.com</a>. Daniruk determines how and why account and service information is used for its operations. Independent providers may also act as separate controllers for their own legal and service obligations. This notice should be read with the Terms of Use and any just-in-time notice shown when information is collected.</p>
      </>
    ),
  },
  {
    id: 'information-we-collect',
    title: 'Information we collect',
    content: (
      <>
        <p><strong>Identity and account information:</strong> name, email address, password credentials and one-time verification events, date of birth, address, phone number, account settings, and support communications. Where KYC is required, we may collect BVN, NIN, supported identity-document details and images, a selfie, verification status, and review outcomes.</p>
        <p><strong>Transaction and payment information:</strong> gift-card brand, region, denomination, codes or card details needed for review, uploaded card images, quotes, NGN wallet activity, bank account and recipient details, transaction references, amounts, fees, device authorisation events, and pending, successful, failed, declined, or reversed statuses.</p>
        <p><strong>Device and usage information:</strong> IP address, browser or device characteristics, operating system, approximate network information, log and diagnostic records, session events, pages or features used, and security signals. The current web app uses essential browser local storage to keep your signed-in session available. We do not use advertising or analytics cookies, and the site’s fonts are served from our own web bundle rather than a third-party font service.</p>
      </>
    ),
  },
  {
    id: 'sources',
    title: 'Where information comes from',
    content: (
      <>
        <p>We collect information directly from you and from your use of the service. We may also receive verification results from authorised identity services, transaction outcomes from banks and enabled providers, fraud or security signals, and information you authorise another service to provide. We may use public or lawfully available records where necessary to verify information or meet legal obligations.</p>
      </>
    ),
  },
  {
    id: 'purposes',
    title: 'Why we use information',
    content: (
      <>
        <p>We use personal information under the following lawful bases, as applicable: <strong>performance of a contract</strong> to create accounts, authenticate sessions, provide quotes and requested services, display transaction history, and provide support; <strong>compliance with legal obligations</strong> for identity verification, anti-money-laundering controls, financial records, tax, accounting, and valid law-enforcement requests; and <strong>legitimate interests</strong> in preventing fraud, securing accounts, reconciling transactions, resolving disputes, and maintaining reliable services, where those interests do not override your rights.</p>
        <p>We ask for <strong>consent</strong> before optional direct marketing or another optional use that relies on consent. You may withdraw that consent for future processing without affecting earlier lawful processing or processing needed for a contract, security, or legal obligation. We may use aggregated or de-identified information that no longer identifies you to understand and improve product performance.</p>
      </>
    ),
  },
  {
    id: 'automated-decisions',
    title: 'Manual review and automated decisions',
    content: (
      <p>Daniruk does not make solely automated decisions that produce legal or similarly significant effects for you. Operations staff manually review gift-card and KYC submissions. Banks and providers may use automated validation, fraud, or availability checks to deliver a requested transaction; you can contact support to question an outcome or request human review of a Daniruk decision.</p>
    ),
  },
  {
    id: 'sharing-processors',
    title: 'Sharing and third-party processors',
    content: (
      <>
        <p>We share only relevant information with service providers and partners needed for requested functions, subject to appropriate safeguards. These include cloud hosting and storage, email and verification-code delivery, authorised identity and KYC verification, fraud prevention, customer support, and professional advisers. Paystack supports enabled NGN banking functions; VTpass, mobile networks, banks, and electricity distributors support enabled bill-payment and settlement functions. Provider involvement depends on the service you select and its availability.</p>
        <p>We may disclose information where required by applicable Nigerian law, a valid legal process, regulator, court, or law-enforcement request; to protect rights, safety, and security; or as part of a reorganisation subject to appropriate protections. We do not sell your identity documents, BVN, NIN, selfies, or gift-card images as advertising data.</p>
      </>
    ),
  },
  {
    id: 'transfers',
    title: 'Cross-border processing',
    content: (
      <p>Some technology or service providers may store or process information outside Nigeria. Where a cross-border transfer occurs, it must be handled under an applicable legal basis and with safeguards appropriate to the transfer and the Nigeria Data Protection Act. Provider locations and transfer mechanisms can vary by enabled service.</p>
    ),
  },
  {
    id: 'retention',
    title: 'Retention',
    content: (
      <>
        <p>We keep ordinary account-profile information while your account is active. Following closure, identity-verification and financial-transaction records are retained for five years from the later of account closure or the relevant transaction, where required for Nigerian anti-money-laundering, financial-record, tax, fraud-prevention, dispute, or other legal obligations. Other account data that is not subject to those requirements is retained for no more than 12 months after closure.</p>
        <p>Support correspondence is retained for up to 24 months after the last contact, and security and diagnostic logs for up to 12 months, unless a longer period is necessary to investigate an incident, dispute, or legal claim. Encrypted or protected backup copies may remain for up to 90 days before overwrite. When a retention period ends, the relevant information is deleted, anonymised, or securely isolated until deletion completes.</p>
        <p>Account deletion does not require deletion of records that the law permits or requires us to keep. We limit retained records to the applicable legal, security, or dispute purpose and do not use them for advertising.</p>
      </>
    ),
  },
  {
    id: 'security',
    title: 'Security',
    content: (
      <>
        <p>We use administrative, technical, and organisational safeguards appropriate to the sensitivity of the information, which can include access controls, authentication, encryption in transit, restricted operational access, logging, and security monitoring. No system can be guaranteed completely secure, so we do not describe security as absolute.</p>
        <p>Protect your own account by using a unique password, keeping one-time codes private, locking your device, and checking transaction details before confirmation. Contact support immediately if you suspect account compromise or an unintended disclosure.</p>
      </>
    ),
  },
  {
    id: 'rights',
    title: 'Your privacy rights',
    content: (
      <>
        <p>Subject to applicable law and exceptions, you may request confirmation of processing, access to your personal information, correction of inaccurate records, deletion, restriction or objection to certain processing, withdrawal of consent, and portability of information you provided. You may also object to direct marketing where offered.</p>
        <p>Send a request to <a href="mailto:support@danirukexchange.com">support@danirukexchange.com</a>. We may need to verify your identity and clarify the request before acting. You may also lodge a complaint with the Nigeria Data Protection Commission. We will not require you to waive legal rights in order to receive support.</p>
      </>
    ),
  },
  {
    id: 'deletion',
    title: 'Account deletion',
    content: (
      <>
        <p>Account deletion is handled as a verified support request so that another person cannot delete your account or disrupt pending transactions. Use the email registered to your account and follow the verification instructions. We will explain any pending activity, balance, dispute, or retention issue that must be addressed.</p>
        <p><Link to="/support#account-deletion">Account deletion guidance</Link> provides the available request route. The public support page does not pretend to perform an instant backend deletion.</p>
      </>
    ),
  },
  {
    id: 'children',
    title: 'Children',
    content: (
      <p>Daniruk accounts and financial services are intended for people aged 18 or older. Do not create an account on behalf of a child or submit a child’s identity information. If we learn that an ineligible minor has provided information, we will review the account and handle the information in line with applicable law.</p>
    ),
  },
  {
    id: 'updates-contact',
    title: 'Updates and contact',
    content: (
      <>
        <p>We may update this notice to reflect product, provider, security, or legal changes. The current public version will show its update date, and material changes will be communicated through reasonable account or product channels where required.</p>
        <p>For privacy questions, rights requests, or deletion help, email <a href="mailto:support@danirukexchange.com">support@danirukexchange.com</a>. Policy text does not itself guarantee app-store approval or replace independent legal, security, and platform review.</p>
      </>
    ),
  },
];

export function TermsPage() {
  return (
    <PolicyPage
      eyebrow="The rules of the relationship"
      title="Terms of Use"
      introduction="Plain-language terms for using Daniruk’s gift-card, NGN wallet, transfer, and enabled everyday payment services in Nigeria."
      sections={termsSections}
    />
  );
}

export function PrivacyPage() {
  return (
    <PolicyPage
      eyebrow="Your information, explained"
      title="Privacy Notice"
      introduction="What Daniruk collects, why it is needed, when it may be shared, and the choices available to you under applicable Nigerian data-protection law."
      sections={privacySections}
    />
  );
}
