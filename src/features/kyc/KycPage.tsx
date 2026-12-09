import { Clock3, ShieldAlert, ShieldCheck } from 'lucide-react';
import { useState } from 'react';
import { Button, ErrorState, Loading, PageHeader, SelectField, SummaryRow, TextField } from '@/components/ui';
import {
  getKycSubmission,
  submitKyc,
  validateAddress,
  validateDateOfBirth,
  validateFullName,
  validateNigerianIdNumber,
} from '@/data/kyc';
import type { KycIdNumberType, KycIdType, KycSubmission } from '@/data/types';
import { useAsync } from '@/hooks/useAsync';
import { KycImageField } from './KycImageField';

const ID_TYPE_LABELS: Record<KycIdType, string> = {
  'nin-slip': 'NIN slip',
  'drivers-license': "Driver's license",
  passport: 'International passport',
  'voters-card': "Voter's card",
};

function maskIdNumber(value: string): string {
  const digits = value.replace(/\D/g, '');
  return `${'•'.repeat(8)}${digits.slice(-3)}`;
}

export function KycPage() {
  const submission = useAsync(getKycSubmission);
  const [submitted, setSubmitted] = useState<KycSubmission | null>(null);
  const [resubmitting, setResubmitting] = useState(false);
  const current = submitted ?? submission.data;

  return (
    <main className="kyc-page">
      <PageHeader title="Identity verification" description="Submit current identity details and fresh images for review." />
      {submission.loading && !submission.data ? (
        <Loading label="Loading your verification status…" />
      ) : submission.error ? (
        <ErrorState title="Couldn't load your verification status" message={submission.error} onRetry={submission.reload} />
      ) : current?.status === 'pending' ? (
        <KycPending submission={current} />
      ) : current?.status === 'verified' ? (
        <section className="card kyc-status">
          <div className="kyc-status__icon"><ShieldCheck size={38} aria-hidden="true" /></div>
          <span className="eyebrow">Identity verified</span>
          <h2>You&apos;re verified</h2>
          <p>Your identity has been verified. No further submission is needed.</p>
        </section>
      ) : current?.status === 'rejected' && !resubmitting ? (
        <section className="card kyc-status">
          <div className="kyc-status__icon"><ShieldAlert size={38} aria-hidden="true" /></div>
          <h2>Verification rejected</h2>
          <p>We couldn&apos;t verify your identity. Correct the issue and submit fresh images.</p>
          <div className="kyc-rejection" role="alert">{current.rejectionReason ?? 'Your submission was rejected.'}</div>
          <Button onClick={() => setResubmitting(true)}>Resubmit</Button>
        </section>
      ) : current && current.status !== 'rejected' ? (
        <p>{current.status}</p>
      ) : (
        <KycFlow initial={current?.status === 'rejected' ? current : null} onSubmitted={setSubmitted} />
      )}
    </main>
  );
}

function KycPending({ submission }: { submission: KycSubmission }) {
  return (
    <section className="card kyc-status">
      <div className="kyc-status__icon"><Clock3 size={38} aria-hidden="true" /></div>
      <h2>Verification under review</h2>
      <p>We usually review submissions within 24 hours. No verification decision has been made yet.</p>
      <div className="kyc-status__summary">
        <SummaryRow label="Full name" value={submission.fullName} />
        <SummaryRow label="ID type" value={ID_TYPE_LABELS[submission.idType]} />
        <SummaryRow label={submission.idNumberType.toUpperCase()} value={maskIdNumber(submission.idNumber)} />
      </div>
    </section>
  );
}

interface DetailsErrors {
  fullName: string | null;
  dateOfBirth: string | null;
  address: string | null;
  idNumber: string | null;
}

const NO_ERRORS: DetailsErrors = { fullName: null, dateOfBirth: null, address: null, idNumber: null };

