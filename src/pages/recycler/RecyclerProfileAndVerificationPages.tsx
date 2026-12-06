import React, { useState } from 'react';
import {
  Building2,
  ClipboardCheck,
  FileCheck2,
  Info,
  KeyRound,
  ShieldCheck,
  UploadCloud,
} from 'lucide-react';
import { DashboardSectionShell } from '../../components/common/DashboardSectionShell';
import { StatusBadge } from '../../components/common/StatusBadge';
import { FormInput } from '../../components/forms/FormInput';
import { SelectInput } from '../../components/forms/SelectInput';
import { useRecyclerPortal } from '../../contexts/RecyclerPortalContext';
import { useToast } from '../../hooks/useToast';
import { UserListingCategory } from '../../types';

const ALL_CATEGORIES: UserListingCategory[] = [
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

export const RecyclerProfilePage: React.FC = () => {
  const { businessProfile, updateBusinessProfile } = useRecyclerPortal();
  const { showToast } = useToast();

  const [businessName, setBusinessName] = useState(businessProfile.businessName);
  const [logoUrl, setLogoUrl] = useState(businessProfile.logoUrl);
  const [address, setAddress] = useState(businessProfile.address);
  const [phone, setPhone] = useState(businessProfile.phone);
  const [email, setEmail] = useState(businessProfile.email);
  const [registrationNumber, setRegistrationNumber] = useState(
    businessProfile.registrationNumber
  );
  const [cpcbRegistrationNumber, setCpcbRegistrationNumber] = useState(
    businessProfile.cpcbRegistrationNumber
  );
  const [acceptedCategories, setAcceptedCategories] = useState<UserListingCategory[]>(
    businessProfile.acceptedCategories
  );
  const [serviceAreasText, setServiceAreasText] = useState(
    businessProfile.serviceAreas.join(', ')
  );
  const [description, setDescription] = useState(businessProfile.description);

  const toggleCategory = (cat: UserListingCategory) => {
    setAcceptedCategories((prev) =>
      prev.includes(cat) ? prev.filter((c) => c !== cat) : [...prev, cat]
    );
  };

  const handleLogoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') setLogoUrl(reader.result);
    };
    reader.readAsDataURL(file);
  };

  const handleSaveProfile = (e: React.FormEvent) => {
    e.preventDefault();
    updateBusinessProfile({
      businessName,
      logoUrl,
      address,
      phone,
      email,
      registrationNumber,
      cpcbRegistrationNumber,
      acceptedCategories,
      serviceAreas: serviceAreasText
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean),
      description,
    });
    showToast({ title: 'Business profile saved', variant: 'success' });
  };

  return (
    <DashboardSectionShell
      title="Business Profile"
      description="Manage facility details, registration numbers, accepted categories, and service regions."
      breadcrumbs={[
        { label: 'Overview', href: '/recycler/dashboard' },
        { label: 'Business Profile' },
      ]}
    >
      <form onSubmit={handleSaveProfile} className="eco-card space-y-6 p-6">
        <div className="flex flex-wrap items-center gap-5 border-b border-[#E2E8F0] pb-5">
          <img
            src={logoUrl}
            alt={businessName}
            className="h-20 w-20 rounded-xl border border-[#E2E8F0] bg-[#F0FDF4] object-cover"
          />
          <div>
            <h3 className="text-sm font-bold text-[#1E293B]">Company Logo</h3>
            <p className="mt-0.5 text-xs text-[#64748B]">PNG, JPG, or SVG recommended</p>
            <label className="eco-btn-outline mt-2 inline-flex cursor-pointer py-1.5 text-xs">
              Upload New Logo
              <input type="file" accept="image/*" onChange={handleLogoUpload} className="hidden" />
            </label>
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <FormInput
            label="Business Name"
            required
            value={businessName}
            onChange={(e) => setBusinessName(e.target.value)}
          />
          <FormInput
            label="Business Email"
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
          <FormInput
            label="Contact Phone"
            required
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
          />
          <FormInput
            label="Facility Address"
            required
            value={address}
            onChange={(e) => setAddress(e.target.value)}
          />
          <FormInput
            label="Business Registration Details"
            required
            value={registrationNumber}
            onChange={(e) => setRegistrationNumber(e.target.value)}
          />
          <FormInput
            label="Applicable CPCB Registration Details"
            value={cpcbRegistrationNumber}
            onChange={(e) => setCpcbRegistrationNumber(e.target.value)}
          />
        </div>

        <FormInput
          label="Service Areas (comma-separated cities/regions)"
          value={serviceAreasText}
          onChange={(e) => setServiceAreasText(e.target.value)}
        />

        <div className="space-y-2">
          <span className="block text-sm font-medium text-[#1E293B]">Accepted Waste Categories</span>
          <div className="flex flex-wrap gap-2">
            {ALL_CATEGORIES.map((cat) => {
              const selected = acceptedCategories.includes(cat);
              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() => toggleCategory(cat)}
                  className={
                    selected
                      ? 'rounded-lg border border-[#14532D] bg-[#14532D] px-3 py-1.5 text-xs font-semibold text-white'
                      : 'rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-1.5 text-xs font-medium text-[#64748B] hover:border-[#16A34A]'
                  }
                >
                  {cat}
                </button>
              );
            })}
          </div>
        </div>

        <div className="space-y-1.5">
          <label htmlFor="biz-desc" className="block text-sm font-medium text-[#1E293B]">
            Business Description
          </label>
          <textarea
            id="biz-desc"
            rows={3}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            className="w-full rounded-lg border border-[#E2E8F0] bg-white px-3.5 py-2 text-sm text-[#1E293B] focus:border-[#16A34A] focus:outline-none focus:ring-2 focus:ring-[#22C55E]/20"
          />
        </div>

        <button type="submit" className="eco-btn-primary">
          Save Business Profile
        </button>
      </form>
    </DashboardSectionShell>
  );
};

