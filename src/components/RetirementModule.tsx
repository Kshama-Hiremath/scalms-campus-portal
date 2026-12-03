import React, { useEffect, useState } from 'react';
import {
  Archive,
  Plus,
  CheckCircle,
  AlertTriangle,
  DollarSign,
  FileText,
  Clock,
  Trash2,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext.tsx';
import { Asset, Retirement } from '../types.ts';

export const RetirementModule: React.FC = () => {
  const { token, user } = useAuth();
  const [retirements, setRetirements] = useState<any[]>([]);
  const [assetsList, setAssetsList] = useState<Asset[]>([]);
  const [loading, setLoading] = useState<boolean>(true);

  const [isModalOpen, setIsModalOpen] = useState<boolean>(false);
  const [newRet, setNewRet] = useState({
    assetId: '',
    reason: 'OBSOLETE',
    remarks: '',
  });

  const [selectedRet, setSelectedRet] = useState<any | null>(null);
  const [actionType, setActionType] = useState<'APPROVE_RETIREMENT' | 'RECORD_DISPOSAL'>('APPROVE_RETIREMENT');
  const [actionForm, setActionForm] = useState({
    finalCondition: 'POOR',
    disposalMethod: 'Certified E-Waste Recycler',
    disposalValue: '0',
    remarks: '',
  });

  const canAction = ['SUPER_ADMIN', 'ASSET_MANAGER'].includes(user?.role || '');

  const fetchData = async () => {
    try {
      setLoading(true);
      const [resRet, resAssets] = await Promise.all([
        fetch('/api/retirements', { headers: { Authorization: `Bearer ${token}` } }),
        fetch('/api/assets', { headers: { Authorization: `Bearer ${token}` } }),
      ]);

      if (resRet.ok) setRetirements(await resRet.json());
      if (resAssets.ok) {
        const all = await resAssets.json();
        // Only assets not yet retired/disposed
        setAssetsList(all.filter((a: any) => a.status !== 'RETIRED' && a.status !== 'DISPOSED'));
      }
    } catch (err) {
      console.error('Error loading retirements:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, [token]);

  const handleCreateSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await fetch('/api/retirements', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(newRet),
      });

      if (res.ok) {
        setIsModalOpen(false);
        setNewRet({ assetId: '', reason: 'OBSOLETE', remarks: '' });
        fetchData();
      } else {
        const data = await res.json();
        alert(data.error || 'Failed to initiate retirement');
      }
    } catch (err) {
      console.error('Error submitting retirement:', err);
    }
  };

  const handleActionSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedRet) return;

    try {
      const res = await fetch(`/api/retirements/${selectedRet.id}/action`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          action: actionType,
          ...actionForm,
        }),
      });

      if (res.ok) {
        setSelectedRet(null);
        fetchData();
      } else {
        const data = await res.json();
        alert(data.error || 'Action failed');
      }
    } catch (err) {
      console.error('Error submitting action:', err);
    }
  };

  return (
    <div className="p-6 max-w-7xl mx-auto space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">Asset Retirement & Disposal</h1>
          <p className="text-sm text-slate-500">
            Decommission end-of-life hardware, record condemnation committee reviews, and log scrap/recycling salvage revenues.
          </p>
        </div>
        <button
          onClick={() => setIsModalOpen(true)}
          className="inline-flex items-center gap-2 px-4 py-2 bg-emerald-600 text-white rounded-lg text-sm font-semibold hover:bg-emerald-500 transition shadow-xs self-start"
        >
          <Plus className="w-4 h-4" />
          Propose Asset Condemnation
        </button>
      </div>

      {/* Table */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm border-collapse">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-500 uppercase">
                <th className="py-3 px-4">Case ID</th>
                <th className="py-3 px-4">Asset Tag & Model</th>
                <th className="py-3 px-4">Condemnation Reason</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4">Disposal Method</th>
                <th className="py-3 px-4">Scrap Salvage Value</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr>
                  <td colSpan={7} className="py-12 text-center text-slate-500">
                    Loading decommissioning register...
                  </td>
                </tr>
              ) : retirements.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-12 text-center text-slate-500">
                    No active condemnation or disposal records.
                  </td>
                </tr>
              ) : (
                retirements.map((r) => (
                  <tr key={r.id} className="hover:bg-slate-50/60 transition">
                    <td className="py-3 px-4 font-mono font-medium text-slate-700">#RET-{r.id}</td>
                    <td className="py-3 px-4 font-medium text-slate-900">
                      <div>{r.assetTag}</div>
                      <div className="text-xs text-slate-400">{r.assetModel}</div>
                    </td>
                    <td className="py-3 px-4 text-slate-700">{r.reason}</td>
                    <td className="py-3 px-4">
                      <span
                        className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold ${
                          r.status === 'DISPOSED'
                            ? 'bg-slate-200 text-slate-800'
                            : r.status === 'RETIRED'
                            ? 'bg-amber-100 text-amber-800'
                            : 'bg-purple-100 text-purple-700'
                        }`}
                      >
                        {r.status}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-slate-600">{r.disposalMethod || 'Awaiting Disposal'}</td>
                    <td className="py-3 px-4 font-medium text-emerald-700">
                      {r.disposalValue && parseFloat(r.disposalValue) > 0 ? `₹${parseFloat(r.disposalValue).toLocaleString()}` : '-'}
                    </td>
                    <td className="py-3 px-4 text-right">
                      {r.status === 'RETIREMENT_REQUESTED' && canAction && (
                        <button
                          onClick={() => {
                            setSelectedRet(r);
                            setActionType('APPROVE_RETIREMENT');
                          }}
                          className="px-2.5 py-1 bg-amber-600 hover:bg-amber-500 text-white text-xs font-semibold rounded-md transition"
                        >
                          Approve Retirement
                        </button>
                      )}
                      {r.status === 'RETIRED' && canAction && (
                        <button
                          onClick={() => {
                            setSelectedRet(r);
                            setActionType('RECORD_DISPOSAL');
                          }}
                          className="px-2.5 py-1 bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold rounded-md transition"
                        >
                          Record Disposal / Scrap
                        </button>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Propose Retirement Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-xl max-w-lg w-full p-6 shadow-xl border border-slate-200 space-y-4">
            <h3 className="font-bold text-slate-900 text-lg">Propose Asset for Decommissioning</h3>
            <form onSubmit={handleCreateSubmit} className="space-y-4 text-sm">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Select Asset *</label>
                <select
                  required
                  value={newRet.assetId}
                  onChange={(e) => setNewRet({ ...newRet, assetId: e.target.value })}
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm bg-white focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500"
                >
                  <option value="">Select Equipment</option>
                  {assetsList.map((a) => (
                    <option key={a.id} value={a.id}>
                      {a.assetTag} - {a.model} ({a.condition})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Reason for Condemnation</label>
                <select
                  value={newRet.reason}
                  onChange={(e) => setNewRet({ ...newRet, reason: e.target.value })}
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm bg-white focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500"
                >
                  <option value="OBSOLETE">Technologically Obsolete / End of Life</option>
                  <option value="BEYOND_ECONOMIC_REPAIR">Beyond Economic Repair (BER)</option>
                  <option value="DAMAGED">Severely Damaged in Laboratory Incident</option>
                  <option value="HAZARDOUS">Hazardous / Unsafe for Student Operation</option>
                  <option value="REPLACED">Replaced by Newer Generation Equipment</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Inspection Committee Remarks</label>
                <textarea
                  rows={2}
                  placeholder="Justification or committee review meeting reference"
                  value={newRet.remarks}
                  onChange={(e) => setNewRet({ ...newRet, remarks: e.target.value })}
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
                  Initiate Condemnation Review
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Action Modal (Approve or Record Disposal) */}
      {selectedRet && (
        <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-xl max-w-lg w-full p-6 shadow-xl border border-slate-200 space-y-4">
            <h3 className="font-bold text-slate-900 text-lg">
              {actionType === 'APPROVE_RETIREMENT' ? 'Approve Equipment Retirement' : 'Record Asset Disposal & Salvage'}
            </h3>
            <form onSubmit={handleActionSubmit} className="space-y-4 text-sm">
              {actionType === 'APPROVE_RETIREMENT' ? (
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Final Assessed Condition</label>
                  <select
                    value={actionForm.finalCondition}
                    onChange={(e) => setActionForm({ ...actionForm, finalCondition: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm bg-white focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500"
                  >
                    <option value="POOR">Poor</option>
                    <option value="DAMAGED">Damaged / Non-functional</option>
                    <option value="FAIR">Fair (Scrap / Salvageable)</option>
                  </select>
                </div>
              ) : (
                <>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">Disposal Method</label>
                    <select
                      value={actionForm.disposalMethod}
                      onChange={(e) => setActionForm({ ...actionForm, disposalMethod: e.target.value })}
                      className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm bg-white focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500"
                    >
                      <option value="Certified E-Waste Recycler">Certified E-Waste Recycler</option>
                      <option value="Public Auction">Public Auction / Tender</option>
                      <option value="Donation to Rural School">Donation to Rural School</option>
                      <option value="Buyback Exchange">Vendor Buyback Exchange</option>
                      <option value="Scrap Yard Metal Salvage">Scrap Yard Metal Salvage</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">Salvage / Scrap Revenue (INR)</label>
                    <input
                      type="number"
                      step="0.01"
                      value={actionForm.disposalValue}
                      onChange={(e) => setActionForm({ ...actionForm, disposalValue: e.target.value })}
                      className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500"
                    />
                  </div>
                </>
              )}

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Approval Notes / Certificate ID</label>
                <textarea
                  rows={2}
                  value={actionForm.remarks}
                  onChange={(e) => setActionForm({ ...actionForm, remarks: e.target.value })}
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500"
                ></textarea>
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setSelectedRet(null)}
                  className="px-4 py-2 border border-slate-200 rounded-lg text-sm font-semibold text-slate-600 hover:bg-slate-50 transition"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-emerald-600 text-white rounded-lg text-sm font-semibold hover:bg-emerald-500 transition shadow-xs"
                >
                  Confirm Execution
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
