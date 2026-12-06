import React from 'react';
import { ArrowRight } from 'lucide-react';
import { Link } from 'react-router-dom';
import { DashboardSectionShell } from '../../components/common/DashboardSectionShell';
import { DataTable, TableColumn } from '../../components/common/DataTable';
import { StatusBadge } from '../../components/common/StatusBadge';
import { useUserPortal } from '../../contexts/UserPortalContext';
import { UserOrder } from '../../types';
import { formatCurrency } from '../../utils/formatters';

export const UserOrdersPage: React.FC = () => {
  const { orders } = useUserPortal();

  const columns: TableColumn<UserOrder>[] = [
    {
      key: 'id',
      header: 'Order ID',
      render: (r) => (
        <Link
          to={`/user/orders/${r.id}`}
          className="font-mono text-xs font-bold text-[#14532D] hover:underline"
        >
          {r.id}
        </Link>
      ),
    },
    {
      key: 'product',
      header: 'Product',
      render: (r) => (
        <div>
          <p className="font-semibold text-[#1E293B]">{r.productName}</p>
          <p className="text-xs text-[#64748B]">{r.category}</p>
        </div>
      ),
    },
    { key: 'recycler', header: 'Recycler', render: (r) => r.recyclerName },
    {
      key: 'price',
      header: 'Accepted Price',
      render: (r) => (
        <span className="font-bold text-[#14532D]">{formatCurrency(r.acceptedPriceUsd)}</span>
      ),
    },
    { key: 'pickupDate', header: 'Pickup Date', render: (r) => r.pickupDate },
    { key: 'status', header: 'Order Status', render: (r) => <StatusBadge status={r.status} /> },
    {
      key: 'actions',
      header: 'View Details',
      render: (r) => (
        <Link
          to={`/user/orders/${r.id}`}
          className="eco-btn-outline inline-flex py-1.5 text-xs"
        >
          Track Order
          <ArrowRight className="h-3.5 w-3.5" />
        </Link>
      ),
    },
  ];

  return (
    <DashboardSectionShell
      title="My Orders"
      description="Monitor accepted offers, pickup dates, facility inspection, and processing status."
      breadcrumbs={[
        { label: 'Overview', href: '/user/dashboard' },
        { label: 'My Orders' },
      ]}
    >
      <DataTable columns={columns} data={orders} keyExtractor={(r) => r.id} />
    </DashboardSectionShell>
  );
};
