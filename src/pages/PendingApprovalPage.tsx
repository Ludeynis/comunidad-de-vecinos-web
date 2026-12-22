import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { Clock, ShieldAlert, RefreshCw, LogOut, Building2, Home } from 'lucide-react';

const PendingApprovalPage: React.FC = () => {
    const { user, community, refreshProfile, logout } = useAuth();
    const [checking, setChecking] = useState(false);
    const [feedback, setFeedback] = useState<string | null>(null);

    const isRejected = user?.estado === 'rechazado';

    const handleCheckStatus = async () => {
        setChecking(true);
        setFeedback(null);
        try {
            await refreshProfile();
            setFeedback('Tu solicitud sigue pendiente de revisión por el administrador.');
        } finally {
            setChecking(false);
        }
    };

    return (
        <div className="min-h-screen bg-slate-100 flex items-center justify-center p-4">
            <div className="bg-white rounded-2xl shadow-xl w-full max-w-lg overflow-hidden">
                <div className={`p-8 text-center ${isRejected ? 'bg-rose-600' : 'bg-amber-500'}`}>
                    <div className="inline-flex items-center justify-center w-16 h-16 bg-white/20 rounded-full mb-4">
                        {isRejected ? (
                            <ShieldAlert className="w-8 h-8 text-white" />
                        ) : (
                            <Clock className="w-8 h-8 text-white" />
                        )}
                    </div>
                    <h1 className="text-2xl font-bold text-white">
                        {isRejected ? 'Solicitud No Aprobada' : 'Cuenta Pendiente de Aprobación'}
                    </h1>
                    <p className="text-white/90 mt-2 text-sm">
                        {isRejected
                            ? 'Tu solicitud de acceso a la comunidad ha sido rechazada.'
                            : 'Estamos esperando a que el administrador valide tu alta como propietario.'}
                    </p>
                </div>

                <div className="p-8 space-y-6">
                    <div className="bg-slate-50 rounded-xl p-4 border border-slate-100 space-y-2 text-sm">
                        <div className="flex justify-between">
                            <span className="text-slate-500">Nombre:</span>
                            <span className="font-semibold text-slate-800">{user?.name}</span>
                        </div>
                        <div className="flex justify-between">
                            <span className="text-slate-500">Email:</span>
                            <span className="font-semibold text-slate-800">{user?.email}</span>
                        </div>
                        <div className="flex justify-between items-center">
                            <span className="text-slate-500 flex items-center gap-1">
                                <Building2 className="w-4 h-4" /> Comunidad:
                            </span>
                            <span className="font-semibold text-slate-800">
                                {community?.nombre || (user?.comunidad_id ? `Comunidad #${user.comunidad_id}` : 'Pendiente de asignación')}
                            </span>
                        </div>
                        <div className="flex justify-between items-center">
                            <span className="text-slate-500 flex items-center gap-1">
                                <Home className="w-4 h-4" /> Estado:
                            </span>
                            <span
                                className={`px-2.5 py-0.5 rounded-full text-xs font-bold uppercase ${
                                    isRejected ? 'bg-rose-100 text-rose-700' : 'bg-amber-100 text-amber-700'
                                }`}
                            >
                                {isRejected ? 'Rechazado' : 'Pendiente'}
                            </span>
                        </div>
                    </div>

                    <p className="text-sm text-slate-600 leading-relaxed">
                        {isRejected
                            ? 'Si crees que se trata de un error, ponte en contacto con el administrador de tu comunidad para revisar tu solicitud.'
                            : 'Para proteger la privacidad de los vecinos, el administrador debe aprobar tu registro y asignarte tu vivienda (piso, puerta y coeficiente) antes de que puedas acceder a las cuotas, documentos e incidencias.'}
                    </p>

                    {feedback && !isRejected && (
                        <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-amber-800 text-xs font-medium text-center">
                            {feedback}
                        </div>
                    )}

                    <div className="flex flex-col sm:flex-row gap-3 pt-2">
                        {!isRejected && (
                            <button
                                type="button"
                                onClick={handleCheckStatus}
                                disabled={checking}
                                className="flex-1 bg-primary text-white py-3 px-4 rounded-xl font-semibold hover:bg-blue-700 transition-colors flex items-center justify-center gap-2 disabled:opacity-60"
                            >
                                <RefreshCw className={`w-4 h-4 ${checking ? 'animate-spin' : ''}`} />
                                {checking ? 'Comprobando...' : 'Comprobar estado'}
                            </button>
                        )}
                        <button
                            type="button"
                            onClick={logout}
                            className="flex-1 bg-slate-100 text-slate-700 py-3 px-4 rounded-xl font-semibold hover:bg-slate-200 transition-colors flex items-center justify-center gap-2"
                        >
                            <LogOut className="w-4 h-4" />
                            Cerrar sesión
                        </button>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default PendingApprovalPage;
