import {
  ArrowRight,
  ArrowUpRight,
  Check,
  ChevronDown,
  CircleCheck,
  FileCheck2,
  Gift,
  Landmark,
  LockKeyhole,
  ScanLine,
  ShieldCheck,
  Smartphone,
  WalletCards,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { ServiceIcon } from '@/components/ServiceIcon';
import { publicServices, signupPath } from './catalog';
import { PublicLayout } from './PublicLayout';

const steps = [
  {
    number: '01',
    title: 'Tell us about your card',
    description: 'Choose a supported brand, enter its details, and add the requested card images securely from your account.',
    icon: ScanLine,
  },
  {
    number: '02',
    title: 'Review your quote',
    description: 'Check the Naira quote and trade summary before you confirm. Submission then moves into operations review.',
    icon: FileCheck2,
  },
  {
    number: '03',
    title: 'Follow the outcome',
    description: 'Track pending, approved, or declined status in your transaction history. Your Naira wallet is credited only after a trade is approved.',
    icon: CircleCheck,
  },
];

const faqs = [
  {
    question: 'How does a gift-card trade work?',
    answer: 'Create an account, choose a supported card, provide the requested details and images, then review the quote before submitting. Daniruk reviews the trade and records the outcome in your transaction history.',
  },
  {
    question: 'When is my Naira wallet credited?',
    answer: 'Wallet credit follows approval, not just submission. A submitted trade can remain pending while its details are reviewed, and a declined trade is not credited.',
  },
  {
    question: 'Which cards and rates are available?',
    answer: 'Supported brands, regions, value ranges, and rates can change. Sign in to see the current catalogue and a quote for your specific card; the public site does not publish invented or stale rates.',
  },
  {
    question: 'Why might Daniruk ask for identity verification?',
    answer: 'Identity checks help protect accounts and meet compliance obligations. Depending on the service and limits, you may be asked for BVN, NIN, an identity document, or a selfie for review.',
  },
  {
    question: 'Are transfers and bill payments always immediate?',
    answer: 'No outcome is guaranteed before confirmation. Enabled payment and service providers can affect availability and processing. Always check the review screen and the final transaction status in your account.',
  },
  {
    question: 'Can I book a flight today?',
    answer: 'Not yet. Flights is marked as upcoming, and Daniruk does not currently offer flight search or booking. No payment should be requested for an unavailable flight service.',
  },
];

function ProductVisual() {
  return (
    <div className="home-visual" role="img" aria-label="Daniruk product preview showing a gift card, demo Naira wallet, and transaction review">
      <div className="home-visual__rings" aria-hidden="true" />
      <div className="home-gift-card" aria-hidden="true">
        <div className="home-gift-card__top"><img src="/assets/daniruk-mark.webp" alt="" /><span>GIFT CARD</span></div>
        <div className="home-gift-card__chip" />
        <span className="home-gift-card__number">••••&nbsp; ••••&nbsp; ••••</span>
        <div className="home-gift-card__bottom"><span>SUPPORTED BRANDS</span><strong>NGN</strong></div>
      </div>
      <div className="home-phone" aria-hidden="true">
        <div className="home-phone__notch" />
        <div className="home-phone__top"><span>9:41</span><ShieldCheck size={13} /></div>
        <div className="home-phone__brand"><img src="/assets/daniruk-logo.webp" alt="" /><span>PRODUCT PREVIEW</span></div>
        <div className="home-phone__balance">
          <span>DEMO NGN WALLET</span>
          <strong>₦248,600<small>.00</small></strong>
          <small>Clear balance. Clear next steps.</small>
        </div>
        <div className="home-phone__quick">
          <span><i><Gift size={17} /></i>Trade</span>
          <span><i><Landmark size={17} /></i>Transfer</span>
          <span><i><Smartphone size={17} /></i>Airtime</span>
        </div>
        <div className="home-phone__activity">
          <div><span>ACTIVITY</span><small>View all</small></div>
          <p><i><WalletCards size={15} /></i><span><strong>NGN wallet</strong><small>One clear balance</small></span><b>NGN</b></p>
          <p><i><FileCheck2 size={15} /></i><span><strong>Gift-card trade</strong><small>Review status visible</small></span><b className="gold-dot" /></p>
        </div>
      </div>
      <div className="home-review" aria-hidden="true">
        <span><CircleCheck size={22} /></span>
        <div><small>QUOTE BEFORE CONFIRMATION</small><strong>Review with confidence</strong></div>
      </div>
      <span className="home-visual__spark home-visual__spark--one" aria-hidden="true">✦</span>
      <span className="home-visual__spark home-visual__spark--two" aria-hidden="true">✦</span>
    </div>
  );
}

export function LandingPage() {
  return (
    <PublicLayout>
      <section className="public-hero">
        <div className="public-container public-hero__grid">
          <div className="public-hero__copy">
            <span className="public-kicker"><span />Everyday money, made clearer</span>
            <h1>Turn gift cards into <em>Naira.</em><br />Put your money to work.</h1>
            <p className="public-hero__lead">Trade supported gift cards, manage your Naira wallet, and take care of everyday payments—all in one secure, beautifully simple account.</p>
            <div className="public-hero__actions">
              <Link className="button button--primary" to={signupPath('/app/trade')}>Start a gift-card trade<ArrowRight size={18} aria-hidden="true" /></Link>
              <Link className="button button--secondary" to="/services">Explore services<ArrowUpRight size={17} aria-hidden="true" /></Link>
            </div>
            <ul className="public-hero__assurances">
              <li><Check size={15} aria-hidden="true" />Quote before confirmation</li>
              <li><Check size={15} aria-hidden="true" />Clear review status</li>
            </ul>
          </div>
          <ProductVisual />
        </div>
      </section>

      <section className="public-section public-container home-services" aria-labelledby="services-heading">
        <div className="public-section-heading">
          <div>
            <span className="eyebrow">Features</span>
            <h2 id="services-heading">Everything you need in one account.</h2>
          </div>
          <p>Start with a gift-card trade, then manage the Naira you have available across the services enabled in your account.</p>
        </div>
        <div className="public-service-grid public-service-grid--landing">
          {publicServices.map((service) => {
            return (
              <article className="public-service-card" key={service.title}>
                <span className={`public-icon public-icon--${service.tone}`}><ServiceIcon name={service.icon} /></span>
                <h3>{service.title}</h3>
                <p>{service.description}</p>
                <Link className="public-service-card__link" to={signupPath(service.destination)} aria-label={service.cta}>
                  {service.cta}<ArrowUpRight size={17} aria-hidden="true" />
                </Link>
              </article>
            );
          })}
        </div>
      </section>

      <section id="how-it-works" className="public-how">
        <div className="public-container">
          <div className="public-section-heading public-section-heading--light">
            <div>
              <span className="eyebrow">From card to clarity</span>
              <h2>Three clear steps</h2>
            </div>
            <p>No invented payout countdowns. Just the quote, the review, and a status you can follow.</p>
          </div>
          <ol className="public-steps">
            {steps.map((step) => {
              const Icon = step.icon;
              return (
                <li key={step.number}>
                  <div className="public-step__topline"><span>{step.number}</span><Icon aria-hidden="true" /></div>
                  <h3>{step.title}</h3>
                  <p>{step.description}</p>
                </li>
              );
            })}
          </ol>
        </div>
      </section>

      <section className="public-section public-container public-trust" aria-labelledby="trust-heading">
        <div className="public-trust__visual" aria-hidden="true">
          <span className="public-trust__shield"><ShieldCheck /></span>
          <span className="public-trust__ring public-trust__ring--one" />
          <span className="public-trust__ring public-trust__ring--two" />
          <span className="public-trust__note"><LockKeyhole size={17} />Account-aware security</span>
        </div>
        <div className="public-trust__copy">
          <span className="eyebrow">Honest by design</span>
          <h2 id="trust-heading">Trust is a practice, not a promise.</h2>
          <p>Daniruk uses account safeguards and identity checks to help protect your activity. Keep your password and one-time codes private, and review every transaction before you confirm it.</p>
          <div className="public-trust__point">
            <ShieldCheck size={21} aria-hidden="true" />
            <div><strong>Review before wallet credit</strong><p>Gift-card submissions require review. Approval, decline, and pending states are shown distinctly.</p></div>
          </div>
          <div className="public-trust__point">
            <CircleCheck size={21} aria-hidden="true" />
            <div><strong>Providers are part of the outcome</strong><p>Enabled third-party payment and service providers can affect availability and processing. A pending status is not a successful payment.</p></div>
          </div>
          <Link className="public-text-link" to="/support">Visit support<ArrowUpRight size={17} aria-hidden="true" /></Link>
        </div>
      </section>

      <section className="public-section public-container public-faq" aria-labelledby="faq-heading">
        <div className="public-faq__intro">
          <span className="eyebrow">Good questions, straight answers</span>
          <h2 id="faq-heading">Before you get started.</h2>
          <p>Need help with something specific to your account?</p>
          <Link className="public-text-link" to="/support">Talk to support<ArrowUpRight size={17} aria-hidden="true" /></Link>
        </div>
        <div className="public-faq__list">
          {faqs.map((faq) => (
            <details key={faq.question}>
              <summary>{faq.question}<ChevronDown size={19} aria-hidden="true" /></summary>
              <p>{faq.answer}</p>
            </details>
          ))}
        </div>
      </section>

      <section className="public-container public-cta" aria-labelledby="cta-heading">
        <div>
          <span className="eyebrow">Your next move</span>
          <h2 id="cta-heading">Make more of what is already yours.</h2>
          <p>Create your account to see supported cards, current quotes, and the services available to you.</p>
        </div>
        <Link className="button button--accent" to={signupPath('/app/trade')}>Start with a gift card<ArrowRight size={18} aria-hidden="true" /></Link>
      </section>
    </PublicLayout>
  );
}
