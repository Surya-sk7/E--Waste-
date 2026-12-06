import React, { useState } from 'react';
import { AlertTriangle, CheckSquare, HardDrive, Lock, ShieldCheck } from 'lucide-react';
import { SelectInput } from '../forms/SelectInput';

type SecurityDeviceType = 'Smartphone' | 'Laptop' | 'Desktop' | 'Tablet' | 'TV / Smart Display' | 'Printer';

const DEVICE_GUIDES: Record<
  SecurityDeviceType,
  {
    backup: string;
    logout: string;
    simAndMedia: string;
    factoryReset: string;
    secureErasure: string;
  }
> = {
  Smartphone: {
    backup: 'Back up photos, contacts, and authenticator recovery codes to encrypted cloud or local storage.',
    logout: 'Sign out of Apple ID / Google Account, disable Find My Device / Activation Lock, and unpair smartwatches.',
    simAndMedia: 'Eject physical SIM card and microSD storage card; delete active eSIM profiles.',
    factoryReset: 'Settings → General/System → Erase All Content and Settings / Factory Data Reset.',
    secureErasure:
      'Ensure full-disk encryption was enabled before reset; for corporate or sensitive phones, use MDM cryptographic wipe or request recycler physical destruction.',
  },
  Laptop: {
    backup: 'Sync project folders and export browser passkeys/SSH keys to an external encrypted drive.',
    logout: 'Deauthorize iTunes/Adobe/Microsoft 365 licenses, sign out of Apple/Microsoft accounts, and unenroll corporate MDM.',
    simAndMedia: 'Remove SD cards, USB wireless dongles, and any cellular WWAN SIM cards.',
    factoryReset: 'Use Windows "Reset this PC (Remove everything → Clean data)" or macOS Erase Assistant.',
    secureErasure:
      'For NVMe/SSD drives, use ATA Secure Erase, BitLocker/FileVault key destruction, or NIST 800-88 Rev. 1 Purge/Destroy.',
  },
  Desktop: {
    backup: 'Image or copy user home directories and verify cloud sync completion.',
    logout: 'Revoke OS activation keys and sign out of all desktop browsers and VPN clients.',
    simAndMedia: 'Check front/rear card readers, optical DVD drives, and internal secondary HDDs/SSDs.',
    factoryReset: 'Perform OS clean reinstall with full drive format if keeping drives.',
    secureErasure:
      'Remove storage drives prior to recycling or request serialized NIST 800-88 drive wiping or physical shredding.',
  },
  Tablet: {
    backup: 'Back up notes, media, and app data to encrypted cloud or computer.',
    logout: 'Disable Find My / Activation Lock and remove device from trusted account list.',
    simAndMedia: 'Remove cellular LTE/5G SIM tray and external microSD cards.',
    factoryReset: 'Run built-in Erase All Content and Settings after encryption check.',
    secureErasure:
      'Enable device passcode/encryption before wiping; request certified destruction for enterprise POS or healthcare slates.',
  },
  'TV / Smart Display': {
    backup: 'Note down picture calibration or streaming app preferences if needed.',
    logout: 'Sign out of Netflix, YouTube, Prime Video, Google/Samsung/LG accounts and remove from home Wi-Fi.',
    simAndMedia: 'Unplug streaming sticks (Roku/Fire TV/Chromecast), HDMI dongles, and USB thumb drives.',
    factoryReset: 'Settings → Support/System → Reset to Factory Defaults.',
    secureErasure:
      'Verify Wi-Fi credentials are cleared and de-register the TV serial from your manufacturer account.',
  },
  Printer: {
    backup: 'Print or export network configuration and saved fax/scan address books if migrating.',
    logout: 'Clear saved SMB/email scan credentials and cloud print tokens (HP Smart, AirPrint, Google Cloud).',
    simAndMedia: 'Remove USB flash drives, SD cards, and optional internal printer hard drives.',
    factoryReset: 'Use Embedded Web Server or Control Panel → Restore Factory Settings / Cold Reset.',
    secureErasure:
      'Enterprise multifunction printers store cached print jobs on internal drives—request NIST 800-88 drive sanitization or removal.',
  },
};

