import React, { useState } from 'react';
import { KeyRound, ShieldCheck, Truck, User as UserIcon } from 'lucide-react';
import { DashboardSectionShell } from '../../components/common/DashboardSectionShell';
import { StatusBadge } from '../../components/common/StatusBadge';
import { FormInput } from '../../components/forms/FormInput';
import { SelectInput } from '../../components/forms/SelectInput';
import { useCollectorPortal } from '../../contexts/CollectorPortalContext';
import { useToast } from '../../hooks/useToast';
import { CollectorPartnerSettings } from '../../types';

export const CollectorProfilePage: React.FC = () => {
  const { profile, updateProfile } = useCollectorPortal();
  const { showToast } = useToast();

  const [name, setName] = useState(profile.name);
  const [profileImageUrl, setProfileImageUrl] = useState(profile.profileImageUrl);
  const [phone, setPhone] = useState(profile.phone);
  const [serviceArea, setServiceArea] = useState(profile.serviceArea);
  const [assignedRecycler, setAssignedRecycler] = useState(profile.assignedRecycler);
  const [vehicleType, setVehicleType] = useState(profile.vehicleType);

  const handlePhotoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') setProfileImageUrl(reader.result);
    };
    reader.readAsDataURL(file);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    updateProfile({
      name,
      profileImageUrl,
      phone,
      serviceArea,
      assignedRecycler,
      vehicleType,
    });
    showToast({ title: 'Collection partner profile updated', variant: 'success' });
  };

  return (
    <DashboardSectionShell
      title="Collection Partner Profile"
      description="Manage driver details, service area, assigned recycler, and verification badge."
      breadcrumbs={[
        { label: 'Dashboard', href: '/collector/dashboard' },
        { label: 'Profile' },
      ]}
    >
      <form onSubmit={handleSave} className="eco-card max-w-3xl space-y-5 p-6">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#E2E8F0] pb-5">
          <div className="flex items-center gap-4">
            <img
              src={profileImageUrl}
              alt={name}
              className="h-16 w-16 rounded-full border border-[#E2E8F0] bg-[#F0FDF4] object-cover"
            />
            <div>
              <h3 className="flex items-center gap-2 text-base font-bold text-[#1E293B]">
                <UserIcon className="h-4 w-4 text-[#16A34A]" />
                {name}
              </h3>
              <label className="mt-1 inline-block cursor-pointer text-xs font-semibold text-[#16A34A] hover:underline">
                Change Profile Photo
                <input type="file" accept="image/*" onChange={handlePhotoUpload} className="hidden" />
              </label>
            </div>
          </div>
          <div className="text-right">
            <p className="mb-1 text-[11px] font-semibold uppercase text-[#64748B]">
              Verification Status
            </p>
            <StatusBadge status={profile.verificationStatus} />
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <FormInput
            label="Full Name"
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="min-h-[44px]"
          />
          <FormInput
            label="Phone Number"
            required
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            className="min-h-[44px]"
          />
          <FormInput
            label="Service Area"
            required
            value={serviceArea}
            onChange={(e) => setServiceArea(e.target.value)}
            className="min-h-[44px]"
          />
          <FormInput
            label="Assigned Recycler"
            value={assignedRecycler}
            onChange={(e) => setAssignedRecycler(e.target.value)}
            className="min-h-[44px]"
          />
        </div>

        <FormInput
          label="Collection Vehicle"
          value={vehicleType}
          onChange={(e) => setVehicleType(e.target.value)}
          className="min-h-[44px]"
        />

        <button type="submit" className="eco-btn-primary min-h-[44px]">
          Save Profile
        </button>
      </form>
    </DashboardSectionShell>
  );
};

export const CollectorSettingsPage: React.FC = () => {
  const { settings, updateSettings } = useCollectorPortal();
  const { showToast } = useToast();

  const [preferredMapsApp, setPreferredMapsApp] = useState(settings.preferredMapsApp);
  const [vehicleCapacityKg, setVehicleCapacityKg] = useState(String(settings.vehicleCapacityKg));
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');

  return (
    <DashboardSectionShell
      title="Collector Settings"
      description="Configure mobile dispatch alerts, navigation app, vehicle payload, and security."
      breadcrumbs={[
        { label: 'Dashboard', href: '/collector/dashboard' },
        { label: 'Settings' },
      ]}
    >
      <div className="grid gap-6 lg:grid-cols-2">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            updateSettings({
              preferredMapsApp,
              vehicleCapacityKg: Number(vehicleCapacityKg) || 1200,
            });
            showToast({ title: 'Field settings updated', variant: 'success' });
          }}
          className="eco-card space-y-4 p-6"
        >
          <h3 className="flex items-center gap-2 text-base font-bold text-[#1E293B]">
            <Truck className="h-4 w-4 text-[#16A34A]" />
            Navigation &amp; Fleet Preferences
          </h3>
          <SelectInput
            label="Preferred Navigation App"
            value={preferredMapsApp}
            onChange={(e) =>
              setPreferredMapsApp(e.target.value as CollectorPartnerSettings['preferredMapsApp'])
            }
            options={[
              { label: 'Google Maps', value: 'Google Maps' },
              { label: 'Apple Maps', value: 'Apple Maps' },
              { label: 'Waze', value: 'Waze' },
            ]}
            className="min-h-[44px]"
          />
          <FormInput
            label="Vehicle Payload Capacity (kg)"
            type="number"
            min={50}
            value={vehicleCapacityKg}
            onChange={(e) => setVehicleCapacityKg(e.target.value)}
            className="min-h-[44px]"
          />

          <div className="space-y-2.5 pt-1 text-xs">
            <label className="flex min-h-[44px] items-center justify-between rounded-lg border border-[#E2E8F0] px-3.5 py-2">
              <span>Push notifications for new assignments</span>
              <input
                type="checkbox"
                checked={settings.pushNewAssignments}
                onChange={(e) => updateSettings({ pushNewAssignments: e.target.checked })}
                className="h-4 w-4 accent-[#14532D]"
              />
            </label>
            <label className="flex min-h-[44px] items-center justify-between rounded-lg border border-[#E2E8F0] px-3.5 py-2">
              <span>SMS alerts for schedule changes</span>
              <input
                type="checkbox"
                checked={settings.smsScheduleChanges}
                onChange={(e) => updateSettings({ smsScheduleChanges: e.target.checked })}
                className="h-4 w-4 accent-[#14532D]"
              />
            </label>
          </div>

          <button type="submit" className="eco-btn-primary min-h-[44px]">
            Save Field Settings
          </button>
        </form>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (newPassword.length < 6 || newPassword !== confirmPassword) {
              showToast({
                title: 'Invalid password',
                description: 'Passwords must match and be at least 6 characters.',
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
            Password &amp; Security
          </h3>
          <FormInput
            label="New Password"
            type="password"
            value={newPassword}
            onChange={(e) => setNewPassword(e.target.value)}
            className="min-h-[44px]"
          />
          <FormInput
            label="Confirm Password"
            type="password"
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
            className="min-h-[44px]"
          />
          <label className="flex min-h-[44px] items-center gap-2 text-xs font-medium text-[#1E293B]">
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
            Enable Two-Factor Authentication
          </label>
          <button type="submit" className="eco-btn-primary min-h-[44px]">
            Update Password
          </button>
        </form>
      </div>
    </DashboardSectionShell>
  );
};
