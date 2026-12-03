import { useState, type ChangeEvent } from 'react';
import { useData } from '../../context/DataContext';
import { useToast } from '../../context/ToastContext';
import { Card } from '../../components/ui/Card';
import { Badge } from '../../components/ui/Badge';
import { 
    User as UserIcon, 
    Mail, 
    Phone, 
    FileText, 
    Home, 
    PieChart, 
    Calendar, 
    Wallet, 
    AlertTriangle, 
    Save, 
    History
} from 'lucide-react';
import { format } from 'date-fns';
import { es } from 'date-fns/locale';
import { useNavigate } from 'react-router-dom';
import type { Owner } from '../../types';

interface InputFieldProps {
    label: string;
    type?: string;
    value?: string | number;
    onChange: (e: ChangeEvent<HTMLInputElement>) => void;
    disabled?: boolean;
}

const InputField = ({ label, type = "text", value, onChange, disabled = false }: InputFieldProps) => (
    <div className="flex flex-col">
        <label className="text-sm font-semibold text-slate-700 mb-1">{label}</label>
        <input
            type={type}
            disabled={disabled}
            value={value || ''}
            onChange={onChange}
            className="px-4 py-2.5 rounded-xl border border-slate-200 focus:ring-2 focus:ring-primary/20 outline-none transition-all disabled:bg-slate-50 disabled:text-slate-500"
        />
    </div>
);

