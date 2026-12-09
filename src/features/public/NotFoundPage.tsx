import { ArrowLeft, ArrowUpRight } from 'lucide-react';
import { Link } from 'react-router-dom';
import { PublicLayout } from './PublicLayout';

export function NotFoundPage() {
  return (
    <PublicLayout>
      <section className="public-not-found public-container">
        <div className="public-not-found__code" aria-hidden="true"><span>4</span><i>D</i><span>4</span></div>
        <span className="eyebrow">Lost, not stuck</span>
        <h1>This page took a wrong turn.</h1>
        <p>The address may be outdated or incomplete. Head home or browse the services Daniruk currently offers.</p>
        <div className="public-not-found__actions">
          <Link className="button button--primary" to="/"><ArrowLeft size={17} aria-hidden="true" />Back to home</Link>
          <Link className="public-text-link" to="/services">Explore services<ArrowUpRight size={17} aria-hidden="true" /></Link>
        </div>
      </section>
    </PublicLayout>
  );
}
