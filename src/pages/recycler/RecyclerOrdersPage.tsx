import React, { useMemo, useState } from 'react';
import { MapPin, Phone, Truck } from 'lucide-react';
import { Link } from 'react-router-dom';
import { DashboardSectionShell } from '../../components/common/DashboardSectionShell';
import { DataTable, TableColumn } from '../../components/common/DataTable';
import { FilterDropdown } from '../../components/common/FilterDropdown';
import { SearchBar } from '../../components/common/SearchBar';
import { StatusBadge } from '../../components/common/StatusBadge';
import { useRecyclerPortal } from '../../contexts/RecyclerPortalContext';
import { RecyclerAcceptedOrder } from '../../types';
import { formatCurrency } from '../../utils/formatters';

export const RecyclerOrdersPage: React.FC = () => {
  const { acceptedOrders } = useRecyclerPortal();
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');

  const filtered = useMemo(() => {
    return acceptedOrders.filter((ord) => {
      const q = search.trim().toLowerCase();
      const matchesSearch =
        !q ||
        ord.id.toLowerCase().includes(q) ||
        ord.productName.toLowerCase().includes(q) ||
        ord.customerName.toLowerCase().includes(q);
      const matchesStatus = statusFilter === 'ALL' || ord.orderStatus === statusFilter;
      return matchesSearch && matchesStatus;
    });
  }, [acceptedOrders, search, statusFilter]);

  const columns: TableColumn<RecyclerAcceptedOrder>[] = [
    { key: 'id', header: 'Order ID', render: (r) => <span className="font-mono text-xs font-bold text-[#14532D]">{r.id}</span> },
    {
      key: 'product',
      header: 'Product Details',
      render: (r) => (
        <div>
          <p className="font-semibold text-[#1E293B]">{r.productName}</p>
          <p className="text-xs text-[#64748B]">
            {r.brand} {r.model} &bull; {r.quantity} units ({r.weightKg} kg)
          </p>
        </div>
      ),
    },
    {
      key: 'customer',
      header: 'Customer Contact',
      render: (r) => (
        <div className="text-xs">
          <p className="font-semibold text-[#1E293B]">{r.customerName}</p>
          <p className="flex items-center gap-1 text-[#64748B]">
            <Phone className="h-3 w-3 text-[#16A34A]" />
            {r.customerContact}
          </p>
        </div>
      ),
    },
    {
      key: 'location',
      header: 'Pickup Location',
      render: (r) => (
        <span className="inline-flex items-center gap-1 text-xs text-[#64748B]">
          <MapPin className="h-3.5 w-3.5 text-[#16A34A]" />
          {r.pickupLocation}
        </span>
      ),
    },
    {
      key: 'amount',
      header: 'Accepted Amount',
      render: (r) => (
        <span className="font-bold text-[#14532D]">{formatCurrency(r.acceptedAmountUsd)}</span>
      ),
    },
    {
      key: 'schedule',
      header: 'Pickup Schedule',
      render: (r) => <span className="text-xs text-[#1E293B]">{r.pickupSchedule}</span>,
    },
    { key: 'status', header: 'Order Status', render: (r) => <StatusBadge status={r.orderStatus} /> },
  ];

  return (
    <DashboardSectionShell
      title="Accepted Orders"
      description="All confirmed acquisition orders from scheduling through facility processing."
      breadcrumbs={[
        { label: 'Overview', href: '/recycler/dashboard' },
        { label: 'Accepted Orders' },
      ]}
      actions={
        <Link to="/recycler/pickups" className="eco-btn-outline text-xs">
          <Truck className="h-4 w-4" />
          Manage Pickups
        </Link>
      }
    >
      <div className="eco-card flex flex-col gap-3 p-4 sm:flex-row sm:items-center">
        <SearchBar
          value={search}
          onChange={setSearch}
          placeholder="Search order ID, product, or customer..."
          className="flex-1"
        />
        <FilterDropdown
          value={statusFilter}
          onChange={setStatusFilter}
          options={[
            { label: 'All Statuses', value: 'ALL' },
            { label: 'Pickup Scheduled', value: 'Pickup Scheduled' },
            { label: 'In Inspection', value: 'In Inspection' },
            { label: 'Processing', value: 'Processing' },
            { label: 'Completed', value: 'Completed' },
          ]}
        />
      </div>

      <DataTable columns={columns} data={filtered} keyExtractor={(r) => r.id} />
    </DashboardSectionShell>
  );
};
