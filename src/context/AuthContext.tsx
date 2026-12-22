import React, { createContext, useContext, useState, useEffect, useCallback, useRef } from 'react';
import { api } from '../services/api';
import { supabase } from '../lib/supabase';
import type { User, Community, Profile, UserRole } from '../types';
import { MOCK_COMUNIDADES } from '../data/mockData';

const NO_PROFILE_MESSAGE = 'Tu cuenta no tiene perfil asignado, contacta con el administrador';

const buildFallbackUser = (authUser: { id: string; email?: string; user_metadata?: Record<string, any> }): User => {
    const email = authUser.email || '';
    const name = authUser.user_metadata?.nombre || email.split('@')[0] || 'Usuario';
    return {
        id: 0,
        authId: authUser.id,
        email,
        name,
        nombre: name,
        role: 'propietario',
        rol: 'propietario',
        estado: 'pendiente',
        communities: [],
        roles: {},
    };
};

const mapProfileRecordToUser = (profile: Profile, authEmail: string, legacyUser?: any): User => {
    const rol = (profile.rol || 'propietario') as UserRole;
    const comunidadId = profile.comunidad_id ?? legacyUser?.comunidad_id ?? undefined;
    const communities =
        rol === 'admin' && Array.isArray(legacyUser?.communities) && legacyUser.communities.length > 0
            ? legacyUser.communities
            : (comunidadId ? [comunidadId] : []);

    return {
        id: profile.legacy_usuario_id ?? legacyUser?.id ?? 0,
        authId: profile.id,
        email: profile.email || authEmail || legacyUser?.email || '',
        name: profile.nombre,
        nombre: profile.nombre,
        role: rol,
        rol,
        estado: profile.estado,
        comunidad_id: comunidadId,
        vivienda_id: profile.vivienda_id,
        viviendaId: profile.vivienda_id ?? undefined,
        propietarioId: profile.legacy_usuario_id ?? legacyUser?.id ?? undefined,
        piso: profile.viviendas?.piso ?? legacyUser?.piso,
        puerta: profile.viviendas?.puerta ?? legacyUser?.puerta,
        coeficiente: profile.viviendas?.coeficiente != null ? Number(profile.viviendas.coeficiente) : legacyUser?.coeficiente,
        telefono: profile.telefono ?? legacyUser?.telefono,
        dni: profile.dni ?? legacyUser?.dni,
        fechaAlta: profile.created_at ? profile.created_at.split('T')[0] : legacyUser?.fecha_alta,
        avatar: legacyUser?.avatar || `https://ui-avatars.com/api/?name=${encodeURIComponent(profile.nombre)}&background=2563eb&color=fff`,
        communities,
        roles: comunidadId ? { [comunidadId]: rol } : {},
    };
};

interface RegisterParams {
    nombre: string;
    email: string;
    password: string;
    codigoComunidad: string;
}

interface RegisterResult {
    needsEmailConfirmation: boolean;
    communityName?: string;
}

interface AuthContextType {
    user: User | null;
    selectedCommunityId: number | null;
    community: Community | null;
    isAuthenticated: boolean;
    isLoading: boolean;
    profileError: string | null;
    isPasswordRecovery: boolean;
    login: (email: string, password: string) => Promise<User | null>;
    register: (params: RegisterParams) => Promise<RegisterResult>;
    sendPasswordReset: (email: string) => Promise<void>;
    updatePassword: (newPassword: string) => Promise<void>;
    clearPasswordRecovery: () => void;
    refreshProfile: () => Promise<void>;
    logout: () => Promise<void>;
    checkAuth: () => Promise<void>;
    selectCommunity: (id: number) => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

const setSelectedCommunityData = (id: number) => {
    localStorage.setItem('selected_community_id', id.toString());
    document.cookie = `selected_community=${id}; max-age=${30 * 24 * 60 * 60}; path=/`;
};

const clearSelectedCommunityData = () => {
    localStorage.removeItem('selected_community_id');
    document.cookie = 'selected_community=; expires=Thu, 01 Jan 1970 00:00:00 UTC; path=/;';
};

const getSelectedCommunityId = (): number | null => {
    const fromStorage = localStorage.getItem('selected_community_id');
    if (fromStorage) {
        const parsed = parseInt(fromStorage, 10);
        if (!Number.isNaN(parsed)) return parsed;
    }

    const match = document.cookie.match(/(?:^|; )selected_community=([^;]*)/);
    if (match) {
        const parsed = parseInt(match[1], 10);
        if (!Number.isNaN(parsed)) return parsed;
    }
    return null;
};

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
    const [user, setUser] = useState<User | null>(null);
    const [communitiesList, setCommunitiesList] = useState<Community[]>(MOCK_COMUNIDADES);
    const [selectedCommunityId, setSelectedCommunityId] = useState<number | null>(getSelectedCommunityId());
    const [isLoading, setIsLoading] = useState<boolean>(true);
    const [profileError, setProfileError] = useState<string | null>(null);
    const [isPasswordRecovery, setIsPasswordRecovery] = useState<boolean>(false);
    const userRef = useRef<User | null>(null);

