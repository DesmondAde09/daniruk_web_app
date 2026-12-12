import { ArrowUpRight, Plane } from 'lucide-react';
import { Link } from 'react-router-dom';
import { ServiceIcon } from '@/components/ServiceIcon';
import { publicServices, signupPath } from './catalog';
import { PublicLayout } from './PublicLayout';

export function ServicesPage() {
  return (
    <PublicLayout>
      <section className="public-page-hero public-container">
        <span className="eyebrow">Services, clearly explained</span>
        <h1>Everyday money, one calm place.</h1>
        <p>Trade supported gift cards, manage Naira, and take care of everyday payments without losing sight of the details.</p>
      </section>
      <section className="public-container public-service-catalogue" aria-label="Service catalogue">
        <div className="public-service-grid">
          {publicServices.map((service) => {
            return (
              <article className="public-service-card" key={service.title}>
                <span className={`public-icon public-icon--${service.tone}`}><ServiceIcon name={service.icon} /></span>
                <h2>{service.title}</h2>
                <p>{service.description}</p>
                <Link className="public-service-card__link" to={signupPath(service.destination)} aria-label={service.cta}>
                  {service.cta}<ArrowUpRight size={17} aria-hidden="true" />
                </Link>
              </article>
            );
          })}
          <article className="public-service-card public-service-card--upcoming">
            <div className="public-service-card__topline">
              <span className="public-icon public-icon--purple"><Plane aria-hidden="true" /></span>
              <span className="public-status-pill">Upcoming</span>
            </div>
            <h2>Flights</h2>
            <p>Flight search and booking are not available yet. We are keeping this space visible so you know what may come next—there is no booking flow to start today.</p>
          </article>
        </div>
        <aside className="public-availability-note">
          <strong>Availability without ambiguity</strong>
          <p>Networks, plans, electricity providers, limits, and rates can vary. Your account shows the options currently available and asks you to review the details before you commit. Identity checks and provider processing may apply.</p>
        </aside>
      </section>
    </PublicLayout>
  );
}
