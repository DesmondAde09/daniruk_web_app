import { useEffect, useMemo, useRef, type ChangeEvent } from 'react';

export function ImageFileField({
  label,
  file,
  onChange,
  previewAlt,
  removeLabel,
  optional = false,
  error,
}: {
  label: string;
  file: File | null;
  onChange: (file: File | null) => void;
  previewAlt: string;
  removeLabel: string;
  optional?: boolean;
  error?: string;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const previewUrl = useMemo(() => file ? URL.createObjectURL(file) : null, [file]);
  useEffect(() => () => {
    if (previewUrl) URL.revokeObjectURL(previewUrl);
  }, [previewUrl]);

  const selectFile = (event: ChangeEvent<HTMLInputElement>) => {
    onChange(event.target.files?.[0] ?? null);
  };
  const remove = () => {
    onChange(null);
    if (inputRef.current) inputRef.current.value = '';
  };

  return (
    <div className={`trade-file-field ${error ? 'trade-file-field--error' : ''}`}>
      <label htmlFor={`${label.replace(/\W/g, '-')}-input`}>{label}{optional ? ' (optional)' : ''}</label>
      <input
        ref={inputRef}
        id={`${label.replace(/\W/g, '-')}-input`}
        type="file"
        accept="image/jpeg,image/png,image/heic,image/heif"
        onChange={selectFile}
        aria-invalid={Boolean(error)}
      />
      {file && previewUrl ? (
        <div className="trade-file-field__preview">
          <img src={previewUrl} alt={previewAlt} />
          <div><strong>{file.name}</strong><button type="button" onClick={remove}>{removeLabel}</button></div>
        </div>
      ) : null}
      {error ? <span className="field__error">{error}</span> : null}
    </div>
  );
}
