import React, { useState } from 'react';
import { Card } from '../../components/ui/Card';
import { Shield, Key, Smartphone, Lock, AlertTriangle, Eye, EyeOff, CheckCircle } from 'lucide-react';
import { useToast } from '../../context/ToastContext';

const SecurityPage = () => {
    const { addToast } = useToast();
    const [showPass, setShowPass] = useState(false);
    const [formData, setFormData] = useState({
        current: '',
        new: '',
        confirm: ''
    });

    const handleUpdatePassword = (e: React.FormEvent) => {
        e.preventDefault();
        if (formData.new !== formData.confirm) {
            addToast('Las contraseñas no coinciden', 'error');
            return;
        }
        addToast('Contraseña actualizada correctamente', 'success');
        setFormData({ current: '', new: '', confirm: '' });
    };

    return (
        <div className="max-w-4xl mx-auto space-y-8 pb-12">
            <div className="text-center space-y-2">
                <div className="inline-flex p-3 bg-primary/10 rounded-2xl text-primary mb-2 shadow-xl shadow-primary/5">
                    <Shield className="w-8 h-8" />
                </div>
                <h1 className="text-3xl font-black text-slate-800 tracking-tight uppercase">Seguridad de la Cuenta</h1>
                <p className="text-slate-500 font-medium">Gestione sus credenciales y accesos al sistema</p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
                {/* Lateral Navigation Sidebar */}
                <div className="md:col-span-1 space-y-2">
                    <button className="w-full flex items-center gap-3 px-6 py-4 bg-white text-primary rounded-2xl font-black shadow-xl shadow-slate-200/50 border border-slate-50">
                        <Key className="w-5 h-5" /> CONTRASEÑA
                    </button>
                    <button className="w-full flex items-center gap-3 px-6 py-4 text-slate-400 hover:bg-white hover:text-slate-600 rounded-2xl font-bold transition-all">
                        <Smartphone className="w-5 h-5" /> DISPOSITIVOS
                    </button>
                    <button className="w-full flex items-center gap-3 px-6 py-4 text-slate-400 hover:bg-white hover:text-slate-600 rounded-2xl font-bold transition-all">
                        <Lock className="w-5 h-5" /> 2FA (PRÓXIMAMENTE)
                    </button>
                </div>

                {/* Main Content Area */}
                <div className="md:col-span-2 space-y-6">
                    <Card className="p-8 border-none shadow-2xl shadow-slate-200/50 rounded-3xl overflow-hidden relative">
                        <div className="absolute top-0 right-0 w-32 h-32 bg-primary/5 rounded-full -mr-16 -mt-16" />
                        <h3 className="text-xl font-black text-slate-800 mb-6 flex items-center gap-3">
                            <Key className="w-6 h-6 text-primary" /> CAMBIAR CONTRASEÑA
                        </h3>

                        <form onSubmit={handleUpdatePassword} className="space-y-6 relative">
                            <div className="space-y-4">
                                <div className="flex flex-col">
                                    <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1.5 ml-1">Contraseña Actual</label>
                                    <div className="relative">
                                        <input 
                                            type={showPass ? "text" : "password"} 
                                            required
                                            value={formData.current}
                                            onChange={e => setFormData({...formData, current: e.target.value})}
                                            className="w-full px-5 py-3.5 bg-slate-50 border-2 border-transparent focus:border-primary/20 focus:bg-white rounded-2xl outline-none transition-all font-mono"
                                            placeholder="••••••••"
                                        />
                                        <button 
                                            type="button"
                                            onClick={() => setShowPass(!showPass)}
                                            className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-300 hover:text-slate-500"
                                        >
                                            {showPass ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                                        </button>
                                    </div>
                                </div>

                                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                    <div className="flex flex-col">
                                        <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1.5 ml-1">Nueva Contraseña</label>
                                        <input 
                                            type="password" 
                                            required
                                            value={formData.new}
                                            onChange={e => setFormData({...formData, new: e.target.value})}
                                            className="w-full px-5 py-3.5 bg-slate-50 border-2 border-transparent focus:border-primary/20 focus:bg-white rounded-2xl outline-none transition-all font-mono"
                                            placeholder="••••••••"
                                        />
                                    </div>
                                    <div className="flex flex-col">
                                        <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1.5 ml-1">Confirmar</label>
                                        <input 
                                            type="password" 
                                            required
                                            value={formData.confirm}
                                            onChange={e => setFormData({...formData, confirm: e.target.value})}
                                            className="w-full px-5 py-3.5 bg-slate-50 border-2 border-transparent focus:border-primary/20 focus:bg-white rounded-2xl outline-none transition-all font-mono"
                                            placeholder="••••••••"
                                        />
                                    </div>
                                </div>
                            </div>

                            <div className="p-4 bg-slate-50 rounded-2xl border border-slate-100">
                                <ul className="text-[11px] font-bold text-slate-500 space-y-2">
                                    <li className="flex items-center gap-2"><CheckCircle className="w-3.5 h-3.5 text-emerald-500" /> Mínimo 8 caracteres</li>
                                    <li className="flex items-center gap-2 text-slate-300"><CheckCircle className="w-3.5 h-3.5 opacity-20" /> Al menos una mayúscula</li>
                                    <li className="flex items-center gap-2 text-slate-300"><CheckCircle className="w-3.5 h-3.5 opacity-20" /> Al menos un número o símbolo</li>
                                </ul>
                            </div>

                            <button className="w-full py-4 bg-primary text-white rounded-2xl font-black shadow-xl shadow-blue-500/30 hover:bg-blue-600 transition-all transform active:scale-[0.98]">
                                ACTUALIZAR CREDENCIALES
                            </button>
                        </form>
                    </Card>

                    <Card className="p-6 bg-red-50/50 border-red-100 rounded-3xl space-y-4">
                        <div className="flex items-center gap-3 text-red-800">
                            <AlertTriangle className="w-6 h-6" />
                            <h4 className="font-black text-sm uppercase tracking-widest">Zona de Riesgo</h4>
                        </div>
                        <p className="text-xs text-red-600 font-medium">Si cree que su cuenta ha sido comprometida, cierre todas las sesiones activas inmediatamente.</p>
                        <button className="px-6 py-2 bg-red-600 text-white rounded-xl text-xs font-black hover:bg-red-700 transition-colors shadow-lg shadow-red-500/20">
                            CERRAR TODAS LAS SESIONES
                        </button>
                    </Card>
                </div>
            </div>
        </div>
    );
};

export default SecurityPage;