    useEffect(() => {
        userRef.current = user;
    }, [user]);

    const community = selectedCommunityId
        ? communitiesList.find(c => c.id === selectedCommunityId) ||
          MOCK_COMUNIDADES.find(c => c.id === selectedCommunityId) ||
          null
        : null;

    const ensureCommunitySelected = useCallback((resolvedUser: User | null) => {
        if (!resolvedUser) return;
        const currentSelected = getSelectedCommunityId();
        if (currentSelected) {
            setSelectedCommunityId(currentSelected);
            return;
        }
        if (resolvedUser.comunidad_id) {
            setSelectedCommunityId(resolvedUser.comunidad_id);
            setSelectedCommunityData(resolvedUser.comunidad_id);
            return;
        }
        if (resolvedUser.communities && resolvedUser.communities.length === 1) {
            setSelectedCommunityId(resolvedUser.communities[0]);
            setSelectedCommunityData(resolvedUser.communities[0]);
        }
    }, []);

    const loadCommunities = useCallback(async () => {
        try {
            const res = await api.communities.getAll();
            if (Array.isArray(res.data) && res.data.length > 0) {
                setCommunitiesList(res.data);
            }
        } catch (err) {
            console.warn('No se pudieron cargar comunidades en AuthContext:', err);
        }
    }, []);

    const restoreLegacyUserIfAny = (): User | null => {
        const token = localStorage.getItem('auth_token');
        const rawUser = localStorage.getItem('current_user');
        if (!token || !rawUser) return null;
        try {
            const parsed = JSON.parse(rawUser);
            const rol = parsed.rol ?? parsed.role ?? 'propietario';
            const comunidadId = parsed.comunidad_id ?? undefined;
            return {
                ...parsed,
                rol,
                role: rol,
                nombre: parsed.nombre ?? parsed.name,
                name: parsed.nombre ?? parsed.name,
                communities: Array.isArray(parsed.communities) && parsed.communities.length > 0
                    ? parsed.communities
                    : (comunidadId ? [Number(comunidadId)] : []),
                roles: parsed.roles ?? (comunidadId ? { [Number(comunidadId)]: rol } : {}),
                avatar: parsed.avatar || `https://ui-avatars.com/api/?name=${encodeURIComponent(parsed.nombre ?? parsed.name ?? 'Usuario')}&background=2563eb&color=fff`,
            };
        } catch {
            return null;
        }
    };

    const fetchProfileSafe = useCallback(
        async (authUser: { id: string; email?: string; user_metadata?: Record<string, any> }): Promise<{ user: User; missingProfile: boolean }> => {
            const { data: profile, error } = await supabase
                .from('profiles')
                .select('*, viviendas(*), comunidades(id, nombre)')
                .eq('id', authUser.id)
                .maybeSingle();

            if (error) {
                console.warn('Error consultando profiles con maybeSingle:', {
                    message: error.message,
                    code: error.code,
                    details: error.details,
                });
                return { user: buildFallbackUser(authUser), missingProfile: false };
            }

            if (!profile) {
                console.warn(NO_PROFILE_MESSAGE, { authUserId: authUser.id });
                setProfileError(NO_PROFILE_MESSAGE);
                return { user: buildFallbackUser(authUser), missingProfile: true };
            }

            let legacyUser: any = null;
            const lookupEmail = profile.email || authUser.email;
            if (profile.legacy_usuario_id) {
                const { data } = await supabase
                    .from('usuarios')
                    .select('*')
                    .eq('id', profile.legacy_usuario_id)
                    .maybeSingle();
                legacyUser = data;
            } else if (lookupEmail) {
                const { data } = await supabase
                    .from('usuarios')
                    .select('*')
                    .eq('email', lookupEmail)
                    .maybeSingle();
                legacyUser = data;
            }

            setProfileError(null);
            return {
                user: mapProfileRecordToUser(profile as Profile, authUser.email || '', legacyUser),
                missingProfile: false,
            };
        },
        []
    );

    const checkAuth = useCallback(async () => {
        try {
            const { data: sessionData, error } = await supabase.auth.getSession();
            if (error) {
                console.warn('Error leyendo sesión de Supabase:', error);
            }

            if (sessionData.session?.user) {
                const { user: profileUser } = await fetchProfileSafe(sessionData.session.user);
                setUser(profileUser);
                ensureCommunitySelected(profileUser);
            } else {
                setProfileError(null);
                const legacyUser = restoreLegacyUserIfAny();
                setUser(legacyUser);
                ensureCommunitySelected(legacyUser);
            }
        } catch (err) {
            console.error('Auth check failed:', err);
        } finally {
            setIsLoading(false);
        }
    }, [ensureCommunitySelected, fetchProfileSafe]);

