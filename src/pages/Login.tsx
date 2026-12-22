import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { useNavigate } from 'react-router-dom';
import {
    Building2,
    KeyRound,
    Lock,
    UserCircle,
    UserPlus,
    Mail,
    AlertCircle,
    CheckCircle2,
    ArrowLeft,
    Hash,
} from 'lucide-react';

type AuthMode = 'login' | 'register' | 'forgot';

interface LoginProps {
    initialMode?: AuthMode;
}

const Login: React.FC<LoginProps> = ({ initialMode = 'login' }) => {
    const { login, register, sendPasswordReset, selectCommunity } = useAuth();
    const navigate = useNavigate();

    const [mode, setMode] = useState<AuthMode>(initialMode);
    const [role, setRole] = useState('propietario');
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');

    // Register state (sin campo rol: siempre se asigna 'propietario' en servidor)
    const [regNombre, setRegNombre] = useState('');
    const [regEmail, setRegEmail] = useState('');
    const [regPassword, setRegPassword] = useState('');
    const [regConfirmPassword, setRegConfirmPassword] = useState('');
    const [regCodigoComunidad, setRegCodigoComunidad] = useState('');

    // Forgot password state
    const [forgotEmail, setForgotEmail] = useState('');
    const [forgotCooldown, setForgotCooldown] = useState(0);

    // Feedback state
    const [submitting, setSubmitting] = useState(false);
    const [errorMsg, setErrorMsg] = useState<string | null>(null);
    const [successMsg, setSuccessMsg] = useState<string | null>(null);

    useEffect(() => {
        if (forgotCooldown <= 0) return;
        const timer = window.setInterval(() => {
            setForgotCooldown((prev) => (prev <= 1 ? 0 : prev - 1));
        }, 1000);
        return () => window.clearInterval(timer);
    }, [forgotCooldown]);

    useEffect(() => {
        setMode(initialMode);
        setErrorMsg(null);
        setSuccessMsg(null);
    }, [initialMode]);

    const switchMode = (newMode: AuthMode) => {
        setMode(newMode);
        setErrorMsg(null);
        setSuccessMsg(null);
    };

    const handleLogin = async (e: React.FormEvent) => {
        e.preventDefault();
        setErrorMsg(null);
        setSuccessMsg(null);
        setSubmitting(true);

        try {
            const userData = await login(email, password);
            if (userData) {
                if (userData.estado === 'pendiente' || userData.estado === 'rechazado') {
                    navigate('/');
                    return;
                }

                const savedCommunityId = localStorage.getItem('selected_community_id');
                if (savedCommunityId) {
                    navigate('/');
                    return;
                }

                if (userData.comunidad_id) {
                    selectCommunity(userData.comunidad_id);
                    navigate('/');
                    return;
                }

                if (userData.communities && userData.communities.length === 1) {
                    selectCommunity(userData.communities[0]);
                    navigate('/');
                    return;
                }

                if (userData.communities && userData.communities.length > 1) {
                    navigate('/select-community');
                    return;
                }

                navigate('/');
            }
        } catch (error: unknown) {
            const msg = error instanceof Error ? error.message : 'Error al iniciar sesión';
            setErrorMsg(msg);
        } finally {
            setSubmitting(false);
        }
    };

    const handleRegister = async (e: React.FormEvent) => {
        e.preventDefault();
        setErrorMsg(null);
        setSuccessMsg(null);

        if (!regNombre.trim()) {
            setErrorMsg('El nombre completo es obligatorio.');
            return;
        }
        if (regPassword.length < 6) {
            setErrorMsg('La contraseña debe tener al menos 6 caracteres.');
            return;
        }
        if (regPassword !== regConfirmPassword) {
            setErrorMsg('Las contraseñas no coinciden.');
            return;
        }
        if (!regCodigoComunidad.trim()) {
            setErrorMsg('El código de comunidad es obligatorio.');
            return;
        }

        setSubmitting(true);
        try {
            const result = await register({
                nombre: regNombre,
                email: regEmail,
                password: regPassword,
                codigoComunidad: regCodigoComunidad,
            });

            if (result.needsEmailConfirmation) {
                setSuccessMsg(
                    `Cuenta creada${result.communityName ? ` para ${result.communityName}` : ''}. Revisa tu correo electrónico para confirmar tu cuenta. Después quedará pendiente de aprobación por el administrador.`
                );
                setRegPassword('');
                setRegConfirmPassword('');
            } else {
                navigate('/');
            }
        } catch (error: unknown) {
            const msg = error instanceof Error ? error.message : 'Error al crear la cuenta';
            setErrorMsg(msg);
        } finally {
            setSubmitting(false);
        }
    };

    const handleForgotPassword = async (e: React.FormEvent) => {
        e.preventDefault();
        setErrorMsg(null);
        setSuccessMsg(null);

        if (!forgotEmail.trim()) {
            setErrorMsg('Introduce tu email para recuperar la contraseña.');
            return;
        }
        if (forgotCooldown > 0) {
            return;
        }

        const genericSuccessMessage =
            'Si ese email está registrado, recibirás un enlace en unos minutos. Revisa también la carpeta de spam.';

        setSubmitting(true);
        try {
            await sendPasswordReset(forgotEmail);
            setSuccessMsg(genericSuccessMessage);
            setForgotCooldown(60);
        } catch (error: unknown) {
            const errObj = error as { message?: string; code?: string; status?: number } | null;
            const rawMsg = (errObj?.message || '').toLowerCase();
            const code = (errObj?.code || '').toLowerCase();

            if (
                code === 'over_email_send_rate_limit' ||
                rawMsg.includes('over_email_send_rate_limit') ||
                rawMsg.includes('rate limit') ||
                errObj?.status === 429
            ) {
                setErrorMsg('Has solicitado demasiados correos, espera unos minutos.');
                setForgotCooldown(60);
            } else {
                // Nunca revelar si el email existe o no
                console.warn('Respuesta al solicitar recuperación de contraseña:', errObj);
                setSuccessMsg(genericSuccessMessage);
                setForgotCooldown(60);
            }
        } finally {
            setSubmitting(false);
        }
    };

    return (
        <div className="min-h-screen bg-slate-100 flex items-center justify-center p-4">
            <div className="bg-white rounded-2xl shadow-xl w-full max-w-md overflow-hidden">
                <div className="bg-primary p-8 text-center">
                    <div className="inline-flex items-center justify-center w-16 h-16 bg-white/20 rounded-full mb-4">
                        <Building2 className="w-8 h-8 text-white" />
                    </div>
                    <h1 className="text-2xl font-bold text-white">MiComunidad</h1>
                    <p className="text-blue-100 mt-2">
                        {mode === 'login' && 'Gestión Integral de Vecinos'}
                        {mode === 'register' && 'Registro de Propietarios'}
                        {mode === 'forgot' && 'Recuperar Contraseña'}
                    </p>
                </div>

                {mode !== 'forgot' && (
                    <div className="grid grid-cols-2 border-b border-slate-100 bg-slate-50/60">
                        <button
                            type="button"
                            onClick={() => switchMode('login')}
                            className={`py-3.5 text-sm font-semibold transition-colors border-b-2 ${
                                mode === 'login'
                                    ? 'border-primary text-primary bg-white'
                                    : 'border-transparent text-slate-500 hover:text-slate-700'
                            }`}
                        >
                            Iniciar Sesión
                        </button>
                        <button
                            type="button"
                            onClick={() => switchMode('register')}
                            className={`py-3.5 text-sm font-semibold transition-colors border-b-2 ${
                                mode === 'register'
                                    ? 'border-primary text-primary bg-white'
                                    : 'border-transparent text-slate-500 hover:text-slate-700'
                            }`}
                        >
                            Crear Cuenta
                        </button>
                    </div>
                )}

                <div className="p-8">
                    {mode !== 'login' && errorMsg && (
                        <div className="mb-5 p-3.5 rounded-xl bg-red-50 border border-red-200 text-red-700 text-sm flex items-start gap-2.5">
                            <AlertCircle className="w-5 h-5 flex-shrink-0 mt-0.5" />
                            <span>{errorMsg}</span>
                        </div>
                    )}

                    {successMsg && (
                        <div className="mb-5 p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-700 text-sm flex items-start gap-2.5">
                            <CheckCircle2 className="w-5 h-5 flex-shrink-0 mt-0.5" />
                            <span>{successMsg}</span>
                        </div>
                    )}

                    {mode === 'login' && (
                        <form onSubmit={handleLogin} className="space-y-6">
                            <div>
                                <label className="block text-sm font-medium text-slate-700 mb-2">Acceso rápido de prueba</label>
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
                                                if (errorMsg) setErrorMsg(null);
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
                                        required
                                        value={email}
                                        disabled={submitting}
                                        onChange={(e) => {
                                            setEmail(e.target.value);
                                            if (errorMsg) setErrorMsg(null);
                                        }}
                                        className="w-full px-4 py-2 rounded-lg border border-slate-300 focus:ring-2 focus:ring-primary focus:border-primary outline-none transition-all disabled:bg-slate-50"
                                        placeholder="usuario@email.com"
                                    />
                                </div>
                                <div>
                                    <label className="block text-sm font-medium text-slate-700 mb-1">Contraseña</label>
                                    <input
                                        type="password"
                                        required
                                        value={password}
                                        disabled={submitting}
                                        onChange={(e) => {
                                            setPassword(e.target.value);
                                            if (errorMsg) setErrorMsg(null);
                                        }}
                                        className="w-full px-4 py-2 rounded-lg border border-slate-300 focus:ring-2 focus:ring-primary focus:border-primary outline-none transition-all disabled:bg-slate-50"
                                        placeholder="••••••••"
                                    />
                                </div>
                            </div>

                            {errorMsg && (
                                <div
                                    role="alert"
                                    className="p-3.5 rounded-xl bg-red-50 border border-red-200 text-red-700 text-sm flex items-start gap-2.5"
                                >
                                    <AlertCircle className="w-5 h-5 flex-shrink-0 mt-0.5" />
                                    <span>{errorMsg}</span>
                                </div>
                            )}

                            <div className="flex items-center justify-between text-sm">
                                <label className="flex items-center text-slate-600">
                                    <input type="checkbox" defaultChecked className="mr-2 rounded border-slate-300 text-primary focus:ring-primary" />
                                    Recordar sesión
                                </label>
                                <button
                                    type="button"
                                    onClick={() => {
                                        setForgotEmail(email);
                                        switchMode('forgot');
                                    }}
                                    className="text-primary hover:underline font-medium"
                                >
                                    ¿Olvidaste tu contraseña?
                                </button>
                            </div>

                            <button
                                type="submit"
                                disabled={submitting}
                                className="w-full bg-primary text-white py-3 rounded-lg font-semibold hover:bg-blue-700 transition-colors shadow-lg shadow-blue-500/30 disabled:opacity-60 disabled:cursor-not-allowed"
                            >
                                {submitting ? 'Iniciando sesión...' : 'Iniciar Sesión'}
                            </button>
                        </form>
                    )}

                    {mode === 'register' && (
                        <form onSubmit={handleRegister} className="space-y-4">
                            <div className="p-3 rounded-xl bg-blue-50 border border-blue-100 text-xs text-blue-800">
                                El registro crea una cuenta de <strong>propietario</strong> en estado <strong>pendiente</strong> hasta que el administrador apruebe tu acceso y te asigne tu vivienda.
                            </div>

                            <div>
                                <label className="block text-sm font-medium text-slate-700 mb-1">Nombre completo</label>
                                <input
                                    type="text"
                                    required
                                    value={regNombre}
                                    onChange={(e) => setRegNombre(e.target.value)}
                                    className="w-full px-4 py-2 rounded-lg border border-slate-300 focus:ring-2 focus:ring-primary focus:border-primary outline-none transition-all"
                                    placeholder="Ej: María García López"
                                />
                            </div>

                            <div>
                                <label className="block text-sm font-medium text-slate-700 mb-1">Email</label>
                                <input
                                    type="email"
                                    required
                                    value={regEmail}
                                    onChange={(e) => setRegEmail(e.target.value)}
                                    className="w-full px-4 py-2 rounded-lg border border-slate-300 focus:ring-2 focus:ring-primary focus:border-primary outline-none transition-all"
                                    placeholder="tu@email.com"
                                />
                            </div>

                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                <div>
                                    <label className="block text-sm font-medium text-slate-700 mb-1">Contraseña</label>
                                    <input
                                        type="password"
                                        required
                                        minLength={6}
                                        value={regPassword}
                                        onChange={(e) => setRegPassword(e.target.value)}
                                        className="w-full px-4 py-2 rounded-lg border border-slate-300 focus:ring-2 focus:ring-primary focus:border-primary outline-none transition-all"
                                        placeholder="Mín. 6 caracteres"
                                    />
                                </div>
                                <div>
                                    <label className="block text-sm font-medium text-slate-700 mb-1">Confirmar</label>
                                    <input
                                        type="password"
                                        required
                                        minLength={6}
                                        value={regConfirmPassword}
                                        onChange={(e) => setRegConfirmPassword(e.target.value)}
                                        className="w-full px-4 py-2 rounded-lg border border-slate-300 focus:ring-2 focus:ring-primary focus:border-primary outline-none transition-all"
                                        placeholder="Repite contraseña"
                                    />
                                </div>
                            </div>

                            <div>
                                <label className="block text-sm font-medium text-slate-700 mb-1">Código de comunidad</label>
                                <div className="relative">
                                    <Hash className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                                    <input
                                        type="text"
                                        required
                                        value={regCodigoComunidad}
                                        onChange={(e) => setRegCodigoComunidad(e.target.value.toUpperCase())}
                                        className="w-full pl-9 pr-4 py-2 rounded-lg border border-slate-300 focus:ring-2 focus:ring-primary focus:border-primary outline-none transition-all uppercase font-mono tracking-wider"
                                        placeholder="COM-XXXXXX"
                                    />
                                </div>
                                <p className="text-xs text-slate-400 mt-1">Solicita este código al administrador de tu comunidad.</p>
                            </div>

                            <button
                                type="submit"
                                disabled={submitting}
                                className="w-full bg-primary text-white py-3 rounded-lg font-semibold hover:bg-blue-700 transition-colors shadow-lg shadow-blue-500/30 flex items-center justify-center gap-2 disabled:opacity-60"
                            >
                                <UserPlus className="w-4 h-4" />
                                {submitting ? 'Creando cuenta...' : 'Crear Cuenta de Propietario'}
                            </button>
                        </form>
                    )}

                    {mode === 'forgot' && (
                        <form onSubmit={handleForgotPassword} className="space-y-5">
                            <p className="text-sm text-slate-600">
                                Introduce el email con el que te registraste y te enviaremos un enlace para restablecer tu contraseña.
                            </p>
                            <div>
                                <label className="block text-sm font-medium text-slate-700 mb-1">Email</label>
                                <div className="relative">
                                    <Mail className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                                    <input
                                        type="email"
                                        required
                                        value={forgotEmail}
                                        onChange={(e) => setForgotEmail(e.target.value)}
                                        className="w-full pl-9 pr-4 py-2 rounded-lg border border-slate-300 focus:ring-2 focus:ring-primary focus:border-primary outline-none transition-all"
                                        placeholder="tu@email.com"
                                    />
                                </div>
                            </div>

                            <button
                                type="submit"
                                disabled={submitting || forgotCooldown > 0}
                                className="w-full bg-primary text-white py-3 rounded-lg font-semibold hover:bg-blue-700 transition-colors shadow-lg shadow-blue-500/30 disabled:opacity-60 disabled:cursor-not-allowed"
                            >
                                {submitting
                                    ? 'Enviando enlace...'
                                    : forgotCooldown > 0
                                    ? `Reenviar en ${forgotCooldown}s`
                                    : 'Enviar enlace de recuperación'}
                            </button>

                            <button
                                type="button"
                                onClick={() => switchMode('login')}
                                className="w-full py-2 text-sm text-slate-500 hover:text-slate-700 font-medium flex items-center justify-center gap-1.5"
                            >
                                <ArrowLeft className="w-4 h-4" /> Volver a iniciar sesión
                            </button>
                        </form>
                    )}
                </div>
            </div>
        </div>
    );
};

export default Login;
