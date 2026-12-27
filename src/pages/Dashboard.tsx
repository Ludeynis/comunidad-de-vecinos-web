import { useState, type ComponentType } from 'react';
import { NavLink, useNavigate, type NavigateFunction } from 'react-router-dom';
import { useData } from '../context/DataContext';
import { Card } from '../components/ui/Card';
import {
    Wallet, AlertTriangle, CheckCircle2, TrendingUp, Users, Calendar, 
    ArrowUpRight, Home, Bell, MessageSquare, Clock, ShieldCheck, Plus, X, Phone, Mail, FileText, ChevronRight
} from 'lucide-react';
import { Tooltip, ResponsiveContainer, Cell, PieChart, Pie, Legend } from 'recharts';
import { format, isAfter, subMonths } from 'date-fns';
import { es } from 'date-fns/locale';
import type { Announcement, Document as CommunityDocument, Fee, Incident, Owner, User } from '../types';

// --- Reusable Components ---

interface StatCardProps {
    title: string;
    value: string | number;
    icon: ComponentType<{ className?: string }>;
    trend?: string;
    color?: string;
    subtext?: string;
    onClick?: () => void;
}

interface DashboardData {
    currentUser: (User & Partial<Owner> & { fecha_alta?: string }) | null;
    incidents: Incident[];
    fees: Fee[];
    announcements: Announcement[];
    owners: Owner[];
    documents: CommunityDocument[];
}

interface OwnerDebt {
    name: string;
    debt: number;
    id: number;
}

const StatCard = ({ title, value, icon: Icon, trend, color = "blue", subtext, onClick }: StatCardProps) => {
    const colorClasses: Record<string, string> = {
        blue: "bg-blue-50 text-blue-600",
        red: "bg-red-50 text-red-600",
        emerald: "bg-emerald-50 text-emerald-600",
        amber: "bg-amber-50 text-amber-600",
        purple: "bg-purple-50 text-purple-600",
        rose: "bg-rose-50 text-rose-600",
    };

    return (
        <Card 
            onClick={onClick}
            className={`flex items-center p-6 hover:shadow-lg transition-all border-none shadow-sm bg-white overflow-hidden relative ${onClick ? 'cursor-pointer' : ''}`}
        >
            <div className={`p-4 rounded-xl ${colorClasses[color] || colorClasses.blue} mr-4 z-10`}>
                <Icon className="w-8 h-8" />
            </div>
            <div className="z-10">
                <p className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-1">{title}</p>
                <h3 className="text-2xl font-bold text-slate-800">{value}</h3>
                {trend && (
                    <div className="flex items-center mt-1 text-xs font-bold text-emerald-600">
                        <TrendingUp className="w-3 h-3 mr-1" /> {trend}
                    </div>
                )}
                {subtext && <p className="text-xs text-slate-400 mt-1">{subtext}</p>}
            </div>
            {/* Subtle background decoration */}
            <div className={`absolute -right-4 -bottom-4 w-24 h-24 rounded-full opacity-5 ${colorClasses[color]?.split(' ')[0]}`} />
        </Card>
    );
};

const SectionTitle = ({ title, subtitle }: { title: string; subtitle?: string }) => (
    <div className="mb-4">
        <h2 className="text-lg font-bold text-slate-800">{title}</h2>
        {subtitle && <p className="text-sm text-slate-500">{subtitle}</p>}
    </div>
);

const EmptyState = ({ message }: { message: string }) => (
    <div className="flex flex-col items-center justify-center py-10 text-slate-400">
        <Clock className="w-12 h-12 mb-2 opacity-20" />
        <p className="text-sm italic">{message}</p>
    </div>
);

