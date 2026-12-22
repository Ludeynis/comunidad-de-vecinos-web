import { supabase } from '../lib/supabase';
import type { Profile, User, UserRole } from '../types';

// Helper for generic Supabase responses
const handleResponse = (res: any, mapper?: (data: any) => any) => {
    if (res.error) throw res.error;
    if (mapper && res.data) {
        if (Array.isArray(res.data)) {
            return { data: res.data.map(mapper) };
        }
        return { data: mapper(res.data) };
    }
    return { data: res.data };
};

// Mappers to sync Supabase snake_case with Frontend camelCase
const mapIncident = (i: any) => ({
    ...i,
    propietarioId: i.propietario_id ?? i.propietarioId,
    viviendaId: i.vivienda_id ?? i.viviendaId,
    fechaCreacion: i.fecha_creacion ?? i.fechaCreacion,
    numero_ticket: i.numero_ticket
});

const mapQuota = (q: any) => ({
    ...q,
    propietarioId: q.propietario_id ?? q.propietarioId,
    propietarioNombre: q.propietario_nombre ?? q.propietarioNombre,
    piso: q.piso,
    viviendaId: q.vivienda_id ?? q.viviendaId,
    importe: Number(q.importe),
    fechaEmision: q.fecha_emision ?? q.fechaEmision,
    fechaVencimiento: q.fecha_vencimiento ?? q.fechaVencimiento,
    fechaPago: q.fecha_pago ?? q.fechaPago,
});

const mapDocument = (d: any) => ({
    ...d,
    fecha: d.fecha_subida ?? d.fecha
});

const mapExpense = (e: any) => ({
    ...e,
    fechaPago: e.fecha_pago ?? e.fechaPago,
    metodoPago: e.metodo_pago ?? e.metodoPago,
    numeroFactura: e.numero_factura ?? e.numeroFactura,
    facturaUrl: e.factura_url ?? e.facturaUrl
});

const mapMaintenance = (m: any) => ({
    ...m,
    proveedorId: m.proveedor_id ?? m.proveedorId
});

const mapContract = (c: any) => ({
    ...c,
    proveedorId: c.proveedor_id ?? c.proveedorId,
    fechaInicio: c.fecha_inicio ?? c.fechaInicio,
    fechaFin: c.fecha_fin ?? c.fechaFin,
    importeAnual: Number(c.importe_anual ?? c.importeAnual)
});

const mapEvent = (e: any) => ({
    ...e,
    comunidadId: e.comunidad_id ?? e.comunidadId,
    creadoPor: e.creado_por ?? e.creadoPor,
    fechaCreacion: e.fecha_creacion ?? e.fechaCreacion
});

const mapAnnouncement = (a: any) => ({
    ...a,
    fecha: a.fecha_creacion ?? a.fecha,
    autorId: a.autor_id ?? a.autorId,
    comunidadId: a.comunidad_id ?? a.comunidadId
});

const mapUser = (u: any): User => ({
    ...u,
    rol: u.rol ?? u.role,
    role: (u.rol ?? u.role ?? 'propietario') as UserRole,
    nombre: u.nombre ?? u.name,
    name: u.nombre ?? u.name,
    fechaAlta: u.fecha_alta ?? u.fechaAlta,
    coeficiente: Number(u.coeficiente ?? 0.05),
    communities: Array.isArray(u.communities) && u.communities.length > 0
        ? u.communities
        : (u.comunidad_id ? [Number(u.comunidad_id)] : []),
    roles: u.roles ?? (u.comunidad_id ? { [Number(u.comunidad_id)]: u.rol ?? u.role ?? 'propietario' } : {}),
    avatar: u.avatar || `https://ui-avatars.com/api/?name=${encodeURIComponent(u.nombre ?? u.name ?? 'Usuario')}&background=2563eb&color=fff`,
});

