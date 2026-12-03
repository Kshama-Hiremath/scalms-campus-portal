import React, { useEffect, useState } from 'react';
import {
  ArrowLeftRight,
  Plus,
  CheckCircle,
  XCircle,
  Clock,
  Building2,
  MapPin,
  AlertCircle,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext.tsx';
import { Asset, Department, Location, Transfer } from '../types.ts';

export const TransferModule: React.FC = () => {
  const { token, user } = useAuth();
  const [transfers, setTransfers] = useState<any[]>([]);
  const [assetsList, setAssetsList] = useState<Asset[]>([]);
  const [departments, setDepartments] = useState<Department[]>([]);
  const [locations, setLocations] = useState<Location[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [isModalOpen, setIsModalOpen] = useState<boolean>(false);

  const [newTransfer, setNewTransfer] = useState({
    assetId: '',
    toDepartmentId: '',
    toLocationId: '',
    reason: '',
    remarks: '',
  });

  const canApprove = ['SUPER_ADMIN', 'ASSET_MANAGER', 'DEPARTMENT_HEAD'].includes(user?.role || '');

  const fetchData = async () => {
    try {
      setLoading(true);
      const [resTrans, resAssets, resDepts, resLocs] = await Promise.all([
        fetch('/api/transfers', { headers: { Authorization: `Bearer ${token}` } }),
        fetch('/api/assets', { headers: { Authorization: `Bearer ${token}` } }),
        fetch('/api/departments', { headers: { Authorization: `Bearer ${token}` } }),
        fetch('/api/locations', { headers: { Authorization: `Bearer ${token}` } }),
      ]);

      if (resTrans.ok) setTransfers(await resTrans.json());
      if (resAssets.ok) setAssetsList(await resAssets.json());
      if (resDepts.ok) setDepartments(await resDepts.json());
      if (resLocs.ok) setLocations(await resLocs.json());
    } catch (err) {
      console.error('Failed to load transfers:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, [token]);

  const handleCreateTransfer = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await fetch('/api/transfers', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(newTransfer),
      });

      if (res.ok) {
        setIsModalOpen(false);
        setNewTransfer({
          assetId: '',
          toDepartmentId: '',
          toLocationId: '',
          reason: '',
          remarks: '',
        });
        fetchData();
      } else {
        const data = await res.json();
        alert(data.error || 'Failed to submit transfer request');
      }
    } catch (err) {
      console.error('Error submitting transfer:', err);
    }
  };

  const handleAction = async (id: number, action: 'APPROVE' | 'REJECT') => {
    const promptMsg = action === 'APPROVE' ? 'Approve and relocate asset?' : 'Decline transfer request?';
    if (!confirm(promptMsg)) return;

    try {
      const res = await fetch(`/api/transfers/${id}/action`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ action }),
      });

      if (res.ok) {
        fetchData();
      } else {
        const data = await res.json();
        alert(data.error || 'Action failed');
      }
    } catch (err) {
      console.error('Error executing action:', err);
    }
  };

  return (
    <div className="p-6 max-w-7xl mx-auto space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">Inter-Departmental Asset Transfers</h1>
          <p className="text-sm text-slate-500">
            Formally reallocate laboratory equipment and IT hardware across buildings and academic departments.
          </p>
        </div>
        <button
          onClick={() => setIsModalOpen(true)}
          className="inline-flex items-center gap-2 px-4 py-2 bg-emerald-600 text-white rounded-lg text-sm font-semibold hover:bg-emerald-500 transition shadow-xs self-start"
        >
          <Plus className="w-4 h-4" />
          Request Asset Transfer
        </button>
      </div>

      {/* Transfers Table */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm border-collapse">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-500 uppercase">
                <th className="py-3 px-4">Transfer ID</th>
                <th className="py-3 px-4">Asset Tag & Model</th>
                <th className="py-3 px-4">Origin Department</th>
                <th className="py-3 px-4">Target Department</th>
                <th className="py-3 px-4">Transfer Reason</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr>
                  <td colSpan={7} className="py-12 text-center text-slate-500">
                    Loading transfer workflow register...
                  </td>
                </tr>
              ) : transfers.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-12 text-center text-slate-500">
                    No active or historical transfer requests.
                  </td>
                </tr>
              ) : (
                transfers.map((tr) => (
                  <tr key={tr.id} className="hover:bg-slate-50/60 transition">
                    <td className="py-3 px-4 font-mono font-medium text-slate-700">#TRF-{tr.id}</td>
                    <td className="py-3 px-4 font-medium text-slate-900">
                      <div>{tr.assetTag}</div>
                      <div className="text-xs text-slate-400">{tr.assetModel}</div>
                    </td>
                    <td className="py-3 px-4 text-slate-700">
                      <div>{tr.fromDepartmentName}</div>
                      <div className="text-xs text-slate-400">{tr.fromLocationName}</div>
                    </td>
                    <td className="py-3 px-4 text-emerald-700 font-medium">
                      <div>{tr.toDepartmentName}</div>
                      <div className="text-xs text-emerald-600/70">{tr.toLocationName}</div>
                    </td>
                    <td className="py-3 px-4 text-slate-600 text-xs">{tr.reason}</td>
                    <td className="py-3 px-4">
                      <span
                        className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold ${
                          tr.status === 'COMPLETED'
                            ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                            : tr.status === 'REQUESTED'
                            ? 'bg-purple-50 text-purple-700 border border-purple-200'
                            : 'bg-rose-50 text-rose-700 border border-rose-200'
                        }`}
                      >
                        {tr.status}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-right">
                      {tr.status === 'REQUESTED' && canApprove ? (
                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            onClick={() => handleAction(tr.id, 'APPROVE')}
                            className="px-2.5 py-1 bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold rounded-md transition"
                          >
                            Approve
                          </button>
                          <button
                            onClick={() => handleAction(tr.id, 'REJECT')}
                            className="px-2.5 py-1 bg-rose-50 hover:bg-rose-100 text-rose-700 text-xs font-semibold rounded-md transition"
                          >
                            Reject
                          </button>
                        </div>
                      ) : (
                        <span className="text-xs text-slate-400">{tr.status}</span>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* New Transfer Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-xl max-w-lg w-full p-6 shadow-xl border border-slate-200 space-y-4">
            <h3 className="font-bold text-slate-900 text-lg">Request Inter-Department Transfer</h3>
            <form onSubmit={handleCreateTransfer} className="space-y-4 text-sm">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Select Asset to Transfer *</label>
                <select
                  required
                  value={newTransfer.assetId}
                  onChange={(e) => setNewTransfer({ ...newTransfer, assetId: e.target.value })}
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm bg-white focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500"
                >
                  <option value="">Select Equipment</option>
                  {assetsList.map((a) => (
                    <option key={a.id} value={a.id}>
                      {a.assetTag} - {a.model} (Currently in {a.departmentName})
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Destination Department *</label>
                  <select
                    required
                    value={newTransfer.toDepartmentId}
                    onChange={(e) => setNewTransfer({ ...newTransfer, toDepartmentId: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm bg-white focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500"
                  >
                    <option value="">Select Destination</option>
                    {departments.map((d) => (
                      <option key={d.id} value={d.id}>
                        {d.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Destination Room *</label>
                  <select
                    required
                    value={newTransfer.toLocationId}
                    onChange={(e) => setNewTransfer({ ...newTransfer, toLocationId: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm bg-white focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500"
                  >
                    <option value="">Select Room</option>
                    {locations.map((l) => (
                      <option key={l.id} value={l.id}>
                        {l.building} - {l.room}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Transfer Justification / Reason *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Lab expansion requirement, semester course demand"
                  value={newTransfer.reason}
                  onChange={(e) => setNewTransfer({ ...newTransfer, reason: e.target.value })}
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Remarks</label>
                <textarea
                  rows={2}
                  value={newTransfer.remarks}
                  onChange={(e) => setNewTransfer({ ...newTransfer, remarks: e.target.value })}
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
                  Submit Transfer Request
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
