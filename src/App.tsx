import { Routes, Route } from 'react-router-dom';
import MainLayout from './components/layout/MainLayout';
import Login from './pages/Login';
import ResetPasswordPage from './pages/ResetPasswordPage';
import PendingApprovalPage from './pages/PendingApprovalPage';
import CommunitySelector from './pages/CommunitySelector';
import Dashboard from './pages/Dashboard';
import { useAuth } from './context/AuthContext';
import IncidentList from './pages/incidents/IncidentList';
import IncidentForm from './pages/incidents/IncidentForm';
import IncidentDetail from './pages/incidents/IncidentDetail';
import ProviderList from './pages/providers/ProviderList';
import MaintenanceList from './pages/maintenance/MaintenanceList';
import ContractList from './pages/contracts/ContractList';
import PropertyList from './pages/properties/PropertyList';
import OwnerList from './pages/owners/OwnerList';
import MyProfilePage from './pages/profile/MyProfilePage';
import FeesPage from './pages/financial/FeesPage';
import ExpensesPage from './pages/financial/ExpensesPage';
import BudgetPage from './pages/financial/BudgetPage';
import DocumentsPage from './pages/docs/DocumentsPage';
import BoardPage from './pages/communication/BoardPage';
import CalendarPage from './pages/calendar/CalendarPage';
import SettingsPage from './pages/admin/SettingsPage';
import AnalysisPage from './pages/financial/AnalysisPage';
import CommunitiesPage from './pages/admin/CommunitiesPage';
import SecurityPage from './pages/settings/SecurityPage';

function App() {
  const { isAuthenticated, selectedCommunityId, user, isLoading, isPasswordRecovery } = useAuth();

  if (isLoading) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
      </div>
    );
  }

  if (isPasswordRecovery) {
    return <ResetPasswordPage />;
  }

  const isPendingOrRejected = user?.estado === 'pendiente' || user?.estado === 'rechazado';

  if (isAuthenticated && !isPendingOrRejected && !selectedCommunityId && user?.communities && user.communities.length > 1) {
    return <CommunitySelector />;
  }

  return (
    <Routes>
      <Route path="/login" element={<Login initialMode="login" />} />
      <Route path="/registro" element={<Login initialMode="register" />} />
      <Route path="/recuperar-contrasena" element={<Login initialMode="forgot" />} />
      <Route path="/reset-password" element={<ResetPasswordPage />} />
      <Route
        path="/select-community"
        element={isAuthenticated && isPendingOrRejected ? <PendingApprovalPage /> : <CommunitySelector />}
      />

      <Route path="/" element={<MainLayout />}>
        <Route index element={<Dashboard />} />

        {/* Incidents & Maintenance */}
        <Route path="incidencias" element={<IncidentList />} />
        <Route path="incidencias/nueva" element={<IncidentForm />} />
        <Route path="incidencias/:id" element={<IncidentDetail />} />
        <Route path="proveedores" element={<ProviderList />} />
        <Route path="mantenimiento" element={<MaintenanceList />} />
        <Route path="contratos" element={<ContractList />} />


        {/* Properties */}
        <Route path="viviendas" element={<PropertyList />} />

        {/* Owners */}
        <Route path="propietarios" element={<OwnerList />} />
        <Route path="mi-perfil" element={<MyProfilePage />} />

        {/* Financial */}
        <Route path="cuotas" element={<FeesPage />} />
        <Route path="gastos" element={<ExpensesPage />} />
        <Route path="presupuestos" element={<BudgetPage />} />
        <Route path="analisis" element={<AnalysisPage />} />

        <Route path="admin/comunidades" element={<CommunitiesPage />} />
        <Route path="seguridad" element={<SecurityPage />} />
        {/* Docs & Comm */}
        <Route path="documentos" element={<DocumentsPage />} />
        <Route path="tablon" element={<BoardPage />} />
        <Route path="calendario" element={<CalendarPage />} />
        <Route path="configuracion" element={<SettingsPage />} />

        {/* Compatibility Aliases for legacy notification links */}
        <Route path="incidents" element={<IncidentList />} />
        <Route path="incidents/:id" element={<IncidentDetail />} />
        <Route path="fees" element={<FeesPage />} />
        <Route path="documents" element={<DocumentsPage />} />
        <Route path="comunicacion" element={<BoardPage />} />

        {/* Fallback */}
        <Route path="*" element={<div className="p-8 text-slate-500">Módulo en construcción...</div>} />
      </Route>
    </Routes>
  );
}

export default App;