const mapProfileToUser = (profile: Profile, legacyUser?: any): User => {
    const rol = (profile.rol || 'propietario') as UserRole;
    const comunidadId = profile.comunidad_id ?? legacyUser?.comunidad_id ?? undefined;
    const communities =
        rol === 'admin' && Array.isArray(legacyUser?.communities) && legacyUser.communities.length > 0
            ? legacyUser.communities
            : (comunidadId ? [comunidadId] : []);

    return {
        id: profile.legacy_usuario_id ?? legacyUser?.id ?? 0,
        authId: profile.id,
        email: profile.email || legacyUser?.email || '',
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

export const fetchAuthProfileUser = async (authUser: { id: string; email?: string; user_metadata?: Record<string, any> }): Promise<User> => {
    const { data: profile, error: profileError } = await supabase
        .from('profiles')
        .select('*, viviendas(*), comunidades(id, nombre)')
        .eq('id', authUser.id)
        .single();

    if (profileError || !profile) {
        throw profileError || new Error('No se encontró el perfil del usuario');
    }

    let legacyUser: any = null;
    const lookupEmail = profile.email || authUser.email;
    if (profile.legacy_usuario_id) {
        const { data } = await supabase.from('usuarios').select('*').eq('id', profile.legacy_usuario_id).maybeSingle();
        legacyUser = data;
    } else if (lookupEmail) {
        const { data } = await supabase.from('usuarios').select('*').eq('email', lookupEmail).maybeSingle();
        legacyUser = data;
    }

    return mapProfileToUser(profile as Profile, legacyUser);
};

// ============ AUTHENTICATION ============
const isNetworkAuthError = (err: { name?: string; status?: number; message?: string } | null | undefined) => {
    if (!err) return false;
    const msg = (err.message || '').toLowerCase();
    return (
        err.name === 'AuthRetryableFetchError' ||
        err.status === 0 ||
        msg.includes('failed to fetch') ||
        msg.includes('networkerror') ||
        msg.includes('network request failed') ||
        msg.includes('fetch') ||
        msg.includes('timeout')
    );
};

export const authAPI = {
    login: async (email: string, password: string) => {
        const cleanEmail = email.trim();

        // 1. Intentar autenticación real con Supabase Auth
        let authData: any = null;
        let authError: any = null;
        try {
            const res = await supabase.auth.signInWithPassword({
                email: cleanEmail,
                password,
            });
            authData = res.data;
            authError = res.error;
        } catch (err: any) {
            console.error('Error de conexión en signInWithPassword:', err);
            throw new Error('No se pudo conectar con el servidor. Comprueba tu conexión a internet e inténtalo de nuevo.');
        }

        if (!authError && authData?.user && authData?.session) {
            localStorage.removeItem('auth_token');
            localStorage.removeItem('current_user');
            const user = await fetchAuthProfileUser(authData.user);
            return {
                data: {
                    token: authData.session.access_token,
                    user,
                    isSupabaseAuth: true,
                },
            };
        }

        if (authError) {
            const msg = (authError.message || '').toLowerCase();
            const code = (authError.code || '').toLowerCase();

            if (isNetworkAuthError(authError)) {
                console.error('Error de conexión Supabase Auth:', authError);
                throw new Error('No se pudo conectar con el servidor. Comprueba tu conexión a internet e inténtalo de nuevo.');
            }

            if (code === 'email_not_confirmed' || msg.includes('email not confirmed')) {
                throw new Error('Tu correo electrónico aún no está confirmado. Revisa tu bandeja de entrada para activarlo.');
            }

            if (
                authError.status === 429 ||
                code === 'over_request_rate_limit' ||
                msg.includes('too many requests') ||
                msg.includes('rate limit')
            ) {
                throw new Error('Has realizado demasiados intentos. Espera unos minutos antes de volver a intentarlo.');
            }

            const isInvalidCredentials =
                code === 'invalid_credentials' ||
                msg.includes('invalid login credentials') ||
                msg.includes('invalid_credentials');

            if (!isInvalidCredentials) {
                console.error('Error inesperado en signInWithPassword:', authError);
                throw new Error('No se pudo iniciar sesión en este momento. Inténtalo de nuevo más tarde.');
            }
        }

        // 2. Fallback compatible para cuentas legacy existentes en tabla usuarios
        const { data: legacyData, error: legacyError } = await supabase
            .from('usuarios')
            .select('*')
            .eq('email', cleanEmail)
            .eq('password', password)
            .maybeSingle();

        if (legacyError) {
            console.error('Error consultando tabla usuarios:', legacyError);
            if (isNetworkAuthError(legacyError)) {
                throw new Error('No se pudo conectar con el servidor. Comprueba tu conexión a internet e inténtalo de nuevo.');
            }
            throw new Error('Email o contraseña incorrectos');
        }

        if (!legacyData) {
            throw new Error('Email o contraseña incorrectos');
        }

        const token = 'legacy_token_' + Date.now();
        const userData = { ...legacyData };
        delete (userData as any).password;

        localStorage.setItem('auth_token', token);
        localStorage.setItem('current_user', JSON.stringify(userData));

        return {
            data: {
                token,
                user: mapUser(userData),
                isSupabaseAuth: false,
            },
        };
    },

    register: async (params: { nombre: string; email: string; password: string; codigoComunidad: string }) => {
        const cleanCode = params.codigoComunidad.trim().toUpperCase();
        if (!cleanCode) {
            throw new Error('El código de comunidad es obligatorio.');
        }

        // Validar código de invitación antes de crear usuario en Auth
        const { data: matchedCommunities, error: rpcError } = await supabase.rpc('validate_community_invite_code', {
            p_codigo: cleanCode,
        });

        if (rpcError) {
            throw new Error('No se pudo validar el código de comunidad: ' + rpcError.message);
        }

        if (!matchedCommunities || (Array.isArray(matchedCommunities) && matchedCommunities.length === 0)) {
            throw new Error('El código de comunidad no es válido o no corresponde a ninguna comunidad.');
        }

        // IMPORTANTE: nunca se envía `rol` ni `estado` desde el cliente;
        // el trigger en BD asigna SIEMPRE rol='propietario' y estado='pendiente'.
        const { data, error } = await supabase.auth.signUp({
            email: params.email.trim(),
            password: params.password,
            options: {
                data: {
                    nombre: params.nombre.trim(),
                    codigo_comunidad: cleanCode,
                },
            },
        });

        if (error) {
            throw new Error(error.message);
        }

        return {
            data: {
                user: data.user,
                session: data.session,
                needsEmailConfirmation: !data.session,
                communityName: Array.isArray(matchedCommunities) ? matchedCommunities[0]?.nombre : undefined,
            },
        };
    },

    resetPassword: async (email: string) => {
        const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), {
            redirectTo: `${window.location.origin}/reset-password`,
        });
        if (error) throw new Error(error.message);
        return { data: { success: true } };
    },

    updatePassword: async (newPassword: string) => {
        const { error } = await supabase.auth.updateUser({ password: newPassword });
        if (error) throw error;
        return { data: { success: true } };
    },

    logout: async () => {
        await supabase.auth.signOut();
        localStorage.removeItem('auth_token');
        localStorage.removeItem('current_user');
        localStorage.removeItem('selected_community_id');
        return { data: { success: true } };
    },

    getCurrentUser: async () => {
        const { data: sessionData } = await supabase.auth.getSession();
        if (sessionData.session?.user) {
            const user = await fetchAuthProfileUser(sessionData.session.user);
            return { data: user };
        }

        const rawUser = localStorage.getItem('current_user');
        if (!rawUser) return { data: null };
        try {
            return { data: mapUser(JSON.parse(rawUser)) };
        } catch {
            return { data: null };
        }
    },
};

