import React, { useRef, useState } from 'react';
import { FileCheck2, UploadCloud, X } from 'lucide-react';

interface FileUploadProps {
  label: string;
  accept?: string;
  helperText?: string;
  onFilesSelected?: (files: File[]) => void;
}

export const FileUpload: React.FC<FileUploadProps> = ({
  label,
  accept = 'image/*,.pdf',
  helperText = 'PNG, JPG, or PDF up to 10MB',
  onFilesSelected,
}) => {
  const inputRef = useRef<HTMLInputElement>(null);
  const [files, setFiles] = useState<File[]>([]);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const selected = Array.from(e.target.files ?? []);
    setFiles(selected);
    onFilesSelected?.(selected);
  };

  const removeFile = (index: number) => {
    const updated = files.filter((_, idx) => idx !== index);
    setFiles(updated);
    onFilesSelected?.(updated);
  };

  return (
    <div className="space-y-2">
      <span className="block text-sm font-medium text-[#1E293B]">{label}</span>
      <button
        type="button"
        onClick={() => inputRef.current?.click()}
        className="flex w-full flex-col items-center justify-center rounded-xl border-2 border-dashed border-[#E2E8F0] bg-[#F8FAFC] px-4 py-6 text-center transition-colors hover:border-[#16A34A] hover:bg-[#F0FDF4]"
      >
        <UploadCloud className="mb-2 h-8 w-8 text-[#16A34A]" />
        <span className="text-sm font-semibold text-[#14532D]">Click to upload files</span>
        <span className="mt-1 text-xs text-[#64748B]">{helperText}</span>
      </button>
      <input
        ref={inputRef}
        type="file"
        accept={accept}
        multiple
        onChange={handleFileChange}
        className="hidden"
      />
      {files.length > 0 && (
        <ul className="space-y-1.5">
          {files.map((file, idx) => (
            <li
              key={`${file.name}-${idx}`}
              className="flex items-center justify-between rounded-lg border border-[#E2E8F0] bg-white px-3 py-2 text-xs"
            >
              <div className="flex items-center gap-2 truncate">
                <FileCheck2 className="h-4 w-4 shrink-0 text-[#16A34A]" />
                <span className="truncate font-medium text-[#1E293B]">{file.name}</span>
              </div>
              <button
                type="button"
                onClick={() => removeFile(idx)}
                className="text-[#64748B] hover:text-rose-600"
                aria-label="Remove file"
              >
                <X className="h-4 w-4" />
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
};
