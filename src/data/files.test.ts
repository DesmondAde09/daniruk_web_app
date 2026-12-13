import { uploadImage } from '@/data/files';

const fetchMock = vi.fn();
vi.stubGlobal('fetch', fetchMock);

function apiResponse(body: unknown, status = 200): Response {
  return {
    ok: status >= 200 && status < 300,
    status,
    text: vi.fn().mockResolvedValue(JSON.stringify(body)),
  } as unknown as Response;
}

beforeEach(() => {
  fetchMock.mockReset();
  localStorage.setItem('daniruk.session', 'test-token');
});

describe('browser file uploads', () => {
  it('posts the selected File and kind as multipart form data and returns the server file ID', async () => {
    fetchMock.mockResolvedValueOnce(apiResponse({ fileId: 'file_front_123' }));
    const file = new File(['card bytes'], 'my-card.png', { type: 'image/png' });

    await expect(uploadImage(file, 'trade-card-front')).resolves.toBe('file_front_123');

    expect(fetchMock).toHaveBeenCalledTimes(1);
    const [url, request] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(url).toBe('https://api.danirukexchange.com/api/v1/files');
    expect(request.method).toBe('POST');
    expect(request.headers).toEqual({
      Accept: 'application/json',
      Authorization: 'Bearer test-token',
    });
    const form = request.body as FormData;
    expect(form).toBeInstanceOf(FormData);
    expect(form.get('kind')).toBe('trade-card-front');
    expect(form.get('file')).toBe(file);
  });
});