// ============ PROFILES (AUTH USERS & APPROVALS) ============
export const profilesAPI = {
    getAll: async (comunidadId?: number) => {
        let query = supabase
            .from('profiles')
            .select('*, viviendas(*), comunidades(id, nombre)')
            .order('created_at', { ascending: false });
        if (comunidadId) {
            query = query.eq('comunidad_id', comunidadId);
        }
        return handleResponse(await query);
    },

    approveAndAssignDwelling: async (
        profileId: string,
        params: {
            comunidadId: number;
            piso: string;
            puerta: string;
            bloque?: string;
            coeficiente: number;
            nombre: string;
            email?: string;
            telefono?: string;
            dni?: string;
            legacyUsuarioId?: number | null;
        }
    ) => {
        // 1. Crear registro en viviendas
        const { data: vivienda, error: vivError } = await supabase
            .from('viviendas')
            .insert([
                {
                    comunidad_id: params.comunidadId,
                    bloque: params.bloque || '',
                    piso: params.piso.trim(),
                    puerta: params.puerta.trim(),
                    tipo: 'vivienda',
                    coeficiente: Number(params.coeficiente) || 0,
                },
            ])
            .select()
            .single();

        if (vivError || !vivienda) {
            throw vivError || new Error('Error al crear la vivienda');
        }

        // 2. Sincronizar usuario en tabla legacy `usuarios` para mantener compatibilidad con cuotas/incidencias
        let legacyId = params.legacyUsuarioId ?? null;
        if (!legacyId && params.email) {
            const { data: existingLegacy } = await supabase
                .from('usuarios')
                .select('id')
                .eq('email', params.email)
                .maybeSingle();
            if (existingLegacy) {
                legacyId = existingLegacy.id;
            }
        }

        if (legacyId) {
            await supabase
                .from('usuarios')
                .update({
                    piso: params.piso.trim(),
                    puerta: params.puerta.trim(),
                    coeficiente: Number(params.coeficiente) || 0,
                    comunidad_id: params.comunidadId,
                })
                .eq('id', legacyId);
        } else if (params.email) {
            const { data: createdLegacy } = await supabase
                .from('usuarios')
                .insert([
                    {
                        nombre: params.nombre,
                        email: params.email,
                        password: 'supabase_auth_user',
                        rol: 'propietario',
                        telefono: params.telefono || null,
                        dni: params.dni || null,
                        piso: params.piso.trim(),
                        puerta: params.puerta.trim(),
                        coeficiente: Number(params.coeficiente) || 0,
                        fecha_alta: new Date().toISOString().split('T')[0],
                        comunidad_id: params.comunidadId,
                        communities: [params.comunidadId],
                    },
                ])
                .select('id')
                .single();
            if (createdLegacy) {
                legacyId = createdLegacy.id;
            }
        }

        // 3. Activar perfil y vincular vivienda
        return handleResponse(
            await supabase
                .from('profiles')
                .update({
                    estado: 'activo',
                    vivienda_id: vivienda.id,
                    comunidad_id: params.comunidadId,
                    legacy_usuario_id: legacyId,
                })
                .eq('id', profileId)
                .select('*, viviendas(*), comunidades(id, nombre)')
                .single()
        );
    },

    reject: async (profileId: string) => {
        return handleResponse(
            await supabase
                .from('profiles')
                .update({ estado: 'rechazado' })
                .eq('id', profileId)
                .select('*, viviendas(*), comunidades(id, nombre)')
                .single()
        );
    },

    updateRole: async (profileId: string, rol: UserRole, legacyUsuarioId?: number | null) => {
        const res = handleResponse(
            await supabase
                .from('profiles')
                .update({ rol })
                .eq('id', profileId)
                .select('*, viviendas(*), comunidades(id, nombre)')
                .single()
        );

        if (legacyUsuarioId) {
            await supabase.from('usuarios').update({ rol }).eq('id', legacyUsuarioId);
        }
        return res;
    },

    updateOwnProfile: async (profileId: string, data: { nombre?: string; telefono?: string; dni?: string }) => {
        return handleResponse(
            await supabase
                .from('profiles')
                .update({
                    nombre: data.nombre,
                    telefono: data.telefono ?? null,
                    dni: data.dni ?? null,
                })
                .eq('id', profileId)
                .select('*, viviendas(*), comunidades(id, nombre)')
                .single()
        );
    },
};

