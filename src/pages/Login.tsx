import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { useNavigate } from 'react-router-dom';
import { Building2, KeyRound, Lock, UserCircle } from 'lucide-react';

const Login = () => {
    const { login, selectCommunity } = useAuth();
    const navigate = useNavigate();
    const [role, setRole] = useState('propietario');
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');

    const handleLogin = async (e: React.FormEvent) => {
        e.preventDefault();
        try {
            const userData = await login(email, password);
            if (userData) {
                const savedCommunityId = localStorage.getItem('selected_community_id');

                // 1. Si ya hay una comunidad guardada, vamos directo
                if (savedCommunityId) {
                    navigate('/');
                    return;
                }

                // 2. Si solo tiene una comunidad, la seleccionamos automáticamente y entramos
                if (userData.communities && userData.communities.length === 1) {
                    selectCommunity(userData.communities[0]);
                    navigate('/');
                    return;
                }

                // 3. Si tiene más de una, vamos al selector
                if (userData.communities && userData.communities.length > 1) {
                    navigate('/select-community');
                    return;
                }

                // Fallback
                navigate('/');
            }
        } catch (error) {
            console.error('Login failed', error);
            // Error handling usually done via toast or context error state, 
            // but for now simple log as UI wasn't requested to change deeply.
        }
    };

    return (
        <div className="min-h-screen bg-slate-100 flex items-center justify-center p-4">
            <div className="bg-white rounded-2xl shadow-xl w-full max-w-md overflow-hidden">
                <div className="bg-primary p-8 text-center">
                    <div className="inline-flex items-center justify-center w-16 h-16 bg-white/20 rounded-full mb-4">
                        <Building2 className="w-8 h-8 text-white" />
                    </div>
                    <h1 className="text-2xl font-bold text-white">Comunidad Digital</h1>
                    <p className="text-blue-100 mt-2">Gestión Integral de Vecinos</p>
                </div>

                <div className="p-8">
                    <form onSubmit={handleLogin} className="space-y-6">
                        <div>
                            <label className="block text-sm font-medium text-slate-700 mb-2">Selecciona tu Rol</label>
                            <div className="grid grid-cols-3 gap-4">
                                {[
                                    { id: 'propietario', icon: UserCircle, label: 'Vecino', email: 'propietario@email.com', pass: '1234' },
                                    { id: 'presidente', icon: KeyRound, label: 'Presidente', email: 'presidente@email.com', pass: '1234' },
                                    { id: 'admin', icon: Lock, label: 'Admin', email: 'admin@email.com', pass: '1234' }
                                ].map((r) => (
                                    <button
                                        key={r.id}
                                        type="button"
                                        onClick={() => {
                                            setRole(r.id);
                                            setEmail(r.email);
                                            setPassword(r.pass);
                                        }}
                                        className={`flex flex-col items-center p-3 rounded-xl border transition-all ${role === r.id
                                            ? 'border-primary bg-blue-50 text-primary'
                                            : 'border-slate-200 hover:border-blue-200 hover:bg-slate-50 text-slate-500'
                                            }`}
                                    >
                                        <r.icon className="w-6 h-6 mb-1" />
                                        <span className="text-xs font-medium">{r.label}</span>
                                    </button>
                                ))}
                            </div>
                        </div>

                        <div className="space-y-4">
                            <div>
                                <label className="block text-sm font-medium text-slate-700 mb-1">Email</label>
                                <input
                                    type="email"
                                    value={email}
                                    onChange={(e) => setEmail(e.target.value)}
                                    className="w-full px-4 py-2 rounded-lg border border-slate-300 focus:ring-2 focus:ring-primary focus:border-primary outline-none transition-all"
                                    placeholder="usuario@email.com"
                                />
                            </div>
                            <div>
                                <label className="block text-sm font-medium text-slate-700 mb-1">Contraseña</label>
                                <input
                                    type="password"
                                    value={password}
                                    onChange={(e) => setPassword(e.target.value)}
                                    className="w-full px-4 py-2 rounded-lg border border-slate-300 focus:ring-2 focus:ring-primary focus:border-primary outline-none transition-all"
                                    placeholder="••••••••"
                                />
                            </div>
                        </div>

                        <div className="flex items-center justify-between text-sm">
                            <label className="flex items-center text-slate-600">
                                <input type="checkbox" className="mr-2 rounded border-slate-300 text-primary focus:ring-primary" />
                                Recordar sesión
                            </label>
                            <a href="#" className="text-primary hover:underline">¿Olvidaste contraseña?</a>
                        </div>

                        <button
                            type="submit"
                            className="w-full bg-primary text-white py-3 rounded-lg font-semibold hover:bg-blue-700 transition-colors shadow-lg shadow-blue-500/30"
                        >
                            Iniciar Sesión
                        </button>
                    </form>
                </div>
            </div>
        </div>
    );
};

export default Login;
