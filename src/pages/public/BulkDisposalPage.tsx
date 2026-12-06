import React, { useState } from 'react';
import { Building2, CheckCircle2, Truck } from 'lucide-react';
import { DataTable, TableColumn } from '../../components/common/DataTable';
import { StatusBadge } from '../../components/common/StatusBadge';
import { FormInput } from '../../components/forms/FormInput';
import { SelectInput } from '../../components/forms/SelectInput';
import { useNotifications } from '../../hooks/useNotifications';
import { useToast } from '../../hooks/useToast';
import { bulkDisposalService } from '../../services/bulkDisposalService';
import { BulkDisposalRequest } from '../../types';
import { cn } from '../../utils/cn';
import { formatDate } from '../../utils/formatters';
import { isValidEmail, isValidPhone } from '../../utils/validators';

const BULK_CATEGORIES = [
  'Laptop',
  'Desktop',
  'Smartphone',
  'Tablet',
  'Printer',
  'TV',
  'Enterprise Servers',
  'Home appliances',
  'Cables & Components',
];

export const BulkDisposalPage: React.FC = () => {
  const { showToast } = useToast();
  const { addNotification } = useNotifications();
  const [requests, setRequests] = useState<BulkDisposalRequest[]>(() =>
    bulkDisposalService.getAll()
  );

  const [organizationName, setOrganizationName] = useState('');
  const [organizationType, setOrganizationType] = useState('Enterprise / Corporate');
  const [contactPerson, setContactPerson] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [deviceCount, setDeviceCount] = useState('25');
  const [wasteCategories, setWasteCategories] = useState<string[]>(['Laptop', 'Desktop']);
  const [estimatedWeightKg, setEstimatedWeightKg] = useState('120');
  const [pickupAddress, setPickupAddress] = useState('');
  const [preferredDate, setPreferredDate] = useState('2026-12-15');
  const [additionalDetails, setAdditionalDetails] = useState('');

  const toggleCategory = (cat: string) => {
    setWasteCategories((prev) =>
      prev.includes(cat) ? prev.filter((c) => c !== cat) : [...prev, cat]
    );
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!isValidEmail(email)) {
      showToast({
        title: 'Invalid work email',
        description: 'Please enter a valid email address.',
        variant: 'error',
      });
      return;
    }
    if (!isValidPhone(phone)) {
      showToast({
        title: 'Invalid phone number',
        description: 'Please enter a valid 7-20 digit phone number.',
        variant: 'error',
      });
      return;
    }
    if (wasteCategories.length === 0) {
      showToast({
        title: 'Select at least one waste category',
        variant: 'warning',
      });
      return;
    }

    const created = bulkDisposalService.add({
      organizationName: organizationName.trim(),
      organizationType,
      contactPerson: contactPerson.trim(),
      email: email.trim(),
      phone: phone.trim(),
      deviceCount: Math.max(1, Number(deviceCount) || 1),
      wasteCategories,
      estimatedWeightKg: Math.max(1, Number(estimatedWeightKg) || 1),
      pickupAddress: pickupAddress.trim(),
      preferredDate,
      additionalDetails: additionalDetails.trim() || 'Standard commercial pickup',
    });

    setRequests(bulkDisposalService.getAll());
    addNotification({
      title: `Bulk Disposal Request (${created.id})`,
      message: `${created.organizationName} scheduled ${created.deviceCount} devices (${created.estimatedWeightKg} kg).`,
      category: 'Pickup Scheduled',
      type: 'success',
    });
    showToast({
      title: 'Bulk disposal request submitted',
      description: `Reference ${created.id} saved for ${created.organizationName}.`,
      variant: 'success',
    });

    setOrganizationName('');
    setContactPerson('');
    setEmail('');
    setPhone('');
    setPickupAddress('');
    setAdditionalDetails('');
  };

  const columns: TableColumn<BulkDisposalRequest>[] = [
    { key: 'id', header: 'Request ID', render: (r) => <span className="font-mono text-xs font-bold text-[#14532D]">{r.id}</span> },
    {
      key: 'org',
      header: 'Organization',
      render: (r) => (
        <div>
          <p className="font-semibold text-[#1E293B]">{r.organizationName}</p>
          <p className="text-xs text-[#64748B]">{r.organizationType}</p>
        </div>
      ),
    },
    { key: 'qty', header: 'Devices / Weight', render: (r) => `${r.deviceCount} devices • ${r.estimatedWeightKg} kg` },
    { key: 'cats', header: 'Categories', render: (r) => <span className="text-xs">{r.wasteCategories.join(', ')}</span> },
    { key: 'date', header: 'Preferred Date', render: (r) => formatDate(r.preferredDate) },
    { key: 'status', header: 'Status', render: (r) => <StatusBadge status={r.status} /> },
  ];

  return (
    <div className="mx-auto max-w-6xl space-y-10 px-4 py-10 sm:px-6 lg:px-8">
      <div className="rounded-2xl bg-gradient-to-r from-[#14532D] to-[#166534] p-7 text-white">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1 text-xs font-semibold text-[#22C55E]">
          <Building2 className="h-3.5 w-3.5" />
          Commercial &amp; Enterprise ITAD
        </span>
        <h1 className="mt-3 text-3xl font-bold">Bulk Business E-Waste Disposal</h1>
        <p className="mt-2 max-w-2xl text-sm text-emerald-100">
          Retire office IT fleets, servers, printers, and campus hardware in one coordinated dock
          pickup with optional NIST 800-88 wipe logs.
        </p>
      </div>

      <form onSubmit={handleSubmit} className="eco-card space-y-5 p-6 sm:p-8">
        <h2 className="text-lg font-bold text-[#1E293B]">Submit Bulk Disposal Request</h2>

        <div className="grid gap-4 sm:grid-cols-2">
          <FormInput
            label="Organization Name"
            required
            placeholder="e.g. Acme Tech Solutions Inc."
            value={organizationName}
            onChange={(e) => setOrganizationName(e.target.value)}
          />
          <SelectInput
            label="Organization Type"
            value={organizationType}
            onChange={(e) => setOrganizationType(e.target.value)}
            options={[
              { label: 'Enterprise / Corporate', value: 'Enterprise / Corporate' },
              { label: 'School / University', value: 'School / University' },
              { label: 'Hospital / Healthcare', value: 'Hospital / Healthcare' },
              { label: 'Government Agency', value: 'Government Agency' },
              { label: 'Retail / Hospitality', value: 'Retail / Hospitality' },
              { label: 'Other', value: 'Other' },
            ]}
          />
        </div>

        <div className="grid gap-4 sm:grid-cols-3">
          <FormInput
            label="Contact Person"
            required
            placeholder="Full name"
            value={contactPerson}
            onChange={(e) => setContactPerson(e.target.value)}
          />
          <FormInput
            label="Work Email"
            type="email"
            required
            placeholder="it@organization.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
          <FormInput
            label="Phone Number"
            required
            placeholder="+1 (555) 000-0000"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
          />
        </div>

        <div className="grid gap-4 sm:grid-cols-3">
          <FormInput
            label="Number of Devices"
            type="number"
            min={1}
            required
            value={deviceCount}
            onChange={(e) => setDeviceCount(e.target.value)}
          />
          <FormInput
            label="Estimated Total Weight (kg)"
            type="number"
            min={1}
            required
            value={estimatedWeightKg}
            onChange={(e) => setEstimatedWeightKg(e.target.value)}
          />
          <FormInput
            label="Preferred Pickup Date"
            type="date"
            required
            value={preferredDate}
            onChange={(e) => setPreferredDate(e.target.value)}
          />
        </div>

        <div className="space-y-2">
          <span className="block text-sm font-medium text-[#1E293B]">
            Waste Categories <span className="text-rose-500">*</span>
          </span>
          <div className="flex flex-wrap gap-2">
            {BULK_CATEGORIES.map((cat) => {
              const selected = wasteCategories.includes(cat);
              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() => toggleCategory(cat)}
                  className={cn(
                    'rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors',
                    selected
                      ? 'border-[#14532D] bg-[#14532D] text-white'
                      : 'border-[#E2E8F0] bg-[#F8FAFC] text-[#64748B] hover:border-[#16A34A]'
                  )}
                >
                  {cat}
                </button>
              );
            })}
          </div>
        </div>

        <FormInput
          label="Pickup Address"
          required
          placeholder="Street, suite/dock, city, state, PIN code"
          value={pickupAddress}
          onChange={(e) => setPickupAddress(e.target.value)}
        />

        <div className="space-y-1.5">
          <label htmlFor="bulk-details" className="block text-sm font-medium text-[#1E293B]">
            Additional Details (Dock Access, Palletization, Wipe Needs)
          </label>
          <textarea
            id="bulk-details"
            rows={3}
            placeholder="Describe loading dock hours, freight elevator availability, or compliance requirements..."
            value={additionalDetails}
            onChange={(e) => setAdditionalDetails(e.target.value)}
            className="w-full rounded-lg border border-[#E2E8F0] bg-white px-3.5 py-2.5 text-sm text-[#1E293B] focus:border-[#16A34A] focus:outline-none"
          />
        </div>

        <button type="submit" className="eco-btn-primary">
          <Truck className="h-4 w-4" />
          Submit Bulk Disposal Request
        </button>
      </form>

      <div className="space-y-3">
        <h2 className="flex items-center gap-2 text-lg font-bold text-[#1E293B]">
          <CheckCircle2 className="h-5 w-5 text-[#16A34A]" />
          Submitted Bulk Disposal Requests
        </h2>
        <DataTable columns={columns} data={requests} keyExtractor={(r) => r.id} />
      </div>
    </div>
  );
};