// ============ USERS/OWNERS ============
export const usersAPI = {
    getAll: async (comunidadId?: number) => {
        let query = supabase.from('usuarios').select('*');
        if (comunidadId) query = query.eq('comunidad_id', comunidadId);
        return handleResponse(await query, mapUser);
    },

    create: async (userData: any) => {
        const dbData = {
            nombre: userData.nombre,
            email: userData.email,
            password: userData.password || '1234',
            rol: userData.rol || 'propietario',
            telefono: userData.telefono,
            dni: userData.dni,
            piso: userData.piso,
            puerta: userData.puerta,
            coeficiente: userData.coeficiente || 0.05,
            fecha_alta: userData.fechaAlta || userData.fecha_alta || new Date().toISOString().split('T')[0],
            notas: userData.notas,
            comunidad_id: 1,
            communities: [1]
        };
        return handleResponse(await supabase.from('usuarios').insert([dbData]).select().single(), mapUser);
    },

    update: async (id: number, userData: any) => {
        console.log('=== UPDATE SUPABASE ===');
        console.log('ID recibido:', id);

        const updateData = {
            nombre: userData.nombre,
            email: userData.email,
            rol: userData.rol || userData.role,
            telefono: userData.telefono || null,
            dni: userData.dni || null,
            piso: userData.piso || null,
            puerta: userData.puerta || null,
            coeficiente: userData.coeficiente || null,
            fecha_alta: userData.fechaAlta || userData.fecha_alta || null,
            notas: userData.notas || null,
            comunidad_id: userData.comunidadId || userData.comunidad_id || 1
        };

        console.log('Datos a actualizar:', updateData);

        const { data, error } = await supabase
            .from('usuarios')
            .update(updateData)
            .match({ id: id })
            .select('*');

        console.log('Respuesta:', data, error);
        return handleResponse({ data: data ? data[0] : null, error }, mapUser);
    },

    delete: async (id: number) => {
        const { error } = await supabase.from('usuarios').delete().eq('id', id);
        if (error) throw error;
        return { data: { success: true } };
    },
};

