import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { App } from '@/App';

describe('public service access', () => {
  it('requires signup and preserves the selected service as the destination', async () => {
    const user = userEvent.setup();
    render(
      <MemoryRouter initialEntries={['/']}>
        <App />
      </MemoryRouter>,
    );

    await user.click(await screen.findByRole(
      'link',
      { name: 'Explore airtime' },
      { timeout: 5000 },
    ));

    expect(await screen.findByRole(
      'heading',
      { name: 'Create your account' },
      { timeout: 5000 },
    )).toBeInTheDocument();
    expect(screen.getByRole('form', { name: 'Sign up' })).toHaveAttribute(
      'data-destination',
      '/app/services/airtime',
    );
  });

  it('protects every authenticated product route and preserves the destination', async () => {
    render(
      <MemoryRouter initialEntries={['/app/wallet/transfer']}>
        <App />
      </MemoryRouter>,
    );

    expect(await screen.findByRole(
      'heading',
      { name: 'Good to see you again' },
      { timeout: 5000 },
    )).toBeInTheDocument();
    expect(screen.getByRole('form', { name: 'Log in' })).toHaveAttribute(
      'data-destination',
      '/app/wallet/transfer',
    );
  });
});
