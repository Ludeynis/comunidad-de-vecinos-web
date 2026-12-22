import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { useNavigate } from 'react-router-dom';
import { supabase } from '../lib/supabase';
import { Building2, KeyRound, AlertCircle, CheckCircle2, ArrowRight, RefreshCw } from 'lucide-react';

interface ParsedResetError {
    message: string;
    isSessionError: boolean;
}

const mapResetPasswordError = (err: unknown): ParsedResetError => {
    const errObj = err as { message?: string; code?: string; status?: number; name?: string } | null;
    console.error('Error crudo de Supabase al actualizar la contraseña:', {
        message: errObj?.message,
        code: errObj?.code,
        status: errObj?.status,
        name: errObj?.name,
    });

    const rawMsg = (errObj?.message || '').toLowerCase();
    const code = (errObj?.code || '').toLowerCase();
    const name = (errObj?.name || '').toLowerCase();

    if (
        code === 'same_password' ||
        rawMsg.includes('new password should be different from the old password') ||
        rawMsg.includes('different from the old password')
    ) {
        return {
            message: 'La nueva contraseña debe ser diferente a la anterior.',
            isSessionError: false,
        };
    }

    if (
        code === 'weak_password' ||
        name === 'authweakpassworderror' ||
        rawMsg.includes('weak_password') ||
        rawMsg.includes('weak password') ||
        rawMsg.includes('password should be at least') ||
        rawMsg.includes('password should contain')
    ) {
        return {
            message:
                'La contraseña no cumple los requisitos de seguridad: debe tener al menos 8 caracteres e incluir letras y números.',
            isSessionError: false,
        };
    }

    if (
        name === 'authsessionmissingerror' ||
        code === 'session_not_found' ||
        code === 'session_expired' ||
        code === 'otp_expired' ||
        code === 'bad_jwt'
    ) {
        return {
            message: 'El enlace no es válido o ha caducado.',
            isSessionError: true,
        };
    }

    return {
        message: 'No se pudo actualizar la contraseña. Inténtalo de nuevo más tarde.',
        isSessionError: false,
    };
};

