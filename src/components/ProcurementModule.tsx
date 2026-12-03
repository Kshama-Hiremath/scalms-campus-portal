import React, { useEffect, useState } from 'react';
import {
  ShoppingCart,
  Plus,
  Truck,
  Building2,
  Calendar,
  FileText,
  Clock,
  CheckCircle,
  PackageCheck,
  Eye,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext.tsx';
import { Procurement, Vendor, Department } from '../types.ts';

export const ProcurementModule: React.FC = () => {
  const { token, user } = useAuth();
  const [procurements, setProcurements] = useState<any[]>([]);
  const [vendors, setVendors] = useState<Vendor[]>([]);
  const [departments, setDepartments] = useState<Department[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [isModalOpen, setIsModalOpen] = useState<boolean>(false);

  const [newPO, setNewPO] = useState({
    poNumber: '',
    vendorId: '',
    departmentId: '',
    purchaseDate: new Date().toISOString().split('T')[0],
    totalAmount: '',
    invoiceNumber: '',
    warrantyPeriodMonths: '36',
    remarks: '',
  });

  const canCreate = ['SUPER_ADMIN', 'PROCUREMENT_OFFICER'].includes(user?.role || '');

  const fetchData = async () => {
    try {
      setLoading(true);
      const [resPO, resVend, resDepts] = await Promise.all([
        fetch('/api/procurements', { headers: { Authorization: `Bearer ${token}` } }),
        fetch('/api/vendors', { headers: { Authorization: `Bearer ${token}` } }),
        fetch('/api/departments', { headers: { Authorization: `Bearer ${token}` } }),
      ]);

      if (resPO.ok) setProcurements(await resPO.json());
      if (resVend.ok) setVendors(await resVend.json());
      if (resDepts.ok) setDepartments(await resDepts.json());
    } catch (err) {
      console.error('Failed to load procurements:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, [token]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await fetch('/api/procurements', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(newPO),
      });

      if (res.ok) {
        setIsModalOpen(false);
        setNewPO({
          poNumber: '',
          vendorId: '',
          departmentId: '',
          purchaseDate: new Date().toISOString().split('T')[0],
          totalAmount: '',
          invoiceNumber: '',
          warrantyPeriodMonths: '36',
          remarks: '',
        });
        fetchData();
      } else {
        const data = await res.json();
        alert(data.error || 'Failed to create PO');
      }
    } catch (err) {
      console.error('Error creating PO:', err);
    }
  };

  const handleUpdateStatus = async (id: number, status: string) => {
    try {
      const res = await fetch(`/api/procurements/${id}/status`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ status }),
      });
      if (res.ok) fetchData();
    } catch (err) {
      console.error('Error updating status:', err);
    }
  };

  return (
    <div className="p-6 max-w-7xl mx-auto space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">Procurement & Purchase Orders</h1>
          <p className="text-sm text-slate-500">
            Manage requisition cycles: REQUESTED → APPROVED → ORDERED → RECEIVED → REGISTERED.
          </p>
        </div>
        {canCreate && (
          <button
            onClick={() => setIsModalOpen(true)}
            className="inline-flex items-center gap-2 px-4 py-2 bg-emerald-600 text-white rounded-lg text-sm font-semibold hover:bg-emerald-500 transition shadow-xs self-start"
          >
            <Plus className="w-4 h-4" />
            Create Purchase Order
          </button>
        )}
      </div>

      {/* Table */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm border-collapse">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-500 uppercase">
                <th className="py-3 px-4">PO Number</th>
                <th className="py-3 px-4">Vendor</th>
                <th className="py-3 px-4">Department</th>
                <th className="py-3 px-4">Purchase Date</th>
                <th className="py-3 px-4">Total Outlay</th>
                <th className="py-3 px-4">Invoice No</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4 text-right">Workflow Transition</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr>
                  <td colSpan={8} className="py-12 text-center text-slate-500">
                    Loading procurement records...
                  </td>
                </tr>
              ) : procurements.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-12 text-center text-slate-500">
                    No purchase orders recorded.
                  </td>
                </tr>
              ) : (
                procurements.map((p) => (
                  <tr key={p.id} className="hover:bg-slate-50/60 transition">
                    <td className="py-3 px-4 font-mono font-medium text-slate-800">
                      <div>{p.poNumber}</div>
                      <div className="text-[11px] text-slate-400 font-mono">{p.purchaseId}</div>
                    </td>
                    <td className="py-3 px-4 font-semibold text-slate-800">{p.vendorName}</td>
                    <td className="py-3 px-4 text-slate-600">{p.departmentName}</td>
                    <td className="py-3 px-4 text-slate-700">{p.purchaseDate}</td>
                    <td className="py-3 px-4 font-semibold text-slate-900">
                      ₹{parseFloat(p.totalAmount).toLocaleString()}
                    </td>
                    <td className="py-3 px-4 font-mono text-slate-600">{p.invoiceNumber || '-'}</td>
                    <td className="py-3 px-4">
                      <span
                        className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold ${
                          p.status === 'COMPLETED' || p.status === 'REGISTERED'
                            ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                            : p.status === 'RECEIVED'
                            ? 'bg-teal-50 text-teal-700 border border-teal-200'
                            : p.status === 'ORDERED'
                            ? 'bg-blue-50 text-blue-700 border border-blue-200'
                            : 'bg-amber-50 text-amber-700 border border-amber-200'
                        }`}
                      >
                        {p.status}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-right">
                      {canCreate && p.status !== 'COMPLETED' && (
                        <select
                          value={p.status}
                          onChange={(e) => handleUpdateStatus(p.id, e.target.value)}
                          className="text-xs py-1 px-2 border border-slate-200 rounded-md bg-white font-medium focus:ring-1 focus:ring-emerald-500"
                        >
                          <option value="REQUESTED">Requested</option>
                          <option value="APPROVED">Approved</option>
                          <option value="ORDERED">Ordered</option>
                          <option value="RECEIVED">Received</option>
                          <option value="REGISTERED">Registered</option>
                          <option value="COMPLETED">Completed</option>
                        </select>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-xl max-w-lg w-full p-6 shadow-xl border border-slate-200 space-y-4">
            <h3 className="font-bold text-slate-900 text-lg">Create Capital Purchase Order</h3>
            <form onSubmit={handleSubmit} className="space-y-4 text-sm">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">PO Reference Number *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. PO/2026/CSE/089"
                  value={newPO.poNumber}
                  onChange={(e) => setNewPO({ ...newPO, poNumber: e.target.value })}
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm font-mono focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Vendor *</label>
                  <select
                    required
                    value={newPO.vendorId}
                    onChange={(e) => setNewPO({ ...newPO, vendorId: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm bg-white focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500"
                  >
                    <option value="">Select Vendor</option>
                    {vendors.map((v) => (
                      <option key={v.id} value={v.id}>
                        {v.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Allocated Department *</label>
                  <select
                    required
                    value={newPO.departmentId}
                    onChange={(e) => setNewPO({ ...newPO, departmentId: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm bg-white focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500"
                  >
                    <option value="">Select Department</option>
                    {departments.map((d) => (
                      <option key={d.id} value={d.id}>
                        {d.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Total Amount (INR) *</label>
                  <input
                    type="number"
                    step="0.01"
                    required
                    placeholder="e.g. 450000"
                    value={newPO.totalAmount}
                    onChange={(e) => setNewPO({ ...newPO, totalAmount: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Invoice Number</label>
                  <input
                    type="text"
                    placeholder="e.g. INV-90218"
                    value={newPO.invoiceNumber}
                    onChange={(e) => setNewPO({ ...newPO, invoiceNumber: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm font-mono focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Remarks</label>
                <textarea
                  rows={2}
                  value={newPO.remarks}
                  onChange={(e) => setNewPO({ ...newPO, remarks: e.target.value })}
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500"
                ></textarea>
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-4 py-2 border border-slate-200 rounded-lg text-sm font-semibold text-slate-600 hover:bg-slate-50 transition"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-emerald-600 text-white rounded-lg text-sm font-semibold hover:bg-emerald-500 transition shadow-xs"
                >
                  Issue Purchase Order
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
