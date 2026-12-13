import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { KycPage } from '@/features/kyc';
import type { KycSubmission } from '@/data/types';

const fetchMock = vi.fn();
vi.stubGlobal('fetch', fetchMock);
Object.defineProperty(URL, 'createObjectURL', {
  configurable: true,
  value: vi.fn((file: File) => `blob:${file.name}`),
});
Object.defineProperty(URL, 'revokeObjectURL', { configurable: true, value: vi.fn() });

const pendingSubmission: KycSubmission = {
  id: 'kyc_server_1',
  userId: 'usr_server',
  fullName: 'Adebayo Okafor',
  dateOfBirth: '1992-04-18',
  address: '12 Adeola Odeku Street, Victoria Island, Lagos',
  idNumberType: 'bvn',
  idNumber: '12345678901',
  idType: 'drivers-license',
  idFrontImageUri: 'https://signed.example/id-front',
  selfieImageUri: 'https://signed.example/selfie',
  status: 'pending',
  createdAt: '2026-12-07T10:00:00.000Z',
};

function apiResponse(body: unknown, status = 200): Response {
  return {
    ok: status >= 200 && status < 300,
    status,
    text: vi.fn().mockResolvedValue(JSON.stringify(body)),
  } as unknown as Response;
}

function renderKyc() {
  return render(
    <MemoryRouter initialEntries={['/app/kyc']}>
      <Routes><Route path="/app/kyc" element={<KycPage />} /></Routes>
    </MemoryRouter>,
  );
}

beforeEach(() => {
  fetchMock.mockReset();
  localStorage.setItem('daniruk.session', 'test-token');
});

