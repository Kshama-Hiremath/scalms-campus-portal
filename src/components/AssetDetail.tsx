import React, { useEffect, useState } from 'react';
import {
  ArrowLeft,
  QrCode,
  Calendar,
  DollarSign,
  ShieldCheck,
  Building2,
  MapPin,
  User,
  Wrench,
  ArrowLeftRight,
  Archive,
  Clock,
  Printer,
  FileText,
  AlertTriangle,
  History,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext.tsx';

interface AssetDetailProps {
  assetId: string;
  onBack: () => void;
}

export const AssetDetail: React.FC<AssetDetailProps> = ({ assetId, onBack }) => {
  const { token, user } = useAuth();
  const [assetData, setAssetData] = useState<any>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [activeTab, setActiveTab] = useState<'timeline' | 'allocations' | 'transfers' | 'maintenance'>('timeline');

  useEffect(() => {
    async function loadAsset() {
      try {
        setLoading(true);
        const res = await fetch(`/api/assets/${assetId}`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        if (res.ok) {
          const data = await res.json();
          setAssetData(data);
        }
      } catch (err) {
        console.error('Error fetching asset details:', err);
      } finally {
        setLoading(false);
      }
    }
    loadAsset();
  }, [assetId, token]);

  if (loading || !assetData) {
    return (
      <div className="p-8 flex items-center justify-center min-h-[400px]">
        <div className="w-8 h-8 border-3 border-emerald-600 border-t-transparent rounded-full animate-spin"></div>
      </div>
    );
  }

  const {
    assetTag,
    serialNumber,
    model,
    manufacturer,
    category,
    department,
    location,
    assignedUser,
    condition,
    status,
    purchaseCost,
    purchaseDate,
    warrantyEnd,
    amcEnd,
    description,
    qrCodeUrl,
    timeline,
    allocations,
    transfers,
    maintenanceRequests,
  } = assetData;

  return (
    <div className="p-6 max-w-7xl mx-auto space-y-6">
      {/* Top Breadcrumb & Action Header */}
      <div className="flex items-center justify-between">
        <button
          onClick={onBack}
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 hover:text-slate-900 bg-white px-3 py-1.5 rounded-lg border border-slate-200 shadow-2xs transition"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to Asset Registry
        </button>

        <button
          onClick={() => window.print()}
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-700 bg-white px-3 py-1.5 rounded-lg border border-slate-200 shadow-2xs hover:bg-slate-50 transition"
        >
          <Printer className="w-4 h-4" />
          Print Asset Sheet
        </button>
      </div>

      {/* Asset Identity Card */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-xs p-6">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="flex items-start gap-4">
            {qrCodeUrl ? (
              <img
                src={qrCodeUrl}
                alt="Asset QR"
                className="w-24 h-24 p-1 rounded-lg border border-slate-200 bg-slate-50 shrink-0"
              />
            ) : (
              <div className="w-24 h-24 rounded-lg bg-slate-100 flex items-center justify-center text-slate-400">
                <QrCode className="w-8 h-8" />
              </div>
            )}
            <div>
              <div className="flex items-center gap-2">
                <span className="text-xs font-mono font-bold bg-slate-100 text-slate-700 px-2 py-0.5 rounded">
                  {assetTag}
                </span>
                <span className="text-xs font-medium text-slate-400 font-mono">SN: {serialNumber}</span>
              </div>
              <h1 className="text-2xl font-bold text-slate-900 mt-1">
                {manufacturer} {model}
              </h1>
              <p className="text-xs text-slate-500 mt-0.5">
                {category?.name} • Purchased on {purchaseDate}
              </p>
              <div className="flex flex-wrap items-center gap-2 mt-3">
                <span className="px-2.5 py-1 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
                  Status: {status}
                </span>
                <span className="px-2.5 py-1 rounded-full text-xs font-semibold bg-slate-100 text-slate-700">
                  Condition: {condition}
                </span>
                {warrantyEnd && (
                  <span className="text-xs text-slate-500 flex items-center gap-1">
                    <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
                    Warranty End: {warrantyEnd}
                  </span>
                )}
              </div>
            </div>
          </div>

          {/* Quick specs pill */}
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 text-xs border-t lg:border-t-0 lg:border-l border-slate-100 pt-4 lg:pt-0 lg:pl-6">
            <div>
              <span className="text-slate-400 block">Department</span>
              <span className="font-semibold text-slate-800">{department?.name || 'Unassigned'}</span>
            </div>
            <div>
              <span className="text-slate-400 block">Location</span>
              <span className="font-semibold text-slate-800">
                {location ? `${location.building}, ${location.room}` : 'Central Stores'}
              </span>
            </div>
            <div>
              <span className="text-slate-400 block">Active Custodian</span>
              <span className="font-semibold text-slate-800">{assignedUser?.name || 'In Store Pool'}</span>
            </div>
            <div>
              <span className="text-slate-400 block">Capital Cost</span>
              <span className="font-semibold text-slate-800">₹{parseFloat(purchaseCost).toLocaleString()}</span>
            </div>
            <div>
              <span className="text-slate-400 block">AMC Expiry</span>
              <span className="font-semibold text-slate-800">{amcEnd || 'None'}</span>
            </div>
          </div>
        </div>

        {description && (
          <div className="mt-4 pt-4 border-t border-slate-100 text-xs text-slate-600">
            <span className="font-semibold text-slate-800">Hardware Specifications: </span>
            {description}
          </div>
        )}
      </div>

      {/* Tabs */}
      <div className="border-b border-slate-200 flex space-x-6 text-sm font-medium">
        <button
          onClick={() => setActiveTab('timeline')}
          className={`pb-3 border-b-2 flex items-center gap-2 ${
            activeTab === 'timeline'
              ? 'border-emerald-600 text-emerald-600 font-bold'
              : 'border-transparent text-slate-500 hover:text-slate-800'
          }`}
        >
          <History className="w-4 h-4" />
          Full Lifecycle Timeline
        </button>
        <button
          onClick={() => setActiveTab('allocations')}
          className={`pb-3 border-b-2 flex items-center gap-2 ${
            activeTab === 'allocations'
              ? 'border-emerald-600 text-emerald-600 font-bold'
              : 'border-transparent text-slate-500 hover:text-slate-800'
          }`}
        >
          <User className="w-4 h-4" />
          Allocation History ({allocations?.length || 0})
        </button>
        <button
          onClick={() => setActiveTab('transfers')}
          className={`pb-3 border-b-2 flex items-center gap-2 ${
            activeTab === 'transfers'
              ? 'border-emerald-600 text-emerald-600 font-bold'
              : 'border-transparent text-slate-500 hover:text-slate-800'
          }`}
        >
          <ArrowLeftRight className="w-4 h-4" />
          Department Transfers ({transfers?.length || 0})
        </button>
        <button
          onClick={() => setActiveTab('maintenance')}
          className={`pb-3 border-b-2 flex items-center gap-2 ${
            activeTab === 'maintenance'
              ? 'border-emerald-600 text-emerald-600 font-bold'
              : 'border-transparent text-slate-500 hover:text-slate-800'
          }`}
        >
          <Wrench className="w-4 h-4" />
          Maintenance Log ({maintenanceRequests?.length || 0})
        </button>
      </div>

      {/* Tab 1: Comprehensive Chronological Lifecycle Timeline */}
      {activeTab === 'timeline' && (
        <div className="bg-white rounded-xl border border-slate-200 shadow-xs p-6">
          <h2 className="text-base font-bold text-slate-900 mb-4">Complete Audit & Lifecycle Journal</h2>
          {timeline?.length === 0 ? (
            <p className="text-xs text-slate-500">No lifecycle events recorded for this asset yet.</p>
          ) : (
            <div className="relative border-l-2 border-slate-200 ml-3 space-y-6">
              {timeline.map((event: any, idx: number) => (
                <div key={idx} className="relative pl-6">
                  {/* Dot */}
                  <div className="absolute -left-[9px] top-1 w-4 h-4 rounded-full border-2 border-white bg-emerald-600"></div>
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-semibold text-slate-900">{event.title}</span>
                      <span className="text-[11px] text-slate-400">
                        {new Date(event.eventDate).toLocaleString()}
                      </span>
                    </div>
                    <p className="text-xs text-slate-600 mt-1">{event.description}</p>
                    <div className="flex items-center gap-3 text-[11px] text-slate-400 mt-1">
                      {event.userName && <span>Recorded by: {event.userName}</span>}
                      {event.locationName && <span>Location: {event.locationName}</span>}
                      {event.cost && <span>Financial Impact: ₹{event.cost}</span>}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Tab 2: Allocations */}
      {activeTab === 'allocations' && (
        <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 font-semibold text-slate-500 uppercase">
                <th className="py-3 px-4">Allocation Date</th>
                <th className="py-3 px-4">Expected Return</th>
                <th className="py-3 px-4">Actual Returned</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4">Notes</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {allocations?.length === 0 ? (
                <tr>
                  <td colSpan={5} className="py-8 text-center text-slate-500">
                    No prior allocations recorded.
                  </td>
                </tr>
              ) : (
                allocations.map((a: any) => (
                  <tr key={a.id} className="hover:bg-slate-50/60">
                    <td className="py-3 px-4 font-medium text-slate-800">{a.allocationDate}</td>
                    <td className="py-3 px-4 text-slate-600">{a.expectedReturnDate || 'Indefinite'}</td>
                    <td className="py-3 px-4 text-slate-600">{a.returnedDate || 'Active Custody'}</td>
                    <td className="py-3 px-4">
                      <span
                        className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                          a.status === 'ACTIVE'
                            ? 'bg-blue-100 text-blue-700'
                            : 'bg-slate-100 text-slate-600'
                        }`}
                      >
                        {a.status}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-slate-500">{a.notes || '-'}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      )}

      {/* Tab 3: Transfers */}
      {activeTab === 'transfers' && (
        <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 font-semibold text-slate-500 uppercase">
                <th className="py-3 px-4">Transfer Date</th>
                <th className="py-3 px-4">Reason</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4">Remarks</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {transfers?.length === 0 ? (
                <tr>
                  <td colSpan={4} className="py-8 text-center text-slate-500">
                    No inter-departmental transfers recorded.
                  </td>
                </tr>
              ) : (
                transfers.map((t: any) => (
                  <tr key={t.id} className="hover:bg-slate-50/60">
                    <td className="py-3 px-4 font-medium text-slate-800">{t.transferDate || 'Pending'}</td>
                    <td className="py-3 px-4 text-slate-700">{t.reason}</td>
                    <td className="py-3 px-4">
                      <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-purple-100 text-purple-700">
                        {t.status}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-slate-500">{t.remarks || '-'}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      )}

      {/* Tab 4: Maintenance */}
      {activeTab === 'maintenance' && (
        <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 font-semibold text-slate-500 uppercase">
                <th className="py-3 px-4">Work Order</th>
                <th className="py-3 px-4">Type</th>
                <th className="py-3 px-4">Issue / Failure</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4">Resolution & Cost</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {maintenanceRequests?.length === 0 ? (
                <tr>
                  <td colSpan={5} className="py-8 text-center text-slate-500">
                    No repair or maintenance tickets logged.
                  </td>
                </tr>
              ) : (
                maintenanceRequests.map((m: any) => (
                  <tr key={m.id} className="hover:bg-slate-50/60">
                    <td className="py-3 px-4 font-mono font-medium text-slate-800">{m.maintenanceId}</td>
                    <td className="py-3 px-4 font-semibold text-slate-700">{m.maintenanceType}</td>
                    <td className="py-3 px-4 text-slate-800">{m.issue}</td>
                    <td className="py-3 px-4">
                      <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-amber-100 text-amber-800">
                        {m.status}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-slate-600">
                      <div>{m.resolution || 'Service in progress'}</div>
                      {m.cost && <div className="text-[11px] text-emerald-700 font-semibold">Cost: ₹{m.cost}</div>}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};
