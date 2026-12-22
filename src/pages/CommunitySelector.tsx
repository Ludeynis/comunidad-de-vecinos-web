import React, { useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { MOCK_COMUNIDADES } from '../data/mockData';
import { api } from '../services/api';
import type { Community } from '../types';
import { Card } from '../components/ui/Card';
import { Building2, Users, MapPin, ArrowRight, LogOut } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import PendingApprovalPage from './PendingApprovalPage';

const CommunitySelector: React.FC = () => {
    const { user, selectCommunity, logout } = useAuth();
    const navigate = useNavigate();
    const [communities, setCommunities] = useState<Community[]>(MOCK_COMUNIDADES);

    useEffect(() => {
        let mounted = true;
        api.communities
            .getAll()
            .then((res) => {
                if (mounted && Array.isArray(res.data) && res.data.length > 0) {
                    setCommunities(res.data);
                }
            })
            .catch((err) => console.warn('No se pudieron cargar comunidades:', err));
        return () => {
            mounted = false;
        };
    }, []);

    if (!user) return null;

    if (user.estado === 'pendiente' || user.estado === 'rechazado') {
        return <PendingApprovalPage />;
    }

    const allowedIds =
        user.communities && user.communities.length > 0
            ? user.communities
            : user.comunidad_id
            ? [user.comunidad_id]
            : [];

    const userCommunities =
        user.role === 'admin' && allowedIds.length === 0
            ? communities
            : communities.filter((c) => allowedIds.includes(c.id));

    const handleSelect = (id: number) => {
        selectCommunity(id);
        navigate('/');
    };

    return (
        <div className="min-h-screen bg-slate-50 flex flex-col items-center justify-center p-6 animate-in fade-in duration-500">
            <div className="max-w-4xl w-full space-y-8">
                <div className="text-center space-y-2">
                    <div className="inline-flex p-3 rounded-2xl bg-primary/10 text-primary mb-4">
                        <Building2 className="w-8 h-8" />
                    </div>
                    <h1 className="text-3xl font-bold text-slate-900">Selecciona tu comunidad</h1>
                    <p className="text-slate-500">Bienvenido de nuevo, {user.name}. Elige la comunidad que deseas gestionar hoy.</p>
                </div>

                {userCommunities.length === 0 ? (
                    <Card className="p-8 text-center space-y-4">
                        <p className="text-slate-600 font-medium">
                            No tienes ninguna comunidad asignada todavía. Contacta con el administrador.
                        </p>
                        <button
                            type="button"
                            onClick={logout}
                            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-slate-100 text-slate-700 font-semibold hover:bg-slate-200 transition-colors"
                        >
                            <LogOut className="w-4 h-4" /> Cerrar sesión
                        </button>
                    </Card>
                ) : (
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                        {userCommunities.map((comunidad) => (
                            <Card
                                key={comunidad.id}
                                onClick={() => handleSelect(comunidad.id)}
                                className="group hover:border-primary hover:shadow-xl hover:shadow-blue-500/10 transition-all cursor-pointer overflow-hidden border-2 border-transparent bg-white p-0"
                            >
                                <div className="h-32 bg-slate-100 flex items-center justify-center text-4xl group-hover:bg-blue-50 transition-colors">
                                    {comunidad.imagen || '🏢'}
                                </div>
                                <div className="p-6 space-y-4">
                                    <div>
                                        <h3 className="font-bold text-lg text-slate-800 group-hover:text-primary transition-colors">{comunidad.nombre}</h3>
                                        <div className="flex items-center text-sm text-slate-400 mt-1">
                                            <MapPin className="w-3 h-3 mr-1" />
                                            {comunidad.ciudad}
                                        </div>
                                    </div>

                                    <div className="space-y-2">
                                        <p className="text-sm text-slate-500 flex items-center">
                                            <Building2 className="w-4 h-4 mr-2 text-slate-300" />
                                            {comunidad.direccion}
                                        </p>
                                        <p className="text-sm text-slate-500 flex items-center">
                                            <Users className="w-4 h-4 mr-2 text-slate-300" />
                                            {comunidad.vecinos} vecinos
                                        </p>
                                    </div>

                                    <div className="pt-4 flex justify-end">
                                        <div className="bg-slate-50 p-2 rounded-full text-slate-400 group-hover:bg-primary group-hover:text-white transition-all">
                                            <ArrowRight className="w-5 h-5" />
                                        </div>
                                    </div>
                                </div>
                            </Card>
                        ))}
                    </div>
                )}

                <div className="text-center pt-4 flex flex-col items-center gap-3">
                    <p className="text-sm text-slate-400">
                        ¿No encuentras tu comunidad? Contacta con el administrador.
                    </p>
                    <button
                        type="button"
                        onClick={logout}
                        className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-500 hover:text-red-600 transition-colors"
                    >
                        <LogOut className="w-4 h-4" /> Cerrar sesión
                    </button>
                </div>
            </div>
        </div>
    );
};

export default CommunitySelector;
