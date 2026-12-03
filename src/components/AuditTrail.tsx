import React, { useEffect, useState } from 'react';
import { ShieldCheck, Clock, User, Filter } from 'lucide-react';
import { useAuth } from '../context/AuthContext.tsx';
import { AuditLog } from '../types.ts';

export const AuditTrail: React.FC = () => {
  const { token } = useAuth();
  const [logs, setLogs] = useState<AuditLog[]>([]);
  const [loading, setLoading] = useState<boolean>(true);

  useEffect(() => {
    async function fetchAudit() {
      try {
        setLoading(true);
        const res = await fetch('/api/audit', {
          headers: { Authorization: `Bearer ${token}` },
        });
        if (res.ok) {
          setLogs(await res.json());
        }
      } catch (err) {
        console.error('Error fetching audit logs:', err);
      } finally {
        setLoading(false);
      }
    }
    fetchAudit();
  }, [token]);

  return (
    <div className="p-6 max-w-7xl mx-auto space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900 tracking-tight">Institutional Audit & Compliance Trail</h1>
        <p className="text-sm text-slate-500">
          Append-only immutable system event log recording all asset creations, transfers, repairs, and role delegations.
        </p>
      </div>

      <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
        <div className="overflow-x-auto max-h-[650px]">
          <table className="w-full text-left text-xs border-collapse">
            <thead className="sticky top-0 bg-slate-50 border-b border-slate-200 font-semibold text-slate-600 uppercase">
              <tr>
                <th className="py-3 px-4">Timestamp</th>
                <th className="py-3 px-4">Operator</th>
                <th className="py-3 px-4">Action</th>
                <th className="py-3 px-4">Entity & Reference</th>
                <th className="py-3 px-4">Previous State</th>
                <th className="py-3 px-4">Committed State</th>
                <th className="py-3 px-4">IP Address</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr>
                  <td colSpan={7} className="py-12 text-center text-slate-500">
                    Loading audit stream...
                  </td>
                </tr>
              ) : logs.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-12 text-center text-slate-500">
                    No audit records found.
                  </td>
                </tr>
              ) : (
                logs.map((log) => (
                  <tr key={log.id} className="hover:bg-slate-50/60 font-mono">
                    <td className="py-3 px-4 text-slate-500 font-sans">
                      {new Date(log.createdAt).toLocaleString()}
                    </td>
                    <td className="py-3 px-4 font-sans font-medium text-slate-900">
                      <div>{log.userName}</div>
                      <div className="text-[10px] text-slate-400 font-mono">{log.userRole || 'SYSTEM'}</div>
                    </td>
                    <td className="py-3 px-4 font-semibold text-emerald-700">{log.action}</td>
                    <td className="py-3 px-4 text-slate-700">
                      {log.entity}: <span className="text-slate-900 font-bold">{log.entityId}</span>
                    </td>
                    <td className="py-3 px-4 text-slate-400 font-sans">{log.oldValue || '-'}</td>
                    <td className="py-3 px-4 text-slate-800 font-sans font-medium">{log.newValue || '-'}</td>
                    <td className="py-3 px-4 text-slate-400 text-[11px]">{log.ipAddress || '127.0.0.1'}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
