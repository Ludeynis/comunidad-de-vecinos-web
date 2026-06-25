import { useState } from 'react';
import { useData } from '../../context/DataContext';
import { Card } from '../../components/ui/Card';
import { Badge } from '../../components/ui/Badge';
import { Plus, Clock, Edit2, X, ChevronRight, Save } from 'lucide-react';
import { format } from 'date-fns';
import { es } from 'date-fns/locale';
import { Link } from 'react-router-dom';
import { Incident } from '../../types/index';
import { IncidentStatus, IncidentPriority, IncidentCategory } from '../../types/index';
import { useToast } from '../../context/ToastContext';
import { useNotifications } from '../../context/NotificationContext';
import { supabase } from '../../lib/supabase';

const IncidentList = () => {
    const { incidents, currentUser, updateIncident, loading } = useData();
    const { addToast } = useToast();
    const { addNotification } = useNotifications();
    const [filter, setFilter] = useState('todos');
    const [selectedIncident, setSelectedIncident] = useState<Incident | null>(null);
    const [isEditModalOpen, setIsEditModalOpen] = useState(false);
    const [isDetailModalOpen, setIsDetailModalOpen] = useState(false);
    const [editFormData, setEditFormData] = useState<Partial<Incident>>({});

    const filteredIncidents = incidents.filter(i => {
        if (filter === 'todos') return true;
        if (filter === 'mis_incidencias') return i.creado_por_id === currentUser?.id;
        if (filter === 'sin_resolver') return i.estado !== 'resuelta' && i.estado !== 'cerrada';
        if (filter === 'resueltas') return i.estado === 'resuelta' || i.estado === 'cerrada';
        return i.estado === filter;
    });

    const formatSafeDate = (dateString: string | null | undefined, formatStr: string = 'd MMM yyyy') => {
        if (!dateString) return 'Sin fecha';
        try {
            const date = new Date(dateString);
            if (isNaN(date.getTime())) return 'Fecha inválida';
            return format(date, formatStr, { locale: es });
        } catch (error) {
            return 'Fecha inválida';
        }
    };

    const getPriorityColor = (p: string) => {
        switch (p) {
            case 'urgente': return 'danger';
            case 'alta': return 'warning';
            case 'media': return 'info';
            default: return 'default';
        }
    };

    const getStatusColor = (s: string) => {
        switch (s) {
            case 'resuelta': return 'success';
            case 'en_proceso': return 'warning';
            case 'nueva': return 'danger';
            case 'en_revision': return 'info';
            case 'aprobada': return 'success';
            case 'rechazada': return 'danger';
            case 'cerrada': return 'default';
            default: return 'default';
        }
    };

    const getRoleBadgeClasses = (rol: string | undefined) => {
        switch (rol?.toLowerCase()) {
            case 'admin': return 'bg-blue-100 text-blue-700 border-blue-200';
            case 'presidente': return 'bg-purple-100 text-purple-700 border-purple-200';
            case 'propietario': return 'bg-green-100 text-green-700 border-green-200';
            default: return 'bg-slate-100 text-slate-700 border-slate-200';
        }
    };

    const canEdit = () => {
        if (!currentUser) return false;
        const userRole = currentUser.rol || currentUser.role;
        return userRole === 'admin';
    };

    const handleEditClick = (incident: Incident) => {
        setEditFormData(incident);
        setIsEditModalOpen(true);
    };

    const handleSaveEdit = async () => {
        if (!editFormData.id) return;
        
        console.log('=== GUARDANDO CAMBIOS INCIDENCIA ===');
        console.log('ID incidencia:', editFormData.id);
        console.log('Datos a actualizar:', editFormData);
        console.log('Usuario actual:', currentUser?.rol || currentUser?.role);

        try {
            const updatedIncident = await updateIncident(editFormData.id, editFormData);

            // Notify user about update
            const nuevoEstado = editFormData.estado;
            const targetUserId = editFormData.creado_por_id || editFormData.propietarioId;

            if (targetUserId) {
                console.log('Enviando notificación a usuario:', targetUserId);
                addNotification(targetUserId, {
                    usuario_id: targetUserId,
                    tipo: 'incidencia',
                    titulo: 'Tu incidencia ha sido actualizada',
                    mensaje: `Tu incidencia "${editFormData.titulo}" cambió a estado: ${editFormData.estado}`,
                    enlace: '/incidencias'
                });
            }

            addToast("Incidencia actualizada", "success");
            setIsEditModalOpen(false);
            if (selectedIncident?.id === editFormData.id) {
                setSelectedIncident(updatedIncident);
            }
        } catch (err) {
            console.error('Error al guardar incidencia:', err);
            addToast("Error al actualizar la incidencia", "error");
        }
    };

    const handleDeleteIncident = async (id: number) => {
        if (window.confirm('¿Estás seguro de que quieres eliminar esta incidencia?')) {
            await supabase.from('incidencias').delete().eq('id', id);
            addToast("Incidencia eliminada", "success");
            setIsEditModalOpen(false);
            setTimeout(() => window.location.reload(), 800);
        }
    };

    const IncidentDetailModal = ({ incident, onClose }: { incident: Incident, onClose: () => void }) => (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm animate-in fade-in duration-200">
            <Card className="w-full max-w-2xl bg-white shadow-2xl animate-in zoom-in-95 duration-200 overflow-hidden">
                <div className="flex justify-between items-center p-6 border-b border-slate-100">
                    <div className="flex items-center gap-3">
                        <Badge variant={getStatusColor(incident.estado)} className="capitalize">
                            {incident.estado.replace('_', ' ')}
                        </Badge>
                        <span className="text-sm text-slate-400 font-mono">#{incident.id.toString().padStart(4, '0')}</span>
                    </div>
                    <button onClick={onClose} className="p-2 hover:bg-slate-100 rounded-full transition-colors text-slate-400">
                        <X className="w-5 h-5" />
                    </button>
                </div>

                <div className="p-8 max-h-[80vh] overflow-y-auto">
                    <div className="flex justify-between items-start mb-6">
                        <h2 className="text-2xl font-bold text-slate-900">{incident.titulo}</h2>
                        <Badge variant={getPriorityColor(incident.prioridad)} className="capitalize">
                            Prioridad {incident.prioridad}
                        </Badge>
                    </div>

                    <div className="grid grid-cols-2 gap-6 mb-8 bg-slate-50 p-4 rounded-xl">
                        <div>
                            <p className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-1">Categoría</p>
                            <p className="text-slate-700 font-medium capitalize">{incident.categoria}</p>
                        </div>
                        <div>
                            <p className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-1">Ubicación</p>
                            <p className="text-slate-700 font-medium">{incident.ubicacion}</p>
                        </div>
                        <div>
                            <p className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-1">Fecha de Creación</p>
                            <p className="text-slate-700 font-medium">{formatSafeDate(incident.fechaCreacion, 'PPP p')}</p>
                        </div>
                        <div>
                            <p className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-1">Creado por</p>
                            <div className="flex items-center gap-2">
                                <p className="text-slate-900 font-bold text-lg">{incident.creado_por_nombre || 'Usuario'}</p>
                                <Badge className={`capitalize py-1 px-3 ${getRoleBadgeClasses(incident.creado_por_rol)}`}>
                                    {incident.creado_por_rol || 'Vecino'}
                                </Badge>
                            </div>
                            <p className="text-xs text-slate-400 mt-1">Reportado el {formatSafeDate(incident.fechaCreacion, 'PPPP')}</p>
                        </div>
                    </div>

                    <div className="mb-8">
                        <p className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2">Descripción</p>
                        <div className="bg-white border border-slate-100 p-4 rounded-lg text-slate-600 leading-relaxed">
                            {incident.descripcion}
                        </div>
                    </div>

                    <div className="flex justify-end gap-3 pt-6 border-t border-slate-100">
                        {canEdit() && (
                            <button
                                onClick={() => {
                                    handleEditClick(incident);
                                    onClose();
                                }}
                                className="flex items-center px-6 py-2 bg-primary text-white rounded-lg hover:bg-blue-600 transition-colors shadow-lg shadow-blue-500/30 font-medium"
                            >
                                <Edit2 className="w-4 h-4 mr-2" />
                                Editar
                            </button>
                        )}
                        <button
                            onClick={onClose}
                            className="px-6 py-2 rounded-lg border border-slate-300 text-slate-700 font-medium hover:bg-slate-50 transition-colors"
                        >
                            Cerrar
                        </button>
                    </div>
                </div>
            </Card>
        </div>
    );


    const IncidentEditModal = () => {
        return (
            <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm animate-in fade-in duration-200">
                <Card className="w-full max-w-2xl bg-white shadow-2xl animate-in zoom-in-95 duration-200">
                    <div className="flex justify-between items-center p-6 border-b border-slate-100">
                        <h2 className="text-xl font-bold text-slate-900">Editar Incidencia</h2>
                        <button onClick={() => setIsEditModalOpen(false)} className="p-2 hover:bg-slate-100 rounded-full transition-colors text-slate-400">
                            <X className="w-5 h-5" />
                        </button>
                    </div>

                    <div className="p-8 space-y-5 max-h-[70vh] overflow-y-auto">
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                            <div>
                                <label className="block text-sm font-semibold text-slate-700 mb-1">Creado por</label>
                                <input
                                    readOnly
                                    type="text"
                                    className="w-full px-4 py-2 rounded-lg border border-slate-200 bg-slate-50 text-slate-500 outline-none"
                                    value={`${editFormData.creado_por_nombre || 'Usuario'} (${editFormData.creado_por_rol || 'Vecino'})`}
                                />
                            </div>

                            <div className="md:col-span-1">
                                <label className="block text-sm font-semibold text-slate-700 mb-1">Título</label>
                                <input
                                    type="text"
                                    className="w-full px-4 py-2 rounded-lg border border-slate-200 focus:ring-2 focus:ring-primary outline-none"
                                    value={editFormData.titulo || ''}
                                    onChange={e => setEditFormData({ ...editFormData, titulo: e.target.value })}
                                />
                            </div>

                            <div>
                                <label className="block text-sm font-semibold text-slate-700 mb-1">Categoría</label>
                                <select
                                    className="w-full px-4 py-2 rounded-lg border border-slate-200 focus:ring-2 focus:ring-primary outline-none"
                                    value={editFormData.categoria || ''}
                                    onChange={e => setEditFormData({ ...editFormData, categoria: e.target.value as IncidentCategory })}
                                >
                                    <option value="fontaneria">Fontanería</option>
                                    <option value="electricidad">Electricidad</option>
                                    <option value="ascensor">Ascensor</option>
                                    <option value="limpieza">Limpieza</option>
                                    <option value="porteria">Portería</option>
                                    <option value="estructural">Estructural</option>
                                    <option value="otros">Otros</option>
                                </select>
                            </div>

                            <div>
                                <label className="block text-sm font-semibold text-slate-700 mb-1">Prioridad</label>
                                <select
                                    className="w-full px-4 py-2 rounded-lg border border-slate-200 focus:ring-2 focus:ring-primary outline-none"
                                    value={editFormData.prioridad || ''}
                                    onChange={e => setEditFormData({ ...editFormData, prioridad: e.target.value as IncidentPriority })}
                                >
                                    <option value="baja">Baja</option>
                                    <option value="media">Media</option>
                                    <option value="alta">Alta</option>
                                    <option value="urgente">Urgente</option>
                                </select>
                            </div>

                            <div>
                                <label className="block text-sm font-semibold text-slate-700 mb-1">Estado</label>
                                <select
                                    className="w-full px-4 py-2 rounded-lg border border-slate-200 focus:ring-2 focus:ring-primary outline-none"
                                    value={editFormData.estado || ''}
                                    onChange={e => setEditFormData({ ...editFormData, estado: e.target.value as IncidentStatus })}
                                >
                                    <option value="nueva">🟡 Pendiente</option>
                                    <option value="resuelta">✅ Resuelta</option>
                                    <option value="rechazada">🔴 Rechazada</option>
                                </select>
                            </div>
                        </div>

                        <div>
                            <label className="block text-sm font-semibold text-slate-700 mb-1">Descripción</label>
                            <textarea
                                rows={4}
                                className="w-full px-4 py-2 rounded-lg border border-slate-200 focus:ring-2 focus:ring-primary outline-none"
                                value={editFormData.descripcion || ''}
                                onChange={e => setEditFormData({ ...editFormData, descripcion: e.target.value })}
                            />
                        </div>
                    </div>

                    <div className="p-6 border-t border-slate-100 flex justify-end gap-3">
                        {canEdit() && (
                            <button
                                onClick={() => editFormData.id && handleDeleteIncident(editFormData.id)}
                                className="mr-auto px-6 py-2 rounded-lg bg-rose-50 text-rose-600 font-medium hover:bg-rose-100 transition-colors"
                            >
                                Eliminar
                            </button>
                        )}
                        <button
                            onClick={() => setIsEditModalOpen(false)}
                            className="px-6 py-2 rounded-lg border border-slate-300 text-slate-700 font-medium hover:bg-slate-50 transition-colors"
                        >
                            Cancelar
                        </button>
                        <button
                            onClick={handleSaveEdit}
                            disabled={loading}
                            className="px-6 py-2 rounded-lg bg-primary text-white font-medium hover:bg-blue-600 shadow-lg shadow-blue-500/30 transition-all flex items-center"
                        >
                            {loading && <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>}
                            <Save className="w-4 h-4 mr-2" />
                            Guardar Cambios
                        </button>
                    </div>
                </Card>
            </div>
        );
    };

    return (
        <div className="space-y-6">
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
                <div>
                    <h1 className="text-2xl font-bold text-slate-900">Incidencias</h1>
                    <p className="text-slate-500">Gestión y seguimiento de problemas</p>
                </div>
                <Link
                    to="/incidencias/nueva"
                    className="flex items-center px-4 py-2 bg-primary text-white rounded-lg hover:bg-blue-600 transition-colors shadow-lg shadow-blue-500/30"
                >
                    <Plus className="w-5 h-5 mr-2" />
                    Nueva Incidencia
                </Link>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                {[
                    { id: 'todos', label: 'Todas' },
                    { id: 'mis_incidencias', label: 'Mis incidencias' },
                    { id: 'sin_resolver', label: 'Sin resolver' },
                    { id: 'resueltas', label: 'Resueltas' }
                ].map((f) => (
                    <button
                        key={f.id}
                        onClick={() => setFilter(f.id)}
                        className={`flex items-center justify-center p-3 rounded-xl border font-medium transition-all ${filter === f.id
                            ? 'bg-blue-50 border-primary text-primary'
                            : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
                            }`}
                    >
                        {f.label}
                    </button>
                ))}
            </div>

            {loading && incidents.length === 0 && (
                <div className="flex justify-center items-center py-8">
                    <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
                </div>
            )}
            {!loading && (
                <div className="grid grid-cols-1 gap-4">
                    {filteredIncidents.map((incident) => (
                        <Card
                            key={incident.id}
                            onClick={() => {
                                setSelectedIncident(incident);
                                setIsDetailModalOpen(true);
                            }}
                            className="hover:border-blue-200 transition-colors cursor-pointer group"
                        >
                            <div className="flex items-start justify-between">
                                <div className="flex-1">
                                    <div className="flex items-center gap-3 mb-2">
                                        <Badge variant={getPriorityColor(incident.prioridad)} className="capitalize">
                                            {incident.prioridad}
                                        </Badge>
                                        <span className="text-xs text-slate-400">#{incident.id.toString().padStart(4, '0')}</span>
                                        <span className="text-xs text-slate-400 flex items-center">
                                            <Clock className="w-3 h-3 mr-1" />
                                            {formatSafeDate(incident.fechaCreacion)}
                                        </span>
                                    </div>
                                    <h3 className="text-lg font-semibold text-slate-800 group-hover:text-primary transition-colors">
                                        {incident.titulo}
                                    </h3>
                                    <p className="text-slate-600 mt-1 line-clamp-2">{incident.descripcion}</p>
                                    <div className="flex flex-wrap items-center gap-x-4 gap-y-2 mt-4 text-sm text-slate-500">
                                        <div className="flex items-center">
                                            <span className="font-medium mr-2">Ubicación:</span> {incident.ubicacion}
                                        </div>
                                        <div className="flex items-center">
                                            <span className="font-medium mr-2">Categoría:</span> <span className="capitalize">{incident.categoria}</span>
                                        </div>
                                        <div className="flex items-center bg-slate-50 px-2 py-0.5 rounded border border-slate-100">
                                            <span className="text-xs font-semibold text-slate-400 mr-2">CREADO POR:</span>
                                            <span className="font-medium text-slate-700 mr-2">{incident.creado_por_nombre || 'Usuario'}</span>
                                            <Badge className={`text-[10px] px-1.5 py-0 capitalize ${getRoleBadgeClasses(incident.creado_por_rol)}`}>
                                                {incident.creado_por_rol || 'Vecino'}
                                            </Badge>
                                        </div>
                                    </div>
                                </div>

                                <div className="flex flex-col items-end gap-2 ml-4">
                                    <Badge variant={getStatusColor(incident.estado)} className="capitalize px-3 py-1">
                                        {incident.estado.replace('_', ' ')}
                                    </Badge>
                                    <div className="flex gap-2 mt-2">
                                        {canEdit() && (
                                            <button
                                                onClick={(e) => {
                                                    e.stopPropagation();
                                                    handleEditClick(incident);
                                                }}
                                                className="p-2 rounded-full bg-slate-50 text-slate-400 hover:bg-white hover:text-primary hover:shadow-md transition-all border border-transparent hover:border-slate-100"
                                                title="Editar incidencia"
                                            >
                                                <Edit2 className="w-4 h-4" />
                                            </button>
                                        )}
                                        <div className="p-2 rounded-full bg-slate-50 text-slate-400 group-hover:bg-blue-50 group-hover:text-primary transition-colors">
                                            <ChevronRight className="w-5 h-5" />
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </Card>
                    ))}
                </div>
            )}

            {isDetailModalOpen && selectedIncident && (
                <IncidentDetailModal
                    incident={selectedIncident}
                    onClose={() => {
                        setIsDetailModalOpen(false);
                        setSelectedIncident(null);
                    }}
                />
            )}


            {isEditModalOpen && <IncidentEditModal />}
        </div>
    );
};

export default IncidentList;