// ============ INCIDENTS ============
export const incidentsAPI = {
    getAll: async (comunidadId?: number) => {
        let query = supabase.from('incidencias').select('*');
        if (comunidadId) query = query.eq('comunidad_id', comunidadId);
        return handleResponse(await query.order('fecha_creacion', { ascending: false }), mapIncident);
    },

    create: async (incidentData: any) => {
        // Generar número de ticket si no existe
        if (!incidentData.numero_ticket) {
            incidentData.numero_ticket = `INC-${new Date().getFullYear()}-${Math.floor(100 + Math.random() * 900)}`;
        }
        // Map to snake_case for DB
        const dbData = {
            titulo: incidentData.titulo,
            descripcion: incidentData.descripcion,
            categoria: incidentData.categoria,
            prioridad: incidentData.prioridad,
            estado: incidentData.estado || 'nueva',
            ubicacion: incidentData.ubicacion,
            propietario_id: incidentData.propietarioId || incidentData.propietario_id || incidentData.creado_por_id,
            numero_ticket: incidentData.numero_ticket
        };
        return handleResponse(await supabase.from('incidencias').insert([dbData]).select().single(), mapIncident);
    },

    update: async (id: number, incidentData: any) => {
        // Map to snake_case for DB and filter only relevant fields
        const dbData: any = {
            titulo: incidentData.titulo,
            descripcion: incidentData.descripcion,
            categoria: incidentData.categoria,
            prioridad: incidentData.prioridad,
            estado: incidentData.estado,
            fecha_actualizacion: new Date().toISOString()
        };

        console.log('Actualizando incidencia ID:', id, 'con datos:', dbData);
        return handleResponse(await supabase.from('incidencias').update(dbData).eq('id', id).select().single(), mapIncident);
    },

    delete: async (id: number) => {
        const { error } = await supabase.from('incidencias').delete().eq('id', id);
        if (error) throw error;
        return { data: { success: true } };
    },
};

// ============ DOCUMENTS ============
export const documentsAPI = {
    getAll: async (comunidadId?: number) => {
        let query = supabase.from('documentos').select('*');
        if (comunidadId) query = query.eq('comunidad_id', comunidadId);
        return handleResponse(await query.order('fecha_subida', { ascending: false }), mapDocument);
    },

    create: async (documentData: any) => {
        const dbData = {
            nombre: documentData.nombre,
            categoria: documentData.categoria,
            acceso: documentData.acceso,
            descripcion: documentData.descripcion,
            tipo: documentData.tipo,
            url: documentData.url
        };
        return handleResponse(await supabase.from('documentos').insert([dbData]).select().single(), mapDocument);
    },

    delete: async (id: number) => {
        const { error } = await supabase.from('documentos').delete().eq('id', id);
        if (error) throw error;
        return { data: { success: true } };
    },
};

