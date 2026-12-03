import React, { useEffect, useState } from 'react';
import {
  Wrench,
  Plus,
  Clock,
  AlertTriangle,
  CheckCircle,
  FileCheck,
  DollarSign,
  User,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext.tsx';
import { Asset, MaintenanceRequest } from '../types.ts';

export const MaintenanceModule: React.FC = () => {
  const { token, user } = useAuth();
  const [requests, setRequests] = useState<any[]>([]);
  const [assetsList, setAssetsList] = useState<Asset[]>([]);
  const [technicians, setTechnicians] = useState<any[]>([]);
  const [loading, setLoading] = useState<boolean>(true);

  // New Ticket Modal
  const [isTicketOpen, setIsTicketOpen] = useState<boolean>(false);
  const [newTicket, setNewTicket] = useState({
    assetId: '',
    maintenanceType: 'CORRECTIVE',
    issue: '',
    priority: 'MEDIUM',
    description: '',
    technicianId: '',
  });

  // Resolve Ticket Modal
  const [selectedTicket, setSelectedTicket] = useState<any | null>(null);

  // RBAC: Only Technicians, Asset Managers, and Super Admins can service and resolve tickets
  // Department Heads (HODs) and Faculty Staff can raise tickets and view progress, but NOT resolve maintenance work
  const canResolve = ['SUPER_ADMIN', 'TECHNICIAN', 'ASSET_MANAGER'].includes(user?.role || '');

  const [resolveForm, setResolveForm] = useState({
    status: 'RESOLVED',
    cost: '',
    partsReplaced: '',
    resolution: '',
    actionTaken: '',
  });

  const fetchData = async () => {
    try {
      setLoading(true);
      const [resReqs, resAssets, resUsers] = await Promise.all([
        fetch('/api/maintenance', { headers: { Authorization: `Bearer ${token}` } }),
        fetch('/api/assets', { headers: { Authorization: `Bearer ${token}` } }),
        fetch('/api/users', { headers: { Authorization: `Bearer ${token}` } }),
      ]);

      if (resReqs.ok) setRequests(await resReqs.json());
      if (resAssets.ok) setAssetsList(await resAssets.json());
      if (resUsers.ok) {
        const users = await resUsers.json();
        setTechnicians(users.filter((u: any) => u.role === 'TECHNICIAN' || u.role === 'ASSET_MANAGER'));
      }
    } catch (err) {
      console.error('Error fetching maintenance:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, [token]);

  const handleTicketSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await fetch('/api/maintenance', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(newTicket),
      });

      if (res.ok) {
        setIsTicketOpen(false);
        setNewTicket({
          assetId: '',
          maintenanceType: 'CORRECTIVE',
          issue: '',
          priority: 'MEDIUM',
          description: '',
          technicianId: '',
        });
        fetchData();
      } else {
        const data = await res.json();
        alert(data.error || 'Failed to raise ticket');
      }
    } catch (err) {
      console.error('Error submitting maintenance ticket:', err);
    }
  };

  const handleResolveSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedTicket) return;

    try {
      const res = await fetch(`/api/maintenance/${selectedTicket.id}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(resolveForm),
      });

      if (res.ok) {
        setSelectedTicket(null);
        setResolveForm({
          status: 'RESOLVED',
          cost: '',
          partsReplaced: '',
          resolution: '',
          actionTaken: '',
        });
        fetchData();
      } else {
        const data = await res.json();
        alert(data.error || 'Failed to resolve ticket');
      }
    } catch (err) {
      console.error('Error resolving maintenance ticket:', err);
    }
  };

  return (
    <div className="p-6 max-w-7xl mx-auto space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">Maintenance & Service Orders</h1>
          <p className="text-sm text-slate-500">
            Track corrective repairs, preventive servicing, replacement parts, and maintenance expenditures.
          </p>
        </div>
        <button
          onClick={() => setIsTicketOpen(true)}
          className="inline-flex items-center gap-2 px-4 py-2 bg-emerald-600 text-white rounded-lg text-sm font-semibold hover:bg-emerald-500 transition shadow-xs self-start"
        >
          <Plus className="w-4 h-4" />
          Raise Maintenance Ticket
        </button>
      </div>

      {/* Tickets Table */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm border-collapse">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-500 uppercase">
                <th className="py-3 px-4">Order ID</th>
                <th className="py-3 px-4">Asset</th>
                <th className="py-3 px-4">Type</th>
                <th className="py-3 px-4">Reported Issue</th>
                <th className="py-3 px-4">Priority</th>
                <th className="py-3 px-4">Assigned Tech</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4">Cost</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr>
                  <td colSpan={9} className="py-12 text-center text-slate-500">
                    Loading maintenance requests...
                  </td>
                </tr>
              ) : requests.length === 0 ? (
                <tr>
                  <td colSpan={9} className="py-12 text-center text-slate-500">
                    No ongoing or past maintenance tickets.
                  </td>
                </tr>
              ) : (
                requests.map((m) => (
                  <tr key={m.id} className="hover:bg-slate-50/60 transition">
                    <td className="py-3 px-4 font-mono font-medium text-slate-700">{m.maintenanceId}</td>
                    <td className="py-3 px-4 font-medium text-slate-900">
                      <div>{m.assetTag}</div>
                      <div className="text-xs text-slate-400">{m.assetModel}</div>
                    </td>
                    <td className="py-3 px-4 text-slate-700 font-medium">{m.maintenanceType}</td>
                    <td className="py-3 px-4 text-slate-800 text-xs">{m.issue}</td>
                    <td className="py-3 px-4">
                      <span
                        className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                          m.priority === 'CRITICAL'
                            ? 'bg-rose-100 text-rose-700'
                            : m.priority === 'HIGH'
                            ? 'bg-amber-100 text-amber-800'
                            : 'bg-slate-100 text-slate-700'
                        }`}
                      >
                        {m.priority}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-slate-700">{m.technicianName}</td>
                    <td className="py-3 px-4">
                      <span
                        className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-semibold ${
                          m.status === 'RESOLVED' || m.status === 'CLOSED'
                            ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                            : m.status === 'IN_PROGRESS'
                            ? 'bg-blue-50 text-blue-700 border border-blue-200'
                            : 'bg-amber-50 text-amber-700 border border-amber-200'
                        }`}
                      >
                        {m.status}
                      </span>
                    </td>
                    <td className="py-3 px-4 font-medium text-slate-700">
                      {m.cost ? `₹${parseFloat(m.cost).toLocaleString()}` : '-'}
                    </td>
                    <td className="py-3 px-4 text-right">
                      {m.status !== 'RESOLVED' && m.status !== 'CLOSED' ? (
                        canResolve ? (
                          <button
                            onClick={() => setSelectedTicket(m)}
                            className="px-2.5 py-1 bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold rounded-md transition"
                          >
                            Resolve & Service
                          </button>
                        ) : (
                          <span className="text-xs text-slate-400 italic">Under Servicing</span>
                        )
                      ) : (
                        <span className="text-xs text-emerald-600 font-medium">Completed</span>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* New Maintenance Ticket Modal */}
      {isTicketOpen && (
        <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-xl max-w-lg w-full p-6 shadow-xl border border-slate-200 space-y-4">
            <h3 className="font-bold text-slate-900 text-lg">Raise Equipment Maintenance Ticket</h3>
            <form onSubmit={handleTicketSubmit} className="space-y-4 text-sm">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Select Equipment *</label>
                <select
                  required
                  value={newTicket.assetId}
                  onChange={(e) => setNewTicket({ ...newTicket, assetId: e.target.value })}
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm bg-white focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500"
                >
                  <option value="">Select Asset to Service</option>
                  {assetsList.map((a) => (
                    <option key={a.id} value={a.id}>
                      {a.assetTag} - {a.model} ({a.departmentName})
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Maintenance Type</label>
                  <select
                    value={newTicket.maintenanceType}
                    onChange={(e) => setNewTicket({ ...newTicket, maintenanceType: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm bg-white focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500"
                  >
                    <option value="CORRECTIVE">Corrective (Breakdown Repair)</option>
                    <option value="PREVENTIVE">Preventive (Routine Checkup)</option>
                    <option value="EMERGENCY">Emergency Service</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Priority</label>
                  <select
                    value={newTicket.priority}
                    onChange={(e) => setNewTicket({ ...newTicket, priority: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm bg-white focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500"
                  >
                    <option value="LOW">Low</option>
                    <option value="MEDIUM">Medium</option>
                    <option value="HIGH">High</option>
                    <option value="CRITICAL">Critical</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Fault / Issue Summary *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. PSU burnt, display flickering, lens calibration error"
                  value={newTicket.issue}
                  onChange={(e) => setNewTicket({ ...newTicket, issue: e.target.value })}
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Assign Technician (Optional)</label>
                <select
                  value={newTicket.technicianId}
                  onChange={(e) => setNewTicket({ ...newTicket, technicianId: e.target.value })}
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm bg-white focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500"
                >
                  <option value="">Leave Unassigned (Open Queue)</option>
                  {technicians.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.name} ({t.designation || 'Technician'})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Detailed Symptoms</label>
                <textarea
                  rows={2}
                  value={newTicket.description}
                  onChange={(e) => setNewTicket({ ...newTicket, description: e.target.value })}
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500"
                ></textarea>
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setIsTicketOpen(false)}
                  className="px-4 py-2 border border-slate-200 rounded-lg text-sm font-semibold text-slate-600 hover:bg-slate-50 transition"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-emerald-600 text-white rounded-lg text-sm font-semibold hover:bg-emerald-500 transition shadow-xs"
                >
                  Log Maintenance Ticket
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Resolve Ticket Modal */}
      {selectedTicket && (
        <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-xl max-w-lg w-full p-6 shadow-xl border border-slate-200 space-y-4">
            <h3 className="font-bold text-slate-900 text-lg">Complete Maintenance & Service</h3>
            <p className="text-xs text-slate-500">
              Work Order: <span className="font-mono font-semibold">{selectedTicket.maintenanceId}</span> | Asset:{' '}
              {selectedTicket.assetTag}
            </p>
            <form onSubmit={handleResolveSubmit} className="space-y-4 text-sm">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Resolution Summary *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Cleaned optics, replaced 500W power supply, updated firmware"
                  value={resolveForm.resolution}
                  onChange={(e) => setResolveForm({ ...resolveForm, resolution: e.target.value })}
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Service & Parts Cost (INR)</label>
                  <input
                    type="number"
                    step="0.01"
                    placeholder="e.g. 3500"
                    value={resolveForm.cost}
                    onChange={(e) => setResolveForm({ ...resolveForm, cost: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Spare Parts Replaced</label>
                  <input
                    type="text"
                    placeholder="e.g. SMPS 550W Bronze, RAM 16GB"
                    value={resolveForm.partsReplaced}
                    onChange={(e) => setResolveForm({ ...resolveForm, partsReplaced: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Technician Action Notes</label>
                <textarea
                  rows={2}
                  placeholder="Detailed observations and bench testing outcomes"
                  value={resolveForm.actionTaken}
                  onChange={(e) => setResolveForm({ ...resolveForm, actionTaken: e.target.value })}
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500"
                ></textarea>
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setSelectedTicket(null)}
                  className="px-4 py-2 border border-slate-200 rounded-lg text-sm font-semibold text-slate-600 hover:bg-slate-50 transition"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-emerald-600 text-white rounded-lg text-sm font-semibold hover:bg-emerald-500 transition shadow-xs"
                >
                  Mark Resolved & Restore Asset to Service
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
