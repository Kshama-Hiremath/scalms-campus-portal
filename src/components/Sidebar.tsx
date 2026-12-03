import React from 'react';
import {
  LayoutDashboard,
  Boxes,
  ShoppingCart,
  Building2,
  MapPin,
  Tag,
  Truck,
  ArrowLeftRight,
  Wrench,
  Archive,
  BarChart3,
  ShieldCheck,
  Users,
  LogOut,
  ChevronRight,
  Radio,
  X,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext.tsx';
import { UserRole } from '../types.ts';

interface SidebarProps {
  currentTab: string;
  onSelectTab: (tab: string) => void;
  mobileOpen?: boolean;
  onCloseMobile?: () => void;
}

export const Sidebar: React.FC<SidebarProps> = ({ currentTab, onSelectTab, mobileOpen = false, onCloseMobile }) => {
  const { user, logout, switchDemoRole } = useAuth();

  const role = user?.role || 'STAFF';

  const menuItems = [
    { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard, roles: ['SUPER_ADMIN', 'PROCUREMENT_OFFICER', 'ASSET_MANAGER', 'TECHNICIAN', 'DEPARTMENT_HEAD', 'STAFF'] },
    { id: 'assets', label: 'Asset Inventory', icon: Boxes, roles: ['SUPER_ADMIN', 'PROCUREMENT_OFFICER', 'ASSET_MANAGER', 'TECHNICIAN', 'DEPARTMENT_HEAD', 'STAFF'] },
    { id: 'procurement', label: 'Procurement (POs)', icon: ShoppingCart, roles: ['SUPER_ADMIN', 'PROCUREMENT_OFFICER', 'ASSET_MANAGER'] },
    { id: 'allocations', label: 'Allocations', icon: Users, roles: ['SUPER_ADMIN', 'ASSET_MANAGER', 'DEPARTMENT_HEAD'] },
    { id: 'transfers', label: 'Transfers', icon: ArrowLeftRight, roles: ['SUPER_ADMIN', 'ASSET_MANAGER', 'DEPARTMENT_HEAD', 'STAFF'] },
    { id: 'maintenance', label: 'Maintenance Work', icon: Wrench, roles: ['SUPER_ADMIN', 'TECHNICIAN', 'ASSET_MANAGER', 'DEPARTMENT_HEAD', 'STAFF'] },
    { id: 'retirement', label: 'Retirement & Disposal', icon: Archive, roles: ['SUPER_ADMIN', 'ASSET_MANAGER', 'DEPARTMENT_HEAD'] },
    { id: 'vendors', label: 'Vendor Directory', icon: Truck, roles: ['SUPER_ADMIN', 'PROCUREMENT_OFFICER', 'ASSET_MANAGER'] },
    { id: 'reports', label: 'Reports & Exports', icon: BarChart3, roles: ['SUPER_ADMIN', 'ASSET_MANAGER', 'PROCUREMENT_OFFICER', 'DEPARTMENT_HEAD'] },
    { id: 'master_data', label: 'Depts & Locations', icon: Building2, roles: ['SUPER_ADMIN', 'ASSET_MANAGER'] },
    { id: 'audit', label: 'Audit Trail', icon: ShieldCheck, roles: ['SUPER_ADMIN', 'ASSET_MANAGER'] },
  ];

  const visibleItems = menuItems.filter((item) => item.roles.includes(role));

  const demoRoles: { label: string; role: UserRole }[] = [
    { label: 'Admin', role: 'SUPER_ADMIN' },
    { label: 'Procurement', role: 'PROCUREMENT_OFFICER' },
    { label: 'Asset Mgr', role: 'ASSET_MANAGER' },
    { label: 'Technician', role: 'TECHNICIAN' },
    { label: 'HOD CSE', role: 'DEPARTMENT_HEAD' },
    { label: 'Faculty Staff', role: 'STAFF' },
  ];

  return (
    <>
      {/* Mobile Backdrop */}
      {mobileOpen && (
        <div
          onClick={onCloseMobile}
          className="fixed inset-0 z-40 bg-slate-950/70 backdrop-blur-xs md:hidden"
          aria-hidden="true"
        />
      )}

      <aside
        className={`fixed md:static inset-y-0 left-0 z-50 w-64 bg-slate-900 text-slate-100 flex flex-col h-screen shrink-0 border-r border-slate-800 select-none transform transition-transform duration-200 ease-in-out md:translate-x-0 ${
          mobileOpen ? 'translate-x-0 shadow-2xl' : '-translate-x-full md:translate-x-0'
        }`}
      >
        {/* Brand Header */}
        <div className="p-4 border-b border-slate-800 flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 rounded-lg bg-emerald-600 flex items-center justify-center font-bold text-white shadow-md shadow-emerald-900/40">
              <Boxes className="w-6 h-6" />
            </div>
            <div>
              <div className="font-bold text-sm text-slate-100 tracking-wide">SCALMS CAMPUS</div>
              <div className="text-[11px] text-emerald-400 font-medium">BMSIT Asset Portal</div>
            </div>
          </div>
          {onCloseMobile && (
            <button
              onClick={onCloseMobile}
              className="p-1 rounded text-slate-400 hover:text-white md:hidden hover:bg-slate-800"
              aria-label="Close menu"
            >
              <X className="w-5 h-5" />
            </button>
          )}
        </div>

        {/* Navigation */}
        <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-1">
          <div className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider px-3 mb-2">
            Core Lifecycle
          </div>
          {visibleItems.map((item) => {
            const Icon = item.icon;
            const isActive = currentTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => {
                  onSelectTab(item.id);
                  if (onCloseMobile) onCloseMobile();
                }}
                className={`w-full flex items-center justify-between px-3 py-2.5 rounded-lg text-sm font-medium transition-colors ${
                  isActive
                    ? 'bg-emerald-600/20 text-emerald-300 border border-emerald-500/30'
                    : 'text-slate-300 hover:bg-slate-800/80 hover:text-white'
                }`}
              >
                <div className="flex items-center space-x-3">
                  <Icon className={`w-4 h-4 ${isActive ? 'text-emerald-400' : 'text-slate-400'}`} />
                  <span>{item.label}</span>
                </div>
                {isActive && <ChevronRight className="w-4 h-4 text-emerald-400" />}
              </button>
            );
          })}
        </nav>

      {/* Quick Role Switcher for seamless testing */}
      <div className="p-3 border-t border-slate-800 bg-slate-950/60">
        <div className="flex items-center justify-between mb-2">
          <span className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider flex items-center gap-1.5">
            <Radio className="w-3 h-3 text-emerald-400 animate-pulse" />
            Switch Active Persona
          </span>
        </div>
        <div className="grid grid-cols-3 gap-1.5">
          {demoRoles.map((r) => (
            <button
              key={r.role}
              onClick={() => switchDemoRole(r.role)}
              title={`Switch to ${r.role}`}
              className={`text-[11px] py-1 px-1.5 rounded truncate text-center transition-all ${
                role === r.role
                  ? 'bg-emerald-600 text-white font-semibold'
                  : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
              }`}
            >
              {r.label}
            </button>
          ))}
        </div>
      </div>

      {/* User Footer */}
      <div className="p-3 border-t border-slate-800 flex items-center justify-between bg-slate-950/80">
        <div className="flex items-center space-x-2.5 overflow-hidden">
          <div className="w-8 h-8 rounded-full bg-slate-700 flex items-center justify-center text-xs font-bold text-slate-200 shrink-0">
            {user?.name ? user.name.charAt(0).toUpperCase() : 'U'}
          </div>
          <div className="overflow-hidden">
            <div className="text-xs font-semibold text-slate-200 truncate">{user?.name}</div>
            <div className="text-[10px] text-emerald-400 font-mono truncate">{user?.role}</div>
          </div>
        </div>
        <button
          onClick={logout}
          title="Sign Out"
          className="p-1.5 text-slate-400 hover:text-rose-400 hover:bg-slate-800 rounded transition-colors"
        >
          <LogOut className="w-4 h-4" />
        </button>
      </div>
      </aside>
    </>
  );
};
