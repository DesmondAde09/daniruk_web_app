import { ArrowUpRight, CircleHelp, Mail, ReceiptText, ShieldCheck, UserRoundX } from 'lucide-react';
import { Link } from 'react-router-dom';
import { PublicLayout } from './PublicLayout';

const supportTopics = [
  {
    title: 'A trade or transaction',
    description: 'Include the transaction reference and its current status. Do not resend card codes or make another payment just because a status is unclear.',
    icon: ReceiptText,
  },
  {
    title: 'Account and identity review',
    description: 'Tell us which step is blocked and quote any error shown. Support will explain what verification information is actually needed.',
    icon: ShieldCheck,
  },
  {
    title: 'Something else',
    description: 'Describe what you expected and what happened. Never email your password or one-time verification code.',
    icon: CircleHelp,
  },
];

export function SupportPage() {
  return (
    <PublicLayout>
      <section className="public-support-hero">
        <div className="public-container">
          <span className="eyebrow">Real help, from a real inbox</span>
          <h1>How can we help?</h1>
          <p>Get help with a trade, transaction, identity review, or your account. Email is the support route currently available.</p>
          <a className="button button--accent" href="mailto:support@danirukexchange.com" aria-label="Email support@danirukexchange.com">
            <Mail size={18} aria-hidden="true" />support@danirukexchange.com
          </a>
        </div>
      </section>

      <section className="public-section public-container" aria-labelledby="before-email-heading">
        <div className="public-section-heading">
          <div>
            <span className="eyebrow">A useful first message</span>
            <h2 id="before-email-heading">Help us understand the issue.</h2>
          </div>
          <p>Use the email address registered to your Daniruk account where possible. Screenshots can help, but redact sensitive codes and unnecessary identity details.</p>
        </div>
        <div className="public-support-grid">
          {supportTopics.map((topic) => {
            const Icon = topic.icon;
            return (
              <article key={topic.title}>
                <span className="public-icon public-icon--gold"><Icon aria-hidden="true" /></span>
                <h3>{topic.title}</h3>
                <p>{topic.description}</p>
              </article>
            );
          })}
        </div>
      </section>

      <section id="account-deletion" className="public-container public-deletion" aria-labelledby="deletion-heading">
        <div className="public-deletion__intro">
          <span className="public-icon public-icon--gold"><UserRoundX aria-hidden="true" /></span>
          <span className="eyebrow">Your account, your choice</span>
          <h2 id="deletion-heading">Account deletion</h2>
          <p>Request closure and deletion through support. This is a verified, human-reviewed request—not a button on this public page that pretends to delete backend data.</p>
        </div>
        <ol className="public-deletion__steps">
          <li><span>1</span><div><strong>Email your request</strong><p>Send a deletion request from the email address registered to your Daniruk account to support@danirukexchange.com. Use “Account deletion request” as the subject.</p></div></li>
          <li><span>2</span><div><strong>Confirm it is really you</strong><p>Complete the identity-confirmation step before processing. Never send your password or one-time code by email.</p></div></li>
          <li><span>3</span><div><strong>Resolve account activity</strong><p>Support will explain any pending trades, transactions, available balance, disputes, or other obligations that need attention before closure.</p></div></li>
          <li><span>4</span><div><strong>Receive the outcome</strong><p>You will receive confirmation or an explanation of anything preventing closure. Some transaction and identity records may be retained where required or permitted by law; the <Link to="/privacy#retention">Privacy Notice</Link> explains retention.</p></div></li>
        </ol>
        <a className="button button--primary" href="mailto:support@danirukexchange.com?subject=Account%20deletion%20request">
          Request deletion by email<ArrowUpRight size={17} aria-hidden="true" />
        </a>
      </section>

      <section className="public-container public-support-note">
        <div>
          <h2>Think someone has accessed your account?</h2>
          <p>Email support promptly with “Urgent account security” in the subject. Include the affected email address and relevant transaction reference, but never your password or one-time code.</p>
        </div>
        <a className="public-text-link" href="mailto:support@danirukexchange.com?subject=Urgent%20account%20security">Contact security support<ArrowUpRight size={17} aria-hidden="true" /></a>
      </section>
    </PublicLayout>
  );
}