function KycFlow({ initial, onSubmitted }: { initial: KycSubmission | null; onSubmitted: (submission: KycSubmission) => void }) {
  const [step, setStep] = useState(1);
  const [fullName, setFullName] = useState(initial?.fullName ?? '');
  const [dateOfBirth, setDateOfBirth] = useState(initial?.dateOfBirth ?? '');
  const [address, setAddress] = useState(initial?.address ?? '');
  const [idNumberType, setIdNumberType] = useState<KycIdNumberType>(initial?.idNumberType ?? 'bvn');
  const [idNumber, setIdNumber] = useState('');
  const [idType, setIdType] = useState<KycIdType | ''>(initial?.idType ?? '');
  const [idFrontImage, setIdFrontImage] = useState<File | null>(null);
  const [selfieImage, setSelfieImage] = useState<File | null>(null);
  const [errors, setErrors] = useState<DetailsErrors>(NO_ERRORS);
  const [documentErrors, setDocumentErrors] = useState({ idType: null as string | null, idFrontImage: null as string | null });
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);

  const continueDetails = () => {
    const nextErrors = {
      fullName: validateFullName(fullName),
      dateOfBirth: validateDateOfBirth(dateOfBirth),
      address: validateAddress(address),
      idNumber: validateNigerianIdNumber(idNumber),
    };
    setErrors(nextErrors);
    if (Object.values(nextErrors).some(Boolean)) return;
    setStep(3);
  };

  const continueDocument = () => {
    const nextErrors = {
      idType: idType ? null : 'Select a document type',
      idFrontImage: idFrontImage ? null : 'ID front image is required',
    };
    setDocumentErrors(nextErrors);
    if (nextErrors.idType || nextErrors.idFrontImage || !idType || !idFrontImage) return;
    setStep(4);
  };

  const submit = async () => {
    if (!idType || !idFrontImage || !selfieImage) return;
    setSubmitting(true);
    setSubmitError(null);
    try {
      const result = await submitKyc({
        fullName: fullName.trim(),
        dateOfBirth: dateOfBirth.trim(),
        address: address.trim(),
        idNumberType,
        idNumber: idNumber.trim(),
        idType,
        idFrontImage,
        selfieImage,
      });
      onSubmitted(result);
    } catch (error) {
      setSubmitting(false);
      setSubmitError(error instanceof Error ? error.message : 'Something went wrong.');
    }
  };

  return (
    <section className="kyc-step" aria-label="KYC submission">
      <p className="kyc-step__label">Step {step} of 4</p>
      {step === 1 ? (
        <div className="card kyc-intro">
          <div className="kyc-intro__icon"><ShieldCheck size={38} aria-hidden="true" /></div>
          <h2>Verify your identity</h2>
          <p>A one-time check helps protect your account and enables identity-reviewed services.</p>
          <div className="kyc-benefits">
            <div className="kyc-benefit"><strong>Higher trade limits</strong><span>Trade larger gift-card amounts once verified.</span></div>
            <div className="kyc-benefit"><strong>Faster processing</strong><span>Verified accounts can move through review queues faster.</span></div>
            <div className="kyc-benefit"><strong>Account recovery</strong><span>Protect recovery of your account.</span></div>
          </div>
          <Button onClick={() => setStep(2)}>Start verification</Button>
        </div>
      ) : null}
      {step === 2 ? (
        <form className="card kyc-step" onSubmit={(event) => { event.preventDefault(); continueDetails(); }} noValidate>
          <h2>Personal details</h2>
          <TextField label="Full name" value={fullName} onChange={(event) => setFullName(event.target.value)} error={errors.fullName} autoComplete="name" />
          <TextField label="Date of birth" type="date" value={dateOfBirth} onChange={(event) => setDateOfBirth(event.target.value)} error={errors.dateOfBirth} autoComplete="bday" />
          <TextField label="Residential address" value={address} onChange={(event) => setAddress(event.target.value)} error={errors.address} autoComplete="street-address" />
          <SelectField label="ID number type" value={idNumberType} onChange={(event) => { setIdNumberType(event.target.value as KycIdNumberType); setIdNumber(''); }}>
            <option value="bvn">BVN</option><option value="nin">NIN</option>
          </SelectField>
          <TextField
            label={idNumberType === 'bvn' ? 'BVN' : 'NIN'}
            value={idNumber}
            onChange={(event) => setIdNumber(event.target.value)}
            error={errors.idNumber}
            inputMode="numeric"
            maxLength={11}
            placeholder="11-digit number"
          />
          <div className="kyc-actions">
            <Button type="button" variant="ghost" onClick={() => setStep(1)}>Back</Button>
            <Button type="submit">Continue</Button>
          </div>
        </form>
      ) : null}
      {step === 3 ? (
        <div className="card kyc-step">
          <h2>Identity document</h2>
          <SelectField label="Document type" value={idType} onChange={(event) => setIdType(event.target.value as KycIdType | '')} error={documentErrors.idType}>
            <option value="">Select a supported document</option>
            {Object.entries(ID_TYPE_LABELS).map(([value, label]) => <option value={value} key={value}>{label}</option>)}
          </SelectField>
          <KycImageField label="ID front image" file={idFrontImage} onChange={setIdFrontImage} previewAlt="ID front preview" error={documentErrors.idFrontImage} />
          <p className="kyc-hint">Use a new, sharp image with all document details readable.</p>
          <div className="kyc-actions">
            <Button variant="ghost" onClick={() => setStep(2)}>Back</Button>
            <Button onClick={continueDocument}>Continue</Button>
          </div>
        </div>
      ) : null}
      {step === 4 && idType ? (
        <div className="card kyc-step">
          <h2>Selfie and review</h2>
          <KycImageField label="Selfie image" file={selfieImage} onChange={setSelfieImage} previewAlt="Selfie preview" />
          <p className="kyc-hint">Take a fresh selfie in good light. Previous submission images are never reused.</p>
          <div className="kyc-review-summary">
            <SummaryRow label="Full name" value={fullName.trim()} />
            <SummaryRow label="Date of birth" value={dateOfBirth.trim()} />
            <SummaryRow label="ID type" value={ID_TYPE_LABELS[idType]} />
            <SummaryRow label={idNumberType.toUpperCase()} value={maskIdNumber(idNumber)} />
          </div>
          {submitError ? <p className="form-error" role="alert">{submitError}</p> : null}
          <div className="kyc-actions">
            <Button variant="ghost" disabled={submitting} onClick={() => setStep(3)}>Back</Button>
            <Button loading={submitting} disabled={!selfieImage} onClick={submit}>Submit for review</Button>
          </div>
        </div>
      ) : null}
    </section>
  );
}
