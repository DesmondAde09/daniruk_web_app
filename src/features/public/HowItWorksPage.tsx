import { ArrowRight, CircleCheck, FileCheck2, ScanLine } from 'lucide-react';
import { Link } from 'react-router-dom';
import { signupPath } from './catalog';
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

export function HowItWorksSteps() {
  return (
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
  );
}

export function HowItWorksPage() {
  return (
    <PublicLayout>
      <section className="public-page-hero public-container">
        <span className="eyebrow">How Daniruk works</span>
        <h1>From gift card to Naira, one clear step at a time.</h1>
        <p>See exactly what happens before you submit a trade, while it is reviewed, and when the outcome reaches your transaction history.</p>
      </section>
      <section id="how-it-works" className="public-how" aria-labelledby="how-it-works-heading">
        <div className="public-container">
          <div className="public-section-heading public-section-heading--light">
            <div>
              <span className="eyebrow">From card to clarity</span>
              <h2 id="how-it-works-heading">Three clear steps</h2>
            </div>
            <p>No invented payout countdowns. Just the quote, the review, and a status you can follow.</p>
          </div>
          <HowItWorksSteps />
        </div>
      </section>
      <section className="public-container public-cta" aria-labelledby="how-it-works-cta-heading">
        <div>
          <span className="eyebrow">Ready when you are</span>
          <h2 id="how-it-works-cta-heading">Start with a supported gift card.</h2>
          <p>Create your account to see available brands, current quotes, and the status of every trade.</p>
        </div>
        <Link className="button button--accent" to={signupPath('/app/trade')}>Start a gift-card trade<ArrowRight size={18} aria-hidden="true" /></Link>
      </section>
    </PublicLayout>
  );
}