const MyProfilePage = () => {
    const { currentUser, owners, fees, incidents, updateOwner } = useData();
    const { addToast } = useToast();
    const navigate = useNavigate();

    const myProfile = owners.find(o => o.id === currentUser?.id);
    const [isEditing, setIsEditing] = useState(false);
    const [formData, setFormData] = useState<Partial<Owner>>(myProfile || {});

    if (!myProfile) {
        return (
            <div className="flex items-center justify-center p-12">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
            </div>
        );
    }

    const myFees = fees
        .filter(f => (f.propietarioId ?? (f as any).propietario_id) === currentUser?.id)
        .sort((a, b) => (b.año || 0) * 12 + (b.mes || 0) - ((a.año || 0) * 12 + (a.mes || 0)))
        .slice(0, 5);

    const myIncidents = incidents
        .filter(i => (i.propietarioId ?? i.propietario_id) === currentUser?.id)
        .sort((a, b) => new Date(b.fechaCreacion || b.fecha_creacion || 0).getTime() - new Date(a.fechaCreacion || a.fecha_creacion || 0).getTime())
        .slice(0, 5);

    const getAvatar = (name: string) => {
        const initials = name.split(' ').map(n => n[0]).join('').slice(0, 2).toUpperCase();
        return (
            <div className="w-24 h-24 rounded-full bg-primary/10 flex items-center justify-center text-primary text-3xl font-black border-4 border-white shadow-lg">
                {initials}
            </div>
        );
    };

    const handleSave = async () => {
        try {
            await updateOwner(myProfile.id, formData);
            addToast('Perfil actualizado correctamente', 'success');
            setIsEditing(false);
        } catch (err) {
            addToast('Error al actualizar el perfil', 'error');
        }
    };

    return (
        <div className="max-w-5xl mx-auto space-y-8 pb-12">
            <div className="flex justify-between items-end">
                <div>
                    <h1 className="text-3xl font-black text-slate-900 tracking-tight">Mi Perfil</h1>
                    <p className="text-slate-500 font-medium text-lg">Gestiona tu información personal y financiera</p>
                </div>
                {!isEditing ? (
                    <button 
                        onClick={() => {
                            setFormData(myProfile);
                            setIsEditing(true);
                        }}
                        className="bg-white border border-slate-200 text-slate-700 px-6 py-2.5 rounded-xl hover:bg-slate-50 transition-all font-bold shadow-sm flex items-center gap-2"
                    >
                        Editar Datos
                    </button>
                ) : (
                    <div className="flex gap-3">
                        <button 
                            onClick={() => setIsEditing(false)}
                            className="px-6 py-2.5 font-bold text-slate-500 hover:text-slate-700 transition-colors"
                        >
                            Cancelar
                        </button>
                        <button 
                            onClick={handleSave}
                            className="bg-primary text-white px-8 py-2.5 rounded-xl hover:bg-blue-600 transition-colors shadow-lg shadow-blue-500/20 flex items-center gap-2 font-black"
                        >
                            <Save className="w-4 h-4" /> GUARDAR CAMBIOS
                        </button>
                    </div>
                )}
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                {/* Column 1: Personal Data */}
                <div className="lg:col-span-1 space-y-6">
                    <Card className="p-8 text-center flex flex-col items-center">
                        {getAvatar(myProfile.nombre)}
                        <h2 className="text-2xl font-bold text-slate-900 mt-6">{myProfile.nombre}</h2>
                        <Badge variant="info" className="mt-2 px-4 py-1">Vecino Propietario</Badge>
                        
                        <div className="w-full mt-8 space-y-4 text-left">
                            <div className="flex items-center gap-3 p-3 rounded-xl bg-slate-50 border border-slate-100">
                                <Mail className="w-5 h-5 text-slate-400" />
                                <div className="min-w-0">
                                    <p className="text-[10px] font-black uppercase text-slate-400 tracking-widest">Email</p>
                                    <p className="text-sm font-bold text-slate-700 truncate">{myProfile.email}</p>
                                </div>
                            </div>
                            <div className="flex items-center gap-3 p-3 rounded-xl bg-slate-50 border border-slate-100">
                                <Phone className="w-5 h-5 text-slate-400" />
                                <div className="min-w-0">
                                    <p className="text-[10px] font-black uppercase text-slate-400 tracking-widest">Teléfono</p>
                                    <p className="text-sm font-bold text-slate-700">{myProfile.telefono || 'No especificado'}</p>
                                </div>
                            </div>
                            <div className="flex items-center gap-3 p-3 rounded-xl bg-slate-50 border border-slate-100">
                                <FileText className="w-5 h-5 text-slate-400" />
                                <div className="min-w-0">
                                    <p className="text-[10px] font-black uppercase text-slate-400 tracking-widest">DNI / NIE</p>
                                    <p className="text-sm font-bold text-slate-700">{myProfile.dni || 'No especificado'}</p>
                                </div>
                            </div>
                        </div>
                    </Card>

                    <Card title="Mi Vivienda">
                        <div className="space-y-4">
                            <div className="grid grid-cols-2 gap-4">
                                <div className="p-4 bg-blue-50/50 rounded-2xl border border-blue-100">
                                    <Home className="w-5 h-5 text-primary mb-2" />
                                    <p className="text-[10px] font-black uppercase text-blue-400 tracking-widest">Ubicación</p>
                                    <p className="text-lg font-black text-slate-800">{myProfile.piso || '-'} {myProfile.puerta ? `· ${myProfile.puerta}` : ''}</p>
                                </div>
                                <div className="p-4 bg-purple-50/50 rounded-2xl border border-purple-100">
                                    <PieChart className="w-5 h-5 text-purple-500 mb-2" />
                                    <p className="text-[10px] font-black uppercase text-purple-400 tracking-widest">Coeficiente</p>
                                    <p className="text-lg font-black text-slate-800">{myProfile.coeficiente || '0'}%</p>
                                </div>
                            </div>
                            <div className="p-4 bg-slate-50 rounded-2xl border border-slate-100 flex justify-between items-center">
                                <div className="flex items-center gap-3">
                                    <Calendar className="w-5 h-5 text-slate-400" />
                                    <div className="min-w-0">
                                        <p className="text-[10px] font-black uppercase text-slate-400 tracking-widest">Fecha de Alta</p>
                                        <p className="text-sm font-bold text-slate-700">
                                            {myProfile.fechaAlta
                                                ? format(new Date(myProfile.fechaAlta), 'dd/MM/yyyy', { locale: es }) 
                                                : 'No disponible'}
                                        </p>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </Card>
                </div>

                {/* Column 2 & 3: Forms and History */}
                <div className="lg:col-span-2 space-y-8">
                    {isEditing && (
                        <Card className="border-primary shadow-xl shadow-blue-500/10 animate-in fade-in slide-in-from-top-4 duration-300">
                            <h3 className="text-xl font-bold text-slate-900 mb-6 flex items-center gap-2">
                                <UserIcon className="w-5 h-5 text-primary" />
                                Editar Información Personal
                            </h3>
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                <InputField 
                                    label="Nombre Completo" 
                                    value={formData.nombre} 
                                    onChange={(e) => setFormData({...formData, nombre: e.target.value})} 
                                />
                                <InputField 
                                    label="Email" 
                                    type="email" 
                                    value={formData.email} 
                                    onChange={(e) => setFormData({...formData, email: e.target.value})} 
                                />
                                <InputField 
                                    label="Teléfono" 
                                    type="tel" 
                                    value={formData.telefono} 
                                    onChange={(e) => setFormData({...formData, telefono: e.target.value})} 
                                />
                                <InputField 
                                    label="DNI / NIE" 
                                    value={formData.dni} 
                                    onChange={(e) => setFormData({...formData, dni: e.target.value})} 
                                />
                            </div>
                        </Card>
                    )}

                    <div className="flex items-center gap-3 px-2">
                        <History className="w-6 h-6 text-slate-400" />
                        <h3 className="text-2xl font-black text-slate-800 uppercase tracking-tight">Mi Historial Reciente</h3>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                        {/* Latest Fees */}
                        <Card className="flex flex-col h-full">
                            <div className="flex justify-between items-center mb-6">
                                <h4 className="font-bold text-slate-800 flex items-center gap-2">
                                    <Wallet className="w-5 h-5 text-emerald-500" />
                                    Últimas Cuotas
                                </h4>
                                <button 
                                    onClick={() => navigate('/cuotas')}
                                    className="text-xs font-bold text-primary hover:text-blue-700 bg-blue-50 px-3 py-1.5 rounded-lg transition-all"
                                >
                                    Ver todas
                                </button>
                            </div>
                            <div className="space-y-4 flex-1">
                                {myFees.length === 0 ? (
                                    <div className="h-full flex flex-col items-center justify-center text-slate-400 py-12">
                                        <Wallet className="w-12 h-12 mb-2 opacity-20" />
                                        <p className="text-sm font-medium">Sin cuotas registradas</p>
                                    </div>
                                ) : (
                                    myFees.map(fee => (
                                        <div key={fee.id} className="flex justify-between items-center p-4 rounded-2xl bg-slate-50 border border-slate-100 group hover:border-emerald-200 transition-all">
                                            <div className="min-w-0 pr-4">
                                                <p className="text-sm font-bold text-slate-800 truncate">{fee.concepto || 'Cuota Comunidad'}</p>
                                                <p className="text-xs text-slate-500 mt-0.5">
                                                    {format(new Date(fee.año || 2024, (fee.mes || 1) - 1), 'MMMM yyyy', { locale: es })}
                                                </p>
                                            </div>
                                            <div className="flex flex-col items-end gap-1.5 flex-shrink-0">
                                                <span className="font-black text-slate-900 text-sm whitespace-nowrap">{Number(fee.importe).toFixed(2)} €</span>
                                                <Badge variant={(fee.estado ?? (fee as any).estado) === 'pagada' ? 'success' : (fee.estado ?? (fee as any).estado) === 'vencida' ? 'danger' : 'warning'} className="px-2 py-0">
                                                    <span className="text-[10px] font-black uppercase">{(fee.estado ?? (fee as any).estado)}</span>
                                                </Badge>
                                            </div>
                                        </div>
                                    ))
                                )}
                            </div>
                        </Card>

                        {/* Latest Incidents */}
                        <Card className="flex flex-col h-full">
                            <div className="flex justify-between items-center mb-6">
                                <h4 className="font-bold text-slate-800 flex items-center gap-2">
                                    <AlertTriangle className="w-5 h-5 text-amber-500" />
                                    Mis Incidencias
                                </h4>
                                <button 
                                    onClick={() => navigate('/incidencias')}
                                    className="text-xs font-bold text-primary hover:text-blue-700 bg-blue-50 px-3 py-1.5 rounded-lg transition-all"
                                >
                                    Ver todas
                                </button>
                            </div>
                            <div className="space-y-4 flex-1">
                                {myIncidents.length === 0 ? (
                                    <div className="h-full flex flex-col items-center justify-center text-slate-400 py-12">
                                        <AlertTriangle className="w-12 h-12 mb-2 opacity-20" />
                                        <p className="text-sm font-medium">Sin incidencias reportadas</p>
                                    </div>
                                ) : (
                                    myIncidents.map(inc => (
                                        <div key={inc.id} className="flex flex-col p-4 rounded-2xl bg-slate-50 border border-slate-100 group hover:border-amber-200 transition-all">
                                            <div className="flex justify-between items-start gap-3 mb-2">
                                                <span className="text-sm font-bold text-slate-800 flex-1 break-words line-clamp-2">{inc.titulo}</span>
                                                <Badge variant={inc.estado === 'resuelta' || inc.estado === 'cerrada' ? 'success' : 'warning'} className="flex-shrink-0">
                                                    <span className="text-[10px] font-black uppercase">{inc.estado.replace('_', ' ')}</span>
                                                </Badge>
                                            </div>
                                            <div className="flex items-center gap-2 text-[10px] font-bold text-slate-400 uppercase tracking-widest">
                                                <Calendar className="w-3 h-3" />
                                                {format(new Date(inc.fechaCreacion || inc.fecha_creacion || ''), 'dd/MM/yyyy')}
                                            </div>
                                        </div>
                                    ))
                                )}
                            </div>
                        </Card>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default MyProfilePage;
