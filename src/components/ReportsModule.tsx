import React, { useEffect, useState } from 'react';
import {
  BarChart3,
  Download,
  FileSpreadsheet,
  Printer,
  Calendar,
  Building2,
  Wrench,
  DollarSign,
  Boxes,
  FileText,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext.tsx';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';

export const ReportsModule: React.FC = () => {
  const { token } = useAuth();
  const [reportType, setReportType] = useState<string>('inventory');
  const [reportData, setReportData] = useState<{ title: string; data: any[]; totalExpenditure?: string } | null>(null);
  const [loading, setLoading] = useState<boolean>(false);

  const reportOptions = [
    { id: 'inventory', label: '1. Master Asset Inventory Register', desc: 'Complete catalog of all campus assets with tags, serials, and locations.' },
    { id: 'department-wise', label: '2. Department-wise Asset Valuation', desc: 'Financial valuation and total inventory counts grouped per academic department.' },
    { id: 'location-wise', label: '3. Location & Room Density', desc: 'Distribution of physical assets across campus blocks, labs, and lecture halls.' },
    { id: 'procurement', label: '4. Capital Procurement & PO Outlay', desc: 'Purchase orders, vendor disbursements, and capital equipment acquisitions.' },
    { id: 'maintenance', label: '5. Maintenance & Repair History', desc: 'Complete log of corrective, preventive, and breakdown service orders.' },
    { id: 'maintenance-cost', label: '6. Maintenance Cost & Parts Expenditure', desc: 'Total repair expenditure, parts replaced, and technician service costs.' },
    { id: 'warranty-expiry', label: '7. Equipment Warranty Expiry Register', desc: 'Upcoming and active OEM warranty cover across all computing and lab equipment.' },
    { id: 'amc-expiry', label: '8. Annual Maintenance Contract (AMC) Schedule', desc: 'Vendor AMC schedules, annual maintenance agreements, and renewal dates.' },
    { id: 'transfers', label: '9. Inter-Departmental Asset Transfers', desc: 'Historic log of asset relocations across faculties and campus facilities.' },
    { id: 'retirements', label: '10. Condemnation & Scrap Disposal Report', desc: 'Decommissioned equipment, condemnation review results, and scrap salvage values.' },
  ];

  const fetchReport = async (type: string) => {
    try {
      setLoading(true);
      const res = await fetch(`/api/reports/${type}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.ok) {
        const json = await res.json();
        setReportData(json);
      }
    } catch (err) {
      console.error('Failed to load report data:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchReport(reportType);
  }, [reportType, token]);

  const exportCSV = () => {
    if (!reportData || !reportData.data || reportData.data.length === 0) return;
    const headers = Object.keys(reportData.data[0]);
    const csvRows = [headers.join(',')];

    for (const row of reportData.data) {
      const values = headers.map((h) => {
        const val = row[h] ?? '';
        return `"${String(val).replace(/"/g, '""')}"`;
      });
      csvRows.push(values.join(','));
    }

    const blob = new Blob([csvRows.join('\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', `SCALMS_${reportType}_${new Date().toISOString().split('T')[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const exportPDF = () => {
    if (!reportData || !reportData.data || reportData.data.length === 0) return;
    const doc = new jsPDF('landscape');

    doc.setFontSize(14);
    doc.text('Smart Campus Asset Lifecycle Management System (SCALMS)', 14, 15);
    doc.setFontSize(10);
    doc.text(`${reportData.title} • Generated on ${new Date().toLocaleString()}`, 14, 22);

    const headers = Object.keys(reportData.data[0]);
    const rows = reportData.data.map((item) => headers.map((h) => String(item[h] ?? '')));

    autoTable(doc, {
      head: [headers],
      body: rows,
      startY: 28,
      theme: 'grid',
      styles: { fontSize: 8, cellPadding: 2 },
      headStyles: { fillColor: [15, 23, 42], textColor: [255, 255, 255] },
    });

    doc.save(`SCALMS_${reportType}_${new Date().toISOString().split('T')[0]}.pdf`);
  };

  return (
    <div className="p-6 max-w-7xl mx-auto space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">Institutional Audit & Asset Reports</h1>
          <p className="text-sm text-slate-500">
            Generate 10 standard university asset registers, compliance summaries, and financial ledger exports.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={exportCSV}
            className="inline-flex items-center gap-1.5 px-3 py-2 bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 text-xs font-semibold rounded-lg shadow-2xs transition"
          >
            <FileSpreadsheet className="w-4 h-4 text-emerald-600" />
            Export CSV
          </button>
          <button
            onClick={exportPDF}
            className="inline-flex items-center gap-1.5 px-3 py-2 bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold rounded-lg shadow-2xs transition"
          >
            <Download className="w-4 h-4" />
            Export PDF Report
          </button>
        </div>
      </div>

      {/* Report Selector Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2.5">
        {reportOptions.map((opt) => {
          const isSelected = reportType === opt.id;
          return (
            <button
              key={opt.id}
              onClick={() => setReportType(opt.id)}
              className={`p-3 text-left rounded-xl border transition flex flex-col justify-between ${
                isSelected
                  ? 'bg-emerald-50/80 border-emerald-500/50 shadow-xs'
                  : 'bg-white border-slate-200 hover:border-slate-300'
              }`}
            >
              <div className="font-semibold text-xs text-slate-800 line-clamp-1">{opt.label}</div>
              <div className="text-[11px] text-slate-500 line-clamp-2 mt-1">{opt.desc}</div>
            </button>
          );
        })}
      </div>

      {/* Display Report Header */}
      {reportData && (
        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs flex items-center justify-between">
          <div>
            <h2 className="text-base font-bold text-slate-900">{reportData.title}</h2>
            <p className="text-xs text-slate-500">
              Total records listed: <span className="font-semibold text-slate-800">{reportData.data?.length || 0}</span>
              {reportData.totalExpenditure && (
                <span className="ml-3 font-semibold text-emerald-700">
                  Total Expenditure: ₹{parseFloat(reportData.totalExpenditure).toLocaleString()}
                </span>
              )}
            </p>
          </div>
        </div>
      )}

      {/* Report Table */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
        <div className="overflow-x-auto max-h-[550px]">
          {loading ? (
            <div className="py-16 text-center text-slate-500 text-sm">Compiling institutional data records...</div>
          ) : !reportData || !reportData.data || reportData.data.length === 0 ? (
            <div className="py-16 text-center text-slate-500 text-sm">No records available for this query.</div>
          ) : (
            <table className="w-full text-left text-xs border-collapse">
              <thead className="sticky top-0 bg-slate-100 border-b border-slate-200 text-slate-700 uppercase font-semibold">
                <tr>
                  {Object.keys(reportData.data[0]).map((h) => (
                    <th key={h} className="py-3 px-4">
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {reportData.data.map((row, idx) => (
                  <tr key={idx} className="hover:bg-slate-50/70 transition">
                    {Object.keys(row).map((h) => (
                      <td key={h} className="py-2.5 px-4 text-slate-700">
                        {String(row[h] ?? '')}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </div>
  );
};
