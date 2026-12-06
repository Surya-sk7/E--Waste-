import React, { useState } from 'react';
import { Building2, KeyRound, MapPin, Plus, ShieldCheck, Trash2, User as UserIcon } from 'lucide-react';
import { DashboardSectionShell } from '../../components/common/DashboardSectionShell';
import { FormInput } from '../../components/forms/FormInput';
import { SelectInput } from '../../components/forms/SelectInput';
import { useUserPortal } from '../../contexts/UserPortalContext';
import { useAuth } from '../../hooks/useAuth';
import { useToast } from '../../hooks/useToast';
import { UserAccountSettings } from '../../types';

export const UserSettingsAndProfilePage: React.FC = () => {
  const { user, updateProfile } = useAuth();
  const {
    addresses,
    addAddress,
    removeAddress,
    setDefaultAddress,
    settings,
    updateSettings,
  } = useUserPortal();
  const { showToast } = useToast();

  // Personal Info
  const [name, setName] = useState(user?.name ?? '');
  const [phone, setPhone] = useState(user?.phone ?? '');
  const [location, setLocation] = useState(user?.location ?? '');

  // Business Info
  const [businessName, setBusinessName] = useState(settings.businessName);
  const [businessTaxId, setBusinessTaxId] = useState(settings.businessTaxId);

  // New Address
  const [addrLabel, setAddrLabel] = useState('');
  const [addrStreet, setAddrStreet] = useState('');
  const [addrCity, setAddrCity] = useState('');
  const [addrState, setAddrState] = useState('');
  const [addrPin, setAddrPin] = useState('');

  // Password Change
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');

  const handleSavePersonal = async (e: React.FormEvent) => {
    e.preventDefault();
    await updateProfile({ name, phone, location });
    showToast({ title: 'Personal information updated', variant: 'success' });
  };

  const handleSaveBusiness = (e: React.FormEvent) => {
    e.preventDefault();
    updateSettings({ businessName, businessTaxId });
    showToast({ title: 'Business information updated', variant: 'success' });
  };

  const handleAddAddress = (e: React.FormEvent) => {
    e.preventDefault();
    if (!addrLabel.trim() || !addrStreet.trim() || !addrCity.trim()) return;
    addAddress({
      label: addrLabel.trim(),
      street: addrStreet.trim(),
      city: addrCity.trim(),
      state: addrState.trim() || 'CA',
      pinCode: addrPin.trim() || '94103',
      isDefault: addresses.length === 0,
    });
    setAddrLabel('');
    setAddrStreet('');
    setAddrCity('');
    setAddrState('');
    setAddrPin('');
    showToast({ title: 'Pickup address added', variant: 'success' });
  };

  const handlePasswordChange = (e: React.FormEvent) => {
    e.preventDefault();
    if (newPassword.length < 6) {
      showToast({
        title: 'Password too short',
        description: 'New password must be at least 6 characters.',
        variant: 'error',
      });
      return;
    }
    if (newPassword !== confirmPassword) {
      showToast({
        title: 'Passwords do not match',
        description: 'Confirm password must match the new password.',
        variant: 'error',
      });
      return;
    }
    setCurrentPassword('');
    setNewPassword('');
    setConfirmPassword('');
    showToast({ title: 'Password updated (Demo)', variant: 'success' });
  };

  return (
    <DashboardSectionShell
      title="Profile & Account Settings"
      description="Manage personal & business details, pickup addresses, notifications, language, and security."
      breadcrumbs={[
        { label: 'Overview', href: '/user/dashboard' },
        { label: 'Settings' },
      ]}
    >
      <div className="grid gap-6 lg:grid-cols-2">
        {/* Personal Information */}
        <form onSubmit={handleSavePersonal} className="eco-card space-y-4 p-6">
          <h3 className="flex items-center gap-2 text-base font-bold text-[#1E293B]">
            <UserIcon className="h-4 w-4 text-[#16A34A]" />
            Personal Information
          </h3>
          <FormInput label="Full Name" required value={name} onChange={(e) => setName(e.target.value)} />
          <FormInput label="Email Address" value={user?.email ?? ''} disabled />
          <div className="grid gap-3 sm:grid-cols-2">
            <FormInput label="Phone Number" value={phone} onChange={(e) => setPhone(e.target.value)} />
            <FormInput label="Primary City" value={location} onChange={(e) => setLocation(e.target.value)} />
          </div>
          <button type="submit" className="eco-btn-primary text-xs">
            Save Personal Details
          </button>
        </form>

        {/* Business Information */}
        <form onSubmit={handleSaveBusiness} className="eco-card space-y-4 p-6">
          <h3 className="flex items-center gap-2 text-base font-bold text-[#1E293B]">
            <Building2 className="h-4 w-4 text-[#16A34A]" />
            Business Information (Optional)
          </h3>
          <FormInput
            label="Organization / Business Name"
            value={businessName}
            onChange={(e) => setBusinessName(e.target.value)}
          />
          <FormInput
            label="Business Tax / Registration ID"
            value={businessTaxId}
            onChange={(e) => setBusinessTaxId(e.target.value)}
          />
          <button type="submit" className="eco-btn-primary text-xs">
            Save Business Info
          </button>
        </form>

        {/* Address Management */}
        <div className="eco-card space-y-4 p-6">
          <h3 className="flex items-center gap-2 text-base font-bold text-[#1E293B]">
            <MapPin className="h-4 w-4 text-[#16A34A]" />
            Address Management
          </h3>

          <div className="space-y-2.5">
            {addresses.map((addr) => (
              <div
                key={addr.id}
                className="flex items-start justify-between gap-2 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-3 text-xs"
              >
                <div>
                  <div className="flex items-center gap-2">
                    <strong className="text-[#1E293B]">{addr.label}</strong>
                    {addr.isDefault && (
                      <span className="rounded-full bg-[#F0FDF4] px-2 py-0.5 text-[10px] font-bold text-[#14532D]">
                        Default
                      </span>
                    )}
                  </div>
                  <p className="mt-0.5 text-[#64748B]">
                    {addr.street}, {addr.city}, {addr.state} {addr.pinCode}
                  </p>
                </div>
                <div className="flex items-center gap-1.5">
                  {!addr.isDefault && (
                    <button
                      type="button"
                      onClick={() => setDefaultAddress(addr.id)}
                      className="rounded border border-[#E2E8F0] bg-white px-2 py-1 text-[11px] font-semibold text-[#14532D] hover:bg-[#F0FDF4]"
                    >
                      Set Default
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => removeAddress(addr.id)}
                    aria-label={`Remove ${addr.label}`}
                    className="rounded p-1 text-rose-600 hover:bg-rose-50"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>

          <form onSubmit={handleAddAddress} className="space-y-3 border-t border-[#E2E8F0] pt-4">
            <p className="text-xs font-semibold text-[#1E293B]">Add New Address</p>
            <div className="grid gap-2.5 sm:grid-cols-2">
              <FormInput
                label="Label"
                placeholder="Warehouse / Home"
                value={addrLabel}
                onChange={(e) => setAddrLabel(e.target.value)}
                required
              />
              <FormInput
                label="Street"
                placeholder="123 Eco Way"
                value={addrStreet}
                onChange={(e) => setAddrStreet(e.target.value)}
                required
              />
            </div>
            <div className="grid gap-2.5 sm:grid-cols-3">
              <FormInput
                label="City"
                placeholder="Austin"
                value={addrCity}
                onChange={(e) => setAddrCity(e.target.value)}
                required
              />
              <FormInput
                label="State"
                placeholder="TX"
                value={addrState}
                onChange={(e) => setAddrState(e.target.value)}
              />
              <FormInput
                label="PIN Code"
                placeholder="78701"
                value={addrPin}
                onChange={(e) => setAddrPin(e.target.value)}
              />
            </div>
            <button type="submit" className="eco-btn-outline text-xs">
              <Plus className="h-3.5 w-3.5" />
              Add Address
            </button>
          </form>
        </div>

        {/* Password & Security + Notifications & Language */}
        <div className="space-y-6">
          <form onSubmit={handlePasswordChange} className="eco-card space-y-3 p-6">
            <h3 className="flex items-center gap-2 text-base font-bold text-[#1E293B]">
              <KeyRound className="h-4 w-4 text-[#16A34A]" />
              Password &amp; Account Security
            </h3>
            <FormInput
              label="Current Password"
              type="password"
              required
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
            />
            <div className="grid gap-3 sm:grid-cols-2">
              <FormInput
                label="New Password"
                type="password"
                required
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
              />
              <FormInput
                label="Confirm Password"
                type="password"
                required
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
              />
            </div>
            <div className="flex items-center justify-between pt-2">
              <label className="flex items-center gap-2 text-xs font-medium text-[#1E293B]">
                <input
                  type="checkbox"
                  checked={settings.twoFactorEnabled}
                  onChange={(e) => {
                    updateSettings({ twoFactorEnabled: e.target.checked });
                    showToast({
                      title: `Two-factor authentication ${e.target.checked ? 'enabled' : 'disabled'}`,
                      variant: 'info',
                    });
                  }}
                  className="h-4 w-4 accent-[#14532D]"
                />
                <ShieldCheck className="h-4 w-4 text-[#16A34A]" />
                Enable 2FA Security
              </label>
              <button type="submit" className="eco-btn-primary text-xs">
                Update Password
              </button>
            </div>
          </form>

          <div className="eco-card space-y-4 p-6">
            <h3 className="text-base font-bold text-[#1E293B]">
              Notification &amp; Language Preferences
            </h3>
            <div className="space-y-2.5 text-sm">
              <label className="flex items-center justify-between rounded-lg border border-[#E2E8F0] px-3.5 py-2.5">
                <span className="text-xs font-medium text-[#1E293B]">Email alerts for new offers</span>
                <input
                  type="checkbox"
                  checked={settings.notifyOffersEmail}
                  onChange={(e) => updateSettings({ notifyOffersEmail: e.target.checked })}
                  className="h-4 w-4 accent-[#14532D]"
                />
              </label>
              <label className="flex items-center justify-between rounded-lg border border-[#E2E8F0] px-3.5 py-2.5">
                <span className="text-xs font-medium text-[#1E293B]">SMS updates for scheduled pickups</span>
                <input
                  type="checkbox"
                  checked={settings.notifyPickupSms}
                  onChange={(e) => updateSettings({ notifyPickupSms: e.target.checked })}
                  className="h-4 w-4 accent-[#14532D]"
                />
              </label>
              <label className="flex items-center justify-between rounded-lg border border-[#E2E8F0] px-3.5 py-2.5">
                <span className="text-xs font-medium text-[#1E293B]">Monthly sustainability impact digest</span>
                <input
                  type="checkbox"
                  checked={settings.notifyImpactDigest}
                  onChange={(e) => updateSettings({ notifyImpactDigest: e.target.checked })}
                  className="h-4 w-4 accent-[#14532D]"
                />
              </label>
            </div>

            <SelectInput
              label="Language Preference"
              value={settings.language}
              onChange={(e) => {
                updateSettings({ language: e.target.value as UserAccountSettings['language'] });
                showToast({ title: `Language set to ${e.target.value}`, variant: 'success' });
              }}
              options={[
                { label: 'English (US)', value: 'English (US)' },
                { label: 'English (UK)', value: 'English (UK)' },
                { label: 'Spanish', value: 'Spanish' },
                { label: 'Hindi', value: 'Hindi' },
              ]}
            />
          </div>
        </div>
      </div>
    </DashboardSectionShell>
  );
};
