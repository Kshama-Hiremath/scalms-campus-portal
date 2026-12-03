import React, { useEffect, useState } from 'react';
import {
  Users,
  Plus,
  CheckCircle2,
  Calendar,
  Building2,
  MapPin,
  Clock,
  ArrowRight,
  RotateCcw,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext.tsx';
import { Asset, User, Department, Location } from '../types.ts';

export const AllocationModule: React.FC = () => {
  const { token, user } = useAuth();
  const [allocations, setAllocations] = useState<any[]>([]);
  const [availableAssets, setAvailableAssets] = useState<Asset[]>([]);
  const [usersList, setUsersList] = useState<User[]>([]);
  const [departments, setDepartments] = useState<Department[]>([]);
  const [locations, setLocations] = useState<Location[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [isModalOpen, setIsModalOpen] = useState<boolean>(false);

  // New allocation payload
  const [newAlloc, setNewAlloc] = useState({
    assetId: '',
    userId: '',
    departmentId: '',
    locationId: '',
    expectedReturnDate: '',
    notes: '',
  });

  // RBAC: Only Super Admin and Asset Manager can issue allocations or process returns
  const canManageAllocations = ['SUPER_ADMIN', 'ASSET_MANAGER'].includes(user?.role || '');

  const fetchData = async () => {
    try {
      setLoading(true);
      const [resAlloc, resAssets, resUsers, resDepts, resLocs] = await Promise.all([
        fetch('/api/allocations', { headers: { Authorization: `Bearer ${token}` } }),
        fetch('/api/assets?status=AVAILABLE', { headers: { Authorization: `Bearer ${token}` } }),
        fetch('/api/users', { headers: { Authorization: `Bearer ${token}` } }),
        fetch('/api/departments', { headers: { Authorization: `Bearer ${token}` } }),
        fetch('/api/locations', { headers: { Authorization: `Bearer ${token}` } }),
      ]);

      if (resAlloc.ok) setAllocations(await resAlloc.json());
      if (resAssets.ok) setAvailableAssets(await resAssets.json());
      if (resUsers.ok) setUsersList(await resUsers.json());
      if (resDepts.ok) setDepartments(await resDepts.json());
      if (resLocs.ok) setLocations(await resLocs.json());
    } catch (err) {
      console.error('Failed to load allocations:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, [token]);

  const handleAllocateSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await fetch('/api/allocations', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(newAlloc),
      });

      if (res.ok) {
        setIsModalOpen(false);
        setNewAlloc({
          assetId: '',
          userId: '',
          departmentId: '',
          locationId: '',
          expectedReturnDate: '',
          notes: '',
        });
        fetchData();
      } else {
        const data = await res.json();
        alert(data.error || 'Failed to allocate asset');
      }
    } catch (err) {
      console.error('Error allocating:', err);
    }
  };

  const handleReturnAsset = async (allocId: number) => {
    if (!confirm('Confirm return of this asset to central inventory?')) return;
    try {
      const res = await fetch(`/api/allocations/${allocId}/return`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.ok) {
        fetchData();
      } else {
        const data = await res.json();
        alert(data.error || 'Failed to return asset');
      }
    } catch (err) {
      console.error('Error returning asset:', err);
    }
  };

  const userMap = new Map(usersList.map((u) => [u.id, u.name]));
  const deptMap = new Map(departments.map((d) => [d.id, d.name]));
  const locMap = new Map(locations.map((l) => [l.id, `${l.building} - ${l.room}`]));

  return (
    <div className="p-6 max-w-7xl mx-auto space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">Asset Allocation & Custody</h1>
          <p className="text-sm text-slate-500">
            Issue available campus assets to faculty, researchers, or departmental laboratories with return schedules.
          </p>
        </div>
        {canManageAllocations && (
          <button
            onClick={() => setIsModalOpen(true)}
            className="inline-flex items-center gap-2 px-4 py-2 bg-emerald-600 text-white rounded-lg text-sm font-semibold hover:bg-emerald-500 transition shadow-xs self-start"
          >
            <Plus className="w-4 h-4" />
            Issue / Allocate Equipment
          </button>
        )}
      </div>

      {/* Allocations Table */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm border-collapse">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-500 uppercase">
                <th className="py-3 px-4">Allocation ID</th>
                <th className="py-3 px-4">Asset ID</th>
                <th className="py-3 px-4">Custodian</th>
                <th className="py-3 px-4">Department & Room</th>
                <th className="py-3 px-4">Allocated Date</th>
                <th className="py-3 px-4">Expected Return</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr>
                  <td colSpan={8} className="py-12 text-center text-slate-500">
                    Loading allocation register...
                  </td>
                </tr>
              ) : allocations.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-12 text-center text-slate-500">
                    No active or historical allocations found.
                  </td>
                </tr>
              ) : (
                allocations.map((alloc) => (
                  <tr key={alloc.id} className="hover:bg-slate-50/60 transition">
                    <td className="py-3 px-4 font-mono font-medium text-slate-700">#ALC-{alloc.id}</td>
                    <td className="py-3 px-4 font-mono font-medium text-slate-900">Asset #{alloc.assetId}</td>
                    <td className="py-3 px-4 font-medium text-slate-800">
                      {alloc.userId ? userMap.get(alloc.userId) || 'Faculty Custody' : 'Dept Pool'}
                    </td>
                    <td className="py-3 px-4 text-slate-600">
                      <div>{deptMap.get(alloc.departmentId)}</div>
                      <div className="text-xs text-slate-400">{locMap.get(alloc.locationId)}</div>
                    </td>
                    <td className="py-3 px-4 text-slate-700">{alloc.allocationDate}</td>
                    <td className="py-3 px-4 text-slate-700">
                      {alloc.expectedReturnDate ? (
                        <span className="flex items-center gap-1">
                          <Calendar className="w-3.5 h-3.5 text-slate-400" />
                          {alloc.expectedReturnDate}
                        </span>
                      ) : (
                        <span className="text-slate-400">Permanent</span>
                      )}
                    </td>
                    <td className="py-3 px-4">
                      <span
                        className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold ${
                          alloc.status === 'ACTIVE'
                            ? 'bg-blue-50 text-blue-700 border border-blue-200'
                            : 'bg-slate-100 text-slate-600'
                        }`}
                      >
                        {alloc.status}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-right">
                      {alloc.status === 'ACTIVE' ? (
                        canManageAllocations ? (
                          <button
                            onClick={() => handleReturnAsset(alloc.id)}
                            className="inline-flex items-center gap-1 px-2.5 py-1 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold rounded-md transition"
                          >
                            <RotateCcw className="w-3.5 h-3.5 text-slate-500" />
                            Return Asset
                          </button>
                        ) : (
                          <span className="text-xs text-slate-400 italic">In Custody</span>
                        )
                      ) : (
                        <span className="text-xs text-emerald-600 font-medium">Returned</span>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Allocation Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-xl max-w-lg w-full p-6 shadow-xl border border-slate-200 space-y-4">
            <h3 className="font-bold text-slate-900 text-lg">Issue Asset to Custodian</h3>
            <form onSubmit={handleAllocateSubmit} className="space-y-4 text-sm">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Select Available Asset *</label>
                <select
                  required
                  value={newAlloc.assetId}
                  onChange={(e) => {
                    const aId = e.target.value;
                    const a = availableAssets.find((item) => String(item.id) === aId);
                    setNewAlloc({
                      ...newAlloc,
                      assetId: aId,
                      departmentId: a ? String(a.departmentId) : newAlloc.departmentId,
                      locationId: a ? String(a.locationId) : newAlloc.locationId,
                    });
                  }}
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm bg-white focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500"
                >
                  <option value="">Select Asset from Available Stock</option>
                  {availableAssets.map((a) => (
                    <option key={a.id} value={a.id}>
                      {a.assetTag} - {a.manufacturer} {a.model} ({a.condition})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Designated Custodian (Faculty / Staff)</label>
                <select
                  value={newAlloc.userId}
                  onChange={(e) => setNewAlloc({ ...newAlloc, userId: e.target.value })}
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm bg-white focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500"
                >
                  <option value="">Department Shared Custody (No single individual)</option>
                  {usersList.map((u) => (
                    <option key={u.id} value={u.id}>
                      {u.name} ({u.role} - {u.designation || 'Staff'})
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Department *</label>
                  <select
                    required
                    value={newAlloc.departmentId}
                    onChange={(e) => setNewAlloc({ ...newAlloc, departmentId: e.target.value })}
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

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Location Room *</label>
                  <select
                    required
                    value={newAlloc.locationId}
                    onChange={(e) => setNewAlloc({ ...newAlloc, locationId: e.target.value })}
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
                <label className="block text-xs font-semibold text-slate-700 mb-1">Expected Return Date (Leave empty if permanent)</label>
                <input
                  type="date"
                  value={newAlloc.expectedReturnDate}
                  onChange={(e) => setNewAlloc({ ...newAlloc, expectedReturnDate: e.target.value })}
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Operational Purpose / Notes</label>
                <textarea
                  rows={2}
                  placeholder="e.g. Assigned for AI Lab project research"
                  value={newAlloc.notes}
                  onChange={(e) => setNewAlloc({ ...newAlloc, notes: e.target.value })}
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
                  Confirm Allocation
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
