import React, { useEffect, useState } from 'react';
import {
  Boxes,
  Search,
  Filter,
  Plus,
  QrCode,
  Eye,
  Edit2,
  CheckCircle2,
  AlertCircle,
  Clock,
  Printer,
  X,
  FileSpreadsheet,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext.tsx';
import { Asset, Category, Department, Location } from '../types.ts';

interface AssetInventoryProps {
  onViewAsset: (assetId: string) => void;
}

export const AssetInventory: React.FC<AssetInventoryProps> = ({ onViewAsset }) => {
  const { token, user } = useAuth();
  const [assetsList, setAssetsList] = useState<Asset[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [departments, setDepartments] = useState<Department[]>([]);
  const [locations, setLocations] = useState<Location[]>([]);
  const [loading, setLoading] = useState<boolean>(true);

  // Filters
  const [search, setSearch] = useState<string>('');
  const [selectedCategory, setSelectedCategory] = useState<string>('');
  const [selectedDept, setSelectedDept] = useState<string>('');
  const [selectedStatus, setSelectedStatus] = useState<string>('');
  const [selectedCondition, setSelectedCondition] = useState<string>('');

  // Modal State for New Registration
  const [isRegisterOpen, setIsRegisterOpen] = useState<boolean>(false);
  const [selectedQrAsset, setSelectedQrAsset] = useState<Asset | null>(null);

  // New Asset Form
  const [newAsset, setNewAsset] = useState({
    serialNumber: '',
    categoryId: '',
    manufacturer: '',
    model: '',
    purchaseCost: '',
    purchaseDate: new Date().toISOString().split('T')[0],
    warrantyStart: '',
    warrantyEnd: '',
    amcStart: '',
    amcEnd: '',
    departmentId: '',
    locationId: '',
    condition: 'EXCELLENT',
    description: '',
  });

  const canRegister = ['SUPER_ADMIN', 'PROCUREMENT_OFFICER', 'ASSET_MANAGER'].includes(user?.role || '');

  const fetchData = async () => {
    try {
      setLoading(true);
      const queryParams = new URLSearchParams();
      if (search) queryParams.set('search', search);
      if (selectedCategory) queryParams.set('category', selectedCategory);
      if (selectedDept) queryParams.set('department', selectedDept);
      if (selectedStatus) queryParams.set('status', selectedStatus);
      if (selectedCondition) queryParams.set('condition', selectedCondition);

      const [resAssets, resCats, resDepts, resLocs] = await Promise.all([
        fetch(`/api/assets?${queryParams.toString()}`, { headers: { Authorization: `Bearer ${token}` } }),
        fetch('/api/categories', { headers: { Authorization: `Bearer ${token}` } }),
        fetch('/api/departments', { headers: { Authorization: `Bearer ${token}` } }),
        fetch('/api/locations', { headers: { Authorization: `Bearer ${token}` } }),
      ]);

      if (resAssets.ok) setAssetsList(await resAssets.json());
      if (resCats.ok) setCategories(await resCats.json());
      if (resDepts.ok) setDepartments(await resDepts.json());
      if (resLocs.ok) setLocations(await resLocs.json());
    } catch (err) {
      console.error('Failed to load asset inventory:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, [token, search, selectedCategory, selectedDept, selectedStatus, selectedCondition]);

  const handleRegisterSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await fetch('/api/assets', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(newAsset),
      });

      if (res.ok) {
        setIsRegisterOpen(false);
        setNewAsset({
          serialNumber: '',
          categoryId: '',
          manufacturer: '',
          model: '',
          purchaseCost: '',
          purchaseDate: new Date().toISOString().split('T')[0],
          warrantyStart: '',
          warrantyEnd: '',
          amcStart: '',
          amcEnd: '',
          departmentId: '',
          locationId: '',
          condition: 'EXCELLENT',
          description: '',
        });
        fetchData();
      } else {
        const errorData = await res.json();
        alert(errorData.error || 'Failed to register asset');
      }
    } catch (err) {
      console.error('Error submitting asset:', err);
    }
  };

  const getStatusBadge = (status: string) => {
    const map: Record<string, { bg: string; text: string; dot: string }> = {
      AVAILABLE: { bg: 'bg-emerald-50 border-emerald-200', text: 'text-emerald-700', dot: 'bg-emerald-500' },
      ALLOCATED: { bg: 'bg-blue-50 border-blue-200', text: 'text-blue-700', dot: 'bg-blue-500' },
      UNDER_MAINTENANCE: { bg: 'bg-amber-50 border-amber-200', text: 'text-amber-700', dot: 'bg-amber-500' },
      TRANSFER_PENDING: { bg: 'bg-purple-50 border-purple-200', text: 'text-purple-700', dot: 'bg-purple-500' },
      DAMAGED: { bg: 'bg-rose-50 border-rose-200', text: 'text-rose-700', dot: 'bg-rose-500' },
      RETIRED: { bg: 'bg-slate-100 border-slate-300', text: 'text-slate-600', dot: 'bg-slate-400' },
      DISPOSED: { bg: 'bg-slate-200 border-slate-400', text: 'text-slate-700', dot: 'bg-slate-600' },
    };
    const b = map[status] || { bg: 'bg-slate-50 border-slate-200', text: 'text-slate-700', dot: 'bg-slate-400' };
    return (
      <span className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-xs font-medium border ${b.bg} ${b.text}`}>
        <span className={`w-1.5 h-1.5 rounded-full ${b.dot}`}></span>
        {status.replace('_', ' ')}
      </span>
    );
  };

  const getConditionBadge = (condition: string) => {
    const colors: Record<string, string> = {
      NEW: 'bg-blue-100 text-blue-800',
      EXCELLENT: 'bg-emerald-100 text-emerald-800',
      GOOD: 'bg-teal-100 text-teal-800',
      FAIR: 'bg-amber-100 text-amber-800',
      POOR: 'bg-orange-100 text-orange-800',
      DAMAGED: 'bg-rose-100 text-rose-800',
    };
    return (
      <span className={`px-2 py-0.5 rounded text-[11px] font-semibold ${colors[condition] || 'bg-slate-100 text-slate-700'}`}>
        {condition}
      </span>
    );
  };

  return (
    <div className="p-6 max-w-7xl mx-auto space-y-5">
      {/* Header bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">Campus Asset Master Registry</h1>
          <p className="text-sm text-slate-500">
            Physical equipment inventory with barcode/QR verification, custody state, and health condition.
          </p>
        </div>
        {canRegister && (
          <button
            onClick={() => setIsRegisterOpen(true)}
            className="inline-flex items-center gap-2 px-4 py-2 bg-emerald-600 text-white rounded-lg text-sm font-semibold hover:bg-emerald-500 transition shadow-xs self-start"
          >
            <Plus className="w-4 h-4" />
            Register New Asset
          </button>
        )}
      </div>

      {/* Filter and Search Toolbar */}
      <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs space-y-3">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
          {/* Search box */}
          <div className="md:col-span-4 relative">
            <Search className="w-4 h-4 absolute left-3 top-3 text-slate-400" />
            <input
              type="text"
              placeholder="Search by Tag, Serial No, Model, Custodian..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-9 pr-3 py-2 text-sm rounded-lg border border-slate-200 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500"
            />
          </div>

          {/* Category */}
          <div className="md:col-span-2">
            <select
              value={selectedCategory}
              onChange={(e) => setSelectedCategory(e.target.value)}
              className="w-full py-2 px-3 text-sm rounded-lg border border-slate-200 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 bg-white"
            >
              <option value="">All Categories</option>
              {categories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>

          {/* Department */}
          <div className="md:col-span-2">
            <select
              value={selectedDept}
              onChange={(e) => setSelectedDept(e.target.value)}
              className="w-full py-2 px-3 text-sm rounded-lg border border-slate-200 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 bg-white"
            >
              <option value="">All Departments</option>
              {departments.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.name}
                </option>
              ))}
            </select>
          </div>

          {/* Status */}
          <div className="md:col-span-2">
            <select
              value={selectedStatus}
              onChange={(e) => setSelectedStatus(e.target.value)}
              className="w-full py-2 px-3 text-sm rounded-lg border border-slate-200 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 bg-white"
            >
              <option value="">All Statuses</option>
              <option value="AVAILABLE">Available</option>
              <option value="ALLOCATED">Allocated</option>
              <option value="UNDER_MAINTENANCE">Under Maintenance</option>
              <option value="TRANSFER_PENDING">Transfer Pending</option>
              <option value="DAMAGED">Damaged</option>
              <option value="RETIRED">Retired</option>
              <option value="DISPOSED">Disposed</option>
            </select>
          </div>

          {/* Condition */}
          <div className="md:col-span-2">
            <select
              value={selectedCondition}
              onChange={(e) => setSelectedCondition(e.target.value)}
              className="w-full py-2 px-3 text-sm rounded-lg border border-slate-200 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 bg-white"
            >
              <option value="">All Conditions</option>
              <option value="EXCELLENT">Excellent</option>
              <option value="GOOD">Good</option>
              <option value="FAIR">Fair</option>
              <option value="POOR">Poor</option>
              <option value="DAMAGED">Damaged</option>
            </select>
          </div>
        </div>
      </div>

      {/* Asset Data Table */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-sm">
            <thead>
              <tr className="bg-slate-50/80 border-b border-slate-200 text-xs font-semibold text-slate-500 uppercase tracking-wider">
                <th className="py-3 px-4">Asset Tag / ID</th>
                <th className="py-3 px-4">Equipment Model</th>
                <th className="py-3 px-4">Category</th>
                <th className="py-3 px-4">Department / Location</th>
                <th className="py-3 px-4">Custodian</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4">Condition</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr>
                  <td colSpan={8} className="py-12 text-center text-slate-500">
                    Loading asset catalog...
                  </td>
                </tr>
              ) : assetsList.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-12 text-center text-slate-500">
                    No matching campus assets found.
                  </td>
                </tr>
              ) : (
                assetsList.map((asset) => (
                  <tr key={asset.id} className="hover:bg-slate-50/60 transition-colors">
                    <td className="py-3 px-4 font-mono font-medium text-slate-800">
                      <div className="flex items-center gap-2">
                        <button
                          onClick={() => setSelectedQrAsset(asset)}
                          title="View QR Code"
                          className="p-1 text-slate-400 hover:text-emerald-600 hover:bg-emerald-50 rounded"
                        >
                          <QrCode className="w-4 h-4" />
                        </button>
                        <span>{asset.assetTag}</span>
                      </div>
                      <div className="text-[11px] text-slate-400 font-mono">{asset.serialNumber}</div>
                    </td>
                    <td className="py-3 px-4">
                      <div className="font-semibold text-slate-800">{asset.model}</div>
                      <div className="text-xs text-slate-500">{asset.manufacturer}</div>
                    </td>
                    <td className="py-3 px-4 text-slate-600">{asset.categoryName}</td>
                    <td className="py-3 px-4">
                      <div className="text-slate-800 font-medium">{asset.departmentName}</div>
                      <div className="text-xs text-slate-500">{asset.locationName}</div>
                    </td>
                    <td className="py-3 px-4">
                      <span className="text-slate-700 font-medium">
                        {asset.assignedUserName || 'Unallocated'}
                      </span>
                    </td>
                    <td className="py-3 px-4">{getStatusBadge(asset.status)}</td>
                    <td className="py-3 px-4">{getConditionBadge(asset.condition)}</td>
                    <td className="py-3 px-4 text-right">
                      <button
                        onClick={() => onViewAsset(asset.assetId)}
                        className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-semibold text-emerald-700 bg-emerald-50 hover:bg-emerald-100 rounded-md transition"
                      >
                        <Eye className="w-3.5 h-3.5" />
                        Lifecycle
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* QR Code Tag Modal */}
      {selectedQrAsset && (
        <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-xl max-w-sm w-full p-6 shadow-xl border border-slate-200 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div className="font-bold text-slate-800">Physical Asset Barcode / QR Tag</div>
              <button
                onClick={() => setSelectedQrAsset(null)}
                className="text-slate-400 hover:text-slate-600"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="flex flex-col items-center justify-center p-4 bg-slate-50 rounded-lg border border-slate-200">
              {selectedQrAsset.qrCodeUrl ? (
                <img src={selectedQrAsset.qrCodeUrl} alt="Asset QR Tag" className="w-48 h-48" />
              ) : (
                <div className="w-48 h-48 flex items-center justify-center text-xs text-slate-400">
                  QR Not generated
                </div>
              )}
              <div className="font-mono text-sm font-bold text-slate-800 mt-2">
                {selectedQrAsset.assetTag}
              </div>
              <div className="text-xs text-slate-500 font-semibold">{selectedQrAsset.model}</div>
              <div className="text-[11px] text-slate-400 font-mono mt-0.5">
                SN: {selectedQrAsset.serialNumber}
              </div>
            </div>
            <div className="text-xs text-slate-500 text-center">
              Scan this QR tag using campus handheld readers to log inspections, track allocations, or verify inventory during physical audits.
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button
                onClick={() => window.print()}
                className="w-full flex items-center justify-center gap-1.5 py-2 bg-slate-900 text-white text-xs font-semibold rounded-lg hover:bg-slate-800 transition"
              >
                <Printer className="w-4 h-4" />
                Print Asset Tag Label
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Register Asset Modal */}
      {isRegisterOpen && (
        <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4 z-50 overflow-y-auto">
          <div className="bg-white rounded-xl max-w-2xl w-full p-6 shadow-xl border border-slate-200 space-y-4 my-8">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <h3 className="font-bold text-slate-900 text-lg">Asset Registration</h3>
                <p className="text-xs text-slate-500">Record new physical equipment into the central database</p>
              </div>
              <button onClick={() => setIsRegisterOpen(false)} className="text-slate-400 hover:text-slate-600">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleRegisterSubmit} className="space-y-4 text-sm">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Manufacturer *</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Dell, HP, Cisco, Olympus"
                    value={newAsset.manufacturer}
                    onChange={(e) => setNewAsset({ ...newAsset, manufacturer: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Model Name / Number *</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. OptiPlex 7090 Tower"
                    value={newAsset.model}
                    onChange={(e) => setNewAsset({ ...newAsset, model: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Serial Number *</label>
                  <input
                    type="text"
                    required
                    placeholder="Hardware unique serial number"
                    value={newAsset.serialNumber}
                    onChange={(e) => setNewAsset({ ...newAsset, serialNumber: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm font-mono focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Category *</label>
                  <select
                    required
                    value={newAsset.categoryId}
                    onChange={(e) => setNewAsset({ ...newAsset, categoryId: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm bg-white focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500"
                  >
                    <option value="">Select Asset Category</option>
                    {categories.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Initial Department *</label>
                  <select
                    required
                    value={newAsset.departmentId}
                    onChange={(e) => setNewAsset({ ...newAsset, departmentId: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm bg-white focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500"
                  >
                    <option value="">Assign Custodian Department</option>
                    {departments.map((d) => (
                      <option key={d.id} value={d.id}>
                        {d.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Physical Location / Room *</label>
                  <select
                    required
                    value={newAsset.locationId}
                    onChange={(e) => setNewAsset({ ...newAsset, locationId: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm bg-white focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500"
                  >
                    <option value="">Select Building & Room</option>
                    {locations.map((l) => (
                      <option key={l.id} value={l.id}>
                        {l.building} - {l.room} ({l.floor})
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Purchase Cost (INR) *</label>
                  <input
                    type="number"
                    step="0.01"
                    required
                    placeholder="e.g. 65000"
                    value={newAsset.purchaseCost}
                    onChange={(e) => setNewAsset({ ...newAsset, purchaseCost: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Physical Condition</label>
                  <select
                    value={newAsset.condition}
                    onChange={(e) => setNewAsset({ ...newAsset, condition: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm bg-white focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500"
                  >
                    <option value="NEW">New (Unused)</option>
                    <option value="EXCELLENT">Excellent</option>
                    <option value="GOOD">Good</option>
                    <option value="FAIR">Fair</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Warranty Expiry Date</label>
                  <input
                    type="date"
                    value={newAsset.warrantyEnd}
                    onChange={(e) => setNewAsset({ ...newAsset, warrantyEnd: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">AMC Expiry Date</label>
                  <input
                    type="date"
                    value={newAsset.amcEnd}
                    onChange={(e) => setNewAsset({ ...newAsset, amcEnd: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Hardware Specifications / Description</label>
                <textarea
                  rows={2}
                  placeholder="Key hardware specs (CPU, RAM, Storage, Port configuration, etc.)"
                  value={newAsset.description}
                  onChange={(e) => setNewAsset({ ...newAsset, description: e.target.value })}
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500"
                ></textarea>
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setIsRegisterOpen(false)}
                  className="px-4 py-2 border border-slate-200 rounded-lg text-sm font-semibold text-slate-600 hover:bg-slate-50 transition"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-emerald-600 text-white rounded-lg text-sm font-semibold hover:bg-emerald-500 transition shadow-xs"
                >
                  Confirm Registration & Generate QR Tag
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
