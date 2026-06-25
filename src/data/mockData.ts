import type { User, Community, Owner, Property, Fee, Incident, Expense, Document, Announcement, Event, BudgetLine, Provider, Maintenance, Contract } from '../types';
import { addMonths, subMonths, format } from 'date-fns';

// 0. Comunidades
export const MOCK_COMUNIDADES: Community[] = [
    { id: 1, nombre: 'Comunidad Los Olivos', ciudad: 'Móstoles', direccion: 'Calle Los Olivos 12', vecinos: 24, imagen: '🏢' },
    { id: 2, nombre: 'Residencial Guadalajara', ciudad: 'Guadalajara', direccion: 'Av. Guadalajara 45', vecinos: 36, imagen: '🏬' },
    { id: 3, nombre: 'Comunidad Las Flores', ciudad: 'Madrid', direccion: 'Calle Las Flores 8', vecinos: 18, imagen: '🏠' },
];

// 1. Usuarios
export const USERS: User[] = [
    {
        id: 1,
        email: 'admin@email.com',
        name: 'Administrador Fincas',
        role: 'admin',
        avatar: 'https://ui-avatars.com/api/?name=Admin',
        communities: [1, 2, 3],
        roles: { 1: 'admin', 2: 'admin', 3: 'admin' }
    },
    {
        id: 2,
        email: 'presidente@email.com',
        name: 'Juan Presidente',
        role: 'presidente',
        propietarioId: 1,
        avatar: 'https://ui-avatars.com/api/?name=Juan+P',
        communities: [1],
        roles: { 1: 'presidente' }
    },
    {
        id: 3,
        email: 'propietario@email.com',
        name: 'Ana Propietaria',
        role: 'propietario',
        propietarioId: 3,
        avatar: 'https://ui-avatars.com/api/?name=Ana+P',
        communities: [1],
        roles: { 1: 'propietario' }
    },
];

// 2. Propietarios (12 vecinos)
export const OWNERS: Owner[] = Array.from({ length: 12 }, (_, i) => ({
    id: i + 1,
    nombre: `Vecino ${i + 1}`,
    apellidos: `Apellido ${i + 1}`,
    dni: `${12345678 + i}A`,
    email: `vecino${i + 1}@comunidad.com`,
    telefono: '600123456',
    piso: `${Math.floor(i / 4) + 1}`,
    puerta: ['A', 'B', 'C', 'D'][i % 4],
    coeficiente: 8.33,
    activo: true,
    viviendaId: i + 1
}));

// 3. Viviendas
export const PROPERTIES: Property[] = OWNERS.map(o => ({
    id: o.id,
    propietarioId: o.id,
    piso: o.piso,
    puerta: o.puerta,
    bloque: '1',
    tipo: 'vivienda',
    coeficiente: o.coeficiente,
    metrosCuadrados: 90 + Math.floor(Math.random() * 30)
}));

// 4. Cuotas
export const FEES: Fee[] = [
    // Propietario 1 (admin, id:1)
    { id: 1, viviendaId: 1, propietarioId: 1, mes: 1, año: 2025, concepto: 'Cuota Enero 2025', importe: 85.50, fechaEmision: '2025-01-01', fechaVencimiento: '2025-01-31', estado: 'pagada', fechaPago: '2025-01-10' },
    { id: 2, viviendaId: 1, propietarioId: 1, mes: 2, año: 2025, concepto: 'Cuota Febrero 2025', importe: 85.50, fechaEmision: '2025-02-01', fechaVencimiento: '2025-02-28', estado: 'pagada', fechaPago: '2025-02-08' },
    { id: 3, viviendaId: 1, propietarioId: 1, mes: 3, año: 2025, concepto: 'Cuota Marzo 2025', importe: 85.50, fechaEmision: '2025-03-01', fechaVencimiento: '2025-03-31', estado: 'pendiente' },

    // Propietario 2 (presidente, id:2)
    { id: 4, viviendaId: 2, propietarioId: 2, mes: 1, año: 2025, concepto: 'Cuota Enero 2025', importe: 85.50, fechaEmision: '2025-01-01', fechaVencimiento: '2025-01-31', estado: 'pagada', fechaPago: '2025-01-12' },
    { id: 5, viviendaId: 2, propietarioId: 2, mes: 2, año: 2025, concepto: 'Cuota Febrero 2025', importe: 85.50, fechaEmision: '2025-02-01', fechaVencimiento: '2025-02-28', estado: 'pagada', fechaPago: '2025-02-14' },
    { id: 6, viviendaId: 2, propietarioId: 2, mes: 3, año: 2025, concepto: 'Derrama Ascensor', importe: 250.00, fechaEmision: '2025-03-01', fechaVencimiento: '2025-03-31', estado: 'vencida' },

    // Propietario 3 (vecino, id:3)
    { id: 7, viviendaId: 3, propietarioId: 3, mes: 1, año: 2025, concepto: 'Cuota Enero 2025', importe: 85.50, fechaEmision: '2025-01-01', fechaVencimiento: '2025-01-31', estado: 'pagada', fechaPago: '2025-01-15' },
    { id: 8, viviendaId: 3, propietarioId: 3, mes: 2, año: 2025, concepto: 'Cuota Febrero 2025', importe: 85.50, fechaEmision: '2025-02-01', fechaVencimiento: '2025-02-28', estado: 'pagada', fechaPago: '2025-02-10' },
    { id: 9, viviendaId: 3, propietarioId: 3, mes: 3, año: 2025, concepto: 'Derrama Ascensor', importe: 250.00, fechaEmision: '2025-03-15', fechaVencimiento: '2025-04-15', estado: 'vencida' },
    { id: 10, viviendaId: 3, propietarioId: 3, mes: 3, año: 2025, concepto: 'Cuota Marzo 2025', importe: 85.50, fechaEmision: '2025-03-01', fechaVencimiento: '2025-03-31', estado: 'pendiente' },
];

