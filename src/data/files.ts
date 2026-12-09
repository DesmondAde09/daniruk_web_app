import { ApiError, apiFetch } from '@/lib/api';

export type UploadKind = 'trade-card-front' | 'trade-card-back' | 'kyc-id-front' | 'kyc-selfie';

export async function uploadImage(file: File, kind: UploadKind): Promise<string> {
  const form = new FormData();
  form.append('kind', kind);
  form.append('file', file);

  const data = await apiFetch<{ fileId?: unknown }>('/files', { method: 'POST', body: form });
  if (typeof data.fileId !== 'string' || !data.fileId) {
    throw new ApiError(200, 'The server returned an invalid upload response.');
  }
  return data.fileId;
}
