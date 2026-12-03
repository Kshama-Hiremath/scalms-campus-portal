import React, { useEffect, useState } from 'react';
import {
  Building2,
  MapPin,
  Tag,
  Plus,
  Edit2,
  CheckCircle,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext.tsx';
import { Department, Location, Category } from '../types.ts';

export const MasterDataModule: React.FC = () => {
  const { token, user } = useAuth();
  const [departments, setDepartments] = useState<Department[]>([]);
  const [locations, setLocations] = useState<Location[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [activeTab, setActiveTab] = useState<'depts' | 'locations' | 'categories'>('depts');

  const [isDeptModal, setIsDeptModal] = useState(false);
  const [newDept, setNewDept] = useState({ name: '', head: '', description: '' });

  const [isLocModal, setIsLocModal] = useState(false);
  const [newLoc, setNewLoc] = useState({ building: '', floor: '', room: '', description: '' });

  const [isCatModal, setIsCatModal] = useState(false);
  const [newCat, setNewCat] = useState({ name: '', description: '' });

  // RBAC: Only Super Admin and Asset Manager can add departments, locations, or categories
  const canManageMasterData = ['SUPER_ADMIN', 'ASSET_MANAGER'].includes(user?.role || '');

  const fetchData = async () => {
    try {
      const [resD, resL, resC] = await Promise.all([
        fetch('/api/departments', { headers: { Authorization: `Bearer ${token}` } }),
        fetch('/api/locations', { headers: { Authorization: `Bearer ${token}` } }),
        fetch('/api/categories', { headers: { Authorization: `Bearer ${token}` } }),
      ]);
      if (resD.ok) setDepartments(await resD.json());
      if (resL.ok) setLocations(await resL.json());
      if (resC.ok) setCategories(await resC.json());
    } catch (e) {
      console.error('Error fetching master data:', e);
    }
  };

  useEffect(() => {
    fetchData();
  }, [token]);

  const handleDeptSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch('/api/departments', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify(newDept),
    });
    if (res.ok) {
      setIsDeptModal(false);
      setNewDept({ name: '', head: '', description: '' });
      fetchData();
    }
  };

  const handleLocSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch('/api/locations', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify(newLoc),
    });
    if (res.ok) {
      setIsLocModal(false);
      setNewLoc({ building: '', floor: '', room: '', description: '' });
      fetchData();
    }
  };

  const handleCatSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch('/api/categories', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify(newCat),
    });
    if (res.ok) {
      setIsCatModal(false);
      setNewCat({ name: '', description: '' });
      fetchData();
    }
  };

  return (
    <div className="p-6 max-w-7xl mx-auto space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">Master Data Configuration</h1>
          <p className="text-sm text-slate-500">
            Define institutional hierarchy: Academic Departments, Campus Buildings & Rooms, and Asset Categories.
          </p>
        </div>
      </div>

      {/* Tabs */}
      <div className="border-b border-slate-200 flex space-x-6 text-sm font-medium">
        <button
          onClick={() => setActiveTab('depts')}
          className={`pb-3 border-b-2 flex items-center gap-2 ${
            activeTab === 'depts'
              ? 'border-emerald-600 text-emerald-600 font-bold'
              : 'border-transparent text-slate-500 hover:text-slate-800'
          }`}
        >
          <Building2 className="w-4 h-4" />
          Departments ({departments.length})
        </button>
        <button
          onClick={() => setActiveTab('locations')}
          className={`pb-3 border-b-2 flex items-center gap-2 ${
            activeTab === 'locations'
              ? 'border-emerald-600 text-emerald-600 font-bold'
              : 'border-transparent text-slate-500 hover:text-slate-800'
          }`}
        >
          <MapPin className="w-4 h-4" />
          Campus Locations & Rooms ({locations.length})
        </button>
        <button
          onClick={() => setActiveTab('categories')}
          className={`pb-3 border-b-2 flex items-center gap-2 ${
            activeTab === 'categories'
              ? 'border-emerald-600 text-emerald-600 font-bold'
              : 'border-transparent text-slate-500 hover:text-slate-800'
          }`}
        >
          <Tag className="w-4 h-4" />
          Asset Categories ({categories.length})
        </button>
      </div>

      {/* Tab Content: Departments */}
      {activeTab === 'depts' && (
        <div className="space-y-4">
          {canManageMasterData && (
            <div className="flex justify-end">
              <button
                onClick={() => setIsDeptModal(true)}
                className="inline-flex items-center gap-2 px-3 py-1.5 bg-emerald-600 text-white rounded-lg text-xs font-semibold hover:bg-emerald-500 transition"
              >
                <Plus className="w-3.5 h-3.5" />
                Add Department
              </button>
            </div>
          )}
          <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
            <table className="w-full text-left text-sm border-collapse">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-500 uppercase">
                  <th className="py-3 px-4">Department ID</th>
                  <th className="py-3 px-4">Department Name</th>
                  <th className="py-3 px-4">Head of Department (HOD)</th>
                  <th className="py-3 px-4">Description</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {departments.map((d) => (
                  <tr key={d.id} className="hover:bg-slate-50/60">
                    <td className="py-3 px-4 font-mono font-medium text-slate-600">DEPT-0{d.id}</td>
                    <td className="py-3 px-4 font-bold text-slate-800">{d.name}</td>
                    <td className="py-3 px-4 text-slate-700">{d.head || '-'}</td>
                    <td className="py-3 px-4 text-slate-500 text-xs">{d.description || '-'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Tab Content: Locations */}
      {activeTab === 'locations' && (
        <div className="space-y-4">
          {canManageMasterData && (
            <div className="flex justify-end">
              <button
                onClick={() => setIsLocModal(true)}
                className="inline-flex items-center gap-2 px-3 py-1.5 bg-emerald-600 text-white rounded-lg text-xs font-semibold hover:bg-emerald-500 transition"
              >
                <Plus className="w-3.5 h-3.5" />
                Add Campus Room
              </button>
            </div>
          )}
          <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
            <table className="w-full text-left text-sm border-collapse">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-500 uppercase">
                  <th className="py-3 px-4">Location ID</th>
                  <th className="py-3 px-4">Building Block</th>
                  <th className="py-3 px-4">Floor</th>
                  <th className="py-3 px-4">Room Number / Lab</th>
                  <th className="py-3 px-4">Description</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {locations.map((l) => (
                  <tr key={l.id} className="hover:bg-slate-50/60">
                    <td className="py-3 px-4 font-mono font-medium text-slate-600">LOC-{l.id}</td>
                    <td className="py-3 px-4 font-bold text-slate-800">{l.building}</td>
                    <td className="py-3 px-4 text-slate-700">{l.floor}</td>
                    <td className="py-3 px-4 font-mono text-emerald-700 font-semibold">{l.room}</td>
                    <td className="py-3 px-4 text-slate-500 text-xs">{l.description || '-'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Tab Content: Categories */}
      {activeTab === 'categories' && (
        <div className="space-y-4">
          {canManageMasterData && (
            <div className="flex justify-end">
              <button
                onClick={() => setIsCatModal(true)}
                className="inline-flex items-center gap-2 px-3 py-1.5 bg-emerald-600 text-white rounded-lg text-xs font-semibold hover:bg-emerald-500 transition"
              >
                <Plus className="w-3.5 h-3.5" />
                Add Category
              </button>
            </div>
          )}
          <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
            <table className="w-full text-left text-sm border-collapse">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-500 uppercase">
                  <th className="py-3 px-4">Category ID</th>
                  <th className="py-3 px-4">Category Name</th>
                  <th className="py-3 px-4">Description</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {categories.map((c) => (
                  <tr key={c.id} className="hover:bg-slate-50/60">
                    <td className="py-3 px-4 font-mono font-medium text-slate-600">CAT-0{c.id}</td>
                    <td className="py-3 px-4 font-bold text-slate-800">{c.name}</td>
                    <td className="py-3 px-4 text-slate-500 text-xs">{c.description || '-'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Dept Modal */}
      {isDeptModal && (
        <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-xl max-w-md w-full p-6 shadow-xl border border-slate-200 space-y-4">
            <h3 className="font-bold text-slate-900 text-lg">Add Academic Department</h3>
            <form onSubmit={handleDeptSubmit} className="space-y-3 text-sm">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Department Name *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Mechanical Engineering"
                  value={newDept.name}
                  onChange={(e) => setNewDept({ ...newDept, name: e.target.value })}
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm focus:ring-2 focus:ring-emerald-500"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Head of Department</label>
                <input
                  type="text"
                  placeholder="e.g. Dr. Ramesh Rao"
                  value={newDept.head}
                  onChange={(e) => setNewDept({ ...newDept, head: e.target.value })}
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm focus:ring-2 focus:ring-emerald-500"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setIsDeptModal(false)}
                  className="px-3 py-1.5 border rounded-lg text-xs font-semibold text-slate-600"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-3 py-1.5 bg-emerald-600 text-white rounded-lg text-xs font-semibold"
                >
                  Save Department
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Location Modal */}
      {isLocModal && (
        <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-xl max-w-md w-full p-6 shadow-xl border border-slate-200 space-y-4">
            <h3 className="font-bold text-slate-900 text-lg">Add Campus Room / Location</h3>
            <form onSubmit={handleLocSubmit} className="space-y-3 text-sm">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Building Block *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Science Block, Academic Block A"
                  value={newLoc.building}
                  onChange={(e) => setNewLoc({ ...newLoc, building: e.target.value })}
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm focus:ring-2 focus:ring-emerald-500"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Floor *</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. 2nd Floor"
                    value={newLoc.floor}
                    onChange={(e) => setNewLoc({ ...newLoc, floor: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm focus:ring-2 focus:ring-emerald-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Room / Lab *</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Lab 204"
                    value={newLoc.room}
                    onChange={(e) => setNewLoc({ ...newLoc, room: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm focus:ring-2 focus:ring-emerald-500"
                  />
                </div>
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setIsLocModal(false)}
                  className="px-3 py-1.5 border rounded-lg text-xs font-semibold text-slate-600"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-3 py-1.5 bg-emerald-600 text-white rounded-lg text-xs font-semibold"
                >
                  Save Location
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Category Modal */}
      {isCatModal && (
        <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-xl max-w-md w-full p-6 shadow-xl border border-slate-200 space-y-4">
            <h3 className="font-bold text-slate-900 text-lg">Add Asset Category</h3>
            <form onSubmit={handleCatSubmit} className="space-y-3 text-sm">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Category Name *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Networking & Telecom"
                  value={newCat.name}
                  onChange={(e) => setNewCat({ ...newCat, name: e.target.value })}
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm focus:ring-2 focus:ring-emerald-500"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setIsCatModal(false)}
                  className="px-3 py-1.5 border rounded-lg text-xs font-semibold text-slate-600"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-3 py-1.5 bg-emerald-600 text-white rounded-lg text-xs font-semibold"
                >
                  Save Category
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
