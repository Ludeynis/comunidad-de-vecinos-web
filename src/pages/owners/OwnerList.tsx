import { useState, useMemo, useEffect, useCallback, type ChangeEvent } from 'react';
import { useData } from '../../context/DataContext';
import { useAuth } from '../../context/AuthContext';
import { Card } from '../../components/ui/Card';
import { Badge } from '../../components/ui/Badge';
import { useToast } from '../../context/ToastContext';
import { api } from '../../services/api';
import { 
    Search, 
    Phone, 
    Mail, 
    Home, 
    Plus, 
    X, 
    Save, 
    ChevronRight, 
    User as UserIcon,
    History,
    AlertCircle,
    Calendar,
    FileText,
    Edit2,
    UserCheck,
    UserX,
    Shield,
    Clock
} from 'lucide-react';
import type { Owner, Profile, UserRole } from '../../types';
import { format } from 'date-fns';
import { es } from 'date-fns/locale';
import clsx from 'clsx';

interface InputFieldProps {
    label: string;
    type?: string;
    required?: boolean;
    value?: string | number;
    onChange?: (e: ChangeEvent<HTMLInputElement>) => void;
    error?: string;
    disabled?: boolean;
}

const InputField = ({ label, type = "text", required = false, value, onChange, error, disabled = false }: InputFieldProps) => (
    <div className="flex flex-col">
        <label className="text-sm font-medium text-slate-700 mb-1">
            {label} {required && <span className="text-red-500">*</span>}
        </label>
        <input
            type={type}
            value={value || ''}
            onChange={onChange}
            disabled={disabled}
            className={clsx(
                "px-4 py-2 rounded-lg border focus:ring-2 outline-none transition-all",
                error ? 'border-red-300 focus:ring-red-200' : 'border-slate-300 focus:ring-primary/20',
                disabled ? 'bg-slate-50 text-slate-500 cursor-not-allowed' : 'bg-white hover:border-slate-400'
            )}
        />
        {error && <span className="text-xs text-red-500 mt-1">{error}</span>}
    </div>
);

