import React, { useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  ImagePlus,
  Info,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { DashboardSectionShell } from '../../components/common/DashboardSectionShell';
import { Modal } from '../../components/common/Modal';
import { FormInput } from '../../components/forms/FormInput';
import { SelectInput } from '../../components/forms/SelectInput';
import { useUserPortal } from '../../contexts/UserPortalContext';
import { useToast } from '../../hooks/useToast';
import { estimateIndicativePrice } from '../../services/userPortalService';
import { DisposalPreference, UserListingCategory } from '../../types';
import { cn } from '../../utils/cn';
import { isValidPinCode, validateImageFile } from '../../utils/validators';

const CATEGORIES: UserListingCategory[] = [
  'Smartphone',
  'Laptop',
  'Desktop',
  'Tablet',
  'TV',
  'Printer',
  'Home appliances',
  'Accessories',
  'Other electronics',
];

const DISPOSAL_OPTIONS: Array<{ value: DisposalPreference; desc: string }> = [
  { value: 'Sell', desc: 'Receive competitive cash payouts from interested buyers/recyclers.' },
  { value: 'Donate', desc: 'Gift functional devices to community schools and refurbishers.' },
  { value: 'Exchange', desc: 'Trade in for store credit or EcoPoints bonus multipliers.' },
  { value: 'Recycle', desc: 'Zero-landfill raw material recovery for damaged or old items.' },
  { value: 'Repair/Refurbish', desc: 'Route to certified technicians to extend useful life.' },
];

const STEP_LABELS = [
  'Category',
  'Details',
  'Images',
  'Disposal',
  'Location',
  'Estimate',
];

export const CreateListingPage: React.FC = () => {
  const navigate = useNavigate();
  const { showToast } = useToast();
  const { addListing, addresses } = useUserPortal();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const defaultAddr = addresses.find((a) => a.isDefault) ?? addresses[0];

  const [step, setStep] = useState(1);
  const [category, setCategory] = useState<UserListingCategory>('Laptop');
  const [productName, setProductName] = useState('');
  const [brand, setBrand] = useState('');
  const [model, setModel] = useState('');
  const [purchaseYear, setPurchaseYear] = useState(2022);
  const [productAgeYears, setProductAgeYears] = useState(4);
  const [quantity, setQuantity] = useState(1);
  const [workingCondition, setWorkingCondition] = useState<
    'Working' | 'Minor Issues' | 'Non-Working' | 'Damaged / Parts Only'
  >('Working');
  const [damageDescription, setDamageDescription] = useState('');

  const [images, setImages] = useState<Array<{ name: string; dataUrl: string }>>([]);
  const [imageError, setImageError] = useState<string | null>(null);

  const [disposalPreference, setDisposalPreference] = useState<DisposalPreference>('Sell');

  const [address, setAddress] = useState(defaultAddr?.street ?? '');
  const [city, setCity] = useState(defaultAddr?.city ?? 'San Francisco');
  const [stateCode, setStateCode] = useState(defaultAddr?.state ?? 'CA');
  const [pinCode, setPinCode] = useState(defaultAddr?.pinCode ?? '94103');
  const [pickupPreference, setPickupPreference] = useState<'Doorstep Pickup' | 'Drop-off at Center'>(
    'Doorstep Pickup'
  );

  const [formError, setFormError] = useState<string | null>(null);
  const [submittedId, setSubmittedId] = useState<string | null>(null);

  const estimate = useMemo(
    () => estimateIndicativePrice(category, productAgeYears, workingCondition, quantity),
    [category, productAgeYears, workingCondition, quantity]
  );

  const handlePurchaseYearChange = (yr: number) => {
    setPurchaseYear(yr);
    const currentYr = new Date().getFullYear();
    setProductAgeYears(Math.max(0, currentYr - yr));
  };

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    setImageError(null);
    const selected = Array.from(e.target.files ?? []);
    if (selected.length === 0) return;

    selected.forEach((file) => {
      const validationMsg = validateImageFile(file);
      if (validationMsg) {
        setImageError(validationMsg);
        return;
      }
      const reader = new FileReader();
      reader.onload = () => {
        if (typeof reader.result === 'string') {
          setImages((prev) => [...prev, { name: file.name, dataUrl: reader.result as string }]);
        }
      };
      reader.readAsDataURL(file);
    });
    e.target.value = '';
  };

  const validateCurrentStep = (): boolean => {
    setFormError(null);
    if (step === 2) {
      if (!productName.trim() || !brand.trim() || !model.trim()) {
        setFormError('Please fill in Product name, Brand, and Model before continuing.');
        return false;
      }
      if (quantity < 1) {
        setFormError('Quantity must be at least 1.');
        return false;
      }
    }
    if (step === 5) {
      if (!address.trim() || !city.trim() || !stateCode.trim() || !pinCode.trim()) {
        setFormError('Complete Address, City, State, and PIN code are required.');
        return false;
      }
      if (!isValidPinCode(pinCode)) {
        setFormError('Please enter a valid 4-10 character PIN / Postal code.');
        return false;
      }
    }
    return true;
  };

  const handleNext = () => {
    if (!validateCurrentStep()) return;
    setStep((prev) => Math.min(6, prev + 1));
  };

  const handleSubmitListing = () => {
    if (!productName.trim() || !brand.trim() || !address.trim()) {
      setFormError('Missing required product or location fields.');
      return;
    }

    const created = addListing({
      productName: productName.trim(),
      category,
      brand: brand.trim(),
      model: model.trim() || 'Standard',
      purchaseYear,
      productAgeYears,
      quantity,
      workingCondition,
      damageDescription: damageDescription.trim() || 'No major damage reported.',
      images: images.map((i) => i.dataUrl),
      disposalPreference,
      address: address.trim(),
      city: city.trim(),
      state: stateCode.trim(),
      pinCode: pinCode.trim(),
      pickupPreference,
      estimatedMinUsd: estimate.minUsd,
      estimatedMaxUsd: estimate.maxUsd,
      estimatedWeightKg: estimate.estWeightKg,
    });

    setSubmittedId(created.id);
    showToast({
      title: 'E-waste listing submitted',
      description: `${created.productName} (${created.id}) is now Active.`,
      variant: 'success',
    });
  };

  return (
    <DashboardSectionShell
      title="Add E-Waste Listing"
      description="Complete the 6-step wizard to list electronics and receive indicative estimates."
      breadcrumbs={[
        { label: 'Overview', href: '/user/dashboard' },
        { label: 'My Listings', href: '/user/listings' },
        { label: 'Add E-Waste' },
      ]}
    >
      {/* Stepper Indicator */}
      <div className="eco-card p-4">
        <div className="grid grid-cols-3 gap-2 sm:grid-cols-6">
          {STEP_LABELS.map((label, idx) => {
            const stepNum = idx + 1;
            const active = stepNum === step;
            const done = stepNum < step;
            return (
              <button
                key={label}
                type="button"
                onClick={() => stepNum < step && setStep(stepNum)}
                className={cn(
                  'flex items-center gap-2 rounded-lg border px-3 py-2 text-left text-xs font-semibold transition-colors',
                  active && 'border-[#14532D] bg-[#14532D] text-white',
                  done && 'border-[#BBF7D0] bg-[#F0FDF4] text-[#14532D]',
                  !active && !done && 'border-[#E2E8F0] bg-[#F8FAFC] text-[#64748B]'
                )}
              >
                <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-white/20 text-[11px]">
                  {done ? '✓' : stepNum}
                </span>
                <span className="truncate">{label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Wizard Card */}
      <div className="eco-card p-6 sm:p-8">
        {formError && (
          <div className="mb-5 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-medium text-rose-800">
            {formError}
          </div>
        )}

        {/* STEP 1: Product Category */}
        {step === 1 && (
          <div className="space-y-4">
            <h3 className="text-lg font-bold text-[#1E293B]">Step 1: Select Product Category</h3>
            <p className="text-sm text-[#64748B]">
              Choose the category that best describes the electronic item you are listing.
            </p>
            <div className="grid gap-3 sm:grid-cols-3">
              {CATEGORIES.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setCategory(cat)}
                  className={cn(
                    'rounded-xl border p-4 text-left text-sm font-semibold transition-all',
                    category === cat
                      ? 'border-[#14532D] bg-[#F0FDF4] text-[#14532D] ring-2 ring-[#22C55E]/30'
                      : 'border-[#E2E8F0] bg-white text-[#1E293B] hover:border-[#16A34A]'
                  )}
                >
                  {cat}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* STEP 2: Product Details */}
        {step === 2 && (
          <div className="space-y-4">
            <h3 className="text-lg font-bold text-[#1E293B]">Step 2: Product Details</h3>
            <div className="grid gap-4 sm:grid-cols-2">
              <FormInput
                label="Product Name"
                required
                placeholder="e.g. MacBook Air M2 13-inch"
                value={productName}
                onChange={(e) => setProductName(e.target.value)}
              />
              <FormInput
                label="Brand"
                required
                placeholder="e.g. Apple, Dell, Samsung"
                value={brand}
                onChange={(e) => setBrand(e.target.value)}
              />
            </div>

            <div className="grid gap-4 sm:grid-cols-4">
              <FormInput
                label="Model"
                required
                placeholder="e.g. A2681"
                value={model}
                onChange={(e) => setModel(e.target.value)}
              />
              <FormInput
                label="Purchase Year"
                type="number"
                min={1995}
                max={2026}
                value={purchaseYear}
                onChange={(e) => handlePurchaseYearChange(Number(e.target.value))}
              />
              <FormInput
                label="Product Age (Years)"
                type="number"
                min={0}
                max={30}
                value={productAgeYears}
                onChange={(e) => setProductAgeYears(Number(e.target.value))}
              />
              <FormInput
                label="Quantity"
                type="number"
                min={1}
                value={quantity}
                onChange={(e) => setQuantity(Math.max(1, Number(e.target.value)))}
              />
            </div>

            <SelectInput
              label="Working Condition"
              value={workingCondition}
              onChange={(e) =>
                setWorkingCondition(e.target.value as typeof workingCondition)
              }
              options={[
                { label: 'Working (Turns on & functions normally)', value: 'Working' },
                { label: 'Minor Issues (Scratches, weak battery, etc.)', value: 'Minor Issues' },
                { label: 'Non-Working (Does not power on)', value: 'Non-Working' },
                { label: 'Damaged / Parts Only', value: 'Damaged / Parts Only' },
              ]}
            />

            <div className="space-y-1.5">
              <label htmlFor="dmg-desc" className="block text-sm font-medium text-[#1E293B]">
                Damage / Condition Description
              </label>
              <textarea
                id="dmg-desc"
                rows={3}
                placeholder="Note screen cracks, missing charger, battery swelling, or wiped storage..."
                value={damageDescription}
                onChange={(e) => setDamageDescription(e.target.value)}
                className="w-full rounded-lg border border-[#E2E8F0] bg-white px-3.5 py-2.5 text-sm text-[#1E293B] focus:border-[#16A34A] focus:outline-none focus:ring-2 focus:ring-[#22C55E]/20"
              />
            </div>
          </div>
        )}

        {/* STEP 3: Images */}
        {step === 3 && (
          <div className="space-y-4">
            <h3 className="text-lg font-bold text-[#1E293B]">Step 3: Upload Product Images</h3>
            <p className="text-sm text-[#64748B]">
              Upload up to multiple photos (JPG, PNG, WEBP, or SVG, max 5 MB per file).
            </p>

            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="flex w-full flex-col items-center justify-center rounded-xl border-2 border-dashed border-[#E2E8F0] bg-[#F8FAFC] px-6 py-8 text-center transition-colors hover:border-[#16A34A] hover:bg-[#F0FDF4]"
            >
              <ImagePlus className="mb-2 h-8 w-8 text-[#16A34A]" />
              <span className="text-sm font-semibold text-[#14532D]">
                Click to select product photos
              </span>
              <span className="mt-1 text-xs text-[#64748B]">
                Validates JPG, PNG, WEBP, SVG &bull; Max 5 MB each
              </span>
            </button>
            <input
              ref={fileInputRef}
              type="file"
              accept=".jpg,.jpeg,.png,.webp,.svg"
              multiple
              onChange={handleImageUpload}
              className="hidden"
            />

            {imageError && (
              <p className="text-xs font-medium text-rose-600">{imageError}</p>
            )}

            {images.length > 0 && (
              <div className="grid gap-4 sm:grid-cols-3 md:grid-cols-4">
                {images.map((img, idx) => (
                  <div
                    key={`${img.name}-${idx}`}
                    className="relative overflow-hidden rounded-xl border border-[#E2E8F0] bg-white"
                  >
                    <img
                      src={img.dataUrl}
                      alt={img.name}
                      className="h-32 w-full object-cover"
                    />
                    <div className="flex items-center justify-between px-2.5 py-1.5 text-xs">
                      <span className="truncate font-medium text-[#1E293B]">{img.name}</span>
                      <button
                        type="button"
                        onClick={() =>
                          setImages((prev) => prev.filter((_, i) => i !== idx))
                        }
                        aria-label={`Remove ${img.name}`}
                        className="text-rose-600 hover:text-rose-700"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* STEP 4: Disposal Preference */}
        {step === 4 && (
          <div className="space-y-4">
            <h3 className="text-lg font-bold text-[#1E293B]">Step 4: Disposal Preference</h3>
            <p className="text-sm text-[#64748B]">
              Choose how you would like certified partners to handle your electronics.
            </p>
            <div className="grid gap-3 sm:grid-cols-2">
              {DISPOSAL_OPTIONS.map((opt) => (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => setDisposalPreference(opt.value)}
                  className={cn(
                    'rounded-xl border p-4 text-left transition-all',
                    disposalPreference === opt.value
                      ? 'border-[#14532D] bg-[#F0FDF4] ring-2 ring-[#22C55E]/30'
                      : 'border-[#E2E8F0] bg-white hover:border-[#16A34A]'
                  )}
                >
                  <p className="text-sm font-bold text-[#1E293B]">{opt.value}</p>
                  <p className="mt-1 text-xs text-[#64748B]">{opt.desc}</p>
                </button>
              ))}
            </div>
          </div>
        )}

        {/* STEP 5: Location */}
        {step === 5 && (
          <div className="space-y-4">
            <h3 className="text-lg font-bold text-[#1E293B]">Step 5: Location &amp; Pickup</h3>
            <FormInput
              label="Street Address"
              required
              value={address}
              onChange={(e) => setAddress(e.target.value)}
            />
            <div className="grid gap-4 sm:grid-cols-3">
              <FormInput
                label="City"
                required
                value={city}
                onChange={(e) => setCity(e.target.value)}
              />
              <FormInput
                label="State"
                required
                value={stateCode}
                onChange={(e) => setStateCode(e.target.value)}
              />
              <FormInput
                label="PIN / Postal Code"
                required
                value={pinCode}
                onChange={(e) => setPinCode(e.target.value)}
              />
            </div>
            <SelectInput
              label="Pickup Preference"
              value={pickupPreference}
              onChange={(e) =>
                setPickupPreference(e.target.value as typeof pickupPreference)
              }
              options={[
                { label: 'Doorstep Pickup (Collection Partner)', value: 'Doorstep Pickup' },
                { label: 'Drop-off at Recycler Center', value: 'Drop-off at Center' },
              ]}
            />
          </div>
        )}

        {/* STEP 6: Price Estimation & Confirmation */}
        {step === 6 && (
          <div className="space-y-5">
            <h3 className="text-lg font-bold text-[#1E293B]">
              Step 6: Indicative Price Estimation &amp; Review
            </h3>

            <div className="rounded-2xl border border-[#BBF7D0] bg-[#F0FDF4] p-6">
              <p className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-[#14532D]">
                <Sparkles className="h-4 w-4 text-[#16A34A]" />
                Sample Indicative Valuation
              </p>
              <p className="mt-2 text-3xl font-extrabold text-[#14532D]">
                ${estimate.minUsd} – ${estimate.maxUsd}
              </p>
              <p className="mt-1 text-xs text-[#64748B]">
                Estimated total weight: {estimate.estWeightKg} kg &bull; Based on {category},{' '}
                {productAgeYears} yr(s) old, {workingCondition} ({quantity} unit{quantity > 1 ? 's' : ''})
              </p>
            </div>

            <div className="flex items-start gap-2.5 rounded-xl border border-amber-200 bg-amber-50 p-4 text-xs text-amber-900">
              <Info className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
              <p>
                <strong>Indicative Estimate Only:</strong> This range is a sample calculation based
                on category, age, and reported condition. It is <strong>not</strong> a confirmed
                recycler offer—final pricing depends on actual bids submitted by recyclers after
                review.
              </p>
            </div>

            <div className="grid gap-3 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-4 text-xs sm:grid-cols-2">
              <div>
                <span className="text-[#64748B]">Product:</span>{' '}
                <strong className="text-[#1E293B]">
                  {brand} {productName} ({model})
                </strong>
              </div>
              <div>
                <span className="text-[#64748B]">Disposal Preference:</span>{' '}
                <strong className="text-[#1E293B]">{disposalPreference}</strong>
              </div>
              <div>
                <span className="text-[#64748B]">Location:</span>{' '}
                <strong className="text-[#1E293B]">
                  {city}, {stateCode} {pinCode}
                </strong>
              </div>
              <div>
                <span className="text-[#64748B]">Images Uploaded:</span>{' '}
                <strong className="text-[#1E293B]">{images.length} file(s)</strong>
              </div>
            </div>
          </div>
        )}

        {/* Navigation Buttons */}
        <div className="mt-8 flex items-center justify-between border-t border-[#E2E8F0] pt-5">
          <button
            type="button"
            disabled={step === 1}
            onClick={() => setStep((prev) => Math.max(1, prev - 1))}
            className="eco-btn-outline"
          >
            <ArrowLeft className="h-4 w-4" />
            Previous
          </button>

          {step < 6 ? (
            <button type="button" onClick={handleNext} className="eco-btn-primary">
              Next Step
              <ArrowRight className="h-4 w-4" />
            </button>
          ) : (
            <button type="button" onClick={handleSubmitListing} className="eco-btn-primary">
              <CheckCircle2 className="h-4 w-4" />
              Confirm &amp; Submit Listing
            </button>
          )}
        </div>
      </div>

      {/* Submission Confirmation Modal */}
      <Modal
        isOpen={Boolean(submittedId)}
        onClose={() => {
          setSubmittedId(null);
          navigate('/user/listings');
        }}
        title="Listing Submitted Successfully"
        description={`Reference ID: ${submittedId}`}
        footer={
          <button
            type="button"
            onClick={() => {
              setSubmittedId(null);
              navigate('/user/listings');
            }}
            className="eco-btn-primary"
          >
            Go to My Listings
          </button>
        }
      >
        <p className="text-sm text-[#64748B]">
          Your listing <strong>{productName}</strong> has been saved and published. Recyclers can
          now review your specifications and submit offers.
        </p>
      </Modal>
    </DashboardSectionShell>
  );
};
