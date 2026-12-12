import { Plane } from 'lucide-react';
import { Link } from 'react-router-dom';
import { ServiceIcon, type ServiceIconName } from '@/components/ServiceIcon';
import { ErrorState, Loading, PageHeader } from '@/components/ui';
import { getServices, withUpcomingFlights, type Service, type ServiceId } from '@/data/services';
import { useAsync } from '@/hooks/useAsync';
import './services.css';

const routes: Record<ServiceId, string> = {
  flights: '/app/services/flights',
  electricity: '/app/services/electricity',
  airtime: '/app/services/airtime',
  data: '/app/services/data',
};

const icons: Record<Exclude<ServiceId, 'flights'>, ServiceIconName> = {
  electricity: 'electricity',
  airtime: 'mobile',
  data: 'wifi',
};

export function ServicesIndexPage() {
  const services = useAsync(getServices);
  const visible = services.data ? withUpcomingFlights(services.data) : null;

  if (services.loading && !visible) return <Loading label="Loading services…" />;
  if (services.error || !visible) {
    return <ErrorState title="Couldn't load services" message={services.error ?? 'Please try again.'} onRetry={services.reload} />;
  }
  return (
    <main>
      <PageHeader eyebrow="Daniruk" title="Services" description="Pay bills from your NGN wallet. Availability comes from the live service catalogue." />
      <div className="choice-grid">
        {visible.map((service) => <ServiceLink key={service.id} service={service} />)}
      </div>
    </main>
  );
}

function ServiceLink({ service }: { service: Service }) {
  return (
    <Link to={routes[service.id]} className="card service-link">
      <span className={`service-link__icon ${service.id === 'flights' ? 'service-link__icon--flights' : ''}`}>
        {service.id === 'flights' ? <Plane aria-hidden="true" /> : <ServiceIcon name={icons[service.id]} />}
      </span>
      <strong>{service.name}</strong>
      <p>{service.tagline}</p>
    </Link>
  );
}