// --- Admin Dashboard View ---
const AdminDashboard = ({ data, navigate }: { data: DashboardData; navigate: NavigateFunction }) => {
    const { incidents, fees, owners, documents } = data;

    // 1. KPI Calculations
    const activeOwners = owners.filter((o: Owner) => o.activo !== false).length;
    
    // Open incidents (not resolved or closed)
    const openIncidentsList = incidents.filter((i: Incident) => i.estado !== 'resuelta' && i.estado !== 'cerrada');
    const urgentIncidentsCount = openIncidentsList.filter((i: Incident) => i.prioridad === 'urgente').length;

    // Financial Metrics for current month
    const currentMonth = new Date().getMonth();
    const currentYear = new Date().getFullYear();
    const monthFees = fees.filter((f: Fee & { fecha_emision?: string }) => {
        const d = new Date(f.fechaEmision || f.fecha_emision || '');
        return d.getMonth() === currentMonth && d.getFullYear() === currentYear;
    });
    
    const totalExpected = monthFees.reduce((acc: number, f: Fee) => acc + (f.importe || 0), 0);
    const totalCollected = monthFees
        .filter((f: Fee) => f.estado === 'pagada')
        .reduce((acc: number, f: Fee) => acc + (f.importe || 0), 0);
    const collectionPercentage = totalExpected > 0 ? Math.round((totalCollected / totalExpected) * 100) : 0;

    // Delinquents (Owners with overdue fees)
    const delinquentList = owners.filter((o: Owner) => {
        const oId = o.id;
        return fees.some((f: Fee & { propietario_id?: number }) => 
            (f.propietarioId === oId || f.propietario_id === oId) && 
            (f.estado === 'vencida' || (f.estado === 'pendiente' && isAfter(new Date(), new Date(f.fechaVencimiento || f.fecha_vencimiento || ''))))
        );
    });

    // 2. Alert Calculations
    const alerts = [
        ...openIncidentsList.filter((i: Incident) => i.prioridad === 'urgente').map((i: Incident) => ({
            id: `inc-${i.id}`,
            type: 'danger',
            title: 'Incidencia Urgente',
            message: i.titulo,
            link: `/incidencias/${i.id}`
        })),
        ...fees.filter((f: Fee) => {
            const dueDate = new Date(f.fechaVencimiento || f.fecha_vencimiento || '');
            const thirtyDaysAgo = subMonths(new Date(), 1);
            return f.estado === 'vencida' && !isAfter(dueDate, thirtyDaysAgo);
        }).map((f: Fee) => ({
            id: `fee-${f.id}`,
            type: 'warning',
            title: 'Cuota Vencida > 30 días',
            message: `${f.propietario_nombre || 'Propietario'} - ${f.importe}€`,
            link: '/cuotas'
        }))
    ];

    // 3. Incident Summary Data (Donut Chart)
    const incidentStats = [
        { name: 'Nueva', value: incidents.filter((i: Incident) => i.estado === 'nueva').length, color: '#ef4444' },
        { name: 'En Proceso', value: incidents.filter((i: Incident) => i.estado === 'en_proceso' || (i.estado as string) === 'en proceso').length, color: '#f59e0b' },
        { name: 'Resuelta', value: incidents.filter((i: Incident) => i.estado === 'resuelta').length, color: '#10b981' },
        { name: 'Cerrada', value: incidents.filter((i: Incident) => i.estado === 'cerrada').length, color: '#64748b' },
    ];

    // 4. Financial - Top Debtors
    const ownerDebts: OwnerDebt[] = owners.map((o: Owner) => {
        const oId = o.id;
        const totalDebt = fees
            .filter((f: Fee & { propietario_id?: number }) => (f.propietarioId === oId || f.propietario_id === oId) && (f.estado === 'vencida' || f.estado === 'pendiente'))
            .reduce((acc: number, f: Fee) => acc + (f.importe || 0), 0);
        return { name: o.nombre || `${o.nombre} ${o.apellidos}`, debt: totalDebt, id: o.id };
    }).sort((a: OwnerDebt, b: OwnerDebt) => b.debt - a.debt).filter((o: OwnerDebt) => o.debt > 0).slice(0, 3);

    // 5. Recent Activity Feed
    const activityFeed = [
        ...incidents.map((i: Incident) => ({
            id: `act-inc-${i.id}`,
            type: 'incidencia',
            title: 'Nueva incidencia reportada',
            content: i.titulo,
            user: i.creado_por_nombre || 'Usuario',
            date: new Date(i.fechaCreacion || i.fecha_creacion || '')
        })),
        ...fees.filter((f: Fee) => f.estado === 'pagada' && f.fechaPago).map((f: Fee) => ({
            id: `act-pay-${f.id}`,
            type: 'pago',
            title: 'Cuota pagada',
            content: `${f.importe}€ - ${f.concepto || 'Cuota mensual'}`,
            user: f.propietario_nombre || 'Propietario',
            date: new Date(f.fechaPago || f.fecha_pago || '')
        })),
        ...documents.map((d: CommunityDocument & { fecha_subida?: string }) => ({
            id: `act-doc-${d.id}`,
            type: 'documento',
            title: 'Nuevo documento subido',
            content: d.nombre,
            user: 'Administración',
            date: new Date(d.fecha || d.fecha_subida || '')
        }))
    ].sort((a, b) => b.date.getTime() - a.date.getTime()).slice(0, 5);

    return (
        <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
            {/* SECCIÓN 1: KPIs */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                <StatCard 
                    title="Total Propietarios" 
                    value={owners.length} 
                    icon={Users} 
                    color="blue" 
                    subtext={`${activeOwners} activos`}
                    onClick={() => navigate('/propietarios')}
                />
                <StatCard 
                    title="Incidencias Abiertas" 
                    value={openIncidentsList.length} 
                    icon={AlertTriangle} 
                    color="rose" 
                    subtext={`${urgentIncidentsCount} urgentes`}
                    onClick={() => navigate('/incidencias')}
                />
                <StatCard 
                    title="Recaudación Mes" 
                    value={`${collectionPercentage}%`} 
                    icon={Wallet} 
                    color="emerald" 
                    subtext={`${totalCollected.toLocaleString()}€ de ${totalExpected.toLocaleString()}€`}
                    onClick={() => navigate('/cuotas')}
                />
                <StatCard 
                    title="Morosos" 
                    value={delinquentList.length} 
                    icon={TrendingUp} 
                    color="amber" 
                    subtext="Ver listado"
                    onClick={() => navigate('/cuotas')}
                />
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                <div className="lg:col-span-2 space-y-8">
                    {/* SECCIÓN 2: Alertas */}
                    {alerts.length > 0 && (
                        <div className="space-y-4">
                            <SectionTitle title="Alertas Importantes" subtitle="Atención inmediata requerida" />
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                {alerts.slice(0, 4).map((alert) => (
                                    <NavLink to={alert.link} key={alert.id} className={`flex items-start p-4 rounded-xl border-l-4 shadow-sm transition-all hover:translate-x-1 ${
                                        alert.type === 'danger' ? 'bg-red-50 border-red-500 text-red-900' : 'bg-amber-50 border-amber-500 text-amber-900'
                                    }`}>
                                        <div className={`p-2 rounded-lg mr-4 ${alert.type === 'danger' ? 'bg-red-100 text-red-600' : 'bg-amber-100 text-amber-600'}`}>
                                            <Bell className="w-5 h-5" />
                                        </div>
                                        <div>
                                            <p className="text-sm font-bold">{alert.title}</p>
                                            <p className="text-xs opacity-70 mt-1">{alert.message}</p>
                                        </div>
                                    </NavLink>
                                ))}
                            </div>
                        </div>
                    )}

                    {/* SECCIÓN 3: Resumen de Incidencias */}
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                        <div className="bg-white rounded-xl p-6 min-h-[320px] shadow-sm flex flex-col items-center justify-center">
                            <h3 className="text-sm font-bold text-slate-800 mb-4 w-full text-center">Estado Global</h3>
                            <ResponsiveContainer width="100%" height={250}>
                                <PieChart>
                                    <Pie
                                        data={incidentStats}
                                        cx="50%"
                                        cy="50%"
                                        innerRadius={60}
                                        outerRadius={90}
                                        paddingAngle={3}
                                        dataKey="value"
                                    >
                                        {incidentStats.map((entry, index) => (
                                            <Cell key={`cell-${index}`} fill={entry.color} />
                                        ))}
                                    </Pie>
                                    <Tooltip />
                                    <Legend />
                                </PieChart>
                            </ResponsiveContainer>
                            <div className="grid grid-cols-2 gap-2 mt-4 w-full">
                                {incidentStats.map(stat => (
                                    <div key={stat.name} className="flex items-center text-[10px] font-medium text-slate-500">
                                        <div className="w-2 h-2 rounded-full mr-1.5" style={{ backgroundColor: stat.color }} />
                                        {stat.name}
                                    </div>
                                ))}
                            </div>
                        </div>

                        <Card className="border-none shadow-sm md:col-span-2">
                            <div className="flex justify-between items-center px-6 py-4 border-b border-slate-50">
                                <h3 className="text-sm font-bold text-slate-800">Últimas Incidencias</h3>
                                <NavLink to="/incidencias" className="text-xs font-bold text-blue-600 hover:underline">Ver todas</NavLink>
                            </div>
                            <div className="divide-y divide-slate-50">
                                {incidents.slice(0, 5).map((incidencia: Incident) => (
                                    <div 
                                        key={incidencia.id} 
                                        onClick={() => navigate(`/incidencias/${incidencia.id}`)}
                                        className="p-4 hover:bg-blue-50/30 transition-colors flex items-center justify-between cursor-pointer group"
                                    >
                                        <div className="flex items-center flex-1 min-w-0">
                                            <div className={`w-2 h-10 rounded-full mr-4 ${
                                                incidencia.prioridad === 'urgente' ? 'bg-rose-500' : 'bg-blue-400'
                                            }`} />
                                            <div className="min-w-0">
                                                <p className="text-sm font-bold text-slate-700 group-hover:text-blue-600 transition-colors">{incidencia.titulo}</p>
                                                <p className="text-[10px] text-slate-400 uppercase mt-0.5">{incidencia.creado_por_nombre}</p>
                                            </div>
                                        </div>
                                        <div className="flex items-center gap-3 ml-4">
                                            <div className="flex flex-col items-end gap-1">
                                                <span className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase ${
                                                    incidencia.estado === 'resuelta' ? 'bg-emerald-100 text-emerald-700' : 'bg-amber-100 text-amber-700'
                                                }`}>
                                                    {incidencia.estado.replace('_', ' ')}
                                                </span>
                                                <span className="text-[10px] text-slate-400">{format(new Date(incidencia.fechaCreacion || incidencia.fecha_creacion || ''), 'd MMM HH:mm')}</span>
                                            </div>
                                            <ChevronRight className="w-4 h-4 text-slate-300 group-hover:text-blue-600 group-hover:translate-x-0.5 transition-all flex-shrink-0" />
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </Card>
                    </div>

                    {/* SECCIÓN 4: Estado Financiero */}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        <Card className="border-none shadow-sm p-8 bg-gradient-to-br from-slate-900 to-slate-800 text-white overflow-hidden relative">
                            <div className="relative z-10">
                                <h3 className="text-lg font-bold mb-6">Cuentas del Mes</h3>
                                <div className="space-y-4">
                                    <div className="flex justify-between items-end pb-2 border-b border-white/10">
                                        <span className="text-xs text-white/60">Total Generado</span>
                                        <span className="text-lg font-bold">{totalExpected.toLocaleString()}€</span>
                                    </div>
                                    <div className="flex justify-between items-end pb-2 border-b border-white/10">
                                        <span className="text-xs text-secondary-400">Total Cobrado</span>
                                        <span className="text-lg font-bold text-secondary-400">+{totalCollected.toLocaleString()}€</span>
                                    </div>
                                    <div className="flex justify-between items-end border-b border-white/10 pb-2">
                                        <span className="text-xs text-rose-400">Pendiente</span>
                                        <span className="text-lg font-bold text-rose-400">{(totalExpected - totalCollected).toLocaleString()}€</span>
                                    </div>
                                </div>
                                <NavLink to="/cuotas" className="mt-8 block text-center py-2 rounded-lg bg-white/10 hover:bg-white/15 transition-colors text-xs font-bold border border-white/5">
                                    Ver todas las cuotas
                                </NavLink>
                            </div>
                            <div className="absolute -right-8 -bottom-8 w-32 h-32 bg-secondary-500/10 rounded-full blur-2xl" />
                        </Card>

                        <Card className="border-none shadow-sm" title="Top Deudores">
                            <div className="p-2 space-y-3">
                                {ownerDebts.length > 0 ? ownerDebts.map((debtor: OwnerDebt, index: number) => (
                                    <div key={debtor.id} className="flex items-center p-3 rounded-lg border border-slate-50 bg-slate-50/50">
                                        <div className="w-8 h-8 rounded-full bg-rose-100 text-rose-600 flex items-center justify-center font-bold text-xs mr-4">
                                            #{index + 1}
                                        </div>
                                        <div className="flex-1">
                                            <p className="text-sm font-bold text-slate-800">{debtor.name}</p>
                                            <p className="text-xs text-slate-500">Saldo pendiente acumulado</p>
                                        </div>
                                        <span className="text-sm font-black text-rose-600">-{debtor.debt}€</span>
                                    </div>
                                )) : <EmptyState message="No hay deudores pendientes" />}
                            </div>
                        </Card>
                    </div>
                </div>

                <div className="space-y-8">
                    {/* SECCIÓN 6: Accesos Rápidos */}
                    <div className="grid grid-cols-2 gap-4">
                        <NavLink to="/incidencias/nueva" className="flex flex-col items-center justify-center p-4 rounded-2xl bg-white border border-slate-100 shadow-sm hover:shadow-md hover:border-blue-200 transition-all group">
                            <div className="p-3 rounded-2xl bg-rose-50 text-rose-600 mb-3 group-hover:scale-110 transition-transform">
                                <Plus className="w-6 h-6" />
                            </div>
                            <span className="text-xs font-bold text-slate-700">Incidencia</span>
                        </NavLink>
                        <NavLink to="/cuotas" className="flex flex-col items-center justify-center p-4 rounded-2xl bg-white border border-slate-100 shadow-sm hover:shadow-md hover:border-blue-200 transition-all group">
                            <div className="p-3 rounded-2xl bg-emerald-50 text-emerald-600 mb-3 group-hover:scale-110 transition-transform">
                                <Wallet className="w-6 h-6" />
                            </div>
                            <span className="text-xs font-bold text-slate-700">Cuotas</span>
                        </NavLink>
                        <NavLink to="/tablon" className="flex flex-col items-center justify-center p-4 rounded-2xl bg-white border border-slate-100 shadow-sm hover:shadow-md hover:border-blue-200 transition-all group">
                            <div className="p-3 rounded-2xl bg-blue-50 text-blue-600 mb-3 group-hover:scale-110 transition-transform">
                                <Bell className="w-6 h-6" />
                            </div>
                            <span className="text-xs font-bold text-slate-700">Anuncio</span>
                        </NavLink>
                        <NavLink to="/documentos" className="flex flex-col items-center justify-center p-4 rounded-2xl bg-white border border-slate-100 shadow-sm hover:shadow-md hover:border-blue-200 transition-all group">
                            <div className="p-3 rounded-2xl bg-purple-50 text-purple-600 mb-3 group-hover:scale-110 transition-transform">
                                <MessageSquare className="w-6 h-6" />
                            </div>
                            <span className="text-xs font-bold text-slate-700">Documento</span>
                        </NavLink>
                    </div>

                    {/* SECCIÓN 5: Actividad Reciente */}
                    <Card className="border-none shadow-sm" title="Actividad Reciente">
                        <div className="space-y-6 pt-2 pb-6 px-1">
                            {activityFeed.map((activity) => (
                                <div key={activity.id} className="relative pl-8 before:absolute before:left-[11px] before:top-8 before:bottom-[-20px] before:w-[2px] before:bg-slate-100 last:before:hidden">
                                    <div className={`absolute left-0 top-1 w-6 h-6 rounded-full flex items-center justify-center z-10 ${
                                        activity.type === 'incidencia' ? 'bg-rose-100 text-rose-600' : 
                                        activity.type === 'pago' ? 'bg-emerald-100 text-emerald-600' : 'bg-blue-100 text-blue-600'
                                    }`}>
                                        {activity.type === 'incidencia' ? <AlertTriangle className="w-3 h-3" /> : 
                                         activity.type === 'pago' ? <Wallet className="w-3 h-3" /> : <Clock className="w-3 h-3" />}
                                    </div>
                                    <div>
                                        <p className="text-xs font-bold text-slate-800">{activity.title}</p>
                                        <p className="text-[10px] text-slate-500 mt-0.5">{activity.content}</p>
                                        <div className="flex items-center gap-2 mt-2">
                                            <span className="text-[9px] font-bold text-blue-600 bg-blue-50 px-1.5 py-0.5 rounded tracking-tight uppercase">{activity.user}</span>
                                            <span className="text-[9px] text-slate-300 font-medium">{format(activity.date, 'HH:mm')}</span>
                                        </div>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </Card>

                    {/* Próximas Reuniones (Extra placeholder space) */}
                    <Card className="border-none shadow-sm p-6 bg-blue-50/50 border border-blue-100/50">
                        <div className="flex items-center gap-4 mb-4">
                            <Calendar className="w-6 h-6 text-blue-600" />
                            <h3 className="text-sm font-bold text-slate-800">Próximos Eventos</h3>
                        </div>
                        <div className="space-y-3">
                            <div className="p-3 bg-white rounded-lg border border-blue-100">
                                <p className="text-xs font-bold text-blue-700">Junta Ordinaria Anual</p>
                                <p className="text-[10px] text-slate-500 mt-1">Sábado, 15 de Junio • 10:00 AM</p>
                            </div>
                        </div>
                    </Card>
                </div>
            </div>
        </div>
    );
};

// --- Presidente Dashboard View ---
const PresidenteDashboard = ({ data, navigate }: { data: DashboardData; navigate: NavigateFunction }) => {
    const { incidents, owners, announcements } = data;

    const pendingReview = incidents.filter((i: Incident) => i.estado === 'nueva' || i.estado === 'en_proceso');
    
    return (
        <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <StatCard title="Incidencias Pendientes" value={pendingReview.length} icon={ShieldCheck} color="purple" subtext="Requieren atención" onClick={() => navigate('/incidencias')} />
                <StatCard title="Total Vecinos" value={owners.length} icon={Users} color="blue" subtext="En la comunidad" onClick={() => navigate('/propietarios')} />
                <StatCard title="Próxima Reunión" value="15 Jun" icon={Calendar} color="emerald" subtext="Junta Ordinaria" onClick={() => navigate('/calendario')} />
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                <Card className="border-none shadow-sm" title="Incidencias Críticas">
                    <div className="space-y-4">
                        {pendingReview.length > 0 ? pendingReview.slice(0, 4).map((incidencia: Incident) => (
                            <div 
                                key={incidencia.id} 
                                onClick={() => navigate(`/incidencias/${incidencia.id}`)}
                                className="flex items-center p-4 rounded-xl border border-slate-100 hover:border-blue-200 hover:bg-blue-50/40 transition-all cursor-pointer group"
                            >
                                <div className={`w-10 h-10 rounded-full flex items-center justify-center mr-4 ${
                                    incidencia.prioridad === 'urgente' ? 'bg-rose-100 text-rose-600' : 'bg-slate-100 text-slate-600'
                                }`}>
                                    <AlertTriangle className="w-5 h-5" />
                                </div>
                                <div className="flex-1 min-w-0">
                                    <h4 className="font-bold text-slate-800 text-sm truncate group-hover:text-blue-600 transition-colors">{incidencia.titulo}</h4>
                                    <p className="text-xs text-slate-500 mt-1 truncate">{incidencia.descripcion}</p>
                                </div>
                                <ChevronRight className="w-4 h-4 text-slate-300 group-hover:text-blue-600 group-hover:translate-x-0.5 transition-all flex-shrink-0 ml-2" />
                            </div>
                        )) : <EmptyState message="No hay incidencias críticas pendientes" />}
                    </div>
                </Card>

                <Card className="border-none shadow-sm" title="Resumen de Comunidad">
                    <div className="space-y-6">
                        <SectionTitle title="Últimos Anuncios" subtitle="Comunicación oficial enviada" />
                        <div className="space-y-4">
                            {announcements.slice(0, 3).map((ad: Announcement & { fecha_creacion?: string }) => (
                                <div key={ad.id} className="p-4 rounded-lg bg-slate-50 border border-slate-100">
                                    <div className="flex justify-between items-center mb-2">
                                        <span className={`text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full ${
                                            ad.importancia === 'urgente' ? 'bg-rose-100 text-rose-700' : 'bg-blue-100 text-blue-700'
                                        }`}>{ad.importancia}</span>
                                        <span className="text-[10px] text-slate-400 font-medium">{format(new Date(ad.fecha || ad.fecha_creacion || ''), 'd MMM', { locale: es })}</span>
                                    </div>
                                    <h5 className="text-sm font-bold text-slate-800">{ad.titulo}</h5>
                                    <p className="text-xs text-slate-500 mt-1 line-clamp-2">{ad.contenido}</p>
                                </div>
                            ))}
                        </div>
                    </div>
                </Card>
            </div>
        </div>
    );
};

// --- Propietario Dashboard View ---
type AnnouncementWithMeta = Announcement & {
    fecha_creacion?: string;
    autor_id?: number;
    autor_nombre?: string;
};

const OwnerDashboard = ({ data, navigate }: { data: DashboardData; navigate: NavigateFunction }) => {
    const { currentUser, fees, incidents, announcements, owners } = data;
    const [isProfileModalOpen, setIsProfileModalOpen] = useState(false);
    const [selectedAnnouncement, setSelectedAnnouncement] = useState<AnnouncementWithMeta | null>(null);

    // Para propietario autenticado con Supabase, la RLS ya devuelve únicamente sus cuotas
    const myFees = [...fees]
        .sort((a: Fee & { anio?: number }, b: Fee & { anio?: number }) => {
            const aYear = Number(a.año ?? a.anio ?? 0);
            const bYear = Number(b.año ?? b.anio ?? 0);
            const aMonth = Number(a.mes ?? 0);
            const bMonth = Number(b.mes ?? 0);
            return bYear * 12 + bMonth - (aYear * 12 + aMonth);
        });

    const myIncidents = incidents.filter((i: Incident) => i.creado_por_id === currentUser?.id || i.propietarioId === currentUser?.id);

    const pendingFees = myFees.filter((f: Fee) => f.estado === 'pendiente' || f.estado === 'vencida' || f.estado === 'parcial');
    const pendingAmount = pendingFees.reduce((acc: number, f: Fee) => acc + Number(f.importe || 0), 0);

    const totalPaidAmount = myFees
        .filter((f: Fee) => f.estado === 'pagada')
        .reduce((acc: number, f: Fee) => acc + Number(f.importe || 0), 0);

    const openIncidentsCount = myIncidents.filter((i: Incident) => i.estado !== 'resuelta' && i.estado !== 'cerrada').length;
    const resolvedIncidentsCount = myIncidents.filter((i: Incident) => i.estado === 'resuelta' || i.estado === 'cerrada').length;
    
    const hasDebt = pendingFees.length > 0 && pendingAmount > 0;
    const isMoroso = hasDebt;

    const displayedFees = [...pendingFees, ...myFees.filter((f: Fee) => f.estado === 'pagada')].slice(0, 4);

    const formatEuro = (amount: number) =>
        `${Number(amount || 0).toLocaleString('es-ES', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}€`;

    const formatFeePeriod = (f: Fee & { anio?: number }) => {
        const year = Number(f.año ?? f.anio ?? 0);
        const month = Number(f.mes ?? 1);
        if (!year || !month) return 'Sin periodo';
        return format(new Date(year, month - 1), 'MMMM yyyy', { locale: es });
    };

    const formatSafeDate = (raw?: string, pattern = 'd MMM yyyy') => {
        if (!raw) return 'Sin fecha';
        const d = new Date(raw);
        if (Number.isNaN(d.getTime())) return 'Sin fecha';
        return format(d, pattern, { locale: es });
    };

    const getAnnouncementAuthor = (ad: AnnouncementWithMeta) => {
        if (ad.autor_nombre) return ad.autor_nombre;
        const authorId = ad.autorId ?? ad.autor_id;
        if (authorId != null) {
            const owner = owners.find((o: Owner) => Number(o.id) === Number(authorId));
            if (owner) {
                return owner.apellidos && !owner.nombre.includes(owner.apellidos)
                    ? `${owner.nombre} ${owner.apellidos}`
                    : owner.nombre;
            }
        }
        return 'Administración';
    };

    const truncateText = (text: string, maxLength = 120) => {
        if (!text) return '';
        return text.length > maxLength ? `${text.slice(0, maxLength).trimEnd()}…` : text;
    };

    const sortedAnnouncements: AnnouncementWithMeta[] = [...announcements].sort((a, b) => {
        const aDate = new Date((a as AnnouncementWithMeta).fecha || (a as AnnouncementWithMeta).fecha_creacion || 0).getTime();
        const bDate = new Date((b as AnnouncementWithMeta).fecha || (b as AnnouncementWithMeta).fecha_creacion || 0).getTime();
        return bDate - aDate;
    });

    const ProfileModal = () => (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm animate-in fade-in duration-200">
            <Card className="w-full max-w-2xl bg-white shadow-2xl overflow-hidden animate-in zoom-in-95 duration-200">
                <div className="flex justify-between items-center p-6 border-b border-slate-100 bg-slate-50">
                    <h2 className="text-xl font-bold text-slate-800 flex items-center gap-2">
                        <Users className="w-5 h-5 text-blue-600" />
                        Ficha del Propietario
                    </h2>
                    <button onClick={() => setIsProfileModalOpen(false)} className="p-2 hover:bg-slate-200 rounded-full transition-colors text-slate-500">
                        <X className="w-5 h-5" />
                    </button>
                </div>

                <div className="p-6 overflow-y-auto max-h-[80vh] space-y-6">
                    {/* Datos Personales */}
                    <div>
                        <h3 className="text-sm font-bold text-slate-800 mb-4 border-b border-slate-100 pb-2">Datos Personales</h3>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                            <div className="flex items-center gap-3">
                                <div className="p-2 bg-blue-50 text-blue-600 rounded-lg"><Users className="w-4 h-4" /></div>
                                <div>
                                    <p className="text-[10px] uppercase font-bold text-slate-400">Nombre Completo</p>
                                    <p className="text-sm font-medium text-slate-700">{currentUser?.nombre || currentUser?.name || 'Usuario'}</p>
                                </div>
                            </div>
                            <div className="flex items-center gap-3">
                                <div className="p-2 bg-blue-50 text-blue-600 rounded-lg"><Mail className="w-4 h-4" /></div>
                                <div>
                                    <p className="text-[10px] uppercase font-bold text-slate-400">Email</p>
                                    <p className="text-sm font-medium text-slate-700">{currentUser?.email || 'No especificado'}</p>
                                </div>
                            </div>
                            <div className="flex items-center gap-3">
                                <div className="p-2 bg-blue-50 text-blue-600 rounded-lg"><Phone className="w-4 h-4" /></div>
                                <div>
                                    <p className="text-[10px] uppercase font-bold text-slate-400">Teléfono</p>
                                    <p className="text-sm font-medium text-slate-700">{currentUser?.telefono || 'No especificado'}</p>
                                </div>
                            </div>
                            <div className="flex items-center gap-3">
                                <div className="p-2 bg-blue-50 text-blue-600 rounded-lg"><FileText className="w-4 h-4" /></div>
                                <div>
                                    <p className="text-[10px] uppercase font-bold text-slate-400">DNI</p>
                                    <p className="text-sm font-medium text-slate-700">{currentUser?.dni || 'No especificado'}</p>
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* Vivienda */}
                    <div>
                        <h3 className="text-sm font-bold text-slate-800 mb-4 border-b border-slate-100 pb-2">Su Vivienda</h3>
                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                            <div className="bg-slate-50 p-3 rounded-xl border border-slate-100">
                                <p className="text-[10px] uppercase font-bold text-slate-400 mb-1">Piso y Puerta</p>
                                <p className="text-sm font-medium text-slate-800">{currentUser?.piso ? `${currentUser.piso}º - ${currentUser?.puerta || ''}` : 'No especificado'}</p>
                            </div>
                            <div className="bg-slate-50 p-3 rounded-xl border border-slate-100">
                                <p className="text-[10px] uppercase font-bold text-slate-400 mb-1">Coeficiente</p>
                                <p className="text-sm font-medium text-slate-800">{currentUser?.coeficiente ? `${currentUser.coeficiente}%` : 'No especificado'}</p>
                            </div>
                            <div className="bg-slate-50 p-3 rounded-xl border border-slate-100">
                                <p className="text-[10px] uppercase font-bold text-slate-400 mb-1">Fecha Alta</p>
                                <p className="text-sm font-medium text-slate-800">
                                    {currentUser?.fecha_alta || currentUser?.fechaAlta 
                                        ? format(new Date((currentUser.fecha_alta || currentUser.fechaAlta) as string), 'dd/MM/yyyy') 
                                        : 'No especificada'}
                                </p>
                            </div>
                        </div>
                    </div>

                    {/* Estado de Cuotas & Incidencias */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                        <div>
                            <h3 className="text-sm font-bold text-slate-800 mb-4 border-b border-slate-100 pb-2">Estado de sus Cuotas</h3>
                            <div className="space-y-3">
                                <div className="flex justify-between items-center">
                                    <span className="text-xs text-slate-500 font-medium">Estado global:</span>
                                    <span className={`px-2 py-1 rounded text-[10px] font-bold uppercase ${isMoroso ? 'bg-rose-100 text-rose-700' : 'bg-emerald-100 text-emerald-700'}`}>
                                        {isMoroso ? 'Moroso' : 'Al Corriente'}
                                    </span>
                                </div>
                                <div className="flex justify-between items-center">
                                    <span className="text-xs text-slate-500 font-medium">Total pagado:</span>
                                    <span className="text-sm font-bold text-emerald-600">{totalPaidAmount.toLocaleString()}€</span>
                                </div>
                                <div className="flex justify-between items-center">
                                    <span className="text-xs text-slate-500 font-medium">Total pendiente:</span>
                                    <span className={`text-sm font-bold ${isMoroso ? 'text-rose-600' : 'text-slate-700'}`}>{pendingAmount.toLocaleString()}€</span>
                                </div>
                                <button 
                                    onClick={() => { setIsProfileModalOpen(false); navigate('/cuotas'); }}
                                    className="text-blue-600 hover:text-blue-800 text-sm font-medium mt-2"
                                >
                                    Ver más →
                                </button>
                            </div>
                        </div>
                        <div>
                            <h3 className="text-sm font-bold text-slate-800 mb-4 border-b border-slate-100 pb-2">Sus Incidencias</h3>
                            <div className="space-y-3">
                                <div className="flex justify-between items-center p-3 rounded-xl bg-amber-50 border border-amber-100">
                                    <div className="flex items-center gap-2">
                                        <AlertTriangle className="w-4 h-4 text-amber-500" />
                                        <span className="text-xs font-bold text-amber-900">Abiertas</span>
                                    </div>
                                    <span className="text-lg font-black text-amber-600">{openIncidentsCount}</span>
                                </div>
                                <div className="flex justify-between items-center p-3 rounded-xl bg-emerald-50 border border-emerald-100">
                                    <div className="flex items-center gap-2">
                                        <CheckCircle2 className="w-4 h-4 text-emerald-500" />
                                        <span className="text-xs font-bold text-emerald-900">Resueltas</span>
                                    </div>
                                    <span className="text-lg font-black text-emerald-600">{resolvedIncidentsCount}</span>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </Card>
        </div>
    );

    return (
        <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                {/* Vivienda Card */}
                <Card className="border-none shadow-none bg-gradient-to-br from-blue-700 to-indigo-800 text-white relative overflow-hidden">
                    <div className="relative z-10">
                        <div className="flex items-center mb-6">
                            <div className="p-3 rounded-xl bg-white/10 mr-4">
                                <Home className="w-6 h-6 text-white" />
                            </div>
                            <div>
                                <h3 className="text-lg font-bold">Mi Vivienda</h3>
                                <p className="text-blue-100 text-xs">Las Encinas - Escalera A</p>
                            </div>
                        </div>
                        <div className="space-y-2 mb-8">
                            <div className="flex justify-between items-center text-sm">
                                <span className="opacity-70">Piso y Puerta</span>
                                <span className="font-bold text-lg">1º - B</span>
                            </div>
                            <div className="flex justify-between items-center text-sm">
                                <span className="opacity-70">Coeficiente</span>
                                <span className="font-bold">4.21%</span>
                            </div>
                        </div>
                        <button 
                            onClick={() => setIsProfileModalOpen(true)}
                            className="w-full py-2 bg-white/10 hover:bg-white/20 rounded-lg text-xs font-bold transition-colors border border-white/5"
                        >
                            Ver Ficha Completa
                        </button>
                    </div>
                    {/* Visual pattern */}
                    <div className="absolute -right-10 -top-10 w-40 h-40 bg-white/5 rounded-full" />
                </Card>

                {/* Saldo y Cuotas */}
                <Card className="lg:col-span-2 border-none shadow-sm" title="Mis Pagos">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-start">
                        <div className="space-y-4">
                            <div>
                                <p className="text-xs font-semibold text-slate-400 uppercase tracking-widest mb-1">Pendiente de Pago</p>
                                <h4 className={`text-4xl font-bold ${hasDebt ? 'text-rose-600' : 'text-emerald-600'}`}>
                                    {formatEuro(pendingAmount)}
                                </h4>
                            </div>
                            <div>
                                {hasDebt ? (
                                    <span className="inline-flex items-center px-3 py-1 bg-rose-100 text-rose-700 rounded-full text-xs font-bold">
                                        {pendingFees.length} {pendingFees.length === 1 ? 'cuota pendiente' : 'cuotas pendientes'}
                                    </span>
                                ) : (
                                    <span className="inline-flex items-center px-3 py-1 bg-emerald-100 text-emerald-700 rounded-full text-xs font-bold">
                                        Estás al corriente
                                    </span>
                                )}
                            </div>
                            <div className="flex flex-wrap gap-2 pt-1">
                                {hasDebt && (
                                    <button
                                        type="button"
                                        onClick={() => navigate('/cuotas')}
                                        className="px-4 py-2 bg-primary text-white rounded-xl text-xs font-bold hover:bg-blue-700 transition-colors shadow-sm"
                                    >
                                        Pagar ahora
                                    </button>
                                )}
                                <button
                                    type="button"
                                    onClick={() => navigate('/cuotas?estado=pagada')}
                                    className="px-4 py-2 bg-slate-100 text-slate-700 rounded-xl text-xs font-bold hover:bg-slate-200 transition-colors"
                                >
                                    Ver facturas anteriores
                                </button>
                            </div>
                        </div>
                        <div className="space-y-2">
                            {displayedFees.length > 0 ? displayedFees.map((f: Fee) => {
                                const isPaid = f.estado === 'pagada';
                                const isOverdue = f.estado === 'vencida';
                                return (
                                    <div key={f.id} className="flex justify-between items-center gap-3 p-2.5 rounded-lg bg-slate-50 border border-slate-100 text-sm">
                                        <div className="min-w-0 flex-1">
                                            <p className="font-semibold text-slate-800 truncate">
                                                {f.concepto || 'Cuota de comunidad'}
                                            </p>
                                            <div className="flex items-center gap-2 mt-0.5">
                                                <span className="text-xs text-slate-500 capitalize">
                                                    {formatFeePeriod(f)}
                                                </span>
                                                <span className={`text-[10px] font-bold uppercase px-1.5 py-0.5 rounded ${
                                                    isPaid
                                                        ? 'bg-emerald-100 text-emerald-700'
                                                        : isOverdue
                                                        ? 'bg-rose-100 text-rose-700'
                                                        : 'bg-amber-100 text-amber-700'
                                                }`}>
                                                    {f.estado}
                                                </span>
                                            </div>
                                        </div>
                                        <span className={`font-bold whitespace-nowrap ${isPaid ? 'text-emerald-600' : isOverdue ? 'text-rose-600' : 'text-slate-800'}`}>
                                            {formatEuro(f.importe)}
                                        </span>
                                    </div>
                                );
                            }) : (
                                <p className="text-xs text-slate-400 italic py-4 text-center">No tienes cuotas registradas todavía</p>
                            )}
                        </div>
                    </div>
                </Card>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                <Card className="border-none shadow-sm" title="Mis Incidencias Activas">
                    <div className="space-y-4">
                        {myIncidents.length > 0 ? myIncidents.slice(0, 3).map((inc: Incident) => (
                            <div 
                                key={inc.id} 
                                onClick={() => navigate(`/incidencias/${inc.id}`)}
                                className="p-4 rounded-xl border border-slate-100 flex items-center cursor-pointer hover:bg-blue-50/30 hover:border-blue-200 transition-all group"
                            >
                                <div className="p-3 rounded-lg bg-slate-50 mr-4 group-hover:bg-blue-50 transition-colors">
                                    <MessageSquare className="w-5 h-5 text-slate-400 group-hover:text-blue-600 transition-colors" />
                                </div>
                                <div className="flex-1">
                                    <h5 className="text-sm font-bold text-slate-800 group-hover:text-blue-600 transition-colors">{inc.titulo}</h5>
                                    <div className="flex items-center mt-1">
                                        <span className="text-[10px] bg-amber-100 text-amber-700 font-bold px-1.5 py-0.5 rounded uppercase">{inc.estado.replace('_', ' ')}</span>
                                        <span className="text-[10px] text-slate-400 ml-3">{format(new Date(inc.fecha_creacion || inc.fechaCreacion || ''), 'd MMM yyyy', { locale: es })}</span>
                                    </div>
                                </div>
                                <ChevronRight className="w-4 h-4 text-slate-300 group-hover:text-blue-600 group-hover:translate-x-0.5 transition-all flex-shrink-0" />
                            </div>
                        )) : <EmptyState message="No tienes incidencias abiertas ahora" />}
                    </div>
                </Card>

                <Card className="border-none shadow-sm" title="Tablón de Anuncios">
                    <div className="space-y-3">
                        {sortedAnnouncements.length > 0 ? sortedAnnouncements.slice(0, 4).map((ad: AnnouncementWithMeta) => (
                            <button
                                key={ad.id}
                                type="button"
                                onClick={() => setSelectedAnnouncement(ad)}
                                className="w-full text-left relative pl-6 pr-3 py-2.5 rounded-lg hover:bg-slate-50 transition-colors cursor-pointer before:absolute before:left-2 before:top-3 before:bottom-3 before:w-1 before:bg-blue-500 before:rounded-full group"
                            >
                                <div className="flex items-center justify-between gap-2 mb-1">
                                    <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest leading-none">
                                        {formatSafeDate(ad.fecha || ad.fecha_creacion)}
                                    </p>
                                    <span className={`text-[9px] font-bold uppercase px-1.5 py-0.5 rounded ${
                                        ad.importancia === 'urgente'
                                            ? 'bg-rose-100 text-rose-700'
                                            : ad.importancia === 'importante'
                                            ? 'bg-amber-100 text-amber-700'
                                            : 'bg-blue-50 text-blue-600'
                                    }`}>
                                        {ad.importancia || 'normal'}
                                    </span>
                                </div>
                                <h5 className="text-sm font-bold text-slate-800 group-hover:text-blue-600 transition-colors">{ad.titulo}</h5>
                                <p className="text-xs text-slate-500 mt-1 line-clamp-2">
                                    {truncateText(ad.contenido)}
                                </p>
                            </button>
                        )) : <EmptyState message="No hay anuncios publicados" />}
                    </div>
                </Card>
            </div>
            
            {/* Modal de la Ficha */}
            {isProfileModalOpen && <ProfileModal />}

            {/* Modal de detalle del anuncio */}
            {selectedAnnouncement && (
                <div
                    className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm animate-in fade-in duration-200"
                    onClick={() => setSelectedAnnouncement(null)}
                >
                    <div
                        className="w-full max-w-xl"
                        onClick={(e) => e.stopPropagation()}
                    >
                    <Card
                        className="w-full bg-white shadow-2xl overflow-hidden animate-in zoom-in-95 duration-200"
                    >
                        <div className="flex justify-between items-start gap-4 p-6 border-b border-slate-100 bg-slate-50">
                            <div className="min-w-0">
                                <span className={`inline-block text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full mb-2 ${
                                    selectedAnnouncement.importancia === 'urgente'
                                        ? 'bg-rose-100 text-rose-700'
                                        : selectedAnnouncement.importancia === 'importante'
                                        ? 'bg-amber-100 text-amber-700'
                                        : 'bg-blue-100 text-blue-700'
                                }`}>
                                    {selectedAnnouncement.importancia || 'normal'}
                                </span>
                                <h2 className="text-xl font-bold text-slate-900">{selectedAnnouncement.titulo}</h2>
                                <div className="flex flex-wrap items-center gap-x-4 gap-y-1 mt-2 text-xs text-slate-500">
                                    <span className="flex items-center gap-1">
                                        <Calendar className="w-3.5 h-3.5" />
                                        {formatSafeDate(selectedAnnouncement.fecha || selectedAnnouncement.fecha_creacion, "d 'de' MMMM yyyy")}
                                    </span>
                                    <span className="flex items-center gap-1">
                                        <Users className="w-3.5 h-3.5" />
                                        {getAnnouncementAuthor(selectedAnnouncement)}
                                    </span>
                                </div>
                            </div>
                            <button
                                type="button"
                                onClick={() => setSelectedAnnouncement(null)}
                                className="p-2 hover:bg-slate-200 rounded-full transition-colors text-slate-500 flex-shrink-0"
                                aria-label="Cerrar anuncio"
                            >
                                <X className="w-5 h-5" />
                            </button>
                        </div>

                        <div className="p-6 max-h-[65vh] overflow-y-auto">
                            <p className="text-sm text-slate-700 leading-relaxed whitespace-pre-wrap">
                                {selectedAnnouncement.contenido}
                            </p>
                        </div>

                        <div className="px-6 py-4 border-t border-slate-100 flex justify-end bg-slate-50/50">
                            <button
                                type="button"
                                onClick={() => setSelectedAnnouncement(null)}
                                className="px-5 py-2 bg-primary text-white rounded-xl text-sm font-semibold hover:bg-blue-700 transition-colors"
                            >
                                Cerrar
                            </button>
                        </div>
                    </Card>
                    </div>
                </div>
            )}
        </div>
    );
};

// --- Main Dashboard Component ---

const Dashboard = () => {
    const { currentUser, incidents, fees, announcements, owners, documents, loading } = useData();
    const navigate = useNavigate();
    const role = currentUser?.rol || currentUser?.role;

    if (loading) return <div className="flex items-center justify-center h-full"><Clock className="animate-spin mr-2" /> Cargando panel...</div>;

    const data = { currentUser, incidents, fees, announcements, owners, documents };

    return (
        <div className="max-w-7xl mx-auto space-y-8 pb-12">
            <header className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div>
                    <h1 className="text-3xl font-black text-slate-900 tracking-tight">
                        {role === 'admin' ? 'Gestión Global' : role === 'presidente' ? 'Estado de la Comunidad' : 'Mi Hogar'}
                    </h1>
                    <p className="text-slate-500 font-medium">
                        Bienvenido, <span className="text-blue-600 font-bold">{currentUser?.nombre || currentUser?.name}</span> • {format(new Date(), "EEEE, d 'de' MMMM", { locale: es })}
                    </p>
                </div>
                <div className="flex gap-2">
                    <button className="p-2.5 rounded-xl bg-white shadow-sm border border-slate-100 text-slate-600 hover:bg-slate-50 transition-colors">
                        <Bell className="w-5 h-5" />
                    </button>
                    <NavLink
                        to="/incidencias/nueva"
                        className="flex items-center px-4 py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl shadow-md shadow-blue-200 transition-all font-bold text-sm"
                    >
                        <ArrowUpRight className="w-4 h-4 mr-2" /> Reportar algo
                    </NavLink>
                </div>
            </header>

            {role === 'admin' && <AdminDashboard data={data} navigate={navigate} />}
            {role === 'presidente' && <PresidenteDashboard data={data} navigate={navigate} />}
            {role === 'propietario' && <OwnerDashboard data={data} navigate={navigate} />}
        </div>
    );
};

export default Dashboard;
