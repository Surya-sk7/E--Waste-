import React, { useMemo, useState } from 'react';
import { DashboardSectionShell } from '../../components/common/DashboardSectionShell';
import { DataTable, TableColumn } from '../../components/common/DataTable';
import { SearchBar } from '../../components/common/SearchBar';
import { StatusBadge } from '../../components/common/StatusBadge';
import { useRecyclerPortal } from '../../contexts/RecyclerPortalContext';
import { useToast } from '../../hooks/useToast';
import { RecyclerOfferStatus, RecyclerSentOffer } from '../../types';
import { cn } from '../../utils/cn';
import { formatCurrency, formatDate } from '../../utils/formatters';

const OFFER_STATUS_TABS: Array<'All' | RecyclerOfferStatus> = [
  'All',
  'Pending',
  'Accepted',
  'Rejected',
  'Expired',
  'Withdrawn',
];

export const RecyclerOffersPage: React.FC = () => {
  const { sentOffers, withdrawOffer } = useRecyclerPortal();
  const { showToast } = useToast();

  const [statusTab, setStatusTab] = useState<'All' | RecyclerOfferStatus>('All');
  const [search, setSearch] = useState('');

  const filtered = useMemo(() => {
    return sentOffers.filter((offer) => {
      const q = search.trim().toLowerCase();
      const matchesSearch =
        !q ||
        offer.id.toLowerCase().includes(q) ||
        offer.productName.toLowerCase().includes(q) ||
        offer.userName.toLowerCase().includes(q);
      const matchesStatus = statusTab === 'All' || offer.offerStatus === statusTab;
      return matchesSearch && matchesStatus;
    });
  }, [sentOffers, statusTab, search]);

  const columns: TableColumn<RecyclerSentOffer>[] = [
    { key: 'id', header: 'Offer ID', render: (r) => <span className="font-mono text-xs font-bold text-[#14532D]">{r.id}</span> },
    { key: 'product', header: 'Product', render: (r) => <span className="font-medium">{r.productName}</span> },
    { key: 'user', header: 'User', render: (r) => r.userName },
    {
      key: 'amount',
      header: 'Offered Amount',
      render: (r) => <span className="font-bold text-[#14532D]">{formatCurrency(r.offeredAmountUsd)}</span>,
    },
    { key: 'submitted', header: 'Submitted', render: (r) => formatDate(r.submittedDate) },
    { key: 'status', header: 'Offer Status', render: (r) => <StatusBadge status={r.offerStatus} /> },
    { key: 'expiry', header: 'Expiry Date', render: (r) => formatDate(r.expiryDate) },
    {
      key: 'action',
      header: 'Action',
      render: (r) =>
        r.offerStatus === 'Pending' ? (
          <button
            type="button"
            onClick={() => {
              withdrawOffer(r.id);
              showToast({ title: `Offer ${r.id} withdrawn`, variant: 'info' });
            }}
            className="rounded-lg border border-slate-200 px-2.5 py-1 text-xs font-semibold text-[#64748B] hover:bg-slate-100 hover:text-[#1E293B]"
          >
            Withdraw
          </button>
        ) : (
          <span className="text-xs text-[#64748B]">—</span>
        ),
    },
  ];

  return (
    <DashboardSectionShell
      title="My Submitted Offers"
      description="Monitor pending, accepted, rejected, expired, and withdrawn offers."
      breadcrumbs={[
        { label: 'Overview', href: '/recycler/dashboard' },
        { label: 'My Offers' },
      ]}
    >
      <div className="eco-card space-y-3 p-4">
        <div className="flex flex-wrap gap-2">
          {OFFER_STATUS_TABS.map((tab) => (
            <button
              key={tab}
              type="button"
              onClick={() => setStatusTab(tab)}
              className={cn(
                'rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors',
                statusTab === tab
                  ? 'bg-[#14532D] text-white'
                  : 'border border-[#E2E8F0] bg-[#F8FAFC] text-[#64748B] hover:text-[#14532D]'
              )}
            >
              {tab}
            </button>
          ))}
        </div>
        <SearchBar
          value={search}
          onChange={setSearch}
          placeholder="Search by Offer ID, product, or seller..."
        />
      </div>

      <DataTable columns={columns} data={filtered} keyExtractor={(r) => r.id} />
    </DashboardSectionShell>
  );
};
