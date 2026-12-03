import React, { useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useData } from '../../context/DataContext';
import { useToast } from '../../context/ToastContext';
import { useNotifications } from '../../context/NotificationContext';
import { Card } from '../../components/ui/Card';
import { Badge } from '../../components/ui/Badge';
import {
    ArrowLeft,
    Clock,
    MapPin,
    Tag,
    User as UserIcon,
    AlertTriangle,
    ShieldAlert,
    Edit2,
    Save,
    X,
    MessageSquare,
    Send
} from 'lucide-react';
import { format } from 'date-fns';
import { es } from 'date-fns/locale';
import type { Incident, IncidentStatus, IncidentPriority, IncidentCategory } from '../../types';

export const formatSafeDate = (dateString: string | null | undefined, formatStr: string = 'd MMM yyyy'): string => {
    if (!dateString) return 'Sin fecha';
    try {
        const date = new Date(dateString);
        if (isNaN(date.getTime())) return 'Fecha inválida';
        return format(date, formatStr, { locale: es });
    } catch (error) {
        return 'Fecha inválida';
    }
};

export const getPriorityColor = (p: string): 'danger' | 'warning' | 'info' | 'default' => {
    switch (p?.toLowerCase()) {
        case 'urgente': return 'danger';
        case 'alta': return 'warning';
        case 'media': return 'info';
        default: return 'default';
    }
};