// ============ QUOTAS/FEES ============
export const quotasAPI = {
    getAll: async (comunidadId?: number) => {
        let query = supabase.from('cuotas').select('*');
        if (comunidadId) query = query.eq('comunidad_id', comunidadId);
        return handleResponse(await query.order('id', { ascending: false }), mapQuota);
    },

    getByPeriod: async (mes: number, año: number) => {
        return handleResponse(await supabase.from('cuotas').select('*').eq('mes', mes).eq('año', año), mapQuota);
    },

    create: async (quotaData: any) => {
        const dbData = {
            propietario_id: quotaData.propietarioId || quotaData.propietario_id,
            propietario_nombre: quotaData.propietario_nombre,
            piso: quotaData.piso || '',
            puerta: quotaData.puerta || '',
            concepto: quotaData.concepto,
            importe: quotaData.importe,
            mes: quotaData.mes,
            año: quotaData.año,
            fecha_emision: quotaData.fechaEmision || new Date().toISOString().split('T')[0],
            fecha_vencimiento: quotaData.fechaVencimiento || quotaData.fecha_vencimiento,
            estado: quotaData.estado || 'pendiente',
            fecha_pago: quotaData.fecha_pago || null
        };

        console.log('=== INSERTANDO EN SUPABASE ===');
        console.log('Payload:', dbData);

        const { data, error } = await supabase.from('cuotas').insert([dbData]).select();
        console.log('DATA:', data);
        console.log('ERROR:', error);

        if (error) {
            alert('Error Supabase: ' + error.message);
            console.error('Error insertando cuota:', error);
        }

        // We use .select() instead of .select().single() to avoid issues if return is empty
        // then return the first element via mapper
        return handleResponse({ data: data ? data[0] : null, error }, mapQuota);
    },

    generateMonthly: async (params: { mes: number; año: number; importe: number; concepto?: string }) => {
        const { data: users } = await supabase.from('usuarios').select('*').eq('rol', 'propietario');
        if (!users) return { data: [] };

        const newQuotas = users.map(u => ({
            propietario_id: u.id,
            propietario_nombre: u.nombre,
            piso: u.piso || '',
            puerta: u.puerta || '',
            mes: params.mes,
            año: params.año,
            concepto: params.concepto || 'Cuota mensual comunidad',
            importe: params.importe,
            estado: 'pendiente',
            fecha_vencimiento: new Date(params.año, params.mes - 1, 10).toISOString()
        }));

        if (newQuotas.length > 0) {
            console.log('Generando cuotas para:', newQuotas.length, 'vecinos');
            return handleResponse(await supabase.from('cuotas').insert(newQuotas).select(), mapQuota);
        }
        return { data: [] };
    },

    markAsPaid: async (id: number, paymentData: any) => {
        return handleResponse(await supabase
            .from('cuotas')
            .update({
                ...paymentData,
                estado: 'pagada',
                fecha_pago: paymentData.fecha_pago || new Date().toISOString()
            })
            .eq('id', id)
            .select()
            .single());
    },

    togglePaymentStatus: async (id: number, targetStatus: 'pagada' | 'pendiente') => {
        return handleResponse(await supabase
            .from('cuotas')
            .update({
                estado: targetStatus,
                fecha_pago: targetStatus === 'pagada' ? new Date().toISOString() : null
            })
            .eq('id', id)
            .select()
            .single());
    },

    deleteByPeriod: async (comunidadId: number, mes: number, año: number) => {
        const { error } = await supabase
            .from('cuotas')
            .delete()
            .eq('comunidad_id', comunidadId)
            .eq('mes', mes)
            .eq('año', año);
        if (error) throw error;
        return { data: { success: true } };
    },

    delete: async (id: number) => {
        const { error } = await supabase.from('cuotas').delete().eq('id', id);
        if (error) throw error;
        return { data: { success: true } };
    },
};