describe('KYC workflow', () => {
  it('starts with the live submission and validates complete adult identity details', async () => {
    const user = userEvent.setup();
    fetchMock.mockResolvedValueOnce(apiResponse(null));
    renderKyc();

    expect(await screen.findByRole('heading', { name: 'Verify your identity' })).toBeInTheDocument();
    expect(fetchMock.mock.calls[0][0]).toBe('https://api.danirukexchange.com/api/v1/kyc/submission');
    await user.click(screen.getByRole('button', { name: 'Start verification' }));
    expect(screen.getByText('Step 2 of 4')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Continue' }));
    expect(screen.getByText('Full name is required')).toBeInTheDocument();
    expect(screen.getByText('Date of birth is required')).toBeInTheDocument();
    expect(screen.getByText('Address is required')).toBeInTheDocument();
    expect(screen.getByText('ID number is required')).toBeInTheDocument();

    await user.type(screen.getByRole('textbox', { name: 'Full name' }), 'Adebayo');
    await user.type(screen.getByLabelText('Date of birth'), '2015-01-01');
    await user.type(screen.getByRole('textbox', { name: 'Residential address' }), 'Lagos');
    await user.type(screen.getByRole('textbox', { name: 'BVN' }), '12345');
    await user.click(screen.getByRole('button', { name: 'Continue' }));
    expect(screen.getByText('Enter your first and last name')).toBeInTheDocument();
    expect(screen.getByText('You must be at least 18 years old')).toBeInTheDocument();
    expect(screen.getByText('Enter your full residential address')).toBeInTheDocument();
    expect(screen.getByText('BVN/NIN must be 11 digits')).toBeInTheDocument();

    await user.clear(screen.getByRole('textbox', { name: 'Full name' }));
    await user.type(screen.getByRole('textbox', { name: 'Full name' }), 'Adebayo Okafor');
    await user.clear(screen.getByLabelText('Date of birth'));
    await user.type(screen.getByLabelText('Date of birth'), '1992-04-18');
    await user.clear(screen.getByRole('textbox', { name: 'Residential address' }));
    await user.type(screen.getByRole('textbox', { name: 'Residential address' }), '12 Adeola Odeku Street, Lagos');
    await user.selectOptions(screen.getByRole('combobox', { name: 'ID number type' }), 'nin');
    await user.clear(screen.getByRole('textbox', { name: 'NIN' }));
    await user.type(screen.getByRole('textbox', { name: 'NIN' }), '12345678901');
    await user.click(screen.getByRole('button', { name: 'Continue' }));

    expect(screen.getByText('Step 3 of 4')).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Identity document' })).toBeInTheDocument();
  });

  it('submits fresh ID and selfie Files in order and masks the ID on review and pending status', async () => {
    const user = userEvent.setup();
    const idFront = new File(['id'], 'id.jpg', { type: 'image/jpeg' });
    const selfie = new File(['selfie'], 'selfie.png', { type: 'image/png' });
    const paths: string[] = [];
    fetchMock.mockImplementation(async (url: string, init: RequestInit) => {
      paths.push(url);
      if (url.endsWith('/kyc/submission')) return apiResponse(null);
      if (url.endsWith('/files')) {
        const form = init.body as FormData;
        return apiResponse({ fileId: form.get('kind') === 'kyc-id-front' ? 'server-id-file' : 'server-selfie-file' });
      }
      return apiResponse(pendingSubmission);
    });
    renderKyc();

    await user.click(await screen.findByRole('button', { name: 'Start verification' }));
    await user.type(screen.getByRole('textbox', { name: 'Full name' }), 'Adebayo Okafor');
    await user.type(screen.getByLabelText('Date of birth'), '1992-04-18');
    await user.type(screen.getByRole('textbox', { name: 'Residential address' }), '12 Adeola Odeku Street, Lagos');
    await user.type(screen.getByRole('textbox', { name: 'BVN' }), '12345678901');
    await user.click(screen.getByRole('button', { name: 'Continue' }));

    await screen.findByRole('heading', { name: 'Identity document' });
    await user.click(screen.getByRole('button', { name: 'Continue' }));
    expect(screen.getByText('Select a document type')).toBeInTheDocument();
    expect(screen.getByText('ID front image is required')).toBeInTheDocument();
    await user.selectOptions(screen.getByRole('combobox', { name: 'Document type' }), 'drivers-license');
    await user.upload(screen.getByLabelText('ID front image'), idFront);
    expect(screen.getByRole('img', { name: 'ID front preview' })).toHaveAttribute('src', 'blob:id.jpg');
    await user.click(screen.getByRole('button', { name: 'Continue' }));

    expect(screen.getByText('Step 4 of 4')).toBeInTheDocument();
    expect(screen.getByText('••••••••901')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Submit for review' })).toBeDisabled();
    await user.upload(screen.getByLabelText('Selfie image'), selfie);
    await user.click(screen.getByRole('button', { name: 'Submit for review' }));

    expect(await screen.findByRole('heading', { name: 'Verification under review' })).toBeInTheDocument();
    expect(screen.getByText('••••••••901')).toBeInTheDocument();
    expect(screen.queryByText('12345678901')).not.toBeInTheDocument();
    expect(paths).toEqual([
      'https://api.danirukexchange.com/api/v1/kyc/submission',
      'https://api.danirukexchange.com/api/v1/files',
      'https://api.danirukexchange.com/api/v1/files',
      'https://api.danirukexchange.com/api/v1/kyc/submissions',
    ]);
    expect((fetchMock.mock.calls[1][1].body as FormData).get('kind')).toBe('kyc-id-front');
    expect((fetchMock.mock.calls[2][1].body as FormData).get('kind')).toBe('kyc-selfie');
    expect(JSON.parse(String(fetchMock.mock.calls[3][1].body))).toEqual({
      fullName: 'Adebayo Okafor',
      dateOfBirth: '1992-04-18',
      address: '12 Adeola Odeku Street, Lagos',
      idNumberType: 'bvn',
      idNumber: '12345678901',
      idType: 'drivers-license',
      idFrontImageId: 'server-id-file',
      selfieImageId: 'server-selfie-file',
    });
  });

  it('renders a server-verified submission without opening the form', async () => {
    fetchMock.mockResolvedValueOnce(apiResponse({ ...pendingSubmission, status: 'verified' }));
    renderKyc();

    expect(await screen.findByRole('heading', { name: "You're verified" })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Start verification' })).not.toBeInTheDocument();
    expect(screen.getByText('Identity verified')).toBeInTheDocument();
  });

  it('shows rejection feedback and requires a fresh ID number and both fresh images on resubmission', async () => {
    const user = userEvent.setup();
    fetchMock.mockResolvedValueOnce(apiResponse({
      ...pendingSubmission,
      idNumber: '••••••••901',
      status: 'rejected',
      rejectionReason: 'ID photo is blurry',
    }));
    renderKyc();

    expect(await screen.findByRole('heading', { name: 'Verification rejected' })).toBeInTheDocument();
    expect(screen.getByText('ID photo is blurry')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Resubmit' }));
    await user.click(screen.getByRole('button', { name: 'Start verification' }));

    expect(screen.getByRole('textbox', { name: 'Full name' })).toHaveValue('Adebayo Okafor');
    expect(screen.getByLabelText('Date of birth')).toHaveValue('1992-04-18');
    expect(screen.getByRole('textbox', { name: 'Residential address' })).toHaveValue('12 Adeola Odeku Street, Victoria Island, Lagos');
    expect(screen.getByRole('textbox', { name: 'BVN' })).toHaveValue('');
    expect(screen.queryByRole('textbox', { name: 'BVN' })).not.toHaveValue('••••••••901');
    await user.type(screen.getByRole('textbox', { name: 'BVN' }), '12345678901');
    await user.click(screen.getByRole('button', { name: 'Continue' }));

    expect(screen.queryByRole('img', { name: 'ID front preview' })).not.toBeInTheDocument();
    expect(screen.queryByText('https://signed.example/id-front')).not.toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Continue' }));
    expect(screen.getByText('ID front image is required')).toBeInTheDocument();
    await user.upload(screen.getByLabelText('ID front image'), new File(['new id'], 'new-id.jpg', { type: 'image/jpeg' }));
    await user.click(screen.getByRole('button', { name: 'Continue' }));

    expect(screen.queryByRole('img', { name: 'Selfie preview' })).not.toBeInTheDocument();
    expect(screen.queryByText('https://signed.example/selfie')).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Submit for review' })).toBeDisabled();
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });
});
