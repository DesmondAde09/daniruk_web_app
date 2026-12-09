import { apiFetch } from '@/lib/api';
import { uploadImage } from './files';
import type { KycIdNumberType, KycIdType, KycStatus, KycSubmission } from './types';

export async function getKycStatus(): Promise<KycStatus> {
  const data = await apiFetch<{ status: KycStatus }>('/kyc/status');
  return data.status;
}

export function getKycSubmission(): Promise<KycSubmission | null> {
  return apiFetch<KycSubmission | null>('/kyc/submission');
}

export interface SubmitKycInput {
  fullName: string;
  dateOfBirth: string;
  address: string;
  idNumberType: KycIdNumberType;
  idNumber: string;
  idType: KycIdType;
  idFrontImage: File;
  selfieImage: File;
}

export function validateFullName(value: string): string | null {
  const parts = value.trim().split(/\s+/).filter(Boolean);
  if (!parts.length) return 'Full name is required';
  return parts.length < 2 ? 'Enter your first and last name' : null;
}

export function validateDateOfBirth(value: string): string | null {
  const trimmed = value.trim();
  if (!trimmed) return 'Date of birth is required';
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(trimmed);
  if (!match) return 'Enter date of birth as YYYY-MM-DD';
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const time = Date.UTC(year, month - 1, day);
  const date = new Date(time);
  if (date.getUTCFullYear() !== year || date.getUTCMonth() !== month - 1 || date.getUTCDate() !== day) {
    return 'Enter date of birth as YYYY-MM-DD';
  }
  return Date.UTC(year + 18, month - 1, day) > Date.now() ? 'You must be at least 18 years old' : null;
}

export function validateAddress(value: string): string | null {
  const trimmed = value.trim();
  if (!trimmed) return 'Address is required';
  return trimmed.length < 8 ? 'Enter your full residential address' : null;
}

export function validateNigerianIdNumber(value: string): string | null {
  const digits = value.replace(/\D/g, '');
  if (!digits) return 'ID number is required';
  return digits.length === 11 ? null : 'BVN/NIN must be 11 digits';
}

export async function submitKyc(input: SubmitKycInput): Promise<KycSubmission> {
  const validationError = validateFullName(input.fullName) ??
    validateDateOfBirth(input.dateOfBirth) ??
    validateAddress(input.address) ??
    validateNigerianIdNumber(input.idNumber);
  if (validationError) throw new Error(validationError);

  const idFrontImageId = await uploadImage(input.idFrontImage, 'kyc-id-front');
  const selfieImageId = await uploadImage(input.selfieImage, 'kyc-selfie');
  return apiFetch<KycSubmission>('/kyc/submissions', {
    method: 'POST',
    body: {
      fullName: input.fullName.trim(),
      dateOfBirth: input.dateOfBirth.trim(),
      address: input.address.trim(),
      idNumberType: input.idNumberType,
      idNumber: input.idNumber.replace(/\D/g, ''),
      idType: input.idType,
      idFrontImageId,
      selfieImageId,
    },
  });
}