// Generar cuotas para el resto de propietarios (4-12) si es necesario, 
// pero el usuario pidió mock data específico para probar la funcionalidad.
// Mantenemos una estructura simple.
OWNERS.forEach(owner => {
    if (owner.id <= 3) return;
    FEES.push({
        id: owner.id * 100,
        viviendaId: owner.viviendaId!,
        propietarioId: owner.id,
        mes: 1,
        año: 2025,
        importe: 85.00,
        estado: 'pagada',
        fechaPago: new Date(2025, 0, 5).toISOString()
    });
});

// 5. Incidencias
export const INCIDENTS: Incident[] = [
    {
        id: 1,
        titulo: 'Bombilla fundida portal',
        descripcion: 'La luz de la entrada principal no funciona.',
        categoria: 'electricidad',
        prioridad: 'baja',
        estado: 'resuelta',
        propietarioId: 2,
        creado_por_id: 2,
        creado_por_nombre: 'Juan Presidente',
        creado_por_rol: 'presidente',
        fechaCreacion: subMonths(new Date(), 1).toISOString(),
        ubicacion: 'Portal',
    },
    {
        id: 2,
        titulo: 'Humedad en techo',
        descripcion: 'Ha aparecido una mancha de humedad en el techo del rellano 1.',
        categoria: 'fontaneria',
        prioridad: 'alta',
        estado: 'en_proceso',
        propietarioId: 3,
        creado_por_id: 3,
        creado_por_nombre: 'Ana Propietaria',
        creado_por_rol: 'propietario',
        fechaCreacion: subMonths(new Date(), 0).toISOString(),
        ubicacion: 'Rellano 1º',
    },
    {
        id: 3,
        titulo: 'Puerta garaje no cierra',
        descripcion: 'A veces rebota al cerrar.',
        categoria: 'porteria',
        prioridad: 'urgente',
        estado: 'nueva',
        propietarioId: 1,
        creado_por_id: 1,
        creado_por_nombre: 'Administrador Fincas',
        creado_por_rol: 'admin',
        fechaCreacion: new Date().toISOString(),
        ubicacion: 'Garaje',
    }
];

// 6. Gastos
export const EXPENSES: Expense[] = Array.from({ length: 20 }, (_, i) => ({
    id: i + 1,
    fecha: subMonths(new Date(), Math.floor(i / 2)).toISOString(),
    concepto: `Gasto comunidad ${i}`,
    categoria: ['mantenimiento', 'luz', 'agua', 'limpieza'][i % 4],
    importe: 100 + Math.random() * 500,
    proveedor: `Proveedor ${i % 3}`
}));

// 7. Documentos
export const DOCUMENTS: Document[] = [
    { id: 1, nombre: 'Acta Reunión Enero', categoria: 'actas', fecha: '2024-01-15', url: '#', tipo: 'pdf', acceso: 'publico' },
    { id: 2, nombre: 'Póliza Seguro', categoria: 'seguros', fecha: '2024-01-01', url: '#', tipo: 'pdf', acceso: 'publico' },
    { id: 3, nombre: 'Presupuesto 2024', categoria: 'cuentas', fecha: '2023-12-20', url: '#', tipo: 'pdf', acceso: 'admin' },
];

export const ANNOUNCEMENTS: Announcement[] = [
    { id: 1, titulo: 'Reunión Ordinaria', contenido: 'Se convoca reunión para el día...', fecha: new Date().toISOString(), autorId: 2, importancia: 'importante' },
    { id: 2, titulo: 'Corte de agua', contenido: 'Por obras en la calle...', fecha: subMonths(new Date(), 1).toISOString(), autorId: 1, importancia: 'urgente' },
];

export const EVENTS: Event[] = [
    { id: 1, titulo: 'Junta Ordinaria', fecha: addMonths(new Date(), 1).toISOString(), tipo: 'reunion' },
    { id: 2, titulo: 'Revisión Ascensor', fecha: addMonths(new Date(), 0).toISOString(), tipo: 'mantenimiento' },
];

