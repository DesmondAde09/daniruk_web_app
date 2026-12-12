import { render, screen } from '@testing-library/react';
import { ProtectedImage } from '@/components/ProtectedImage';

const fetchMock = vi.fn();
vi.stubGlobal('fetch', fetchMock);
const createObjectURL = vi.fn(() => 'blob:protected-image');
const revokeObjectURL = vi.fn();
Object.defineProperty(URL, 'createObjectURL', { configurable: true, value: createObjectURL });
Object.defineProperty(URL, 'revokeObjectURL', { configurable: true, value: revokeObjectURL });

beforeEach(() => {
  fetchMock.mockReset();
  revokeObjectURL.mockReset();
  localStorage.setItem('daniruk.session', 'admin-token');
});

describe('ProtectedImage', () => {
  it('fetches with the session token and revokes the object URL on unmount', async () => {
    fetchMock.mockResolvedValue(new Response('image-data', { headers: { 'Content-Type': 'image/png' } }));
    const { unmount } = render(<ProtectedImage src="https://signed.example/card" alt="Card front" />);

    expect(await screen.findByRole('img', { name: 'Card front' })).toHaveAttribute('src', 'blob:protected-image');
    expect(fetchMock).toHaveBeenCalledWith('https://signed.example/card', expect.objectContaining({
      headers: { Accept: 'image/*', Authorization: 'Bearer admin-token' },
    }));

    unmount();
    expect(revokeObjectURL).toHaveBeenCalledWith('blob:protected-image');
  });

  it('shows an actionable error when the protected request fails', async () => {
    fetchMock.mockResolvedValue(new Response(null, { status: 401 }));
    render(<ProtectedImage src="https://signed.example/expired" alt="ID front" />);

    expect(await screen.findByRole('alert')).toHaveTextContent('Image request failed (401).');
    expect(screen.getByRole('button', { name: 'Try again' })).toBeInTheDocument();
    expect(screen.queryByRole('img')).not.toBeInTheDocument();
  });
});
