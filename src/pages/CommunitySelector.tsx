import React from 'react';
import { useAuth } from '../context/AuthContext';
import { MOCK_COMUNIDADES } from '../data/mockData';
import { Card } from '../components/ui/Card';
import { Building2, Users, MapPin, ArrowRight } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

const CommunitySelector: React.FC = () => {
    const { user, selectCommunity } = useAuth();
    const navigate = useNavigate();

    const userCommunities = MOCK_COMUNIDADES.filter(c =>
        (user?.communities ?? [1, 2, 3]).includes(c.id)
    );

    const handleSelect = (id: number) => {
        selectCommunity(id);
        navigate('/');
    };

    if (!user) return null;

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

                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                    {userCommunities.map((comunidad) => (
                        <Card
                            key={comunidad.id}
                            onClick={() => handleSelect(comunidad.id)}
                            className="group hover:border-primary hover:shadow-xl hover:shadow-blue-500/10 transition-all cursor-pointer overflow-hidden border-2 border-transparent bg-white p-0"
                        >
                            <div className="h-32 bg-slate-100 flex items-center justify-center text-4xl group-hover:bg-blue-50 transition-colors">
                                {comunidad.imagen}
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

                <div className="text-center pt-8">
                    <p className="text-sm text-slate-400">
                        ¿No encuentras tu comunidad? Contacta con el administrador.
                    </p>
                </div>
            </div>
        </div>
    );
};

export default CommunitySelector;
