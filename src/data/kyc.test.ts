import { getKycSubmission, submitKyc, type SubmitKycInput } from '@/data/kyc';
import type { KycSubmission } from '@/data/types';

const fetchMock = vi.fn();
vi.stubGlobal('fetch', fetchMock);

const pendingSubmission: KycSubmission = {
  id: 'kyc_server_1',
  userId: 'usr_server',
  fullName: 'Adebayo Okafor',
  dateOfBirth: '1992-04-18',
  address: '12 Adeola Odeku Street, Victoria Island, Lagos',
  idNumberType: 'bvn',
  idNumber: '••••••••901',
  idType: 'drivers-license',
  idFrontImageUri: 'https://signed.example/id-front',
  selfieImageUri: 'https://signed.example/selfie',
  status: 'pending',
  createdAt: '2026-12-07T10:00:00.000Z',
};

function validInput(overrides: Partial<SubmitKycInput> = {}): SubmitKycInput {
  return {
    fullName: 'Adebayo Okafor',
    dateOfBirth: '1992-04-18',
    address: '12 Adeola Odeku Street, Victoria Island, Lagos',
    idNumberType: 'bvn',
    idNumber: '12345678901',
    idType: 'drivers-license',
    idFrontImage: new File(['id'], 'id.jpg', { type: 'image/jpeg' }),
    selfieImage: new File(['selfie'], 'selfie.png', { type: 'image/png' }),
    ...overrides,
  };
}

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

describe('KYC API adapter', () => {
  it('loads only the session-scoped current submission', async () => {
    fetchMock.mockResolvedValueOnce(apiResponse(pendingSubmission));

    await expect(getKycSubmission()).resolves.toEqual(pendingSubmission);

    expect(fetchMock).toHaveBeenCalledWith(
      'https://api.danirukexchange.com/api/v1/kyc/submission',
      expect.objectContaining({ method: 'GET' }),
    );
  });

  it('uploads ID then selfie sequentially and submits only their server file IDs', async () => {
    const input = validInput();
    const events: string[] = [];
    fetchMock.mockImplementation(async (_url: string, init: RequestInit) => {
      if (init.body instanceof FormData) {
        const kind = String(init.body.get('kind'));
        events.push(kind);
        return apiResponse({ fileId: kind === 'kyc-id-front' ? 'server-id-file' : 'server-selfie-file' });
      }
      events.push('submission');
      return apiResponse(pendingSubmission);
    });

    await expect(submitKyc(input)).resolves.toEqual(pendingSubmission);

    expect(events).toEqual(['kyc-id-front', 'kyc-selfie', 'submission']);
    expect((fetchMock.mock.calls[0][1].body as FormData).get('file')).toBe(input.idFrontImage);
    expect((fetchMock.mock.calls[1][1].body as FormData).get('file')).toBe(input.selfieImage);
    expect(fetchMock.mock.calls[2][0]).toBe('https://api.danirukexchange.com/api/v1/kyc/submissions');
    expect(JSON.parse(String(fetchMock.mock.calls[2][1].body))).toEqual({
      fullName: 'Adebayo Okafor',
      dateOfBirth: '1992-04-18',
      address: '12 Adeola Odeku Street, Victoria Island, Lagos',
      idNumberType: 'bvn',
      idNumber: '12345678901',
      idType: 'drivers-license',
      idFrontImageId: 'server-id-file',
      selfieImageId: 'server-selfie-file',
    });
  });

  it.each([
    [{ fullName: 'Adebayo' }, 'Enter your first and last name'],
    [{ dateOfBirth: '1992-02-31' }, 'Enter date of birth as YYYY-MM-DD'],
    [{ address: 'Lagos' }, 'Enter your full residential address'],
    [{ idNumber: '12345' }, 'BVN/NIN must be 11 digits'],
  ])('rejects invalid identity details before any network request: %p', async (overrides, message) => {
    await expect(submitKyc(validInput(overrides))).rejects.toThrow(message);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('rejects an under-18 date of birth before any network request', async () => {
    const under18 = new Date();
    under18.setFullYear(under18.getFullYear() - 17);

    await expect(submitKyc(validInput({ dateOfBirth: under18.toISOString().slice(0, 10) })))
      .rejects.toThrow('You must be at least 18 years old');
    expect(fetchMock).not.toHaveBeenCalled();
  });
});
