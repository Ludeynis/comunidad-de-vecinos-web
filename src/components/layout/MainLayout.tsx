import { useState } from 'react';
import { Outlet, Navigate, NavLink } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import NotificationDropdown from '../ui/NotificationDropdown';
import { useNotifications } from '../../context/NotificationContext';
import PendingApprovalPage from '../../pages/PendingApprovalPage';

import {
    Building2,
    LayoutDashboard,
    Calendar,
    Users,
    Home,
    Wallet,
    Receipt,
    PieChart,
    FileText,
    AlertTriangle,
    Wrench,
    MessageSquare,
    Bell,
    Settings,
    LogOut,
    Menu,
    TrendingUp,
    ShieldCheck,
    User
} from 'lucide-react';
import clsx from 'clsx';

const MainLayout = () => {
    const { user: currentUser, logout, selectedCommunityId, community } = useAuth();
    const [sidebarOpen, setSidebarOpen] = useState(true);
    const [showNotifications, setShowNotifications] = useState(false);
    const { unreadCount } = useNotifications();

    if (!currentUser) {
        return <Navigate to="/login" replace />;
    }

    if (currentUser.estado === 'pendiente' || currentUser.estado === 'rechazado') {
        return <PendingApprovalPage />;
    }

    if (!selectedCommunityId) {
        return <Navigate to="/select-community" replace />;
    }

    const role = currentUser.role;

    const MENUS = [
        {
            title: 'GENERAL',
            items: [
                { icon: LayoutDashboard, label: 'Dashboard', to: '/' },
                { icon: Calendar, label: 'Calendario', to: '/calendario' },
                { icon: Users, label: 'Propietarios', to: '/propietarios', show: ['admin', 'presidente'] },
                { icon: User, label: 'Mi Perfil', to: '/mi-perfil', show: ['propietario'] },
            ]
        },
        {
            title: 'COMUNIDAD',
            items: [
                { icon: Home, label: 'Viviendas', to: '/viviendas', show: ['admin'] },
                { icon: Building2, label: 'Comunidades', to: '/admin/comunidades', show: ['admin'] },
            ]
        },
        {
            title: 'ECONÓMICO',
            items: [
                { icon: Wallet, label: 'Cuotas', to: '/cuotas' },
                { icon: Receipt, label: 'Gastos', to: '/gastos', show: ['admin', 'presidente'] },
                { icon: PieChart, label: 'Presupuestos', to: '/presupuestos', show: ['admin'] },
                { icon: TrendingUp, label: 'Análisis', to: '/analisis', show: ['admin'] },
            ]
        },
        {
            title: 'OPERACIONES',
            items: [
                { icon: AlertTriangle, label: 'Incidencias', to: '/incidencias' },
                { icon: Wrench, label: 'Mantenimiento', to: '/mantenimiento', show: ['admin', 'presidente'] },
                { icon: Users, label: 'Proveedores', to: '/proveedores', show: ['admin', 'presidente'] },
                { icon: FileText, label: 'Contratos', to: '/contratos', show: ['admin', 'presidente'] },
            ]
        },
        {
            title: 'DOCUMENTACIÓN',
            items: [
                { icon: FileText, label: 'Documentos', to: '/documentos' },
            ]
        },
        {
            title: 'COMUNICACIÓN',
            items: [
                { icon: MessageSquare, label: 'Tablón', to: '/tablon' },
            ]
        },
        {
            title: 'ADMINISTRACIÓN',
            items: [
                { icon: Settings, label: 'Configuración', to: '/configuracion', show: ['admin'] },
                { icon: ShieldCheck, label: 'Seguridad', to: '/seguridad', show: ['admin'] },
            ]
        },
    ];

    return (
        <div className="flex h-screen bg-background">
            {/* Mobile Backdrop */}
            {sidebarOpen && (
                <div
                    className="fixed inset-0 bg-black/50 lg:hidden z-20"
                    onClick={() => setSidebarOpen(false)}
                />
            )}

            {/* Sidebar */}
            <aside
                className={clsx(
                    "fixed lg:static inset-y-0 left-0 w-64 bg-white border-r border-border transform transition-transform duration-200 ease-in-out z-30 flex flex-col",
                    sidebarOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
                )}
            >
                <div className="h-16 flex items-center px-6 border-b border-border">
                    <Building2 className="w-8 h-8 text-primary mr-3" />
                    <span className="font-bold text-lg text-slate-800">MiComunidad</span>
                </div>

                <nav className="flex-1 overflow-y-auto p-4 space-y-6">
                    {MENUS.map((section, idx) => {
                        const filteredItems = section.items.filter(item => !item.show || item.show.includes(role));
                        if (filteredItems.length === 0) return null;

                        return (
                            <div key={idx}>
                                <h3 className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-3 px-2">
                                    {section.title}
                                </h3>
                                <div className="space-y-1">
                                    {filteredItems.map((item) => (
                                        <NavLink
                                            key={item.to}
                                            to={item.to}
                                            className={({ isActive }) => clsx(
                                                "flex items-center px-3 py-2 rounded-lg text-sm font-medium transition-colors",
                                                isActive
                                                    ? "bg-primary text-white shadow-md shadow-blue-500/30"
                                                    : "text-slate-600 hover:bg-slate-50 hover:text-primary"
                                            )}
                                        >
                                            <item.icon className="w-5 h-5 mr-3" />
                                            {item.label}
                                        </NavLink>
                                    ))}
                                </div>
                            </div>
                        );
                    })}
                </nav>

                <div className="p-4 border-t border-border">
                    <div className="flex items-center p-2 rounded-lg bg-slate-50 mb-3">
                        <img src={currentUser.avatar} alt="User" className="w-10 h-10 rounded-full mr-3" />
                        <div className="overflow-hidden">
                            <p className="text-sm font-medium text-slate-900 truncate">{currentUser.name}</p>
                            <p className="text-xs text-slate-500 truncate capitalize">{currentUser.role}</p>
                        </div>
                    </div>
                    <button
                        onClick={logout}
                        className="flex items-center w-full px-3 py-2 text-sm font-medium text-red-600 rounded-lg hover:bg-red-50 transition-colors"
                    >
                        <LogOut className="w-5 h-5 mr-3" />
                        Cerrar Sesión
                    </button>
                </div>
            </aside>

            {/* Main Content */}
            <div className="flex-1 flex flex-col min-w-0">
                <header className="h-16 bg-white border-b border-border px-4 flex items-center justify-between lg:px-8">
                    <button
                        className="lg:hidden p-2 text-slate-600 hover:bg-slate-100 rounded-lg"
                        onClick={() => setSidebarOpen(!sidebarOpen)}
                    >
                        <Menu className="w-6 h-6" />
                    </button>

                    {community && (
                        <div className="hidden md:flex flex-col ml-4">
                            <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider line-clamp-1">Comunidad Activa</span>
                            <div className="flex items-center gap-2">
                                <span className="font-bold text-slate-900">{community.nombre}</span>
                                <NavLink
                                    to="/select-community"
                                    className="text-[10px] bg-slate-100 px-2 py-0.5 rounded text-slate-500 hover:bg-primary hover:text-white transition-all uppercase font-bold"
                                >
                                    Cambiar
                                </NavLink>
                            </div>
                        </div>
                    )}

                    <div className="flex items-center space-x-4 ml-auto">
                        <div className="relative">
                            <button
                                onClick={() => setShowNotifications(!showNotifications)}
                                className="relative p-2 text-slate-500 hover:bg-slate-100 rounded-full transition-colors"
                            >
                                <Bell className="w-6 h-6" />
                                {unreadCount > 0 && (
                                    <span className="absolute top-2 right-2 flex h-4 w-4 items-center justify-center rounded-full bg-red-500 text-[10px] text-white border border-white">
                                        {unreadCount > 99 ? '99+' : unreadCount}
                                    </span>
                                )}
                            </button>
                            {showNotifications && (
                                <>
                                    <div className="fixed inset-0 z-40" onClick={() => setShowNotifications(false)} />
                                    <NotificationDropdown onClose={() => setShowNotifications(false)} />
                                </>
                            )}
                        </div>
                        {role === 'admin' && (
                            <NavLink to="/configuracion" className="p-2 text-slate-500 hover:bg-slate-100 rounded-full transition-colors">
                                <Settings className="w-6 h-6" />
                            </NavLink>
                        )}
                    </div>
                </header>

                <main className="flex-1 overflow-auto p-4 lg:p-8">
                    <Outlet />
                </main>
            </div>
        </div>
    );
};

export default MainLayout;
