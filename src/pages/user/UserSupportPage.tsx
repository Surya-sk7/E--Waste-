import React, { useState } from 'react';
import { ChevronDown, Mail, MessageSquareWarning, Phone } from 'lucide-react';
import { DashboardSectionShell } from '../../components/common/DashboardSectionShell';
import { DataTable, TableColumn } from '../../components/common/DataTable';
import { StatusBadge } from '../../components/common/StatusBadge';
import { FormInput } from '../../components/forms/FormInput';
import { SelectInput } from '../../components/forms/SelectInput';
import { useUserPortal } from '../../contexts/UserPortalContext';
import { FAQS } from '../../data/mockData';
import { useToast } from '../../hooks/useToast';
import { UserSupportComplaint } from '../../types';
import { cn } from '../../utils/cn';
import { formatDate } from '../../utils/formatters';

export const UserSupportPage: React.FC = () => {
  const { complaints, createComplaint } = useUserPortal();
  const { showToast } = useToast();

  const [subject, setSubject] = useState('');
  const [orderRef, setOrderRef] = useState('');
  const [category, setCategory] =
    useState<UserSupportComplaint['category']>('Pickup Delay');
  const [description, setDescription] = useState('');
  const [openFaq, setOpenFaq] = useState<number | null>(0);

  const handleSubmitComplaint = (e: React.FormEvent) => {
    e.preventDefault();
    createComplaint({
      subject: subject.trim(),
      orderOrListingRef: orderRef.trim() || 'General',
      category,
      description: description.trim(),
    });
    showToast({
      title: 'Complaint ticket submitted',
      description: 'Our operations team has logged your support request.',
      variant: 'success',
    });
    setSubject('');
    setOrderRef('');
    setDescription('');
  };

  const columns: TableColumn<UserSupportComplaint>[] = [
    { key: 'id', header: 'Ticket ID', render: (r) => <span className="font-mono text-xs">{r.id}</span> },
    { key: 'subject', header: 'Subject', render: (r) => <span className="font-medium">{r.subject}</span> },
    { key: 'cat', header: 'Category', render: (r) => r.category },
    { key: 'ref', header: 'Reference', render: (r) => r.orderOrListingRef },
    { key: 'status', header: 'Status', render: (r) => <StatusBadge status={r.status} /> },
    { key: 'date', header: 'Created', render: (r) => formatDate(r.createdAt) },
  ];

  return (
    <DashboardSectionShell
      title="Support & Help Center"
      description="Submit complaints, review ticket history, browse FAQs, or contact support."
      breadcrumbs={[
        { label: 'Overview', href: '/user/dashboard' },
        { label: 'Support' },
      ]}
    >
      <div className="grid gap-6 lg:grid-cols-12">
        {/* Create Complaint */}
        <form onSubmit={handleSubmitComplaint} className="eco-card space-y-4 p-6 lg:col-span-7">
          <h3 className="flex items-center gap-2 text-base font-bold text-[#1E293B]">
            <MessageSquareWarning className="h-4 w-4 text-[#16A34A]" />
            Create Complaint / Support Ticket
          </h3>
          <FormInput
            label="Subject"
            required
            placeholder="e.g. Pickup partner delayed beyond scheduled slot"
            value={subject}
            onChange={(e) => setSubject(e.target.value)}
          />
          <div className="grid gap-3 sm:grid-cols-2">
            <SelectInput
              label="Category"
              value={category}
              onChange={(e) =>
                setCategory(e.target.value as UserSupportComplaint['category'])
              }
              options={[
                { label: 'Pickup Delay', value: 'Pickup Delay' },
                { label: 'Pricing Dispute', value: 'Pricing Dispute' },
                { label: 'Certificate Issue', value: 'Certificate Issue' },
                { label: 'App / Account', value: 'App / Account' },
                { label: 'Other', value: 'Other' },
              ]}
            />
            <FormInput
              label="Order or Listing Reference"
              placeholder="e.g. ORD-8801"
              value={orderRef}
              onChange={(e) => setOrderRef(e.target.value)}
            />
          </div>
          <div className="space-y-1.5">
            <label htmlFor="cmp-desc" className="block text-sm font-medium text-[#1E293B]">
              Details <span className="text-rose-500">*</span>
            </label>
            <textarea
              id="cmp-desc"
              rows={3}
              required
              placeholder="Describe your issue so our support desk can resolve it quickly..."
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="w-full rounded-lg border border-[#E2E8F0] bg-white px-3.5 py-2 text-sm text-[#1E293B] focus:border-[#16A34A] focus:outline-none focus:ring-2 focus:ring-[#22C55E]/20"
            />
          </div>
          <button type="submit" className="eco-btn-primary">
            Submit Ticket
          </button>
        </form>

        {/* Contact Support Card */}
        <div className="eco-card flex flex-col justify-between space-y-4 p-6 lg:col-span-5">
          <div className="space-y-4">
            <h3 className="text-base font-bold text-[#1E293B]">Contact Support</h3>
            <p className="text-xs leading-relaxed text-[#64748B]">
              Need urgent help with an active pickup or enterprise ITAD manifest? Reach our
              support desk directly.
            </p>
            <div className="space-y-3 rounded-xl bg-[#F8FAFC] p-4 text-xs">
              <p className="flex items-center gap-2 font-medium text-[#1E293B]">
                <Mail className="h-4 w-4 text-[#16A34A]" />
                support@ecoexchange.ai
              </p>
              <p className="flex items-center gap-2 font-medium text-[#1E293B]">
                <Phone className="h-4 w-4 text-[#16A34A]" />
                +1 (800) 555-0199 (Mon–Sat, 8 AM – 7 PM)
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() =>
              showToast({
                title: 'Support callback requested',
                description: 'An agent will contact you at your registered phone number.',
                variant: 'info',
              })
            }
            className="eco-btn-outline w-full text-xs"
          >
            Request Priority Callback
          </button>
        </div>
      </div>

      {/* Complaint History */}
      <div>
        <h3 className="mb-3 text-base font-bold text-[#1E293B]">Complaint History</h3>
        <DataTable columns={columns} data={complaints} keyExtractor={(r) => r.id} />
      </div>

      {/* FAQ Accordion */}
      <div className="space-y-3">
        <h3 className="text-base font-bold text-[#1E293B]">Frequently Asked Questions</h3>
        {FAQS.map((faq, idx) => {
          const isOpen = openFaq === idx;
          return (
            <div key={faq.question} className="eco-card overflow-hidden">
              <button
                type="button"
                onClick={() => setOpenFaq(isOpen ? null : idx)}
                className="flex w-full items-center justify-between px-5 py-3.5 text-left"
              >
                <span className="text-sm font-semibold text-[#1E293B]">{faq.question}</span>
                <ChevronDown
                  className={cn(
                    'h-4 w-4 shrink-0 text-[#64748B] transition-transform',
                    isOpen && 'rotate-180 text-[#14532D]'
                  )}
                />
              </button>
              {isOpen && (
                <div className="border-t border-[#E2E8F0] bg-[#F8FAFC] px-5 py-3 text-xs leading-relaxed text-[#64748B]">
                  {faq.answer}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </DashboardSectionShell>
  );
};
