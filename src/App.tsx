import React, { useState } from 'react';
import { AuthProvider, useAuth } from './context/AuthContext.tsx';
import { Sidebar } from './components/Sidebar.tsx';
import { Dashboard } from './components/Dashboard.tsx';
import { AssetInventory } from './components/AssetInventory.tsx';
import { AssetDetail } from './components/AssetDetail.tsx';
import { AllocationModule } from './components/AllocationModule.tsx';
import { TransferModule } from './components/TransferModule.tsx';
import { MaintenanceModule } from './components/MaintenanceModule.tsx';
import { RetirementModule } from './components/RetirementModule.tsx';
import { ProcurementModule } from './components/ProcurementModule.tsx';
import { VendorDirectory } from './components/VendorDirectory.tsx';
import { ReportsModule } from './components/ReportsModule.tsx';
import { MasterDataModule } from './components/MasterDataModule.tsx';
import { AuditTrail } from './components/AuditTrail.tsx';
import { LoginScreen } from './components/LoginScreen.tsx';

import { Menu } from 'lucide-react';

const AppContent: React.FC = () => {
  const { user, loading } = useAuth();
  const [currentTab, setCurrentTab] = useState<string>('dashboard');
  const [viewingAssetId, setViewingAssetId] = useState<string | null>(null);
  const [mobileMenuOpen, setMobileMenuOpen] = useState<boolean>(false);

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-950 flex items-center justify-center">
        <div className="flex flex-col items-center space-y-3">
          <div className="w-10 h-10 border-3 border-emerald-500 border-t-transparent rounded-full animate-spin"></div>
          <div className="text-sm font-medium text-slate-400">Authenticating SCALMS terminal session...</div>
        </div>
      </div>
    );
  }

  if (!user) {
    return <LoginScreen />;
  }

  const handleSelectTab = (tab: string) => {
    setCurrentTab(tab);
    setViewingAssetId(null);
    setMobileMenuOpen(false);
  };

  const handleViewAsset = (assetId: string) => {
    setViewingAssetId(assetId);
  };

  return (
    <div className="flex h-screen w-full bg-slate-50 overflow-hidden font-sans antialiased text-slate-900">
      {/* Navigation Sidebar */}
      <Sidebar
        currentTab={currentTab}
        onSelectTab={handleSelectTab}
        mobileOpen={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
      />

      {/* Main Content Workspace */}
      <div className="flex-1 flex flex-col h-screen overflow-hidden">
        {/* Mobile Header */}
        <header className="md:hidden bg-slate-900 text-white px-4 py-3 flex items-center justify-between border-b border-slate-800 shrink-0">
          <button
            onClick={() => setMobileMenuOpen(true)}
            className="p-1.5 rounded-lg text-slate-300 hover:text-white hover:bg-slate-800"
            aria-label="Open menu"
          >
            <Menu className="w-6 h-6" />
          </button>
          <div className="text-sm font-bold tracking-wide flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse"></span>
            SCALMS BMSIT
          </div>
          <div className="text-xs font-mono text-emerald-400 bg-emerald-950/80 px-2 py-0.5 rounded border border-emerald-800/60">
            {user.role.replace('_', ' ')}
          </div>
        </header>

        <main className="flex-1 overflow-y-auto overflow-x-hidden">
          {viewingAssetId ? (
            <AssetDetail assetId={viewingAssetId} onBack={() => setViewingAssetId(null)} />
          ) : (
            <>
              {currentTab === 'dashboard' && <Dashboard onNavigate={handleSelectTab} />}
              {currentTab === 'assets' && <AssetInventory onViewAsset={handleViewAsset} />}
              {currentTab === 'procurement' && <ProcurementModule />}
              {currentTab === 'allocations' && <AllocationModule />}
              {currentTab === 'transfers' && <TransferModule />}
              {currentTab === 'maintenance' && <MaintenanceModule />}
              {currentTab === 'retirement' && <RetirementModule />}
              {currentTab === 'vendors' && <VendorDirectory />}
              {currentTab === 'reports' && <ReportsModule />}
              {currentTab === 'master_data' && <MasterDataModule />}
              {currentTab === 'audit' && <AuditTrail />}
            </>
          )}
        </main>
      </div>
    </div>
  );
};

export default function App() {
  return (
    <AuthProvider>
      <AppContent />
    </AuthProvider>
  );
}