export const DataSecurityAssistant: React.FC = () => {
  const [deviceType, setDeviceType] = useState<SecurityDeviceType>('Smartphone');
  const [checkedSteps, setCheckedSteps] = useState<Record<string, boolean>>({});

  const guide = DEVICE_GUIDES[deviceType];

  const checklistItems = [
    { key: 'backup', label: 'Backup completed', text: guide.backup },
    { key: 'logout', label: 'Accounts & locks signed out', text: guide.logout },
    { key: 'sim', label: 'SIM / SD / USB media removed', text: guide.simAndMedia },
    { key: 'reset', label: 'Factory reset completed', text: guide.factoryReset },
    { key: 'erasure', label: 'Secure erasure / drive plan verified', text: guide.secureErasure },
  ];

  const completedCount = checklistItems.filter((item) => checkedSteps[`${deviceType}-${item.key}`]).length;

  return (
    <div className="eco-card space-y-5 p-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-[#F0FDF4] px-3 py-1 text-xs font-semibold text-[#14532D]">
            <Lock className="h-3.5 w-3.5 text-[#16A34A]" />
            Data Security Assistant
          </span>
          <h3 className="mt-2 text-lg font-bold text-[#1E293B]">
            Device-Specific Data Protection &amp; Wipe Guide
          </h3>
          <p className="text-xs text-[#64748B]">
            Prepare personal or corporate electronics safely before handoff or recycling.
          </p>
        </div>

        <span className="rounded-full bg-[#F0FDF4] px-3 py-1 text-xs font-bold text-[#14532D]">
          {completedCount} / {checklistItems.length} Checked
        </span>
      </div>

      {/* Mandatory Warning */}
      <div className="flex items-start gap-2.5 rounded-xl border border-amber-200 bg-amber-50 p-4 text-xs text-amber-900">
        <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
        <p>
          <strong>Important Data Security Notice:</strong> A normal factory reset does{' '}
          <strong>not</strong> guarantee permanent or irrecoverable data erasure for every device
          or storage medium. For sensitive personal or enterprise data, enable full-disk
          encryption before resetting, use NIST 800-88 cryptographic wipe tools, or request physical
          drive destruction.
        </p>
      </div>

      <div className="max-w-xs">
        <SelectInput
          label="Select Device Type"
          value={deviceType}
          onChange={(e) => setDeviceType(e.target.value as SecurityDeviceType)}
          options={[
            { label: 'Smartphone', value: 'Smartphone' },
            { label: 'Laptop', value: 'Laptop' },
            { label: 'Desktop', value: 'Desktop' },
            { label: 'Tablet', value: 'Tablet' },
            { label: 'TV / Smart Display', value: 'TV / Smart Display' },
            { label: 'Printer', value: 'Printer' },
          ]}
        />
      </div>

      <div className="space-y-3">
        {checklistItems.map((item) => {
          const checkKey = `${deviceType}-${item.key}`;
          const isChecked = Boolean(checkedSteps[checkKey]);
          return (
            <label
              key={checkKey}
              className="flex cursor-pointer items-start gap-3 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-4 transition-colors hover:border-[#16A34A]"
            >
              <input
                type="checkbox"
                checked={isChecked}
                onChange={(e) =>
                  setCheckedSteps((prev) => ({ ...prev, [checkKey]: e.target.checked }))
                }
                className="mt-0.5 h-4 w-4 accent-[#14532D]"
              />
              <div className="text-xs">
                <p className="flex items-center gap-1.5 font-bold text-[#1E293B]">
                  {item.key === 'erasure' ? (
                    <HardDrive className="h-3.5 w-3.5 text-[#14532D]" />
                  ) : (
                    <CheckSquare className="h-3.5 w-3.5 text-[#16A34A]" />
                  )}
                  {item.label}
                </p>
                <p className="mt-1 leading-relaxed text-[#64748B]">{item.text}</p>
              </div>
            </label>
          );
        })}
      </div>

      {completedCount === checklistItems.length && (
        <div className="flex items-center gap-2 rounded-xl border border-[#BBF7D0] bg-[#F0FDF4] p-3.5 text-xs font-semibold text-[#14532D]">
          <ShieldCheck className="h-4 w-4 text-[#16A34A]" />
          All pre-disposal security checklist steps reviewed for {deviceType}.
        </div>
      )}
    </div>
  );
};
