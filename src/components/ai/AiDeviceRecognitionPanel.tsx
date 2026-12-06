import React, { useRef, useState } from 'react';
import { Camera, Cpu, Info, Sparkles } from 'lucide-react';
import { aiService, DeviceRecognitionResult } from '../../services/aiService';

interface AiDeviceRecognitionPanelProps {
  onApplyRecognition?: (result: DeviceRecognitionResult) => void;
}

export const AiDeviceRecognitionPanel: React.FC<AiDeviceRecognitionPanelProps> = ({
  onApplyRecognition,
}) => {
  const inputRef = useRef<HTMLInputElement>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [fileName, setFileName] = useState<string>('');
  const [analyzing, setAnalyzing] = useState(false);
  const [result, setResult] = useState<DeviceRecognitionResult | null>(null);

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setFileName(file.name);

    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') setPreviewUrl(reader.result);
    };
    reader.readAsDataURL(file);

    setAnalyzing(true);
    try {
      const recognition = await aiService.recognizeDeviceImage(file);
      setResult(recognition);
    } finally {
      setAnalyzing(false);
    }
    e.target.value = '';
  };

  return (
    <div className="eco-card space-y-5 p-6">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-[#F0FDF4] px-3 py-1 text-xs font-semibold text-[#14532D]">
            <Sparkles className="h-3.5 w-3.5 text-[#16A34A]" />
            AI Device Recognition
          </span>
          <h3 className="mt-2 text-lg font-bold text-[#1E293B]">
            Identify Electronics From an Image
          </h3>
          <p className="text-xs text-[#64748B]">
            Upload a device photo to preview predicted category, model, brand, and confidence.
          </p>
        </div>

        <span className="inline-flex items-center gap-1 rounded-full border border-amber-200 bg-amber-50 px-2.5 py-1 text-[11px] font-semibold text-amber-900">
          <Info className="h-3.5 w-3.5 text-amber-600" />
          {aiService.isLiveAiConfigured() ? 'Gemini API Connected' : 'Mock Service (Gemini-Ready)'}
        </span>
      </div>

      <button
        type="button"
        onClick={() => inputRef.current?.click()}
        className="flex w-full flex-col items-center justify-center rounded-xl border-2 border-dashed border-[#E2E8F0] bg-[#F8FAFC] px-6 py-8 text-center transition-colors hover:border-[#16A34A] hover:bg-[#F0FDF4]"
      >
        <Camera className="mb-2 h-8 w-8 text-[#16A34A]" />
        <span className="text-sm font-semibold text-[#14532D]">
          {fileName ? `Selected: ${fileName} (Click to change)` : 'Upload Electronic Product Image'}
        </span>
        <span className="mt-1 text-xs text-[#64748B]">JPG, PNG, WEBP, or SVG</span>
      </button>
      <input
        ref={inputRef}
        type="file"
        accept="image/*"
        onChange={handleFileChange}
        className="hidden"
      />

      {analyzing && (
        <div className="rounded-xl bg-[#F0FDF4] p-4 text-xs font-semibold text-[#14532D]">
          Running device recognition adapter...
        </div>
      )}

      {result && (
        <div className="grid gap-5 rounded-2xl border border-[#BBF7D0] bg-[#F0FDF4]/60 p-5 md:grid-cols-12">
          {previewUrl && (
            <div className="md:col-span-4">
              <img
                src={previewUrl}
                alt={fileName}
                className="h-40 w-full rounded-xl border border-[#E2E8F0] bg-white object-cover"
              />
            </div>
          )}

          <div className={previewUrl ? 'space-y-3 md:col-span-8' : 'space-y-3 md:col-span-12'}>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[#14532D]">
                <Cpu className="h-4 w-4 text-[#16A34A]" />
                {result.providerLabel}
              </span>
              <span className="rounded-full bg-[#14532D] px-2.5 py-0.5 text-xs font-bold text-white">
                {result.confidenceScore}% Confidence (Sample)
              </span>
            </div>

            <dl className="grid gap-2 text-xs sm:grid-cols-2">
              <div className="rounded-lg bg-white p-2.5">
                <dt className="text-[#64748B]">Predicted Device Category</dt>
                <dd className="mt-0.5 font-bold text-[#1E293B]">{result.predictedCategory}</dd>
              </div>
              <div className="rounded-lg bg-white p-2.5">
                <dt className="text-[#64748B]">Possible Device Name</dt>
                <dd className="mt-0.5 font-bold text-[#1E293B]">{result.possibleDeviceName}</dd>
              </div>
              <div className="rounded-lg bg-white p-2.5">
                <dt className="text-[#64748B]">Brand (If Identifiable)</dt>
                <dd className="mt-0.5 font-bold text-[#1E293B]">{result.brand}</dd>
              </div>
              <div className="rounded-lg bg-white p-2.5">
                <dt className="text-[#64748B]">Suggested Product Category</dt>
                <dd className="mt-0.5 font-bold text-[#14532D]">{result.suggestedCategory}</dd>
              </div>
            </dl>

            <p className="text-[11px] text-amber-900">{result.disclaimer}</p>

            {onApplyRecognition && (
              <button
                type="button"
                onClick={() => onApplyRecognition(result)}
                className="eco-btn-primary py-2 text-xs"
              >
                Apply Suggestions to Listing Form
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