export const BUDGET_LINES: BudgetLine[] = [
    { id: 1, categoria: 'Mantenimiento General', partida: 'PART-001', presupuestado: 5000, ejecutado: 3200, porcentaje_ejecucion: 64, año: new Date().getFullYear(), creado_por: 1, fecha_creacion: new Date().toISOString(), fecha_modificacion: new Date().toISOString() },
    { id: 2, categoria: 'Limpieza', partida: 'PART-002', presupuestado: 3600, ejecutado: 1800, porcentaje_ejecucion: 50, año: new Date().getFullYear(), creado_por: 1, fecha_creacion: new Date().toISOString(), fecha_modificacion: new Date().toISOString() },
    { id: 3, categoria: 'Suministros (Luz/Agua)', partida: 'PART-003', presupuestado: 2400, ejecutado: 1400, porcentaje_ejecucion: 58.33, año: new Date().getFullYear(), creado_por: 1, fecha_creacion: new Date().toISOString(), fecha_modificacion: new Date().toISOString() },
    { id: 4, categoria: 'Seguros', partida: 'PART-004', presupuestado: 1200, ejecutado: 1200, porcentaje_ejecucion: 100, año: new Date().getFullYear(), creado_por: 1, fecha_creacion: new Date().toISOString(), fecha_modificacion: new Date().toISOString() },
    { id: 5, categoria: 'Administración', partida: 'PART-005', presupuestado: 1800, ejecutado: 900, porcentaje_ejecucion: 50, año: new Date().getFullYear(), creado_por: 1, fecha_creacion: new Date().toISOString(), fecha_modificacion: new Date().toISOString() },
    { id: 6, categoria: 'Jardinería/Piscina', partida: 'PART-006', presupuestado: 2000, ejecutado: 400, porcentaje_ejecucion: 20, año: new Date().getFullYear(), creado_por: 1, fecha_creacion: new Date().toISOString(), fecha_modificacion: new Date().toISOString() },
    { id: 7, categoria: 'Fondo de Reserva', partida: 'PART-007', presupuestado: 1000, ejecutado: 0, porcentaje_ejecucion: 0, año: new Date().getFullYear(), creado_por: 1, fecha_creacion: new Date().toISOString(), fecha_modificacion: new Date().toISOString() },
];

export const PROVIDERS: Provider[] = [
    { id: 1, nombre: 'Limpiezas Brillo', cif: 'B12345678', servicio: 'Limpieza', contacto: 'María González', telefono: '600111222', email: 'info@brillo.com', valoracion: 4.5 },
    { id: 2, nombre: 'Ascensores Rápidos', cif: 'A87654321', servicio: 'Ascensores', contacto: 'Pedro Técnico', telefono: '600333444', email: 'avisos@ascensores.com', valoracion: 3.8 },
    { id: 3, nombre: 'Jardines Verdes', cif: 'B11223344', servicio: 'Jardinería', contacto: 'Luis Jardinero', telefono: '600555666', email: 'luis@jardines.com', valoracion: 5.0 },
    { id: 4, nombre: 'Desatascos Paco', cif: 'B99887766', servicio: 'Fontanería', contacto: 'Paco', telefono: '600777888', email: 'paco@fontaneria.com', valoracion: 4.0 },
    { id: 5, nombre: 'Seguros Completos', cif: 'A55555555', servicio: 'Seguros', contacto: 'Agente 1', telefono: '900100100', email: 'siniestros@seguros.com', valoracion: 2.5 },
];

export const MAINTENANCES: Maintenance[] = [
    { id: 1, titulo: 'Revisión Ascensor Bloque 1', descripcion: 'Mantenimiento mensual obligatoria', fecha: format(addMonths(new Date(), 0), 'yyyy-MM-dd'), proveedorId: 2, coste: 150, estado: 'pendiente', tipo: 'preventivo' },
    { id: 2, titulo: 'Limpieza Garaje', descripcion: 'Limpieza profunda de suelos', fecha: format(subMonths(new Date(), 0), 'yyyy-MM-dd'), proveedorId: 1, coste: 300, estado: 'completado', tipo: 'preventivo' },
    { id: 3, titulo: 'Revisión Extintores', descripcion: 'Revisión anual', fecha: format(addMonths(new Date(), 1), 'yyyy-MM-dd'), proveedorId: 4, coste: 450, estado: 'pendiente', tipo: 'preventivo' },
];

export const CONTRACTS: Contract[] = [
    { id: 1, titulo: 'Mantenimiento Ascensores', proveedorId: 2, fechaInicio: '2023-01-01', fechaFin: '2024-12-31', importeAnual: 1800, estado: 'activo' },
    { id: 2, titulo: 'Limpieza General', proveedorId: 1, fechaInicio: '2023-06-01', fechaFin: '2024-05-31', importeAnual: 3600, estado: 'activo' },
    { id: 3, titulo: 'Seguro Comunidad', proveedorId: 5, fechaInicio: '2022-01-01', fechaFin: '2022-12-31', importeAnual: 1200, estado: 'vencido' },
];
