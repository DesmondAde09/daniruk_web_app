import { useEffect, useMemo, useRef, type ChangeEvent } from 'react';

export function KycImageField({
  label,
  file,
  onChange,
  previewAlt,
  error,
}: {
  label: string;
  file: File | null;
  onChange: (file: File | null) => void;
  previewAlt: string;
  error?: string | null;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const previewUrl = useMemo(() => file ? URL.createObjectURL(file) : null, [file]);
  useEffect(() => () => {
    if (previewUrl) URL.revokeObjectURL(previewUrl);
  }, [previewUrl]);

  const selectFile = (event: ChangeEvent<HTMLInputElement>) => onChange(event.target.files?.[0] ?? null);
  const remove = () => {
    onChange(null);
    if (inputRef.current) inputRef.current.value = '';
  };

  return (
    <div className={`kyc-file-field ${error ? 'kyc-file-field--error' : ''}`}>
      <label htmlFor={`${label.replace(/\W/g, '-')}-input`}>{label}</label>
      <input
        ref={inputRef}
        id={`${label.replace(/\W/g, '-')}-input`}
        type="file"
        accept="image/jpeg,image/png,image/heic,image/heif"
        onChange={selectFile}
        aria-invalid={Boolean(error)}
      />
      {file && previewUrl ? (
        <div className="kyc-file-field__preview">
          <img src={previewUrl} alt={previewAlt} />
          <strong>{file.name}</strong>
          <button type="button" onClick={remove}>Remove {label.toLowerCase()}</button>
        </div>
      ) : null}
      {error ? <span className="field__error">{error}</span> : null}
    </div>
  );
}
