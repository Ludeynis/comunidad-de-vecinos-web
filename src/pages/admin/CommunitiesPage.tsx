import { useState } from 'react';
import { useData } from '../../context/DataContext';
import { Card } from '../../components/ui/Card';
import { Badge } from '../../components/ui/Badge';
import { Plus, Building2, MapPin, Users, Settings, Trash2, Edit2, Globe, X, AlertTriangle, KeyRound, Copy, Check, RefreshCw } from 'lucide-react';
import { useToast } from '../../context/ToastContext';
import { useNavigate } from 'react-router-dom';
import api from '../../services/api';

const CommunitiesPage = () => {
    const { communities, loading } = useData();
    const { addToast } = useToast();

    // State
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [isEditMode, setIsEditMode] = useState(false);
    const [selectedCommunity, setSelectedCommunity] = useState<any>(null);
    const [showDeleteConfirm, setShowDeleteConfirm] = useState<number | null>(null);
    const [isSaving, setIsSaving] = useState(false);
    const [inviteCodes, setInviteCodes] = useState<Record<number, string>>({});
    const [copiedId, setCopiedId] = useState<number | null>(null);
    const [regeneratingId, setRegeneratingId] = useState<number | null>(null);

    const navigate = useNavigate();

    // Form data
    const [formData, setFormData] = useState({
        nombre: '',
        ciudad: '',
        direccion: '',
        vecinos: 0
    });

    if (loading && communities.length === 0) {
        return <div className="p-8 text-center">Cargando comunidades...</div>;
    }

    const handleOpenAdd = () => {
        setFormData({ nombre: '', ciudad: '', direccion: '', vecinos: 0 });
        setIsEditMode(false);
        setSelectedCommunity(null);
        setIsModalOpen(true);
    };

    const handleOpenEdit = (comm: any) => {
        setFormData({
            nombre: comm.nombre || '',
            ciudad: comm.ciudad || '',
            direccion: comm.direccion || '',
            vecinos: comm.vecinos || 0
        });
        setIsEditMode(true);
        setSelectedCommunity(comm);
        setIsModalOpen(true);
    };

    const handleDelete = async (id: number) => {
        try {
            await api.communities.delete(id);
            addToast('Comunidad eliminada correctamente', 'success');
            setShowDeleteConfirm(null);
            setTimeout(() => window.location.reload(), 800);
        } catch (error) {
            console.error('Error delete:', error);
            addToast('Error al eliminar comunidad', 'error');
        }
    };

    const handleGestionar = (comunidadId: number) => {
        localStorage.setItem('selected_community_id', comunidadId.toString());
        navigate('/');
        window.location.reload();
    };

    const handleCopyCode = async (commId: number, code: string) => {
        try {
            await navigator.clipboard.writeText(code);
            setCopiedId(commId);
            addToast('Código de invitación copiado', 'success');
            setTimeout(() => setCopiedId(null), 2000);
        } catch {
            addToast('No se pudo copiar el código', 'error');
        }
    };

    const handleRegenerateCode = async (commId: number) => {
        if (!window.confirm('¿Regenerar el código de invitación? El código anterior dejará de funcionar para nuevos registros.')) {
            return;
        }
        setRegeneratingId(commId);
        try {
            const res = await api.communities.regenerateInviteCode(commId);
            setInviteCodes(prev => ({ ...prev, [commId]: res.data }));
            addToast(`Nuevo código generado: ${res.data}`, 'success');
        } catch (err) {
            console.error('Error regenerando código:', err);
            addToast('Error al regenerar el código de invitación', 'error');
        } finally {
            setRegeneratingId(null);
        }
    };

    const handleSave = async (e: React.FormEvent) => {
        e.preventDefault();
        setIsSaving(true);
        try {
            const payload = {
                nombre: formData.nombre,
                ciudad: formData.ciudad,
                direccion: formData.direccion,
                vecinos: Number(formData.vecinos)
            };

            if (isEditMode && selectedCommunity) {
                await api.communities.update(selectedCommunity.id, payload);
                addToast('Comunidad actualizada correctamente', 'success');
            } else {
                await api.communities.create(payload);
                addToast('Comunidad creada correctamente', 'success');
            }
            setIsModalOpen(false);
            setTimeout(() => window.location.reload(), 800);
        } catch (error) {
            console.error('Error save:', error);
            addToast('Error al guardar la comunidad', 'error');
        } finally {
            setIsSaving(false);
        }
    };

    return (
        <div className="space-y-6">
            <div className="flex justify-between items-center bg-white p-6 rounded-2xl shadow-sm border border-slate-100">
                <div>
                    <h1 className="text-2xl font-black text-slate-800 tracking-tight">Gestión de Comunidades</h1>
                    <p className="text-slate-500 font-medium font-inter">Administra múltiples comunidades desde un solo lugar</p>
                </div>
                <button
                    onClick={handleOpenAdd}
                    className="bg-primary text-white px-5 py-2.5 rounded-xl hover:bg-blue-600 transition-all shadow-lg shadow-blue-500/20 flex items-center font-bold"
                >
                    <Plus className="w-5 h-5 mr-2" /> Nueva Comunidad
                </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {communities.map((comm: any) => (
                    <Card key={comm.id} className="p-0 overflow-hidden group hover:shadow-2xl hover:shadow-slate-200/50 transition-all duration-300 border-none shadow-xl shadow-slate-200/40 transform hover:-translate-y-1">
                        <div className="h-32 bg-gradient-to-br from-blue-600 to-indigo-700 relative overflow-hidden">
                            <div className="absolute top-4 right-4 flex gap-2">
                                <button
                                    onClick={() => setShowDeleteConfirm(comm.id)}
                                    className="p-1.5 bg-white/20 hover:bg-rose-500/80 text-white backdrop-blur-md rounded-lg transition-colors"
                                >
                                    <Trash2 className="w-4 h-4" />
                                </button>
                                <Badge variant="default" className="bg-white/20 text-white backdrop-blur-md border-transparent font-black tracking-widest text-[9px] uppercase">ACTIVA</Badge>
                            </div>
                            <Building2 className="absolute -bottom-8 -right-8 w-40 h-40 text-white/10 rotate-12" />
                        </div>
                        <div className="p-6 relative">
                            <div className="absolute -top-10 left-6 w-20 h-20 bg-white rounded-2xl shadow-xl flex items-center justify-center p-3 border border-slate-50">
                                <Globe className="w-full h-full text-primary opacity-80" />
                            </div>
                            <div className="mt-10">
                                <h3 className="text-xl font-black text-slate-800 mb-2 truncate">{comm.nombre}</h3>
                                <div className="space-y-2 mb-6">
                                    <div className="flex items-center text-sm text-slate-500 font-medium">
                                        <MapPin className="w-4 h-4 mr-2 text-slate-400" />
                                        {comm.direccion || 'Sin dirección'}
                                    </div>
                                    <div className="flex items-center text-sm text-slate-500 font-medium">
                                        <MapPin className="w-4 h-4 mr-2 text-slate-400" />
                                        {comm.ciudad || 'Sin ciudad registrada'}
                                    </div>
                                    <div className="flex items-center text-sm text-slate-500 font-medium">
                                        <Users className="w-4 h-4 mr-2 text-slate-400" />
                                        {comm.vecinos || comm._count?.usuarios || 0} Vecinos registrados
                                    </div>
                                </div>

                                {/* Código de Invitación */}
                                <div className="mb-5 p-3 rounded-xl bg-slate-50 border border-slate-100">
                                    <div className="flex items-center justify-between mb-1.5">
                                        <span className="text-[10px] font-black uppercase tracking-widest text-slate-400 flex items-center gap-1">
                                            <KeyRound className="w-3 h-3 text-primary" /> Código de invitación
                                        </span>
                                        <button
                                            type="button"
                                            onClick={() => handleRegenerateCode(comm.id)}
                                            disabled={regeneratingId === comm.id}
                                            className="text-[10px] font-bold text-primary hover:underline flex items-center gap-1 disabled:opacity-50"
                                            title="Generar nuevo código"
                                        >
                                            <RefreshCw className={`w-3 h-3 ${regeneratingId === comm.id ? 'animate-spin' : ''}`} />
                                            {inviteCodes[comm.id] || comm.codigo_invitacion ? 'Regenerar' : 'Generar'}
                                        </button>
                                    </div>
                                    <div className="flex items-center justify-between gap-2">
                                        <code className="text-sm font-black tracking-wider text-slate-800 font-mono">
                                            {inviteCodes[comm.id] || comm.codigo_invitacion || 'Sin código'}
                                        </code>
                                        {(inviteCodes[comm.id] || comm.codigo_invitacion) && (
                                            <button
                                                type="button"
                                                onClick={() => handleCopyCode(comm.id, inviteCodes[comm.id] || comm.codigo_invitacion)}
                                                className="p-1.5 rounded-lg bg-white border border-slate-200 text-slate-500 hover:text-primary hover:border-primary/30 transition-colors"
                                                title="Copiar código"
                                            >
                                                {copiedId === comm.id ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                                            </button>
                                        )}
                                    </div>
                                </div>
                                <div className="flex gap-2 pt-4 border-t border-slate-50">
                                    <button
                                        onClick={() => handleOpenEdit(comm)}
                                        className="flex-1 flex items-center justify-center gap-2 py-2 bg-slate-50 text-slate-600 rounded-lg text-xs font-bold hover:bg-slate-100 transition-colors"
                                    >
                                        <Edit2 className="w-3.5 h-3.5" /> EDITAR
                                    </button>
                                    <button
                                        onClick={() => handleGestionar(comm.id)}
                                        className="flex-1 flex items-center justify-center gap-2 py-2 bg-primary/10 text-primary rounded-lg text-xs font-bold hover:bg-primary/20 transition-colors"
                                    >
                                        <Settings className="w-3.5 h-3.5" /> GESTIONAR
                                    </button>
                                </div>
                            </div>
                        </div>
                    </Card>
                ))}

                {communities.length === 0 && (
                    <div className="lg:col-span-3 py-20 text-center bg-white rounded-3xl border-2 border-dashed border-slate-100">
                        <Building2 className="w-16 h-16 text-slate-200 mx-auto mb-4" />
                        <h3 className="text-lg font-bold text-slate-800">No hay comunidades</h3>
                        <p className="text-slate-400">Comienza añadiendo la primera comunidad del sistema.</p>
                    </div>
                )}
            </div>

            {/* Form Modal */}
            {isModalOpen && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm animate-in fade-in">
                    <div className="bg-white rounded-3xl shadow-2xl w-full max-w-lg overflow-hidden animate-in zoom-in-95">
                        <div className="flex justify-between items-center p-6 border-b border-slate-100 bg-slate-50/50">
                            <div>
                                <h3 className="text-xl font-bold text-slate-800">
                                    {isEditMode ? 'Editar Comunidad' : 'Añadir Comunidad'}
                                </h3>
                                <p className="text-sm text-slate-500">
                                    {isEditMode ? 'Modifica los datos existentes.' : 'Registra una nueva comunidad en el sistema.'}
                                </p>
                            </div>
                            <button onClick={() => setIsModalOpen(false)} className="text-slate-400 hover:text-slate-600 bg-white p-2 rounded-full shadow-sm">
                                <X className="w-5 h-5" />
                            </button>
                        </div>
                        <form onSubmit={handleSave} className="p-6 space-y-4">
                            <div>
                                <label className="block text-sm font-bold text-slate-700 mb-1">Nombre de la Comunidad <span className="text-rose-500">*</span></label>
                                <input
                                    required
                                    type="text"
                                    value={formData.nombre}
                                    onChange={(e) => setFormData({ ...formData, nombre: e.target.value })}
                                    className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all outline-none"
                                    placeholder="Ej. Residencial Las Palmeras"
                                />
                            </div>
                            <div className="grid grid-cols-2 gap-4">
                                <div>
                                    <label className="block text-sm font-bold text-slate-700 mb-1">Ciudad</label>
                                    <input
                                        type="text"
                                        value={formData.ciudad}
                                        onChange={(e) => setFormData({ ...formData, ciudad: e.target.value })}
                                        className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all outline-none"
                                        placeholder="Valencia"
                                    />
                                </div>
                                <div>
                                    <label className="block text-sm font-bold text-slate-700 mb-1">Nº Vecinos</label>
                                    <input
                                        type="number"
                                        min="0"
                                        value={formData.vecinos || ''}
                                        onChange={(e) => setFormData({ ...formData, vecinos: e.target.value === '' ? '' as any : Number(e.target.value) })}
                                        className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all outline-none"
                                        placeholder="0"
                                    />
                                </div>
                            </div>
                            <div>
                                <label className="block text-sm font-bold text-slate-700 mb-1">Dirección Completa</label>
                                <textarea
                                    value={formData.direccion}
                                    onChange={(e) => setFormData({ ...formData, direccion: e.target.value })}
                                    className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all outline-none resize-none"
                                    placeholder="Av. del Mar 123"
                                    rows={2}
                                />
                            </div>
                            <div className="pt-4 flex justify-end gap-3">
                                <button
                                    type="button"
                                    onClick={() => setIsModalOpen(false)}
                                    className="px-5 py-2.5 text-slate-600 font-bold hover:bg-slate-50 rounded-xl transition-colors"
                                >
                                    Cancelar
                                </button>
                                <button
                                    type="submit"
                                    disabled={isSaving}
                                    className="px-6 py-2.5 bg-primary text-white font-bold rounded-xl shadow-md shadow-primary/20 hover:bg-primary/90 flex items-center transition-all disabled:opacity-50"
                                >
                                    {isSaving ? 'Guardando...' : 'Guardar Comunidad'}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            {/* Delete Confim Modal */}
            {showDeleteConfirm && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm animate-in fade-in">
                    <div className="bg-white rounded-3xl shadow-2xl w-full max-w-sm p-8 text-center animate-in zoom-in-95">
                        <div className="w-16 h-16 bg-rose-100 text-rose-500 rounded-full flex items-center justify-center mx-auto mb-6">
                            <AlertTriangle className="w-8 h-8" />
                        </div>
                        <h3 className="text-xl font-black text-slate-800 mb-2">Eliminar Comunidad</h3>
                        <p className="text-sm text-slate-500 mb-8 font-medium">
                            ¿Estás seguro de que deseas eliminar esta comunidad? Esta acción no se puede deshacer y borrará todos los datos asociados.
                        </p>
                        <div className="flex gap-3">
                            <button
                                onClick={() => setShowDeleteConfirm(null)}
                                className="flex-1 py-3 text-slate-600 font-bold bg-slate-50 rounded-xl hover:bg-slate-100 transition-colors"
                            >
                                Cancelar
                            </button>
                            <button
                                onClick={() => handleDelete(showDeleteConfirm)}
                                className="flex-1 py-3 bg-rose-500 text-white rounded-xl font-bold border border-rose-600 shadow-md shadow-rose-500/20 hover:bg-rose-600 transition-colors"
                            >
                                Eliminar
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

export default CommunitiesPage;
