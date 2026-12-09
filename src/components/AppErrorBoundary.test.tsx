import { render, screen } from '@testing-library/react';
import { AppErrorBoundary } from '@/components/AppErrorBoundary';

function BrokenPage(): never {
  throw new Error('Chunk unavailable');
}

describe('application error recovery', () => {
  it('shows a useful recovery screen instead of a blank page', () => {
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
    render(<AppErrorBoundary><BrokenPage /></AppErrorBoundary>);

    expect(screen.getByRole('heading', { name: 'We couldn’t open this page' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Reload page' })).toBeInTheDocument();
  });
});
