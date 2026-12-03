import { supabase } from '../lib/supabase';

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

const mapUser = (u: any) => ({
    ...u,
    rol: u.rol ?? u.role,
    role: u.rol ?? u.role,
    nombre: u.nombre ?? u.name,
    name: u.nombre ?? u.name,
    fechaAlta: u.fecha_alta ?? u.fechaAlta,
    coeficiente: Number(u.coeficiente ?? 0.05)
});

// ============ AUTHENTICATION ============
export const authAPI = {
    login: async (email: string, password: string) => {
        const { data, error } = await supabase
            .from('usuarios')
            .select('*')
            .eq('email', email)
            .eq('password', password)
            .single();

        if (error || !data) throw new Error('Credenciales inválidas');

        const token = 'supabase_token_' + Date.now();
        const userData = { ...data };
        delete (userData as any).password;

        localStorage.setItem('auth_token', token);
        localStorage.setItem('current_user', JSON.stringify(userData));

        return { data: { token, user: mapUser(userData) } };
    },

    logout: async () => {
        localStorage.removeItem('auth_token');
        localStorage.removeItem('current_user');
        localStorage.removeItem('selected_community_id');
        return { data: { success: true } };
    },

    getCurrentUser: async () => {
        const user = localStorage.getItem('current_user');
        return { data: user ? mapUser(JSON.parse(user)) : null };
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
    }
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