export const RecyclerVerificationPage: React.FC = () => {
  const { verification, uploadVerificationDocument } = useRecyclerPortal();
  const { showToast } = useToast();

  const [docType, setDocType] = useState('Applicable CPCB / Environmental Authorization');
  const [selectedFileName, setSelectedFileName] = useState('');

  const handleUploadSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedFileName) {
      showToast({ title: 'Choose a document file first', variant: 'warning' });
      return;
    }
    uploadVerificationDocument(docType, selectedFileName);
    showToast({
      title: 'Document submitted for review',
      description: 'Status set to Under review. Admin approval is required for Verified status.',
      variant: 'success',
    });
    setSelectedFileName('');
  };

  return (
    <DashboardSectionShell
      title="Business Verification"
      description="Submit registration and compliance documents for platform admin verification."
      breadcrumbs={[
        { label: 'Overview', href: '/recycler/dashboard' },
        { label: 'Verification' },
      ]}
    >
      <div className="flex items-start gap-2.5 rounded-xl border border-amber-200 bg-amber-50 p-4 text-xs text-amber-900">
        <Info className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
        <p>
          <strong>Admin Approval Required:</strong> Uploading documents sets your status to{' '}
          <strong>Under review</strong>. Only platform-admin approved businesses receive the{' '}
          <strong>Verified</strong> label.
        </p>
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        <div className="eco-card space-y-4 p-6 lg:col-span-5">
          <div className="flex items-center justify-between">
            <h3 className="flex items-center gap-2 text-base font-bold text-[#1E293B]">
              <ClipboardCheck className="h-4 w-4 text-[#16A34A]" />
              Current Verification Status
            </h3>
            <StatusBadge status={verification.adminVerified ? 'Verified' : verification.status} />
          </div>
          <p className="text-xs text-[#64748B]">{verification.reviewNote}</p>

          <div className="space-y-2 border-t border-[#E2E8F0] pt-4 text-xs">
            <p className="font-semibold text-[#1E293B]">Possible Verification States:</p>
            <div className="flex flex-wrap gap-1.5">
              {['Not submitted', 'Under review', 'Verified', 'Rejected', 'Expired'].map((s) => (
                <StatusBadge key={s} status={s} />
              ))}
            </div>
          </div>
        </div>

        <form onSubmit={handleUploadSubmit} className="eco-card space-y-4 p-6 lg:col-span-7">
          <h3 className="text-base font-bold text-[#1E293B]">Upload Registration Document</h3>
          <SelectInput
            label="Document Type"
            value={docType}
            onChange={(e) => setDocType(e.target.value)}
            options={[
              {
                label: 'Applicable CPCB / Environmental Authorization',
                value: 'Applicable CPCB / Environmental Authorization',
              },
              {
                label: 'Business Incorporation Certificate',
                value: 'Business Incorporation Certificate',
              },
              { label: 'Pollution Control Board Consent', value: 'Pollution Control Board Consent' },
              { label: 'R2v3 / e-Stewards / ISO Certificate', value: 'R2v3 / e-Stewards / ISO Certificate' },
            ]}
          />

          <label className="flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed border-[#E2E8F0] bg-[#F8FAFC] px-4 py-6 text-center hover:border-[#16A34A] hover:bg-[#F0FDF4]">
            <UploadCloud className="mb-2 h-7 w-7 text-[#16A34A]" />
            <span className="text-sm font-semibold text-[#14532D]">
              {selectedFileName || 'Click to choose PDF or image document'}
            </span>
            <input
              type="file"
              accept=".pdf,image/*"
              onChange={(e) => setSelectedFileName(e.target.files?.[0]?.name ?? '')}
              className="hidden"
            />
          </label>

          <button type="submit" className="eco-btn-primary">
            Submit Document for Admin Review
          </button>
        </form>
      </div>

      {/* Uploaded Documents List */}
      <div className="eco-card p-6">
        <h3 className="mb-3 text-base font-bold text-[#1E293B]">Submitted Documents</h3>
        <div className="divide-y divide-[#E2E8F0]">
          {verification.documents.map((doc) => (
            <div key={doc.id} className="flex flex-wrap items-center justify-between gap-2 py-3 text-xs">
              <div className="flex items-center gap-2.5">
                <FileCheck2 className="h-4 w-4 text-[#16A34A]" />
                <div>
                  <p className="font-semibold text-[#1E293B]">{doc.docType}</p>
                  <p className="text-[#64748B]">{doc.fileName}</p>
                </div>
              </div>
              <span className="text-[#64748B]">Uploaded {doc.uploadedAt}</span>
            </div>
          ))}
        </div>
      </div>
    </DashboardSectionShell>
  );
};