    useEffect(() => {
        let mounted = true;

        const init = async () => {
            await Promise.all([checkAuth(), loadCommunities()]);
        };
        init();

        const { data: { subscription } } = supabase.auth.onAuthStateChange((event, session) => {
            if (!mounted) return;

            if (event === 'PASSWORD_RECOVERY') {
                setIsPasswordRecovery(true);
                // No resincronizar el perfil en PASSWORD_RECOVERY si ya está cargado
                if (userRef.current?.authId === session?.user?.id) {
                    return;
                }
            }

            if (event === 'SIGNED_OUT') {
                setUser(null);
                setProfileError(null);
                setSelectedCommunityId(null);
                setIsPasswordRecovery(false);
                localStorage.removeItem('auth_token');
                localStorage.removeItem('current_user');
                clearSelectedCommunityData();
                setIsLoading(false);
                return;
            }

            if (event === 'USER_UPDATED' && userRef.current?.authId === session?.user?.id) {
                // Evitar llamadas innecesarias a profiles si el perfil ya está cargado
                return;
            }

            if (
                (event === 'SIGNED_IN' || event === 'TOKEN_REFRESHED' || event === 'USER_UPDATED') &&
                session?.user
            ) {
                const authUser = session.user;
                // Diferir consultas a Supabase fuera del callback síncrono para evitar deadlocks en el lock de Auth
                setTimeout(() => {
                    if (!mounted) return;
                    fetchProfileSafe(authUser)
                        .then(({ user: profileUser }) => {
                            if (!mounted) return;
                            setUser(profileUser);
                            ensureCommunitySelected(profileUser);
                            loadCommunities();
                        })
                        .catch((err) => {
                            console.warn(`Error sincronizando perfil en evento ${event}:`, err);
                        })
                        .finally(() => {
                            if (mounted) setIsLoading(false);
                        });
                }, 0);
            }
        });

        return () => {
            mounted = false;
            subscription.unsubscribe();
        };
    }, [checkAuth, ensureCommunitySelected, fetchProfileSafe, loadCommunities]);

    const login = async (email: string, password: string) => {
        try {
            const response = await api.auth.login(email, password);
            const { user: userData, token, isSupabaseAuth } = response.data;

            if (!isSupabaseAuth && token) {
                localStorage.setItem('auth_token', token);
            }
            if (userData) {
                setUser(userData);
                ensureCommunitySelected(userData);
            }
            await loadCommunities();
            return userData;
        } catch (error) {
            console.error('Login error:', error);
            throw error;
        }
    };

    const register = async (params: RegisterParams): Promise<RegisterResult> => {
        const res = await api.auth.register(params);
        if (res.data.session?.user) {
            const { user: profileUser } = await fetchProfileSafe(res.data.session.user);
            setUser(profileUser);
            ensureCommunitySelected(profileUser);
        }
        return {
            needsEmailConfirmation: res.data.needsEmailConfirmation,
            communityName: res.data.communityName,
        };
    };

    const sendPasswordReset = async (email: string) => {
        await api.auth.resetPassword(email);
    };

    const updatePassword = async (newPassword: string) => {
        await api.auth.updatePassword(newPassword);
        setIsPasswordRecovery(false);
    };

    const clearPasswordRecovery = () => setIsPasswordRecovery(false);

    const refreshProfile = async () => {
        await checkAuth();
    };

    const logout = async () => {
        try {
            await api.auth.logout();
        } catch (error) {
            console.error('Logout error:', error);
        } finally {
            localStorage.removeItem('auth_token');
            localStorage.removeItem('current_user');
            clearSelectedCommunityData();
            setUser(null);
            setProfileError(null);
            setSelectedCommunityId(null);
            setIsPasswordRecovery(false);
        }
    };

    const selectCommunity = (id: number) => {
        setSelectedCommunityId(id);
        setSelectedCommunityData(id);
    };

    return (
        <AuthContext.Provider
            value={{
                user,
                selectedCommunityId,
                community,
                isAuthenticated: !!user,
                isLoading,
                profileError,
                isPasswordRecovery,
                login,
                register,
                sendPasswordReset,
                updatePassword,
                clearPasswordRecovery,
                refreshProfile,
                logout,
                checkAuth,
                selectCommunity,
            }}
        >
            {children}
        </AuthContext.Provider>
    );
};

export const useAuth = () => {
    const context = useContext(AuthContext);
    if (!context) throw new Error('useAuth must be used within an AuthProvider');
    return context;
};
