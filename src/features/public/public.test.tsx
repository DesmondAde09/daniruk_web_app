import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom';
import { HowItWorksPage, LandingPage, NotFoundPage, PrivacyPage, ServicesPage, SupportPage, TermsPage } from './index';
import { filterPublicServices, publicServices } from './catalog';

function SignupProbe() {
  const location = useLocation();
  return (
    <main>
      <h1>Create your account</h1>
      <p>Destination: {new URLSearchParams(location.search).get('next')}</p>
    </main>
  );
}

describe('public acquisition pages', () => {
  it('hides provider-backed promotions when banking and bills are disabled', () => {
    expect(filterPublicServices(publicServices, { banking: false, bills: false }).map((service) => service.title)).toEqual([
      'Gift cards',
      'NGN wallet',
    ]);
    expect(filterPublicServices(publicServices, { banking: true, bills: false }).map((service) => service.title)).toEqual([
      'Gift cards',
      'NGN wallet',
      'Bank transfers',
    ]);
  });

  it('preserves the airtime destination when a visitor continues to signup', async () => {
    const user = userEvent.setup();
    render(
      <MemoryRouter initialEntries={['/']}>
        <Routes>
          <Route path="/" element={<LandingPage />} />
          <Route path="/signup" element={<SignupProbe />} />
        </Routes>
      </MemoryRouter>,
    );

    const airtimeLink = screen.getByRole('link', { name: 'Explore airtime' });
    expect(airtimeLink).toHaveAttribute('href', '/signup?next=%2Fapp%2Fservices%2Fairtime');

    await user.click(airtimeLink);

    expect(screen.getByRole('heading', { name: 'Create your account' })).toBeInTheDocument();
    expect(screen.getByText('Destination: /app/services/airtime')).toBeInTheDocument();
  });

  it('opens the mobile navigation accessibly and returns focus on Escape', async () => {
    const user = userEvent.setup();
    render(
      <MemoryRouter>
        <LandingPage />
      </MemoryRouter>,
    );

    const menuButton = screen.getByRole('button', { name: 'Open menu' });
    expect(menuButton).toHaveAttribute('aria-expanded', 'false');
    expect(screen.queryByRole('navigation', { name: 'Mobile navigation' })).not.toBeInTheDocument();

    await user.click(menuButton);
    expect(menuButton).toHaveAttribute('aria-expanded', 'true');
    expect(screen.getByRole('navigation', { name: 'Mobile navigation' })).toBeInTheDocument();

    await user.keyboard('{Escape}');
    expect(screen.queryByRole('navigation', { name: 'Mobile navigation' })).not.toBeInTheDocument();
    expect(menuButton).toHaveFocus();
  });

  it('lists available services with gated destinations and keeps flights upcoming', () => {
    render(
      <MemoryRouter initialEntries={['/services']}>
        <ServicesPage />
      </MemoryRouter>,
    );

    expect(screen.getByRole('heading', { level: 1, name: 'Everyday money, one calm place.' })).toBeInTheDocument();
    const destinations = [
      ['Trade gift cards', '/app/trade'],
      ['Open NGN wallet', '/app'],
      ['Make a bank transfer', '/app/wallet/transfer'],
      ['Explore airtime', '/app/services/airtime'],
      ['Buy data', '/app/services/data'],
      ['Pay electricity', '/app/services/electricity'],
    ] as const;

    for (const [name, destination] of destinations) {
      expect(screen.getByRole('link', { name })).toHaveAttribute(
        'href',
        `/signup?next=${encodeURIComponent(destination)}`,
      );
    }

    const catalogue = screen.getByRole('region', { name: 'Service catalogue' });
    expect(Array.from(catalogue.querySelectorAll('[data-service-icon]'), (icon) => icon.getAttribute('data-service-icon'))).toEqual([
      'gift', 'wallet', 'bank', 'mobile', 'wifi', 'electricity',
    ]);

    const flightCard = screen.getByRole('heading', { name: 'Flights' }).closest('article');
    expect(flightCard).not.toBeNull();
    expect(flightCard!.querySelector('.lucide-plane')).toBeInTheDocument();
    expect(within(flightCard as HTMLElement).getByText('Upcoming')).toBeInTheDocument();
    expect(within(flightCard as HTMLElement).getByText(/flight search and booking are not available yet/i)).toBeInTheDocument();
    expect(within(flightCard as HTMLElement).queryByRole('link')).not.toBeInTheDocument();
  });

  it('routes the how-it-works navigation to its standalone page', async () => {
    const user = userEvent.setup();
    render(
      <MemoryRouter initialEntries={['/']}>
        <Routes>
          <Route path="/" element={<LandingPage />} />
          <Route path="/how-it-works" element={<HowItWorksPage />} />
        </Routes>
      </MemoryRouter>,
    );

    const navigationLinks = screen.getAllByRole('link', { name: 'How it works' });
    for (const link of navigationLinks) expect(link).toHaveAttribute('href', '/how-it-works');
    await user.click(navigationLinks[0]);

    expect(screen.getByRole('heading', { level: 1, name: 'From gift card to Naira, one clear step at a time.' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Three clear steps' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Start a gift-card trade' })).toHaveAttribute('href', '/signup?next=%2Fapp%2Ftrade');
    await waitFor(() => expect(document.title).toBe('How Gift-Card Trading Works | Daniruk'));
  });

  it('explains review-led trading honestly and exposes an interactive FAQ', async () => {
    const user = userEvent.setup();
    render(
      <MemoryRouter>
        <LandingPage />
      </MemoryRouter>,
    );

    expect(screen.getByRole('heading', { level: 1, name: /turn gift cards into naira/i })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Three clear steps' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Review your quote' })).toBeInTheDocument();
    expect(screen.getByText(/wallet is credited only after a trade is approved/i)).toBeInTheDocument();
    expect(screen.getByText(/pending status is not a successful payment/i)).toBeInTheDocument();

    const question = screen.getByText('When is my Naira wallet credited?');
    const disclosure = question.closest('details');
    expect(disclosure).not.toHaveAttribute('open');
    await user.click(question);
    expect(disclosure).toHaveAttribute('open');
    expect(screen.getByText(/credit follows approval, not just submission/i)).toBeInTheDocument();
  });

  it('navigates from the public footer to substantive terms and privacy notices', async () => {
    const user = userEvent.setup();
    render(
      <MemoryRouter initialEntries={['/']}>
        <Routes>
          <Route path="/" element={<LandingPage />} />
          <Route path="/terms" element={<TermsPage />} />
          <Route path="/privacy" element={<PrivacyPage />} />
        </Routes>
      </MemoryRouter>,
    );

    await user.click(screen.getByRole('link', { name: 'Terms of Use' }));
    expect(screen.getByRole('heading', { level: 1, name: 'Terms of Use' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Eligibility and your account' })).toBeInTheDocument();
    expect(screen.getByText(/BVN, NIN.*selfie/i)).toBeInTheDocument();

    await user.click(screen.getByRole('link', { name: 'Privacy Notice' }));
    expect(screen.getByRole('heading', { level: 1, name: 'Privacy Notice' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Your privacy rights' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Account deletion guidance' })).toHaveAttribute('href', '/support#account-deletion');
  });

  it('provides a real support mailbox and human-reviewed account deletion guidance', () => {
    render(
      <MemoryRouter initialEntries={['/support']}>
        <SupportPage />
      </MemoryRouter>,
    );

    expect(screen.getByRole('heading', { level: 1, name: 'How can we help?' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Email support@danirukexchange.com' })).toHaveAttribute(
      'href',
      'mailto:support@danirukexchange.com',
    );
    expect(screen.getByRole('heading', { name: 'Account deletion' })).toBeInTheDocument();
    expect(screen.getByText(/send a deletion request from the email address registered/i)).toBeInTheDocument();
    expect(screen.getByText(/identity-confirmation step before processing/i)).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /delete account/i })).not.toBeInTheDocument();
  });

  it('sets route metadata and moves focus to deep-linked policy sections', async () => {
    render(
      <MemoryRouter initialEntries={['/privacy#retention']}>
        <PrivacyPage />
      </MemoryRouter>,
    );

    await waitFor(() => expect(document.getElementById('retention')).toHaveFocus());
    expect(document.title).toBe('Privacy Notice | Daniruk');
    expect(document.querySelector('meta[name="description"]')).toHaveAttribute(
      'content',
      expect.stringMatching(/privacy|personal information/i),
    );
  });

  it('recovers from an unknown public route', async () => {
    const user = userEvent.setup();
    render(
      <MemoryRouter initialEntries={['/not-a-real-page']}>
        <Routes>
          <Route path="/" element={<LandingPage />} />
          <Route path="*" element={<NotFoundPage />} />
        </Routes>
      </MemoryRouter>,
    );

    expect(screen.getByRole('heading', { level: 1, name: 'This page took a wrong turn.' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Explore services' })).toHaveAttribute('href', '/services');
    await user.click(screen.getByRole('link', { name: 'Back to home' }));
    expect(screen.getByRole('heading', { level: 1, name: /turn gift cards into naira/i })).toBeInTheDocument();
  });
});