export const RecyclerSettingsPage: React.FC = () => {
  const { settings, updateSettings } = useRecyclerPortal();
  const { showToast } = useToast();

  const [accountEmail, setAccountEmail] = useState(settings.accountEmail);
  const [primaryContactName, setPrimaryContactName] = useState(settings.primaryContactName);
  const [payoutMethod, setPayoutMethod] = useState(settings.payoutMethod);
  const [bankAccountMasked, setBankAccountMasked] = useState(settings.bankAccountMasked);
  const [taxOrGstId, setTaxOrGstId] = useState(settings.taxOrGstId);

  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');

  return (
    <DashboardSectionShell
      title="Recycler Settings"
      description="Manage business account details, password, notifications, payment preferences, and security."
      breadcrumbs={[
        { label: 'Overview', href: '/recycler/dashboard' },
        { label: 'Settings' },
      ]}
    >
      <div className="grid gap-6 lg:grid-cols-2">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            updateSettings({ accountEmail, primaryContactName });
            showToast({ title: 'Business account details saved', variant: 'success' });
          }}
          className="eco-card space-y-4 p-6"
        >
          <h3 className="flex items-center gap-2 text-base font-bold text-[#1E293B]">
            <Building2 className="h-4 w-4 text-[#16A34A]" />
            Business Account Details
          </h3>
          <FormInput
            label="Primary Contact Name"
            required
            value={primaryContactName}
            onChange={(e) => setPrimaryContactName(e.target.value)}
          />
          <FormInput
            label="Account Email"
            type="email"
            required
            value={accountEmail}
            onChange={(e) => setAccountEmail(e.target.value)}
          />
          <button type="submit" className="eco-btn-primary text-xs">
            Save Account Details
          </button>
        </form>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            updateSettings({ payoutMethod, bankAccountMasked, taxOrGstId });
            showToast({ title: 'Payment preferences updated', variant: 'success' });
          }}
          className="eco-card space-y-4 p-6"
        >
          <h3 className="text-base font-bold text-[#1E293B]">Payment Preferences</h3>
          <SelectInput
            label="Settlement Method"
            value={payoutMethod}
            onChange={(e) => setPayoutMethod(e.target.value as typeof payoutMethod)}
            options={[
              { label: 'ACH / Bank Transfer', value: 'ACH / Bank Transfer' },
              { label: 'Wire Transfer', value: 'Wire Transfer' },
              { label: 'Escrow Balance', value: 'Escrow Balance' },
            ]}
          />
          <div className="grid gap-3 sm:grid-cols-2">
            <FormInput
              label="Account Reference"
              value={bankAccountMasked}
              onChange={(e) => setBankAccountMasked(e.target.value)}
            />
            <FormInput
              label="Tax / GST / EIN ID"
              value={taxOrGstId}
              onChange={(e) => setTaxOrGstId(e.target.value)}
            />
          </div>
          <button type="submit" className="eco-btn-primary text-xs">
            Save Payment Preferences
          </button>
        </form>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (newPassword.length < 6 || newPassword !== confirmPassword) {
              showToast({
                title: 'Password check failed',
                description: 'Ensure passwords match and are at least 6 characters.',
                variant: 'error',
              });
              return;
            }
            setNewPassword('');
            setConfirmPassword('');
            showToast({ title: 'Password updated (Demo)', variant: 'success' });
          }}
          className="eco-card space-y-4 p-6"
        >
          <h3 className="flex items-center gap-2 text-base font-bold text-[#1E293B]">
            <KeyRound className="h-4 w-4 text-[#16A34A]" />
            Password &amp; Account Security
          </h3>
          <FormInput
            label="New Password"
            type="password"
            value={newPassword}
            onChange={(e) => setNewPassword(e.target.value)}
          />
          <FormInput
            label="Confirm New Password"
            type="password"
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
          />
          <div className="flex items-center justify-between pt-1">
            <label className="flex items-center gap-2 text-xs font-medium text-[#1E293B]">
              <input
                type="checkbox"
                checked={settings.twoFactorEnabled}
                onChange={(e) => {
                  updateSettings({ twoFactorEnabled: e.target.checked });
                  showToast({ title: '2FA preference updated', variant: 'info' });
                }}
                className="h-4 w-4 accent-[#14532D]"
              />
              <ShieldCheck className="h-4 w-4 text-[#16A34A]" />
              Require 2FA on Sign-In
            </label>
            <button type="submit" className="eco-btn-primary text-xs">
              Update Password
            </button>
          </div>
        </form>

        <div className="eco-card space-y-3 p-6">
          <h3 className="text-base font-bold text-[#1E293B]">Notification Preferences</h3>
          <label className="flex items-center justify-between rounded-lg border border-[#E2E8F0] px-3.5 py-2.5 text-xs">
            <span>New matching e-waste listings in service area</span>
            <input
              type="checkbox"
              checked={settings.notifyNewListings}
              onChange={(e) => updateSettings({ notifyNewListings: e.target.checked })}
              className="h-4 w-4 accent-[#14532D]"
            />
          </label>
          <label className="flex items-center justify-between rounded-lg border border-[#E2E8F0] px-3.5 py-2.5 text-xs">
            <span>Offer acceptance &amp; counter-offer alerts</span>
            <input
              type="checkbox"
              checked={settings.notifyOfferUpdates}
              onChange={(e) => updateSettings({ notifyOfferUpdates: e.target.checked })}
              className="h-4 w-4 accent-[#14532D]"
            />
          </label>
          <label className="flex items-center justify-between rounded-lg border border-[#E2E8F0] px-3.5 py-2.5 text-xs">
            <span>Pickup fleet arrival &amp; manifest updates</span>
            <input
              type="checkbox"
              checked={settings.notifyPickupAlerts}
              onChange={(e) => updateSettings({ notifyPickupAlerts: e.target.checked })}
              className="h-4 w-4 accent-[#14532D]"
            />
          </label>
        </div>
      </div>
    </DashboardSectionShell>
  );
};
