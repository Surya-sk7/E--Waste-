import React from 'react';
import { Award, Download, Info } from 'lucide-react';
import { DashboardSectionShell } from '../../components/common/DashboardSectionShell';
import { DataTable, TableColumn } from '../../components/common/DataTable';
import { StatusBadge } from '../../components/common/StatusBadge';
import { useRecyclerPortal } from '../../contexts/RecyclerPortalContext';
import { useToast } from '../../hooks/useToast';
import { RecyclerAcknowledgementCertificate } from '../../types';
import { formatDate } from '../../utils/formatters';

export const RecyclerCertificatesPage: React.FC = () => {
  const { certificates } = useRecyclerPortal();
  const { showToast } = useToast();

  const handleDownloadPdf = (cert: RecyclerAcknowledgementCertificate) => {
    const html = `<!doctype html>
<html>
<head><meta charset="utf-8"><title>${cert.certificateNumber} — EcoExchange AI</title></head>
<body style="font-family: Inter, Arial, sans-serif; padding: 40px; color: #1E293B; max-width: 720px; margin: auto;">
  <h1 style="color: #14532D;">EcoExchange AI — Platform Recycling Acknowledgement</h1>
  <p style="background: #FFFBEB; border: 1px solid #FDE68A; color: #92400E; padding: 12px; border-radius: 8px; font-size: 13px;">
    <strong>Disclaimer:</strong> This is a platform-issued acknowledgement for a completed EcoExchange AI transaction. It is <strong>NOT</strong> a government-issued or CPCB EPR certificate.
  </p>
  <table style="width: 100%; border-collapse: collapse; margin-top: 24px; font-size: 14px;">
    <tr><td style="padding: 8px; border-bottom: 1px solid #E2E8F0;"><strong>Certificate Number:</strong></td><td style="padding: 8px; border-bottom: 1px solid #E2E8F0;">${cert.certificateNumber}</td></tr>
    <tr><td style="padding: 8px; border-bottom: 1px solid #E2E8F0;"><strong>Order Number:</strong></td><td style="padding: 8px; border-bottom: 1px solid #E2E8F0;">${cert.orderNumber}</td></tr>
    <tr><td style="padding: 8px; border-bottom: 1px solid #E2E8F0;"><strong>Product &amp; Category:</strong></td><td style="padding: 8px; border-bottom: 1px solid #E2E8F0;">${cert.productName} (${cert.productCategory})</td></tr>
    <tr><td style="padding: 8px; border-bottom: 1px solid #E2E8F0;"><strong>Quantity / Measured Weight:</strong></td><td style="padding: 8px; border-bottom: 1px solid #E2E8F0;">${cert.quantityOrWeight}</td></tr>
    <tr><td style="padding: 8px; border-bottom: 1px solid #E2E8F0;"><strong>Processing Type:</strong></td><td style="padding: 8px; border-bottom: 1px solid #E2E8F0;">${cert.processingType}</td></tr>
    <tr><td style="padding: 8px; border-bottom: 1px solid #E2E8F0;"><strong>Completion Date:</strong></td><td style="padding: 8px; border-bottom: 1px solid #E2E8F0;">${cert.completionDate}</td></tr>
    <tr><td style="padding: 8px; border-bottom: 1px solid #E2E8F0;"><strong>Recycler Details:</strong></td><td style="padding: 8px; border-bottom: 1px solid #E2E8F0;">${cert.recyclerName} (${cert.recyclerRegNo}) — ${cert.recyclerAddress}</td></tr>
  </table>
</body>
</html>`;
    const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${cert.certificateNumber}-acknowledgement.html`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);

    showToast({
      title: 'Acknowledgement downloaded',
      description: `${cert.certificateNumber} saved (open in browser to print or Save as PDF).`,
      variant: 'success',
    });
  };

  const columns: TableColumn<RecyclerAcknowledgementCertificate>[] = [
    {
      key: 'cert',
      header: 'Certificate No.',
      render: (r) => (
        <span className="inline-flex items-center gap-1.5 font-mono text-xs font-bold text-[#14532D]">
          <Award className="h-4 w-4 text-[#16A34A]" />
          {r.certificateNumber}
        </span>
      ),
    },
    { key: 'order', header: 'Order No.', render: (r) => <span className="font-mono text-xs">{r.orderNumber}</span> },
    { key: 'cat', header: 'Category', render: (r) => r.productCategory },
    { key: 'qty', header: 'Qty / Weight', render: (r) => r.quantityOrWeight },
    { key: 'type', header: 'Processing Type', render: (r) => <StatusBadge status={r.processingType} tone="green" /> },
    { key: 'date', header: 'Completion Date', render: (r) => formatDate(r.completionDate) },
    {
      key: 'recycler',
      header: 'Recycler Details',
      render: (r) => (
        <div className="text-xs">
          <p className="font-semibold text-[#1E293B]">{r.recyclerName}</p>
          <p className="text-[#64748B]">{r.recyclerRegNo}</p>
        </div>
      ),
    },
    {
      key: 'dl',
      header: 'PDF',
      render: (r) => (
        <button
          type="button"
          onClick={() => handleDownloadPdf(r)}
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
      title="Certificate Management"
      description="Platform-issued processing acknowledgements for confirmed completed orders."
      breadcrumbs={[
        { label: 'Overview', href: '/recycler/dashboard' },
        { label: 'Certificates' },
      ]}
    >
      <div className="flex items-start gap-2.5 rounded-xl border border-amber-200 bg-amber-50 p-4 text-xs text-amber-900">
        <Info className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
        <p>
          <strong>Important Notice:</strong> These certificates are{' '}
          <strong>platform-issued processing acknowledgements</strong> generated when you confirm
          order completion in Processing Management. Do not represent them as government-issued
          or official CPCB EPR certificates.
        </p>
      </div>

      <DataTable
        columns={columns}
        data={certificates}
        keyExtractor={(r) => r.certificateNumber}
        emptyTitle="No acknowledgements generated yet"
        emptyDescription="Confirm processing completion in Processing Management to issue an acknowledgement."
      />
    </DashboardSectionShell>
  );
};
