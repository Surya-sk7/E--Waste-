import React from 'react';
import { Download, FileBadge2, Info } from 'lucide-react';
import { Link } from 'react-router-dom';
import { DashboardSectionShell } from '../../components/common/DashboardSectionShell';
import { DataTable, TableColumn } from '../../components/common/DataTable';
import { StatusBadge } from '../../components/common/StatusBadge';
import { useUserPortal } from '../../contexts/UserPortalContext';
import { useAuth } from '../../hooks/useAuth';
import { useToast } from '../../hooks/useToast';
import { UserOrder } from '../../types';
import { formatDate } from '../../utils/formatters';

interface AcknowledgementRow {
  certificateId: string;
  orderId: string;
  productName: string;
  recyclerName: string;
  completionDate: string;
  weightKg: number;
}

export const UserCertificatesPage: React.FC = () => {
  const { user } = useAuth();
  const { orders } = useUserPortal();
  const { showToast } = useToast();

  // Only generate acknowledgements for orders where the recycler confirmed processing
  const confirmedCertificates: AcknowledgementRow[] = orders
    .filter((o: UserOrder) => o.recyclerConfirmedProcessing && o.status === 'Completed')
    .map((o) => ({
      certificateId: o.certificateId ?? `ACK-${o.id}`,
      orderId: o.id,
      productName: o.productName,
      recyclerName: o.recyclerName,
      completionDate: o.timeline.find((t) => t.key === 'completed')?.confirmedAt ?? o.createdAt,
      weightKg: o.weightKg,
    }));

  const handleDownloadAcknowledgement = (row: AcknowledgementRow) => {
    const htmlContent = `<!doctype html>
<html>
<head><meta charset="utf-8"><title>${row.certificateId} — EcoExchange AI Acknowledgement</title></head>
<body style="font-family: Inter, Arial, sans-serif; padding: 40px; color: #1E293B; max-width: 720px; margin: auto;">
  <h1 style="color: #14532D;">EcoExchange AI — Platform-Issued Recycling Acknowledgement</h1>
  <p style="color: #92400E; background: #FFFBEB; padding: 12px; border: 1px solid #FDE68A; border-radius: 8px; font-size: 13px;">
    <strong>Important Disclaimer:</strong> This document is a platform-issued processing acknowledgement only and is <strong>NOT</strong> an official CPCB EPR certificate.
  </p>
  <table style="width: 100%; border-collapse: collapse; margin-top: 24px; font-size: 14px;">
    <tr><td style="padding: 8px; border-bottom: 1px solid #E2E8F0;"><strong>Certificate ID:</strong></td><td style="padding: 8px; border-bottom: 1px solid #E2E8F0;">${row.certificateId}</td></tr>
    <tr><td style="padding: 8px; border-bottom: 1px solid #E2E8F0;"><strong>Order Reference:</strong></td><td style="padding: 8px; border-bottom: 1px solid #E2E8F0;">${row.orderId}</td></tr>
    <tr><td style="padding: 8px; border-bottom: 1px solid #E2E8F0;"><strong>Issued To:</strong></td><td style="padding: 8px; border-bottom: 1px solid #E2E8F0;">${user?.name ?? 'EcoExchange User'}</td></tr>
    <tr><td style="padding: 8px; border-bottom: 1px solid #E2E8F0;"><strong>Product:</strong></td><td style="padding: 8px; border-bottom: 1px solid #E2E8F0;">${row.productName}</td></tr>
    <tr><td style="padding: 8px; border-bottom: 1px solid #E2E8F0;"><strong>Processing Recycler:</strong></td><td style="padding: 8px; border-bottom: 1px solid #E2E8F0;">${row.recyclerName}</td></tr>
    <tr><td style="padding: 8px; border-bottom: 1px solid #E2E8F0;"><strong>Estimated Weight:</strong></td><td style="padding: 8px; border-bottom: 1px solid #E2E8F0;">${row.weightKg} kg</td></tr>
    <tr><td style="padding: 8px; border-bottom: 1px solid #E2E8F0;"><strong>Confirmed Completion:</strong></td><td style="padding: 8px; border-bottom: 1px solid #E2E8F0;">${row.completionDate}</td></tr>
  </table>
</body>
</html>`;

    const blob = new Blob([htmlContent], { type: 'text/html;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${row.certificateId}-recycling-acknowledgement.html`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);

    showToast({
      title: 'Acknowledgement downloaded',
      description: `${row.certificateId} saved (open in browser to print/save as PDF).`,
      variant: 'success',
    });
  };

  const columns: TableColumn<AcknowledgementRow>[] = [
    {
      key: 'id',
      header: 'Certificate ID',
      render: (r) => (
        <span className="inline-flex items-center gap-1.5 font-mono text-xs font-bold text-[#14532D]">
          <FileBadge2 className="h-4 w-4 text-[#16A34A]" />
          {r.certificateId}
        </span>
      ),
    },
    { key: 'product', header: 'Product', render: (r) => r.productName },
    { key: 'recycler', header: 'Recycler', render: (r) => r.recyclerName },
    {
      key: 'date',
      header: 'Completion Date',
      render: (r) => formatDate(r.completionDate),
    },
    {
      key: 'type',
      header: 'Type',
      render: () => <StatusBadge status="Confirmed" />,
    },
    {
      key: 'download',
      header: 'Download PDF',
      render: (r) => (
        <button
          type="button"
          onClick={() => handleDownloadAcknowledgement(r)}
          className="eco-btn-outline py-1.5 text-xs"
        >
          <Download className="h-3.5 w-3.5" />
          Download PDF
        </button>
      ),
    },
  ];

  return (
    <DashboardSectionShell
      title="Recycling Acknowledgements & Certificates"
      description="Platform-issued processing acknowledgements generated only after confirmed recycler completion."
      breadcrumbs={[
        { label: 'Overview', href: '/user/dashboard' },
        { label: 'Certificates' },
      ]}
    >
      <div className="flex items-start gap-2.5 rounded-xl border border-amber-200 bg-amber-50 p-4 text-xs text-amber-900">
        <Info className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
        <p>
          <strong>Regulatory Notice:</strong> Acknowledgements listed here are platform-issued
          records generated only after confirmed recycler processing.{' '}
          <strong>This is not an official CPCB EPR certificate.</strong>
        </p>
      </div>

      <DataTable
        columns={columns}
        data={confirmedCertificates}
        keyExtractor={(r) => r.certificateId}
        emptyTitle="No confirmed acknowledgements yet"
        emptyDescription="Acknowledgements become available once a recycler confirms processing on your order."
      />

      <div className="eco-card flex items-center justify-between p-4 text-xs text-[#64748B]">
        <span>Orders still in transit or inspection appear once recycler processing is confirmed.</span>
        <Link to="/user/orders" className="font-semibold text-[#14532D] hover:underline">
          View Order Tracking &rarr;
        </Link>
      </div>
    </DashboardSectionShell>
  );
};