const OwnerList = () => {
    const { owners, fees, incidents, addOwner, updateOwner, refreshData } = useData();
    const { user: currentUser, selectedCommunityId } = useAuth();
    const { addToast } = useToast();

    const isAdmin = currentUser?.role === 'admin' || currentUser?.rol === 'admin';
    
    // UI State
    const [searchTerm, setSearchTerm] = useState('');
    const [selectedOwner, setSelectedOwner] = useState<Owner | null>(null);
    const [isDetailModalOpen, setIsDetailModalOpen] = useState(false);
    const [isAddModalOpen, setIsAddModalOpen] = useState(false);
    const [isEditMode, setIsEditMode] = useState(false);
    const [activeTab, setActiveTab] = useState<'info' | 'fees' | 'incidents' | 'notes'>('info');

    // Profiles (Solicitudes pendientes y gestión de roles por admin)
    const [profiles, setProfiles] = useState<Profile[]>([]);
    const [loadingProfiles, setLoadingProfiles] = useState(false);
    const [approvingProfile, setApprovingProfile] = useState<Profile | null>(null);
    const [dwellingForm, setDwellingForm] = useState({
        piso: '',
        puerta: '',
        bloque: '',
        coeficiente: '5.00',
    });
    const [savingApproval, setSavingApproval] = useState(false);
    const [updatingRoleId, setUpdatingRoleId] = useState<string | null>(null);
    
    // Form States
    const [formData, setFormData] = useState<Partial<Owner>>({});
    const [errors, setErrors] = useState<Record<string, string>>({});
    const [internalNotes, setInternalNotes] = useState('');

    const loadProfiles = useCallback(async () => {
        if (!isAdmin) return;
        setLoadingProfiles(true);
        try {
            const res = await api.profiles.getAll(selectedCommunityId || undefined);
            setProfiles((res.data as Profile[]) || []);
        } catch (err) {
            console.warn('No se pudieron cargar perfiles:', err);
        } finally {
            setLoadingProfiles(false);
        }
    }, [isAdmin, selectedCommunityId]);

    useEffect(() => {
        loadProfiles();
    }, [loadProfiles]);

    const pendingProfiles = useMemo(
        () => profiles.filter(p => p.estado === 'pendiente'),
        [profiles]
    );

    const activeProfiles = useMemo(
        () => profiles.filter(p => p.estado === 'activo'),
        [profiles]
    );

    const handleOpenApproveModal = (profile: Profile) => {
        setApprovingProfile(profile);
        setDwellingForm({
            piso: '',
            puerta: '',
            bloque: '',
            coeficiente: '5.00',
        });
    };

    const handleApproveProfile = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!approvingProfile) return;
        if (!dwellingForm.piso.trim() || !dwellingForm.puerta.trim()) {
            addToast('Piso y puerta son obligatorios para aprobar al propietario', 'error');
            return;
        }
        setSavingApproval(true);
        try {
            const targetCommunityId = approvingProfile.comunidad_id || selectedCommunityId || 1;
            await api.profiles.approveAndAssignDwelling(approvingProfile.id, {
                comunidadId: targetCommunityId,
                piso: dwellingForm.piso,
                puerta: dwellingForm.puerta,
                bloque: dwellingForm.bloque,
                coeficiente: Number(dwellingForm.coeficiente) || 0,
                nombre: approvingProfile.nombre,
                email: approvingProfile.email,
                telefono: approvingProfile.telefono,
                dni: approvingProfile.dni,
                legacyUsuarioId: approvingProfile.legacy_usuario_id,
            });
            addToast(`${approvingProfile.nombre} aprobado y vivienda asignada`, 'success');
            setApprovingProfile(null);
            await Promise.all([loadProfiles(), refreshData()]);
        } catch (err) {
            console.error('Error aprobando perfil:', err);
            addToast('Error al aprobar la solicitud', 'error');
        } finally {
            setSavingApproval(false);
        }
    };

    const handleRejectProfile = async (profile: Profile) => {
        if (!window.confirm(`¿Rechazar la solicitud de ${profile.nombre}?`)) return;
        try {
            await api.profiles.reject(profile.id);
            addToast('Solicitud rechazada', 'success');
            await loadProfiles();
        } catch (err) {
            console.error('Error rechazando perfil:', err);
            addToast('No se pudo rechazar la solicitud', 'error');
        }
    };

    const handleChangeProfileRole = async (profile: Profile, newRole: UserRole) => {
        setUpdatingRoleId(profile.id);
        try {
            await api.profiles.updateRole(profile.id, newRole, profile.legacy_usuario_id);
            addToast(`Rol de ${profile.nombre} actualizado a ${newRole}`, 'success');
            await Promise.all([loadProfiles(), refreshData()]);
        } catch (err) {
            console.error('Error actualizando rol:', err);
            addToast('No se pudo actualizar el rol. Solo un administrador activo puede hacerlo.', 'error');
        } finally {
            setUpdatingRoleId(null);
        }
    };

    // Filters & Memoized Data
    const filteredOwners = useMemo(() => {
        return owners.filter(o => {
            const fullName = `${o.nombre} ${o.apellidos || ''}`.toLowerCase();
            const search = searchTerm.toLowerCase();
            return fullName.includes(search) || (o.piso && o.piso.toLowerCase().includes(search));
        });
    }, [owners, searchTerm]);

    const getOwnerStatus = (ownerId: number) => {
        const ownerFees = fees.filter(f => (f.propietarioId ?? (f as any).propietario_id) === ownerId);
        const hasVencida = ownerFees.some(f => (f.estado ?? (f as any).estado) === 'vencida');
        return hasVencida ? 'moroso' : 'al_corriente';
    };

    const getOwnerFees = (ownerId: number) => {
        return fees.filter(f => (f.propietarioId ?? (f as any).propietario_id) === ownerId)
                   .sort((a, b) => (b.año || 0) * 12 + (b.mes || 0) - ((a.año || 0) * 12 + (a.mes || 0)));
    };

    const getOwnerIncidents = (ownerId: number) => {
        return incidents.filter(i => (i.propietarioId ?? i.propietario_id) === ownerId)
                        .sort((a, b) => new Date(b.fechaCreacion || b.fecha_creacion || 0).getTime() - new Date(a.fechaCreacion || a.fecha_creacion || 0).getTime());
    };

    // Actions
    const handleOpenDetail = (owner: Owner) => {
        setSelectedOwner(owner);
        setFormData(owner);
        setInternalNotes(owner.notas || '');
        setIsDetailModalOpen(true);
        setIsEditMode(false);
        setActiveTab('info');
    };

    const validateForm = () => {
        const newErrors: Record<string, string> = {};
        if (!formData.nombre) newErrors.nombre = 'El nombre es obligatorio';
        if (!formData.email) newErrors.email = 'El email es obligatorio';
        else if (!/\S+@\S+\.\S+/.test(formData.email)) newErrors.email = 'Email inválido';
        
        setErrors(newErrors);
        return Object.keys(newErrors).length === 0;
    };

    const handleSaveOwner = async () => {
        if (!validateForm()) return;
        
        try {
            const ownerData: Omit<Owner, 'id'> = {
                nombre: formData.nombre || '',
                apellidos: formData.apellidos || '',
                email: formData.email || '',
                rol: formData.rol || 'propietario',
                telefono: formData.telefono || '',
                dni: formData.dni || '',
                piso: formData.piso || '',
                puerta: formData.puerta || '',
                coeficiente: formData.coeficiente ?? 0.05,
                activo: formData.activo ?? true,
                fechaAlta: formData.fechaAlta || new Date().toISOString().split('T')[0],
                notas: internalNotes || formData.notas,
                comunidad_id: formData.comunidad_id ?? 1,
            };

            if (isEditMode && selectedOwner) {
                console.log('=== ACTUALIZANDO PROPIETARIO ===');
                console.log('ID:', selectedOwner.id);
                console.log('Datos:', ownerData);
                await updateOwner(selectedOwner.id, ownerData);
                addToast('Datos actualizados correctamente', 'success');
                setIsEditMode(false);
            } else {
                await addOwner(ownerData);
                addToast('Propietario añadido correctamente', 'success');
                setIsAddModalOpen(false);
            }
        } catch (err) {
            addToast('Error al guardar los cambios', 'error');
        }
    };

    const handleSaveNotes = async () => {
        if (!selectedOwner) return;
        try {
            await updateOwner(selectedOwner.id, { notas: internalNotes });
            addToast('Notas actualizadas', 'success');
        } catch (err) {
            addToast('Error al guardar notas', 'error');
        }
    };

    const getAvatar = (name: string) => {
        const initials = name.split(' ').map(n => n[0]).join('').slice(0, 2).toUpperCase();
        return (
            <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center text-primary font-bold">
                {initials}
            </div>
        );
    };

    return (
        <div className="space-y-6">
            {/* Header section */}
            <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 bg-white p-6 rounded-2xl shadow-sm border border-slate-100">
                <div>
                    <h1 className="text-2xl font-black text-slate-800 tracking-tight">Gestión de Propietarios</h1>
                    <p className="text-slate-500 font-medium">Control centralizado de vecinos y sus estados</p>
                </div>
                <div className="flex items-center gap-3 w-full md:w-auto">
                    <div className="relative flex-grow">
                        <Search className="w-5 h-5 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                        <input
                            type="text"
                            placeholder="Buscar por nombre o piso..."
                            className="w-full pl-10 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-primary/20 outline-none transition-all"
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                        />
                    </div>
                    <button 
                        onClick={() => { setFormData({}); setIsAddModalOpen(true); }}
                        className="bg-primary text-white p-2.5 rounded-xl hover:bg-blue-600 transition-colors shadow-lg shadow-blue-500/20"
                    >
                        <Plus className="w-6 h-6" />
                    </button>
                </div>
            </div>

            {/* Solicitudes Pendientes de Aprobación (Solo Admin) */}
            {isAdmin && pendingProfiles.length > 0 && (
                <Card className="border-amber-200 bg-amber-50/40 shadow-sm">
                    <div className="flex items-center justify-between mb-4">
                        <div className="flex items-center gap-2.5">
                            <div className="p-2 rounded-xl bg-amber-100 text-amber-700">
                                <Clock className="w-5 h-5" />
                            </div>
                            <div>
                                <h2 className="text-base font-black text-slate-800">
                                    Solicitudes Pendientes ({pendingProfiles.length})
                                </h2>
                                <p className="text-xs text-slate-500">
                                    Vecinos registrados que esperan aprobación y asignación de vivienda
                                </p>
                            </div>
                        </div>
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        {pendingProfiles.map((prof) => (
                            <div
                                key={prof.id}
                                className="bg-white rounded-2xl p-4 border border-amber-200/70 shadow-sm flex flex-col justify-between gap-4"
                            >
                                <div className="flex items-start justify-between gap-3">
                                    <div>
                                        <p className="font-bold text-slate-800">{prof.nombre}</p>
                                        <p className="text-xs text-slate-500">{prof.email}</p>
                                        <p className="text-[11px] text-slate-400 mt-1">
                                            Comunidad: {prof.comunidades?.nombre || `#${prof.comunidad_id ?? '-'}`}
                                        </p>
                                    </div>
                                    <Badge variant="warning">Pendiente</Badge>
                                </div>
                                <div className="flex items-center gap-2">
                                    <button
                                        type="button"
                                        onClick={() => handleOpenApproveModal(prof)}
                                        className="flex-1 px-3 py-2 bg-emerald-600 text-white rounded-xl text-xs font-bold hover:bg-emerald-700 transition-colors flex items-center justify-center gap-1.5"
                                    >
                                        <UserCheck className="w-4 h-4" /> Aprobar y Asignar Vivienda
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => handleRejectProfile(prof)}
                                        className="px-3 py-2 bg-rose-50 text-rose-600 rounded-xl text-xs font-bold hover:bg-rose-100 transition-colors flex items-center justify-center gap-1"
                                    >
                                        <UserX className="w-4 h-4" /> Rechazar
                                    </button>
                                </div>
                            </div>
                        ))}
                    </div>
                </Card>
            )}

            {/* Main Table Card */}
            <Card className="p-0 overflow-hidden border-none shadow-xl shadow-slate-200/50">
                <div className="overflow-x-auto">
                    <table className="w-full text-left">
                        <thead>
                            <tr className="bg-slate-50/50 text-slate-400 text-[11px] font-black uppercase tracking-widest border-b border-slate-100 uppercase">
                                <th className="px-6 py-4">Propietario / Piso</th>
                                <th className="px-6 py-4">Contacto</th>
                                <th className="px-6 py-4 text-center">Estado Financiero</th>
                                <th className="px-6 py-4 text-center">Incidencias</th>
                                <th className="px-6 py-4"></th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                            {filteredOwners.length === 0 ? (
                                <tr>
                                    <td colSpan={5} className="px-6 py-20 text-center">
                                        <div className="flex flex-col items-center">
                                            <div className="w-16 h-16 bg-slate-50 rounded-full flex items-center justify-center mb-4">
                                                <UserIcon className="w-8 h-8 text-slate-300" />
                                            </div>
                                            <p className="text-slate-500 font-medium">No se encontraron propietarios</p>
                                        </div>
                                    </td>
                                </tr>
                            ) : (
                                filteredOwners.map(owner => {
                                    const status = getOwnerStatus(owner.id);
                                    const incidentCount = getOwnerIncidents(owner.id).length;
                                    return (
                                        <tr key={owner.id} className="hover:bg-slate-50/50 transition-colors group">
                                            <td className="px-6 py-4">
                                                <div className="flex items-center gap-4">
                                                    {getAvatar(owner.nombre)}
                                                    <div>
                                                        <div className="font-bold text-slate-800">{owner.nombre}</div>
                                                        <div className="flex items-center gap-1.5 text-xs text-slate-400 font-medium">
                                                            <Home className="w-3 h-3" />
                                                            Piso {owner.piso || '-'} {owner.puerta ? `· Pta ${owner.puerta}` : ''}
                                                        </div>
                                                    </div>
                                                </div>
                                            </td>
                                            <td className="px-6 py-4">
                                                <div className="space-y-1">
                                                    <div className="flex items-center gap-2 text-sm text-slate-600">
                                                        <Mail className="w-3.5 h-3.5 text-slate-400" />
                                                        {owner.email}
                                                    </div>
                                                    {owner.telefono && (
                                                        <div className="flex items-center gap-2 text-sm text-slate-600">
                                                            <Phone className="w-3.5 h-3.5 text-slate-400" />
                                                            {owner.telefono}
                                                        </div>
                                                    )}
                                                </div>
                                            </td>
                                            <td className="px-6 py-4 text-center">
                                                <Badge variant={status === 'al_corriente' ? 'success' : 'danger'}>
                                                    <span className="font-black text-[10px] uppercase">
                                                        {status === 'al_corriente' ? 'AL CORRIENTE' : 'MOROSO'}
                                                    </span>
                                                </Badge>
                                            </td>
                                            <td className="px-6 py-4 text-center">
                                                <span className={clsx(
                                                    "text-sm font-bold",
                                                    incidentCount > 0 ? "text-amber-600 bg-amber-50 px-2.5 py-1 rounded-lg" : "text-slate-400"
                                                )}>
                                                    {incidentCount}
                                                </span>
                                            </td>
                                            <td className="px-6 py-4 text-right">
                                                <button 
                                                    onClick={() => handleOpenDetail(owner)}
                                                    className="inline-flex items-center gap-2 px-3 py-1.5 bg-white border border-slate-200 text-slate-600 rounded-lg text-xs font-bold hover:bg-slate-50 hover:border-slate-300 transition-all shadow-sm"
                                                >
                                                    VER DETALLE <ChevronRight className="w-3.5 h-3.5" />
                                                </button>
                                            </td>
                                        </tr>
                                    );
                                })
                            )}
                        </tbody>
                    </table>
                </div>
            </Card>

            {/* Gestión de Roles para cuentas registradas con Supabase Auth (Solo Admin) */}
            {isAdmin && (activeProfiles.length > 0 || loadingProfiles) && (
                <Card className="border-none shadow-lg shadow-slate-200/40">
                    <div className="flex items-center gap-2.5 mb-4">
                        <div className="p-2 rounded-xl bg-blue-50 text-primary">
                            <Shield className="w-5 h-5" />
                        </div>
                        <div>
                            <h2 className="text-base font-black text-slate-800">Roles de Cuentas Registradas</h2>
                            <p className="text-xs text-slate-500">
                                Solo un administrador puede asignar los roles de Presidente o Administrador
                            </p>
                        </div>
                    </div>
                    <div className="overflow-x-auto">
                        <table className="w-full text-left text-sm">
                            <thead>
                                <tr className="border-b border-slate-100 text-[11px] font-black uppercase tracking-widest text-slate-400">
                                    <th className="py-3 px-4">Usuario</th>
                                    <th className="py-3 px-4">Vivienda</th>
                                    <th className="py-3 px-4">Rol Actual</th>
                                    <th className="py-3 px-4 text-right">Asignar Rol</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100">
                                {activeProfiles.map((prof) => (
                                    <tr key={prof.id} className="hover:bg-slate-50/50">
                                        <td className="py-3 px-4">
                                            <div className="font-bold text-slate-800">{prof.nombre}</div>
                                            <div className="text-xs text-slate-500">{prof.email}</div>
                                        </td>
                                        <td className="py-3 px-4 text-slate-600">
                                            {prof.viviendas
                                                ? `Piso ${prof.viviendas.piso} · Pta ${prof.viviendas.puerta} (${prof.viviendas.coeficiente}%)`
                                                : 'Sin vivienda'}
                                        </td>
                                        <td className="py-3 px-4">
                                            <Badge variant={prof.rol === 'admin' ? 'danger' : prof.rol === 'presidente' ? 'info' : 'default'}>
                                                {prof.rol.toUpperCase()}
                                            </Badge>
                                        </td>
                                        <td className="py-3 px-4 text-right">
                                            <select
                                                value={prof.rol}
                                                disabled={updatingRoleId === prof.id || prof.id === currentUser?.authId}
                                                onChange={(e) => handleChangeProfileRole(prof, e.target.value as UserRole)}
                                                className="px-3 py-1.5 rounded-lg border border-slate-200 bg-white text-xs font-semibold text-slate-700 outline-none focus:ring-2 focus:ring-primary/20 disabled:opacity-50"
                                            >
                                                <option value="propietario">Propietario</option>
                                                <option value="presidente">Presidente</option>
                                                <option value="admin">Administrador</option>
                                            </select>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </Card>
            )}

            {/* APPROVE & ASSIGN DWELLING MODAL */}
            {approvingProfile && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm animate-in fade-in duration-200">
                    <div className="bg-white rounded-3xl shadow-2xl w-full max-w-md overflow-hidden animate-in zoom-in-95 duration-200">
                        <div className="px-6 py-5 border-b border-slate-100 flex justify-between items-center bg-slate-50/60">
                            <div>
                                <h3 className="font-black text-lg text-slate-800">Aprobar y Asignar Vivienda</h3>
                                <p className="text-xs text-slate-500">{approvingProfile.nombre} ({approvingProfile.email})</p>
                            </div>
                            <button onClick={() => setApprovingProfile(null)} className="p-2 hover:bg-slate-200 rounded-full text-slate-400">
                                <X className="w-5 h-5" />
                            </button>
                        </div>
                        <form onSubmit={handleApproveProfile} className="p-6 space-y-4">
                            <div className="grid grid-cols-2 gap-4">
                                <div>
                                    <label className="block text-sm font-semibold text-slate-700 mb-1">Piso <span className="text-red-500">*</span></label>
                                    <input
                                        type="text"
                                        required
                                        value={dwellingForm.piso}
                                        onChange={(e) => setDwellingForm({ ...dwellingForm, piso: e.target.value })}
                                        placeholder="Ej: 2º"
                                        className="w-full px-4 py-2 rounded-xl border border-slate-300 focus:ring-2 focus:ring-primary/20 outline-none"
                                    />
                                </div>
                                <div>
                                    <label className="block text-sm font-semibold text-slate-700 mb-1">Puerta <span className="text-red-500">*</span></label>
                                    <input
                                        type="text"
                                        required
                                        value={dwellingForm.puerta}
                                        onChange={(e) => setDwellingForm({ ...dwellingForm, puerta: e.target.value })}
                                        placeholder="Ej: A"
                                        className="w-full px-4 py-2 rounded-xl border border-slate-300 focus:ring-2 focus:ring-primary/20 outline-none"
                                    />
                                </div>
                            </div>
                            <div className="grid grid-cols-2 gap-4">
                                <div>
                                    <label className="block text-sm font-semibold text-slate-700 mb-1">Bloque / Escalera</label>
                                    <input
                                        type="text"
                                        value={dwellingForm.bloque}
                                        onChange={(e) => setDwellingForm({ ...dwellingForm, bloque: e.target.value })}
                                        placeholder="Opcional"
                                        className="w-full px-4 py-2 rounded-xl border border-slate-300 focus:ring-2 focus:ring-primary/20 outline-none"
                                    />
                                </div>
                                <div>
                                    <label className="block text-sm font-semibold text-slate-700 mb-1">Coeficiente (%) <span className="text-red-500">*</span></label>
                                    <input
                                        type="number"
                                        step="0.01"
                                        min="0"
                                        required
                                        value={dwellingForm.coeficiente}
                                        onChange={(e) => setDwellingForm({ ...dwellingForm, coeficiente: e.target.value })}
                                        className="w-full px-4 py-2 rounded-xl border border-slate-300 focus:ring-2 focus:ring-primary/20 outline-none"
                                    />
                                </div>
                            </div>
                            <div className="pt-4 flex justify-end gap-3 border-t border-slate-100">
                                <button
                                    type="button"
                                    onClick={() => setApprovingProfile(null)}
                                    className="px-4 py-2 font-bold text-slate-500 hover:text-slate-700"
                                >
                                    Cancelar
                                </button>
                                <button
                                    type="submit"
                                    disabled={savingApproval}
                                    className="px-6 py-2.5 bg-emerald-600 text-white font-bold rounded-xl hover:bg-emerald-700 transition-colors flex items-center gap-2 disabled:opacity-60"
                                >
                                    <UserCheck className="w-4 h-4" />
                                    {savingApproval ? 'Aprobando...' : 'Confirmar Aprobación'}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            {/* DETAIL MODAL */}
            {isDetailModalOpen && selectedOwner && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-md p-4 animate-in fade-in duration-300">
                    <div className="bg-white rounded-3xl shadow-2xl w-full max-w-5xl max-h-[90vh] overflow-hidden flex flex-col md:flex-row animate-in slide-in-from-bottom-5 duration-300">
                        {/* Sidebar Modal */}
                        <div className="w-full md:w-80 bg-slate-50 border-r border-slate-100 flex flex-col">
                            <div className="p-8 flex flex-col items-center text-center">
                                <div className="w-24 h-24 rounded-full bg-white shadow-lg flex items-center justify-center text-3xl font-black text-primary mb-4 border-4 border-primary/10">
                                    {selectedOwner.nombre.split(' ').map(n => n[0]).join('').slice(0, 2).toUpperCase()}
                                </div>
                                <h3 className="font-black text-xl text-slate-800 leading-tight">{selectedOwner.nombre}</h3>
                                <div className="mt-2">
                                    <Badge variant={getOwnerStatus(selectedOwner.id) === 'al_corriente' ? 'success' : 'danger'}>
                                        {getOwnerStatus(selectedOwner.id) === 'al_corriente' ? 'Al Corriente' : 'Moroso'}
                                    </Badge>
                                </div>
                                <div className="mt-6 w-full space-y-3">
                                    <div className="flex items-center justify-between text-sm py-2 border-b border-slate-200/50">
                                        <span className="text-slate-400 font-bold uppercase tracking-tighter text-[10px]">Piso</span>
                                        <span className="font-bold text-slate-800">{selectedOwner.piso || '-'}</span>
                                    </div>
                                    <div className="flex items-center justify-between text-sm py-2 border-b border-slate-200/50">
                                        <span className="text-slate-400 font-bold uppercase tracking-tighter text-[10px]">Coeficiente</span>
                                        <span className="font-bold text-slate-800">{(selectedOwner.coeficiente * 100).toFixed(2)}%</span>
                                    </div>
                                    <div className="flex items-center justify-between text-sm py-2">
                                        <span className="text-slate-400 font-bold uppercase tracking-tighter text-[10px]">Alta</span>
                                        <span className="font-bold text-slate-800">
                                            {selectedOwner.fechaAlta ? format(new Date(selectedOwner.fechaAlta), 'dd MMM yyyy', { locale: es }) : 'N/A'}
                                        </span>
                                    </div>
                                </div>
                            </div>

                            <nav className="flex-1 px-4 py-2 space-y-1">
                                <button 
                                    onClick={() => setActiveTab('info')}
                                    className={clsx(
                                        "w-full flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-bold transition-all",
                                        activeTab === 'info' ? "bg-white text-primary shadow-sm" : "text-slate-500 hover:bg-slate-100"
                                    )}
                                >
                                    <UserIcon className="w-5 h-5" /> Información Personal
                                </button>
                                <button 
                                    onClick={() => setActiveTab('fees')}
                                    className={clsx(
                                        "w-full flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-bold transition-all",
                                        activeTab === 'fees' ? "bg-white text-primary shadow-sm" : "text-slate-500 hover:bg-slate-100"
                                    )}
                                >
                                    <History className="w-5 h-5" /> Historial de Cuotas
                                </button>
                                <button 
                                    onClick={() => setActiveTab('incidents')}
                                    className={clsx(
                                        "w-full flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-bold transition-all",
                                        activeTab === 'incidents' ? "bg-white text-primary shadow-sm" : "text-slate-500 hover:bg-slate-100"
                                    )}
                                >
                                    <AlertCircle className="w-5 h-5" /> Incidencias
                                </button>
                                <button 
                                    onClick={() => setActiveTab('notes')}
                                    className={clsx(
                                        "w-full flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-bold transition-all",
                                        activeTab === 'notes' ? "bg-white text-primary shadow-sm" : "text-slate-500 hover:bg-slate-100"
                                    )}
                                >
                                    <FileText className="w-5 h-5" /> Notas Internas
                                </button>
                            </nav>
                            
                            <div className="p-6">
                                <button 
                                    onClick={() => setIsDetailModalOpen(false)}
                                    className="w-full flex items-center justify-center gap-2 px-4 py-2 text-slate-400 hover:text-slate-600 text-sm font-bold transition-all"
                                >
                                    <X className="w-4 h-4" /> Cerrar
                                </button>
                            </div>
                        </div>

                        {/* Content Area */}
                        <div className="flex-1 flex flex-col bg-white overflow-hidden">
                            <header className="px-8 py-6 border-b border-slate-100 flex justify-between items-center">
                                <h2 className="text-xl font-black text-slate-800 uppercase tracking-tight">
                                    {activeTab === 'info' && 'Datos del Propietario'}
                                    {activeTab === 'fees' && 'Historial de Cuotas'}
                                    {activeTab === 'incidents' && 'Incidencias del Vecino'}
                                    {activeTab === 'notes' && 'Notas de Administración'}
                                </h2>
                                {activeTab === 'info' && (
                                    <button 
                                        onClick={() => setIsEditMode(!isEditMode)}
                                        className={clsx(
                                            "flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-bold transition-all",
                                            isEditMode ? "bg-amber-100 text-amber-700" : "bg-slate-50 text-slate-600 hover:bg-slate-100"
                                        )}
                                    >
                                        <Edit2 className="w-4 h-4" /> {isEditMode ? 'Cancelando...' : 'Editar'}
                                    </button>
                                )}
                            </header>

                            <div className="flex-1 overflow-y-auto p-8">
                                {activeTab === 'info' && (
                                    <div className="space-y-8 animate-in fade-in slide-in-from-right-4 duration-300">
                                        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                            <InputField 
                                                label="Nombre Completo" 
                                                value={formData.nombre} 
                                                disabled={!isEditMode}
                                                onChange={(e) => setFormData({...formData, nombre: e.target.value})}
                                            />
                                            <InputField 
                                                label="DNI / NIE" 
                                                value={formData.dni} 
                                                disabled={!isEditMode}
                                                onChange={(e) => setFormData({...formData, dni: e.target.value})}
                                            />
                                            <InputField 
                                                label="Email Principal" 
                                                type="email" 
                                                value={formData.email} 
                                                disabled={!isEditMode}
                                                onChange={(e) => setFormData({...formData, email: e.target.value})}
                                            />
                                            <InputField 
                                                label="Teléfono" 
                                                type="tel" 
                                                value={formData.telefono} 
                                                disabled={!isEditMode}
                                                onChange={(e) => setFormData({...formData, telefono: e.target.value})}
                                            />
                                            <InputField 
                                                label="Piso" 
                                                value={formData.piso} 
                                                disabled={!isEditMode}
                                                onChange={(e) => setFormData({...formData, piso: e.target.value})}
                                            />
                                             <InputField 
                                                label="Puerta" 
                                                value={formData.puerta} 
                                                disabled={!isEditMode}
                                                onChange={(e) => setFormData({...formData, puerta: e.target.value})}
                                            />
                                            <div className="flex flex-col">
                                                <label className="text-sm font-medium text-slate-700 mb-1">Coeficiente Participación</label>
                                                <input 
                                                    type="number" step="0.0001"
                                                    disabled={!isEditMode}
                                                    value={formData.coeficiente ?? ''}
                                                    onChange={(e) => setFormData({...formData, coeficiente: e.target.value === '' ? undefined : Number(e.target.value)})}
                                                    className="px-4 py-2 rounded-lg border border-slate-300 outline-none"
                                                />
                                            </div>
                                            <InputField 
                                                label="IVA / IBAN (Simulado)" 
                                                value={formData.iban || 'ES00 0000 0000 0000 0000 0000'} 
                                                disabled={!isEditMode}
                                            />
                                        </div>
                                        {isEditMode && (
                                            <div className="flex justify-end gap-3 pt-6 border-t border-slate-100">
                                                <button onClick={() => { setIsEditMode(false); setFormData(selectedOwner); }} className="px-4 py-2 font-bold text-slate-500 hover:text-slate-700 transition-colors">Descartar</button>
                                                <button onClick={handleSaveOwner} className="px-8 py-2.5 bg-primary text-white font-black rounded-xl shadow-lg shadow-blue-500/20 flex items-center gap-2"><Save className="w-4 h-4" /> GUARDAR CAMBIOS</button>
                                            </div>
                                        )}
                                    </div>
                                )}

                                {activeTab === 'fees' && (
                                    <div className="space-y-4 animate-in fade-in slide-in-from-right-4 duration-300">
                                        {getOwnerFees(selectedOwner.id).length === 0 ? (
                                            <div className="text-center py-12 text-slate-400">Sin historial de pagos registrado</div>
                                        ) : (
                                            <div className="bg-slate-50 rounded-2xl border border-slate-100 overflow-hidden">
                                                <table className="w-full text-left text-sm">
                                                    <thead>
                                                        <tr className="border-b border-slate-200/60 text-slate-400 font-bold text-[10px] uppercase tracking-wider bg-slate-100/50">
                                                            <th className="px-6 py-3">Concepto / Periodo</th>
                                                            <th className="px-6 py-3 text-center">Estado</th>
                                                            <th className="px-6 py-3 text-right">Importe</th>
                                                        </tr>
                                                    </thead>
                                                    <tbody className="divide-y divide-slate-100">
                                                        {getOwnerFees(selectedOwner.id).map(fee => (
                                                            <tr key={fee.id} className="hover:bg-white transition-colors">
                                                                <td className="px-6 py-4 font-bold text-slate-700">
                                                                    {fee.concepto || 'Cuota Comunidad'}
                                                                    <div className="text-xs text-slate-400 font-medium">
                                                                        {format(new Date(fee.año || 2024, (fee.mes || 1) - 1), 'MMMM yyyy', { locale: es })}
                                                                    </div>
                                                                </td>
                                                                <td className="px-6 py-4 text-center">
                                                                    <Badge variant={(fee.estado ?? (fee as any).estado) === 'pagada' ? 'success' : (fee.estado ?? (fee as any).estado) === 'vencida' ? 'danger' : 'warning'}>
                                                                        <span className="text-[10px] font-black uppercase">{(fee.estado ?? (fee as any).estado)}</span>
                                                                    </Badge>
                                                                </td>
                                                                <td className="px-6 py-4 text-right font-black text-slate-900">
                                                                    {Number(fee.importe).toFixed(2)} €
                                                                </td>
                                                            </tr>
                                                        ))}
                                                    </tbody>
                                                </table>
                                            </div>
                                        )}
                                    </div>
                                )}

                                {activeTab === 'incidents' && (
                                    <div className="space-y-4 animate-in fade-in slide-in-from-right-4 duration-300">
                                        {getOwnerIncidents(selectedOwner.id).length === 0 ? (
                                            <div className="text-center py-12 text-slate-400">No hay incidencias reportadas</div>
                                        ) : (
                                            <div className="grid grid-cols-1 gap-4">
                                                {getOwnerIncidents(selectedOwner.id).map(incident => (
                                                    <div key={incident.id} className="p-5 bg-white border border-slate-100 rounded-2xl shadow-sm hover:shadow-md transition-shadow">
                                                        <div className="flex justify-between items-start mb-3">
                                                            <div className="flex items-center gap-2">
                                                                <Badge variant={incident.prioridad === 'urgente' ? 'danger' : incident.prioridad === 'alta' ? 'warning' : 'info'}>
                                                                    {incident.prioridad}
                                                                </Badge>
                                                                <span className="text-[10px] text-slate-400 font-bold uppercase tracking-widest">{incident.numero_ticket}</span>
                                                            </div>
                                                            <Badge variant={incident.estado === 'resuelta' || incident.estado === 'cerrada' ? 'success' : 'warning'}>
                                                                {incident.estado.replace('_', ' ')}
                                                            </Badge>
                                                        </div>
                                                        <h4 className="font-bold text-slate-800 mb-1">{incident.titulo}</h4>
                                                        <div className="flex items-center gap-2 text-xs text-slate-400">
                                                            <Calendar className="w-3 h-3" />
                                                            {format(new Date(incident.fechaCreacion || incident.fecha_creacion || ''), 'dd/MM/yyyy')}
                                                        </div>
                                                    </div>
                                                ))}
                                            </div>
                                        )}
                                    </div>
                                )}

                                {activeTab === 'notes' && (
                                    <div className="space-y-6 animate-in fade-in slide-in-from-right-4 duration-300 h-full flex flex-col">
                                        <div className="bg-amber-50 p-4 rounded-2xl border border-amber-100 flex gap-3 text-amber-800 text-sm">
                                            <AlertCircle className="w-5 h-5 flex-shrink-0" />
                                            <div>
                                                Estas notas son **privadas** y solo accesibles por administradores.
                                                Utilízalas para incidencias recurrentes o información relevante del propietario.
                                            </div>
                                        </div>
                                        <div className="flex-1">
                                            <textarea 
                                                value={internalNotes}
                                                onChange={(e) => setInternalNotes(e.target.value)}
                                                placeholder="Escribe aquí notas relevantes sobre el vecino..."
                                                className="w-full h-full min-h-[200px] p-6 rounded-3xl border border-slate-200 focus:ring-4 focus:ring-primary/10 outline-none resize-none bg-slate-50/30 font-medium text-slate-700 leading-relaxed placeholder:italic"
                                            />
                                        </div>
                                        <div className="flex justify-end">
                                            <button 
                                                onClick={handleSaveNotes}
                                                className="px-8 py-3 bg-slate-900 text-white font-black rounded-2xl hover:bg-black transition-all shadow-xl shadow-slate-900/10 flex items-center gap-2"
                                            >
                                                <Save className="w-4 h-4" /> GUARDAR NOTAS
                                            </button>
                                        </div>
                                    </div>
                                )}
                            </div>
                        </div>
                    </div>
                </div>
            )}
            
            {/* ADD OWNER MODAL (Simplified for this task) */}
            {isAddModalOpen && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm animate-in fade-in duration-200">
                    <div className="bg-white rounded-3xl shadow-2xl w-full max-w-2xl overflow-hidden flex flex-col animate-in zoom-in-95 duration-200">
                        <div className="px-8 py-6 border-b border-slate-100 flex justify-between items-center bg-slate-50/50">
                            <h3 className="font-black text-xl text-slate-800 uppercase tracking-tight">Nuevo Vecino</h3>
                            <button onClick={() => setIsAddModalOpen(false)} className="p-2 hover:bg-slate-200 rounded-full text-slate-400 transition-colors">
                                <X className="w-6 h-6" />
                            </button>
                        </div>
                        <div className="p-8 space-y-6">
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                <InputField label="Nombre Completo" required value={formData.nombre} onChange={(e) => setFormData({...formData, nombre: e.target.value})} error={errors.nombre} />
                                <InputField label="Email" required type="email" value={formData.email} onChange={(e) => setFormData({...formData, email: e.target.value})} error={errors.email} />
                                <InputField label="Teléfono" type="tel" value={formData.telefono} onChange={(e) => setFormData({...formData, telefono: e.target.value})} />
                                <div className="grid grid-cols-2 gap-4">
                                    <InputField label="Piso" value={formData.piso} onChange={(e) => setFormData({...formData, piso: e.target.value})} />
                                    <InputField label="Puerta" value={formData.puerta} onChange={(e) => setFormData({...formData, puerta: e.target.value})} />
                                </div>
                            </div>
                            <div className="flex items-center gap-3 p-4 bg-blue-50 rounded-2xl border border-blue-100">
                                <UserIcon className="w-8 h-8 text-blue-500" />
                                <div className="text-xs text-blue-700">
                                    Se creará el usuario como <strong>propietario</strong> por defecto. Se le enviará una invitación por email una vez activado el servidor de correo.
                                </div>
                            </div>
                        </div>
                        <div className="p-8 border-t border-slate-100 flex justify-end gap-4">
                            <button onClick={() => setIsAddModalOpen(false)} className="px-6 py-2.5 font-bold text-slate-400 hover:text-slate-600 transition-colors">Cancelar</button>
                            <button onClick={handleSaveOwner} className="px-10 py-2.5 bg-primary text-white font-black rounded-xl shadow-lg shadow-blue-500/20">AÑADIR VECINO</button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

export default OwnerList;