// ============ EXPENSES ============
export const expensesAPI = {
    getAll: async (comunidadId?: number) => {
        let query = supabase.from('gastos').select('*');
        if (comunidadId) query = query.eq('comunidad_id', comunidadId);
        return handleResponse(await query.order('fecha', { ascending: false }), mapExpense);
    },

    create: async (expenseData: any) => {
        const dbData: any = {
            fecha: expenseData.fecha,
            concepto: expenseData.concepto,
            categoria: expenseData.categoria,
            importe: expenseData.importe,
            proveedor: expenseData.proveedor,
            tipo: expenseData.tipo,
            pagado: expenseData.pagado,
            fecha_pago: expenseData.fechaPago || expenseData.fecha_pago,
            metodo_pago: expenseData.metodoPago || expenseData.metodo_pago,
            numero_factura: expenseData.numeroFactura || expenseData.numero_factura,
            factura_url: expenseData.facturaUrl || expenseData.factura_url
        };
        Object.keys(dbData).forEach(key => dbData[key] === undefined && delete dbData[key]);
        return handleResponse(await supabase.from('gastos').insert([dbData]).select().single(), mapExpense);
    },
};

// ============ PROVIDERS ============
export const providersAPI = {
    getAll: async (comunidadId?: number) => {
        let query = supabase.from('proveedores').select('*');
        if (comunidadId) query = query.eq('comunidad_id', comunidadId);
        return handleResponse(await query.order('nombre'));
    },

    create: async (providerData: any) => {
        return handleResponse(await supabase.from('proveedores').insert([providerData]).select().single());
    },

    update: async (id: number, providerData: any) => {
        return handleResponse(await supabase.from('proveedores').update(providerData).eq('id', id).select().single());
    },

    delete: async (id: number) => {
        const { error } = await supabase.from('proveedores').delete().eq('id', id);
        if (error) throw error;
        return { data: { success: true } };
    },
};

// ============ ANNOUNCEMENTS ============
export const announcementsAPI = {
    getAll: async (comunidadId?: number) => {
        let query = supabase.from('anuncios').select('*');
        if (comunidadId) query = query.eq('comunidad_id', comunidadId);
        return handleResponse(await query.order('fecha_creacion', { ascending: false }), mapAnnouncement);
    },

    create: async (announcementData: any) => {
        const dbData = {
            titulo: announcementData.titulo,
            contenido: announcementData.contenido,
            importancia: announcementData.importancia || 'normal',
            autor_id: announcementData.autorId || announcementData.autor_id,
            fecha_creacion: new Date().toISOString(),
            comunidad_id: announcementData.comunidadId || announcementData.comunidad_id || 1
        };
        return handleResponse(await supabase.from('anuncios').insert([dbData]).select().single(), mapAnnouncement);
    },
};

// ============ CALENDAR ============
export const eventsAPI = {
    getAll: async (comunidadId?: number) => {
        let query = supabase.from('eventos_calendario').select('*');
        if (comunidadId) query = query.eq('comunidad_id', comunidadId);
        return handleResponse(await query.order('fecha'), mapEvent);
    },

    create: async (eventData: any) => {
        const dbData = {
            titulo: eventData.titulo,
            descripcion: eventData.descripcion,
            fecha: eventData.fecha,
            hora: eventData.hora,
            tipo: eventData.tipo || 'general',
            comunidad_id: eventData.comunidadId,
            creado_por: eventData.creadoPor
        };
        return handleResponse(await supabase.from('eventos_calendario').insert([dbData]).select().single(), mapEvent);
    },

    delete: async (id: number) => {
        const { error } = await supabase.from('eventos_calendario').delete().eq('id', id);
        if (error) throw error;
        return { data: { success: true } };
    }
};

