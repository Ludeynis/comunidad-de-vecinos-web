import React, { useState, useMemo } from 'react';
import { useData } from '../../context/DataContext';
import { useToast } from '../../context/ToastContext';
import { Card } from '../../components/ui/Card';
import { Badge } from '../../components/ui/Badge';
import { ConfirmationModal } from '../../components/ui/ConfirmationModal';
import { Plus, Search, Edit, Trash2, Calendar as CalendarIcon, List, CheckCircle, X } from 'lucide-react';
import type { Maintenance, MaintenanceStatus } from '../../types';
import { format, startOfMonth, endOfMonth, eachDayOfInterval, isSameMonth, isSameDay, parseISO, addMonths, subMonths } from 'date-fns';
import { es } from 'date-fns/locale';

const MaintenanceList = () => {
    const { maintenances, providers, addMaintenance, updateMaintenance, deleteMaintenance } = useData();
    const { addToast } = useToast();

    // State
    const [viewMode, setViewMode] = useState<'list' | 'calendar'>('list');
    const [currentDate, setCurrentDate] = useState(new Date());
    const [searchTerm, setSearchTerm] = useState('');
    const [filterStatus, setFilterStatus] = useState<string>('all');

    // Modal State
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [editingMaint, setEditingMaint] = useState<Maintenance | null>(null);
    const [formData, setFormData] = useState<Partial<Maintenance>>({
        titulo: '',
        descripcion: '',
        fecha: format(new Date(), 'yyyy-MM-dd'),
        proveedorId: 0,
        coste: 0,
        estado: 'pendiente',
        tipo: 'preventivo'
    });
    const [deleteId, setDeleteId] = useState<number | null>(null);

    // Derived Logic
    const filteredMaintenances = useMemo(() => {
        return maintenances.filter(m => {
            const matchesSearch = m.titulo.toLowerCase().includes(searchTerm.toLowerCase());
            const matchesStatus = filterStatus === 'all' || m.estado === filterStatus;
            return matchesSearch && matchesStatus;
        }).sort((a, b) => new Date(b.fecha).getTime() - new Date(a.fecha).getTime());
    }, [maintenances, searchTerm, filterStatus]);

    // Calendar Helpers
    const changeMonth = (amount: number) => {
        setCurrentDate(prev => amount > 0 ? addMonths(prev, 1) : subMonths(prev, 1));
    };

    const calendarDays = useMemo(() => {
        const start = startOfMonth(currentDate);
        const end = endOfMonth(currentDate);
        return eachDayOfInterval({ start, end });
    }, [currentDate]);

    // Handlers
    const handleOpenModal = (maint?: Maintenance) => {
        if (maint) {
            setEditingMaint(maint);
            setFormData(maint);
        } else {
            setEditingMaint(null);
            setFormData({
                titulo: '',
                descripcion: '',
                fecha: format(new Date(), 'yyyy-MM-dd'),
                proveedorId: 0,
                coste: 0,
                estado: 'pendiente',
                tipo: 'preventivo'
            });
        }
        setIsModalOpen(true);
    };

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        try {
            if (!formData.proveedorId) {
                addToast('Debes seleccionar un proveedor', 'error');
                return;
            }

            if (editingMaint) {
                updateMaintenance({ ...editingMaint, ...formData } as Maintenance);
                addToast('Mantenimiento actualizado', 'success');
            } else {
                addMaintenance(formData as Maintenance);
                addToast('Mantenimiento programado', 'success');
            }
            setIsModalOpen(false);
        } catch (error) {
            addToast('Error al guardar', 'error');
        }
    };

    const handleDeleteClick = (id: number) => {
        setDeleteId(id);
    };

    const confirmDelete = () => {
        if (deleteId) {
            deleteMaintenance(deleteId);
            addToast('Eliminado correctamente', 'success');
            setDeleteId(null);
        }
    };

    const handleStatusChange = (maint: Maintenance, newStatus: MaintenanceStatus) => {
        updateMaintenance({ ...maint, estado: newStatus });
        addToast(`Estado cambiado a ${newStatus}`, 'success');
    };

    return (
        <div className="space-y-6">
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
                <div>
                    <h1 className="text-2xl font-bold text-slate-900">Mantenimiento</h1>
                    <p className="text-slate-500">Programación de revisiones y reparaciones</p>
                </div>
                <div className="flex gap-2">
                    <div className="flex bg-slate-100 p-1 rounded-lg">
                        <button
                            onClick={() => setViewMode('list')}
                            className={`p-2 rounded-md transition-all ${viewMode === 'list' ? 'bg-white shadow text-primary' : 'text-slate-500 hover:text-slate-700'}`}
                        >
                            <List size={20} />
                        </button>
                        <button
                            onClick={() => setViewMode('calendar')}
                            className={`p-2 rounded-md transition-all ${viewMode === 'calendar' ? 'bg-white shadow text-primary' : 'text-slate-500 hover:text-slate-700'}`}
                        >
                            <CalendarIcon size={20} />
                        </button>
                    </div>
                    <button
                        onClick={() => handleOpenModal()}
                        className="px-4 py-2 bg-primary text-white rounded-lg hover:bg-blue-600 transition-colors flex items-center shadow-lg shadow-blue-500/30"
                    >
                        <Plus className="w-5 h-5 mr-2" /> Programar
                    </button>
                </div>
            </div>

            {/* List View */}
            {viewMode === 'list' && (
                <>
                    <Card>
                        <div className="flex flex-col md:flex-row gap-4">
                            <div className="flex-1 relative">
                                <Search className="w-5 h-5 absolute left-3 top-2.5 text-slate-400" />
                                <input
                                    type="text"
                                    placeholder="Buscar mantenimiento..."
                                    className="w-full pl-10 pr-4 py-2 rounded-lg border border-slate-200 outline-none focus:ring-2 focus:ring-primary/50"
                                    value={searchTerm}
                                    onChange={(e) => setSearchTerm(e.target.value)}
                                />
                            </div>
                            <select
                                className="px-4 py-2 rounded-lg border border-slate-200 outline-none focus:ring-2 focus:ring-primary/50 bg-white"
                                value={filterStatus}
                                onChange={(e) => setFilterStatus(e.target.value)}
                            >
                                <option value="all">Todos los estados</option>
                                <option value="pendiente">Pendiente</option>
                                <option value="completado">Completado</option>
                                <option value="retrasado">Retrasado</option>
                            </select>
                        </div>
                    </Card>

                    <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
                        <table className="w-full text-left border-collapse">
                            <thead>
                                <tr className="bg-slate-50 text-slate-600 text-sm font-semibold border-b border-slate-200">
                                    <th className="p-4">Fecha</th>
                                    <th className="p-4">Tarea</th>
                                    <th className="p-4">Proveedor</th>
                                    <th className="p-4">Coste</th>
                                    <th className="p-4">Estado</th>
                                    <th className="p-4 text-right">Acciones</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100">
                                {filteredMaintenances.length === 0 ? (
                                    <tr>
                                        <td colSpan={6} className="p-12 text-center text-slate-500">
                                            <div className="flex flex-col items-center justify-center">
                                                <List className="w-12 h-12 text-slate-200 mb-4" />
                                                <p className="font-medium text-slate-600">No hay tareas de mantenimiento</p>
                                            </div>
                                        </td>
                                    </tr>
                                ) :
                                    filteredMaintenances.map((maint) => {
                                        const provider = providers.find(p => p.id === maint.proveedorId);
                                        return (
                                            <tr key={maint.id} className="hover:bg-slate-50 transition-colors">
                                                <td className="p-4 text-slate-600 whitespace-nowrap">
                                                    {format(parseISO(maint.fecha), 'dd MMM yyyy', { locale: es })}
                                                </td>
                                                <td className="p-4">
                                                    <div className="font-semibold text-slate-800">{maint.titulo}</div>
                                                    <div className="text-sm text-slate-500">{maint.tipo}</div>
                                                </td>
                                                <td className="p-4 text-slate-700">
                                                    {provider?.nombre || 'Sin asignar'}
                                                </td>
                                                <td className="p-4 font-medium">
                                                    {maint.coste} €
                                                </td>
                                                <td className="p-4">
                                                    <Badge variant={
                                                        maint.estado === 'completado' ? 'success' :
                                                            maint.estado === 'retrasado' ? 'danger' : 'warning'
                                                    }>
                                                        {maint.estado.toUpperCase()}
                                                    </Badge>
                                                </td>
                                                <td className="p-4 text-right">
                                                    <div className="flex justify-end gap-2">
                                                        {maint.estado !== 'completado' && (
                                                            <button
                                                                onClick={() => handleStatusChange(maint, 'completado')}
                                                                className="p-2 text-slate-400 hover:text-green-600 hover:bg-green-50 rounded-lg"
                                                                title="Marcar completado"
                                                            >
                                                                <CheckCircle size={18} />
                                                            </button>
                                                        )}
                                                        <button
                                                            onClick={() => handleOpenModal(maint)}
                                                            className="p-2 text-slate-400 hover:text-blue-600 hover:bg-blue-50 rounded-lg"
                                                        >
                                                            <Edit size={18} />
                                                        </button>
                                                        <button
                                                            onClick={() => handleDeleteClick(maint.id)}
                                                            className="p-2 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-lg"
                                                        >
                                                            <Trash2 size={18} />
                                                        </button>
                                                    </div>
                                                </td>
                                            </tr>
                                        );
                                    })}
                            </tbody>
                        </table>
                    </div>
                </>
            )}

            {/* Calendar View */}
            {viewMode === 'calendar' && (
                <Card>
                    <div className="flex items-center justify-between mb-6">
                        <h2 className="text-lg font-bold text-slate-800 capitalize">
                            {format(currentDate, 'MMMM yyyy', { locale: es })}
                        </h2>
                        <div className="flex gap-2">
                            <button onClick={() => changeMonth(-1)} className="p-2 hover:bg-slate-100 rounded-lg">Anterior</button>
                            <button onClick={() => setCurrentDate(new Date())} className="p-2 hover:bg-slate-100 rounded-lg text-primary font-medium">Hoy</button>
                            <button onClick={() => changeMonth(1)} className="p-2 hover:bg-slate-100 rounded-lg">Siguiente</button>
                        </div>
                    </div>
                    <div className="grid grid-cols-7 gap-px bg-slate-200 border border-slate-200 rounded-lg overflow-hidden">
                        {['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom'].map(day => (
                            <div key={day} className="bg-slate-50 p-2 text-center text-xs font-semibold text-slate-500 uppercase">
                                {day}
                            </div>
                        ))}
                        {calendarDays.map((date, idx) => {
                            const dayEvents = maintenances.filter(m => isSameDay(parseISO(m.fecha), date));
                            return (
                                <div key={idx} className={`bg-white min-h-[100px] p-2 ${!isSameMonth(date, currentDate) ? 'opacity-50' : ''}`}>
                                    <div className="text-right text-sm text-slate-400 mb-1">{format(date, 'd')}</div>
                                    <div className="space-y-1">
                                        {dayEvents.map(ev => (
                                            <div
                                                key={ev.id}
                                                onClick={() => handleOpenModal(ev)}
                                                className={`text-xs p-1 rounded cursor-pointer truncate ${ev.estado === 'completado' ? 'bg-green-100 text-green-700' :
                                                    ev.estado === 'retrasado' ? 'bg-red-100 text-red-700' :
                                                        'bg-amber-100 text-amber-700'
                                                    }`}
                                            >
                                                {ev.titulo}
                                            </div>
                                        ))}
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                </Card>
            )}

            {/* Modal */}
            {isModalOpen && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm animate-in fade-in duration-200">
                    <div className="bg-white rounded-xl shadow-2xl w-full max-w-lg overflow-hidden animate-in zoom-in-95 duration-200">
                        <div className="px-6 py-4 border-b border-slate-100 flex justify-between items-center bg-slate-50/50">
                            <h3 className="font-bold text-lg text-slate-800">
                                {editingMaint ? 'Editar Mantenimiento' : 'Programar Mantenimiento'}
                            </h3>
                            <button onClick={() => setIsModalOpen(false)} className="text-slate-400 hover:text-slate-600">
                                <X className="w-5 h-5" />
                            </button>
                        </div>
                        <form onSubmit={handleSubmit} className="p-6 space-y-4">
                            <div>
                                <label className="block text-sm font-medium text-slate-700 mb-1">Título</label>
                                <input
                                    required
                                    type="text"
                                    value={formData.titulo}
                                    onChange={e => setFormData({ ...formData, titulo: e.target.value })}
                                    className="w-full px-4 py-2 rounded-lg border border-slate-300 focus:ring-2 focus:ring-primary outline-none"
                                />
                            </div>
                            <div className="grid grid-cols-2 gap-4">
                                <div>
                                    <label className="block text-sm font-medium text-slate-700 mb-1">Fecha</label>
                                    <input
                                        required
                                        type="date"
                                        value={formData.fecha}
                                        onChange={e => setFormData({ ...formData, fecha: e.target.value })}
                                        className="w-full px-4 py-2 rounded-lg border border-slate-300 focus:ring-2 focus:ring-primary outline-none"
                                    />
                                </div>
                                <div>
                                    <label className="block text-sm font-medium text-slate-700 mb-1">Coste (€)</label>
                                    <input
                                        type="number"
                                        min="0"
                                        value={formData.coste}
                                        onChange={e => setFormData({ ...formData, coste: Number(e.target.value) })}
                                        className="w-full px-4 py-2 rounded-lg border border-slate-300 focus:ring-2 focus:ring-primary outline-none"
                                    />
                                </div>
                            </div>
                            <div className="grid grid-cols-2 gap-4">
                                <div>
                                    <label className="block text-sm font-medium text-slate-700 mb-1">Tipo</label>
                                    <select
                                        className="w-full px-4 py-2 rounded-lg border border-slate-300 focus:ring-2 focus:ring-primary outline-none"
                                        value={formData.tipo}
                                        onChange={e => setFormData({ ...formData, tipo: e.target.value as any })}
                                    >
                                        <option value="preventivo">Preventivo</option>
                                        <option value="correctivo">Correctivo</option>
                                    </select>
                                </div>
                                <div>
                                    <label className="block text-sm font-medium text-slate-700 mb-1">Estado</label>
                                    <select
                                        className="w-full px-4 py-2 rounded-lg border border-slate-300 focus:ring-2 focus:ring-primary outline-none"
                                        value={formData.estado}
                                        onChange={e => setFormData({ ...formData, estado: e.target.value as any })}
                                    >
                                        <option value="pendiente">Pendiente</option>
                                        <option value="completado">Completado</option>
                                        <option value="retrasado">Retrasado</option>
                                    </select>
                                </div>
                            </div>
                            <div>
                                <label className="block text-sm font-medium text-slate-700 mb-1">Proveedor</label>
                                <select
                                    className="w-full px-4 py-2 rounded-lg border border-slate-300 focus:ring-2 focus:ring-primary outline-none"
                                    value={formData.proveedorId}
                                    onChange={e => setFormData({ ...formData, proveedorId: Number(e.target.value) })}
                                >
                                    <option value={0}>Seleccionar proveedor...</option>
                                    {providers.map(p => (
                                        <option key={p.id} value={p.id}>{p.nombre} ({p.servicio})</option>
                                    ))}
                                </select>
                            </div>
                            <div>
                                <label className="block text-sm font-medium text-slate-700 mb-1">Descripción</label>
                                <textarea
                                    rows={3}
                                    value={formData.descripcion}
                                    onChange={e => setFormData({ ...formData, descripcion: e.target.value })}
                                    className="w-full px-4 py-2 rounded-lg border border-slate-300 focus:ring-2 focus:ring-primary outline-none resize-none"
                                />
                            </div>

                            <div className="pt-4 flex justify-end gap-3">
                                <button
                                    type="button"
                                    onClick={() => setIsModalOpen(false)}
                                    className="px-4 py-2 text-slate-600 font-medium hover:bg-slate-50 rounded-lg"
                                >
                                    Cancelar
                                </button>
                                <button
                                    type="submit"
                                    className="px-6 py-2 bg-primary text-white font-medium rounded-lg hover:bg-blue-600 shadow-md shadow-blue-500/20"
                                >
                                    Guardar
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            <ConfirmationModal
                isOpen={!!deleteId}
                onClose={() => setDeleteId(null)}
                onConfirm={confirmDelete}
                title="Eliminar Mantenimiento"
                message="¿Estás seguro de que deseas eliminar este registro de mantenimiento?"
                confirmText="Eliminar"
                variant="danger"
            />
        </div>
    );
};

export default MaintenanceList;