export const getStatusColor = (s: string): 'success' | 'warning' | 'danger' | 'info' | 'default' => {
    switch (s?.toLowerCase()) {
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

export const getRoleBadgeClasses = (rol: string | undefined): string => {
    switch (rol?.toLowerCase()) {
        case 'admin': return 'bg-blue-100 text-blue-700 border-blue-200';
        case 'presidente': return 'bg-purple-100 text-purple-700 border-purple-200';
        case 'propietario': return 'bg-green-100 text-green-700 border-green-200';
        default: return 'bg-slate-100 text-slate-700 border-slate-200';
    }
};

const IncidentDetail: React.FC = () => {
    const { id } = useParams<{ id: string }>();
    const navigate = useNavigate();
    const { incidents, currentUser, updateIncident, loading } = useData();
    const { addToast } = useToast();
    const { addNotification } = useNotifications();

    const [isEditModalOpen, setIsEditModalOpen] = useState(false);
    const [editFormData, setEditFormData] = useState<Partial<Incident>>({});
    const [newCommentText, setNewCommentText] = useState('');
    const [isSavingComment, setIsSavingComment] = useState(false);

    const userRole = (currentUser?.rol || currentUser?.role || '').toLowerCase();
    const isStaff = userRole === 'admin' || userRole === 'presidente';

    const incident = incidents.find(i => String(i.id) === String(id));

    // Permission evaluation
    const isCreator = incident && incident.creado_por_id != null && Number(incident.creado_por_id) === Number(currentUser?.id);
    const isOwnerByPropietarioId = incident && incident.propietarioId != null && (
        Number(incident.propietarioId) === Number(currentUser?.id) ||
        (currentUser?.propietarioId != null && Number(incident.propietarioId) === Number(currentUser.propietarioId))
    );
    const isOwnerByPropietarioIdSnake = incident && incident.propietario_id != null && (
        Number(incident.propietario_id) === Number(currentUser?.id) ||
        (currentUser?.propietarioId != null && Number(incident.propietario_id) === Number(currentUser.propietarioId))
    );
    const isOwner = isCreator || isOwnerByPropietarioId || isOwnerByPropietarioIdSnake;

    const isCommonArea = incident ? (
        (!incident.propietarioId && !incident.propietario_id) ||
        ['portal', 'garaje', 'ascensor', 'escalera', 'rellano', 'fachada', 'tejado', 'jardin', 'jardín', 'piscina', 'comun', 'común']
            .some(k => (incident.ubicacion || '').toLowerCase().includes(k))
    ) : false;

    const canView = isStaff || isOwner || isCommonArea;

    const handleBack = () => {
        if (window.history.state && window.history.state.idx > 0) {
            navigate(-1);
        } else {
            navigate('/incidencias');
        }
    };

    const handleOpenEdit = () => {
        if (!incident) return;
        setEditFormData({
            id: incident.id,
            titulo: incident.titulo,
            descripcion: incident.descripcion,
            categoria: incident.categoria,
            prioridad: incident.prioridad,
            estado: incident.estado,
            ubicacion: incident.ubicacion,
            creado_por_nombre: incident.creado_por_nombre,
            creado_por_rol: incident.creado_por_rol,
            creado_por_id: incident.creado_por_id,
            propietarioId: incident.propietarioId
        });
        setIsEditModalOpen(true);
    };

    const handleSaveEdit = async () => {
        if (!editFormData.id) return;
        try {
            await updateIncident(editFormData.id, editFormData);

            const targetUserId = editFormData.creado_por_id || editFormData.propietarioId;
            if (targetUserId) {
                addNotification(targetUserId, {
                    usuario_id: targetUserId,
                    tipo: 'incidencia',
                    titulo: 'Tu incidencia ha sido actualizada',
                    mensaje: `Tu incidencia "${editFormData.titulo}" cambió a estado: ${editFormData.estado}`,
                    enlace: `/incidencias/${editFormData.id}`
                });
            }

            addToast('Incidencia actualizada correctamente', 'success');
            setIsEditModalOpen(false);
        } catch (err) {
            console.error('Error al guardar incidencia:', err);
            addToast('Error al actualizar la incidencia', 'error');
        }
    };

    const handleAddComment = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!newCommentText.trim() || !incident) return;

        setIsSavingComment(true);
        try {
            const newComment = {
                id: Date.now(),
                usuarioId: currentUser?.id || 0,
                nombreUsuario: currentUser?.nombre || currentUser?.name || 'Usuario',
                texto: newCommentText.trim(),
                fecha: new Date().toISOString(),
                esInterno: false
            };

            const updatedComments = [...(incident.comentarios || []), newComment];
            await updateIncident(incident.id, { comentarios: updatedComments });
            setNewCommentText('');
            addToast('Comentario añadido', 'success');
        } catch (err) {
            console.error('Error al agregar comentario:', err);
            addToast('No se pudo guardar el comentario', 'error');
        } finally {
            setIsSavingComment(false);
        }
    };

    // Edge Case: Loading
    if (loading && !incident) {
        return (
            <div className="flex flex-col items-center justify-center min-h-[50vh]">
                <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-primary mb-4"></div>
                <p className="text-slate-500 font-medium">Cargando incidencia...</p>
            </div>
        );
    }

    // Edge Case: Incident Not Found
    if (!incident) {
        return (
            <div className="max-w-2xl mx-auto py-12 px-4 animate-in fade-in duration-300">
                <Card className="p-8 text-center border-none shadow-sm bg-white">
                    <div className="w-16 h-16 bg-rose-50 text-rose-500 rounded-full flex items-center justify-center mx-auto mb-4">
                        <AlertTriangle className="w-8 h-8" />
                    </div>
                    <h2 className="text-2xl font-bold text-slate-800 mb-2">Incidencia no encontrada</h2>
                    <p className="text-slate-500 text-sm mb-6 max-w-md mx-auto">
                        La incidencia que buscas no existe o ha sido eliminada. Comprueba el identificador o regresa al listado.
                    </p>
                    <button
                        onClick={handleBack}
                        className="inline-flex items-center px-5 py-2.5 bg-primary text-white rounded-xl font-semibold shadow-md shadow-blue-500/20 hover:bg-blue-600 transition-all text-sm"
                    >
                        <ArrowLeft className="w-4 h-4 mr-2" />
                        Volver a incidencias
                    </button>
                </Card>
            </div>
        );
    }

    // Edge Case: Permission Denied
    if (!canView) {
        return (
            <div className="max-w-2xl mx-auto py-12 px-4 animate-in fade-in duration-300">
                <Card className="p-8 text-center border-none shadow-sm bg-white">
                    <div className="w-16 h-16 bg-amber-50 text-amber-500 rounded-full flex items-center justify-center mx-auto mb-4">
                        <ShieldAlert className="w-8 h-8" />
                    </div>
                    <h2 className="text-2xl font-bold text-slate-800 mb-2">Acceso restringido</h2>
                    <p className="text-slate-500 text-sm mb-6 max-w-md mx-auto">
                        No tienes permisos para ver esta incidencia. Sólo puedes acceder a incidencias que hayas reportado o de áreas comunes de la comunidad.
                    </p>
                    <button
                        onClick={handleBack}
                        className="inline-flex items-center px-5 py-2.5 bg-primary text-white rounded-xl font-semibold shadow-md shadow-blue-500/20 hover:bg-blue-600 transition-all text-sm"
                    >
                        <ArrowLeft className="w-4 h-4 mr-2" />
                        Volver a incidencias
                    </button>
                </Card>
            </div>
        );
    }

    const ticketNumber = incident.numero_ticket || `#${incident.id.toString().padStart(4, '0')}`;
    const creationDateFormatted = formatSafeDate(incident.fechaCreacion || incident.fecha_creacion, 'PPP p');
    const creationFullDate = formatSafeDate(incident.fechaCreacion || incident.fecha_creacion, 'PPPP');

    return (
        <div className="max-w-4xl mx-auto space-y-6 pb-12 animate-in fade-in duration-300">
            {/* Top Navigation Bar */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <button
                    onClick={handleBack}
                    className="inline-flex items-center text-sm font-semibold text-slate-600 hover:text-primary transition-colors group w-fit"
                >
                    <span className="p-2 rounded-lg bg-white border border-slate-200 group-hover:border-blue-200 group-hover:bg-blue-50/50 shadow-sm mr-2 transition-all">
                        <ArrowLeft className="w-4 h-4 text-slate-600 group-hover:text-primary transition-colors" />
                    </span>
                    Volver a incidencias
                </button>

                {isStaff && (
                    <button
                        onClick={handleOpenEdit}
                        className="inline-flex items-center px-4 py-2 bg-primary text-white text-sm font-bold rounded-xl shadow-md shadow-blue-500/20 hover:bg-blue-600 transition-all self-start sm:self-auto"
                    >
                        <Edit2 className="w-4 h-4 mr-2" />
                        Editar Incidencia
                    </button>
                )}
            </div>

            {/* Main Incident Card */}
            <Card className="border-none shadow-sm bg-white overflow-hidden p-6 sm:p-8">
                {/* Header with ticket and badges */}
                <div className="flex flex-wrap items-center justify-between gap-3 pb-6 border-b border-slate-100">
                    <div className="flex items-center gap-3">
                        <span className="font-mono text-sm font-bold text-slate-500 bg-slate-100 px-3 py-1 rounded-lg">
                            {ticketNumber}
                        </span>
                        <Badge variant={getStatusColor(incident.estado)} className="capitalize px-3 py-1 text-xs font-bold">
                            {incident.estado.replace('_', ' ')}
                        </Badge>
                    </div>

                    <div className="flex items-center gap-2">
                        <Badge variant={getPriorityColor(incident.prioridad)} className="capitalize px-3 py-1 text-xs font-bold">
                            Prioridad {incident.prioridad}
                        </Badge>
                    </div>
                </div>

                {/* Title */}
                <div className="py-6">
                    <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight leading-tight">
                        {incident.titulo}
                    </h1>
                </div>

                {/* Key Metadata Grid */}
                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4 p-5 rounded-2xl bg-slate-50 border border-slate-100/80 mb-8">
                    {/* Category */}
                    <div className="flex items-start gap-3">
                        <div className="p-2.5 rounded-xl bg-white border border-slate-200/70 text-blue-600 shadow-sm">
                            <Tag className="w-4 h-4" />
                        </div>
                        <div>
                            <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Categoría</p>
                            <p className="text-sm font-semibold text-slate-800 capitalize mt-0.5">{incident.categoria}</p>
                        </div>
                    </div>

                    {/* Location */}
                    <div className="flex items-start gap-3">
                        <div className="p-2.5 rounded-xl bg-white border border-slate-200/70 text-emerald-600 shadow-sm">
                            <MapPin className="w-4 h-4" />
                        </div>
                        <div>
                            <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Ubicación</p>
                            <p className="text-sm font-semibold text-slate-800 mt-0.5">{incident.ubicacion || 'No especificada'}</p>
                        </div>
                    </div>

                    {/* Creation Date */}
                    <div className="flex items-start gap-3">
                        <div className="p-2.5 rounded-xl bg-white border border-slate-200/70 text-amber-600 shadow-sm">
                            <Clock className="w-4 h-4" />
                        </div>
                        <div>
                            <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Fecha Creación</p>
                            <p className="text-sm font-semibold text-slate-800 mt-0.5">{creationDateFormatted}</p>
                        </div>
                    </div>

                    {/* Creator */}
                    <div className="flex items-start gap-3">
                        <div className="p-2.5 rounded-xl bg-white border border-slate-200/70 text-purple-600 shadow-sm">
                            <UserIcon className="w-4 h-4" />
                        </div>
                        <div>
                            <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Reportado por</p>
                            <div className="flex items-center gap-1.5 mt-0.5">
                                <span className="text-sm font-semibold text-slate-800">{incident.creado_por_nombre || 'Usuario'}</span>
                                <Badge className={`text-[9px] px-1.5 py-0 capitalize ${getRoleBadgeClasses(incident.creado_por_rol)}`}>
                                    {incident.creado_por_rol || 'Vecino'}
                                </Badge>
                            </div>
                        </div>
                    </div>
                </div>

                {/* Description */}
                <div className="space-y-3 mb-8">
                    <h3 className="text-xs font-bold text-slate-400 uppercase tracking-wider">Descripción del problema</h3>
                    <div className="p-6 rounded-2xl bg-white border border-slate-200/80 shadow-sm text-slate-700 leading-relaxed whitespace-pre-wrap font-normal text-base">
                        {incident.descripcion}
                    </div>
                    <p className="text-xs text-slate-400 italic">Reportado formalmente el {creationFullDate}</p>
                </div>

                {/* Follow-up / Comments Section */}
                <div className="pt-6 border-t border-slate-100 space-y-6">
                    <div className="flex items-center justify-between">
                        <h3 className="text-sm font-bold text-slate-800 flex items-center gap-2">
                            <MessageSquare className="w-4 h-4 text-blue-600" />
                            Seguimiento y Comentarios
                            <span className="text-xs font-medium text-slate-400">
                                ({incident.comentarios?.length || 0})
                            </span>
                        </h3>
                    </div>

                    {/* List of comments */}
                    {incident.comentarios && incident.comentarios.length > 0 ? (
                        <div className="space-y-3">
                            {incident.comentarios.map((c) => (
                                <div key={c.id} className="p-4 rounded-xl bg-slate-50 border border-slate-100">
                                    <div className="flex justify-between items-center mb-1.5">
                                        <div className="flex items-center gap-2">
                                            <span className="text-xs font-bold text-slate-800">{c.nombreUsuario}</span>
                                            {c.esInterno && (
                                                <span className="text-[9px] px-1.5 py-0.5 rounded bg-amber-100 text-amber-700 font-bold uppercase">
                                                    Nota Interna
                                                </span>
                                            )}
                                        </div>
                                        <span className="text-[10px] text-slate-400">{formatSafeDate(c.fecha, 'd MMM HH:mm')}</span>
                                    </div>
                                    <p className="text-sm text-slate-600 whitespace-pre-wrap">{c.texto}</p>
                                </div>
                            ))}
                        </div>
                    ) : (
                        <div className="p-6 rounded-xl bg-slate-50/50 border border-slate-100 text-center">
                            <p className="text-xs text-slate-400 italic">
                                No hay comentarios ni notas de seguimiento para esta incidencia aún.
                            </p>
                        </div>
                    )}

                    {/* Add comment form */}
                    <form onSubmit={handleAddComment} className="flex gap-2">
                        <input
                            type="text"
                            placeholder="Escribe un comentario o actualización de seguimiento..."
                            value={newCommentText}
                            onChange={(e) => setNewCommentText(e.target.value)}
                            className="flex-1 px-4 py-2.5 rounded-xl border border-slate-200 text-sm focus:ring-2 focus:ring-primary focus:border-transparent outline-none bg-slate-50/40 focus:bg-white transition-all"
                        />
                        <button
                            type="submit"
                            disabled={isSavingComment || !newCommentText.trim()}
                            className="px-4 py-2.5 bg-primary text-white rounded-xl text-sm font-bold hover:bg-blue-600 transition-colors disabled:opacity-50 flex items-center shadow-sm"
                        >
                            <Send className="w-4 h-4 mr-1.5" />
                            Enviar
                        </button>
                    </form>
                </div>
            </Card>

            {/* Edit Modal (Preserving Admin / Presidente Edit functionality) */}
            {isEditModalOpen && (
                <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm animate-in fade-in duration-200">
                    <Card className="w-full max-w-2xl bg-white shadow-2xl animate-in zoom-in-95 duration-200">
                        <div className="flex justify-between items-center p-6 border-b border-slate-100">
                            <h2 className="text-xl font-bold text-slate-900">Editar Incidencia {ticketNumber}</h2>
                            <button
                                onClick={() => setIsEditModalOpen(false)}
                                className="p-2 hover:bg-slate-100 rounded-full transition-colors text-slate-400"
                            >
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
                                        <option value="nueva">🟡 Nueva / Pendiente</option>
                                        <option value="en_proceso">🟠 En Proceso</option>
                                        <option value="resuelta">✅ Resuelta</option>
                                        <option value="rechazada">🔴 Rechazada</option>
                                        <option value="cerrada">⚪ Cerrada</option>
                                    </select>
                                </div>

                                <div>
                                    <label className="block text-sm font-semibold text-slate-700 mb-1">Ubicación</label>
                                    <input
                                        type="text"
                                        className="w-full px-4 py-2 rounded-lg border border-slate-200 focus:ring-2 focus:ring-primary outline-none"
                                        value={editFormData.ubicacion || ''}
                                        onChange={e => setEditFormData({ ...editFormData, ubicacion: e.target.value })}
                                    />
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
            )}
        </div>
    );
};

export default IncidentDetail;