const ResetPasswordPage: React.FC = () => {
    const { clearPasswordRecovery, logout } = useAuth();
    const navigate = useNavigate();

    const [password, setPassword] = useState('');
    const [confirmPassword, setConfirmPassword] = useState('');
    const [loading, setLoading] = useState(false);
    const [errorMsg, setErrorMsg] = useState<string | null>(null);
    const [isSessionInvalid, setIsSessionInvalid] = useState(false);
    const [successMsg, setSuccessMsg] = useState<string | null>(null);

    useEffect(() => {
        let mounted = true;

        const checkRecoveryLink = async () => {
            const hash = window.location.hash.toLowerCase();
            const search = window.location.search.toLowerCase();
            if (
                hash.includes('error=') ||
                hash.includes('error_code=otp_expired') ||
                search.includes('error=')
            ) {
                if (mounted) {
                    setIsSessionInvalid(true);
                    setErrorMsg('El enlace no es válido o ha caducado.');
                }
                return;
            }

            const { data } = await supabase.auth.getSession();
            // Si no hay tokens de recuperación en la URL ni sesión activa, el enlace caducó o es inválido
            const hasUrlRecoveryTokens =
                hash.includes('access_token=') ||
                hash.includes('type=recovery') ||
                search.includes('code=');
            if (mounted && !data.session && !hasUrlRecoveryTokens) {
                setIsSessionInvalid(true);
                setErrorMsg('El enlace no es válido o ha caducado.');
            }
        };

        checkRecoveryLink();
        return () => {
            mounted = false;
        };
    }, []);

    const handleRequestNewLink = async () => {
        clearPasswordRecovery();
        try {
            await supabase.auth.signOut();
        } catch {
            // Ignorar si no había sesión
        }
        navigate('/recuperar-contrasena', { replace: true });
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setErrorMsg(null);
        setSuccessMsg(null);
        setIsSessionInvalid(false);

        if (password.length < 8) {
            setErrorMsg('La contraseña debe tener un mínimo de 8 caracteres.');
            return;
        }
        if (!/[A-Za-z]/.test(password) || !/\d/.test(password)) {
            setErrorMsg('La contraseña debe incluir al menos letras y números (mínimo 8 caracteres).');
            return;
        }
        if (password !== confirmPassword) {
            setErrorMsg('Las contraseñas no coinciden.');
            return;
        }

        setLoading(true);
        let updateSucceeded = false;

        // 1. Solo updateUser dentro del try/catch de error de contraseña
        try {
            const { error } = await supabase.auth.updateUser({ password });
            if (error) {
                throw error;
            }
            updateSucceeded = true;
        } catch (err: unknown) {
            const parsed = mapResetPasswordError(err);
            setErrorMsg(parsed.message);
            setIsSessionInvalid(parsed.isSessionError);
        } finally {
            setLoading(false);
        }

        if (!updateSucceeded) {
            return;
        }

        // 2. Tras éxito, mostrar confirmación y cerrar sesión + redirigir en bloque aparte
        setSuccessMsg('Contraseña actualizada correctamente. Redirigiendo al inicio de sesión...');
        try {
            clearPasswordRecovery();
            await logout();
        } catch (err) {
            console.warn('Error cerrando sesión de recuperación tras cambiar contraseña:', err);
        }

        setTimeout(() => {
            try {
                navigate('/login', { replace: true });
            } catch (err) {
                console.warn('Error navegando a /login tras cambiar contraseña:', err);
                window.location.assign('/login');
            }
        }, 1500);
    };

    return (
        <div className="min-h-screen bg-slate-100 flex items-center justify-center p-4">
            <div className="bg-white rounded-2xl shadow-xl w-full max-w-md overflow-hidden">
                <div className="bg-primary p-8 text-center">
                    <div className="inline-flex items-center justify-center w-16 h-16 bg-white/20 rounded-full mb-4">
                        <Building2 className="w-8 h-8 text-white" />
                    </div>
                    <h1 className="text-2xl font-bold text-white">Nueva Contraseña</h1>
                    <p className="text-blue-100 mt-2">Establece tu nueva clave de acceso</p>
                </div>

                <form onSubmit={handleSubmit} className="p-8 space-y-5">
                    {errorMsg && (
                        <div className="p-3.5 rounded-xl bg-red-50 border border-red-200 text-red-700 text-sm space-y-2.5">
                            <div className="flex items-start gap-2.5">
                                <AlertCircle className="w-5 h-5 flex-shrink-0 mt-0.5" />
                                <span>{errorMsg}</span>
                            </div>
                            {isSessionInvalid && (
                                <button
                                    type="button"
                                    onClick={handleRequestNewLink}
                                    className="w-full py-2 px-3 rounded-lg bg-red-600 text-white text-xs font-semibold hover:bg-red-700 transition-colors flex items-center justify-center gap-1.5"
                                >
                                    <RefreshCw className="w-3.5 h-3.5" />
                                    Solicitar un nuevo enlace
                                    <ArrowRight className="w-3.5 h-3.5" />
                                </button>
                            )}
                        </div>
                    )}

                    {successMsg && (
                        <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-700 text-sm flex items-start gap-2.5">
                            <CheckCircle2 className="w-5 h-5 flex-shrink-0 mt-0.5" />
                            <span>{successMsg}</span>
                        </div>
                    )}

                    <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-600">
                        Requisitos de seguridad: <strong>mínimo 8 caracteres</strong>, combinando <strong>letras y números</strong>, y diferente a tu contraseña anterior.
                    </div>

                    <div>
                        <label className="block text-sm font-medium text-slate-700 mb-1">Nueva contraseña</label>
                        <input
                            type="password"
                            required
                            minLength={8}
                            value={password}
                            disabled={loading || !!successMsg}
                            onChange={(e) => {
                                setPassword(e.target.value);
                                if (errorMsg && !isSessionInvalid) setErrorMsg(null);
                            }}
                            className="w-full px-4 py-2 rounded-lg border border-slate-300 focus:ring-2 focus:ring-primary focus:border-primary outline-none transition-all disabled:bg-slate-50"
                            placeholder="Mínimo 8 caracteres (letras y números)"
                        />
                    </div>

                    <div>
                        <label className="block text-sm font-medium text-slate-700 mb-1">Confirmar contraseña</label>
                        <input
                            type="password"
                            required
                            minLength={8}
                            value={confirmPassword}
                            disabled={loading || !!successMsg}
                            onChange={(e) => {
                                setConfirmPassword(e.target.value);
                                if (errorMsg && !isSessionInvalid) setErrorMsg(null);
                            }}
                            className="w-full px-4 py-2 rounded-lg border border-slate-300 focus:ring-2 focus:ring-primary focus:border-primary outline-none transition-all disabled:bg-slate-50"
                            placeholder="Repite la contraseña"
                        />
                    </div>

                    <button
                        type="submit"
                        disabled={loading || !!successMsg}
                        className="w-full bg-primary text-white py-3 rounded-lg font-semibold hover:bg-blue-700 transition-colors shadow-lg shadow-blue-500/30 flex items-center justify-center gap-2 disabled:opacity-60 disabled:cursor-not-allowed"
                    >
                        <KeyRound className="w-4 h-4" />
                        {loading ? 'Guardando...' : 'Guardar Nueva Contraseña'}
                    </button>
                </form>
            </div>
        </div>
    );
};

export default ResetPasswordPage;