// ============ COMMUNITIES ============
export const communitiesAPI = {
    getAll: async () => {
        return handleResponse(await supabase.from('comunidades').select('*').order('nombre'));
    },

    create: async (data: any) => {
        return handleResponse(await supabase.from('comunidades').insert([data]).select().single());
    },

    update: async (id: number, data: any) => {
        return handleResponse(await supabase.from('comunidades').update(data).match({ id }).select().single());
    },

    delete: async (id: number) => {
        const { error } = await supabase.from('comunidades').delete().eq('id', id);
        if (error) throw error;
        return { data: { success: true } };
    },

    regenerateInviteCode: async (id: number) => {
        const { data: sessionData } = await supabase.auth.getSession();
        if (sessionData.session) {
            const { data, error } = await supabase.rpc('regenerate_community_invite_code', { p_comunidad_id: id });
            if (error) throw error;
            return { data: data as string };
        }

        // Fallback para sesión legacy sin JWT de Supabase Auth
        const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
        let code = 'COM-';
        for (let i = 0; i < 6; i++) {
            code += chars.charAt(Math.floor(Math.random() * chars.length));
        }
        const { data, error } = await supabase
            .from('comunidades')
            .update({ codigo_invitacion: code, codigo_invitacion_actualizado_at: new Date().toISOString() })
            .eq('id', id)
            .select('codigo_invitacion')
            .single();
        if (error) throw error;
        return { data: data.codigo_invitacion as string };
    },
};

// ============ CONTRACTS ============
export const contractsAPI = {
    getAll: async (comunidadId?: number) => {
        let query = supabase.from('contratos').select('*');
        if (comunidadId) query = query.eq('comunidad_id', comunidadId);
        return handleResponse(await query.order('id'), mapContract);
    },

    create: async (contractData: any) => {
        const dbData = {
            titulo: contractData.titulo,
            proveedor_id: contractData.proveedorId || contractData.proveedor_id,
            fecha_inicio: contractData.fechaInicio || contractData.fecha_inicio,
            fecha_fin: contractData.fechaFin || contractData.fecha_fin,
            importe_anual: contractData.importeAnual || contractData.importe_anual,
            estado: contractData.estado || 'activo'
        };
        return handleResponse(await supabase.from('contratos').insert([dbData]).select().single(), mapContract);
    },

    update: async (id: number, data: any) => {
        const dbData: any = { ...data };
        if (data.proveedorId) dbData.proveedor_id = data.proveedorId;
        if (data.fechaInicio) dbData.fecha_inicio = data.fechaInicio;
        if (data.fechaFin) dbData.fecha_fin = data.fechaFin;
        if (data.importeAnual) dbData.importe_anual = data.importeAnual;

        return handleResponse(await supabase.from('contratos').update(dbData).eq('id', id).select().single(), mapContract);
    },

    delete: async (id: number) => {
        const { error } = await supabase.from('contratos').delete().eq('id', id);
        if (error) throw error;
        return { data: { success: true } };
    }
};

// ============ MAINTENANCE ============
export const maintenanceAPI = {
    getAll: async (comunidadId?: number) => {
        let query = supabase.from('mantenimientos').select('*');
        if (comunidadId) query = query.eq('comunidad_id', comunidadId);
        return handleResponse(await query.order('fecha'), mapMaintenance);
    },

    create: async (data: any) => {
        const dbData = {
            ...data,
            proveedor_id: data.proveedorId || data.proveedor_id
        };
        delete dbData.proveedorId;
        return handleResponse(await supabase.from('mantenimientos').insert([dbData]).select().single(), mapMaintenance);
    },

    update: async (id: number, data: any) => {
        const dbData = {
            ...data,
            proveedor_id: data.proveedorId || data.proveedor_id
        };
        delete dbData.proveedorId;
        return handleResponse(await supabase.from('mantenimientos').update(dbData).eq('id', id).select().single(), mapMaintenance);
    },

    delete: async (id: number) => {
        const { error } = await supabase.from('mantenimientos').delete().eq('id', id);
        if (error) throw error;
        return { data: { success: true } };
    }
};

export const api = {
    auth: authAPI,
    profiles: profilesAPI,
    users: usersAPI,
    incidents: incidentsAPI,
    documents: documentsAPI,
    quotas: quotasAPI,
    expenses: expensesAPI,
    providers: providersAPI,
    announcements: announcementsAPI,
    contracts: contractsAPI,
    maintenances: maintenanceAPI,
    events: eventsAPI,
    communities: communitiesAPI
};

export default api;
