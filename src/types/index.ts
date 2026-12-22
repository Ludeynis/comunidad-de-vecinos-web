export type UserRole = 'propietario' | 'presidente' | 'admin';
export type UserStatus = 'pendiente' | 'activo' | 'rechazado';

export interface Community {
    id: number;
    nombre: string;
    ciudad: string;
    direccion: string;
    vecinos: number;
    imagen: string;
    cuota_mensual?: number;
    codigo_invitacion?: string;
    codigo_invitacion_actualizado_at?: string;
}

export interface Dwelling {
    id: number;
    comunidad_id: number;
    bloque?: string;
    piso: string;
    puerta: string;
    tipo: 'vivienda' | 'local' | 'garaje' | 'trastero';
    coeficiente: number;
    metros_cuadrados?: number;
}

export interface Profile {
    id: string;
    email?: string;
    nombre: string;
    rol: UserRole;
    comunidad_id: number | null;
    vivienda_id: number | null;
    estado: UserStatus;
    telefono?: string;
    dni?: string;
    notas?: string;
    legacy_usuario_id?: number | null;
    created_at?: string;
    updated_at?: string;
    viviendas?: Dwelling | null;
    comunidades?: { id: number; nombre: string } | null;
}

export interface User {
    id: number;
    authId?: string;
    email: string;
    password?: string;
    name: string;
    role: UserRole;
    estado?: UserStatus;
    nombre?: string;
    rol?: string;
    comunidad_id?: number;
    vivienda_id?: number | null;
    viviendaId?: number;
    propietarioId?: number;
    piso?: string;
    puerta?: string;
    coeficiente?: number;
    telefono?: string;
    dni?: string;
    fechaAlta?: string;
    avatar?: string;
    communities: number[];
    roles: { [communityId: number]: string };
    selected_community_id?: number;
}

export interface Owner {
    id: number;
    nombre: string;
    apellidos: string;
    dni: string;
    email: string;
    telefono: string;
    piso: string;
    puerta: string;
    coeficiente: number;
    iban?: string;
    activo: boolean;
    rol?: string;
    role?: string;
    viviendaId?: number;
    comunidad_id?: number;
    telefonoSecundario?: string;
    fechaNacimiento?: string;
    direccion?: string;
    observaciones?: string;
    fechaAlta?: string;
    notas?: string;
}

export interface Property {
    id: number;
    propietarioId: number;
    comunidad_id?: number;
    piso: string;
    puerta: string;
    bloque?: string;
    tipo: 'vivienda' | 'local' | 'garaje' | 'trastero';
    coeficiente: number;
    metrosCuadrados: number;
}

export type FeeStatus = 'pendiente' | 'pagada' | 'vencida' | 'parcial';

export interface Fee {
    id: number;
    viviendaId: number;
    propietarioId: number;
    comunidad_id?: number;
    comunidadId?: number;
    mes: number;
    año: number;
    anio?: number;
    importe: number;
    piso?: string;
    estado: FeeStatus;
    fechaEmision?: string;
    fechaVencimiento?: string;
    fecha_vencimiento?: string;
    fechaPago?: string;
    fecha_pago?: string | null;
    concepto?: string;
    recibo?: string;
    propietario_nombre?: string;
}

export type IncidentStatus = 'nueva' | 'en_revision' | 'aprobada' | 'en_proceso' | 'resuelta' | 'rechazada' | 'cerrada';
export type IncidentPriority = 'baja' | 'media' | 'alta' | 'urgente';
export type IncidentCategory = 'fontaneria' | 'electricidad' | 'ascensor' | 'limpieza' | 'porteria' | 'estructural' | 'otros';

export interface Comment {
    id: number;
    usuarioId: number;
    nombreUsuario: string;
    texto: string;
    fecha: string;
    esInterno: boolean;
}

export interface Incident {
    id: number;
    numero_ticket?: string;
    titulo: string;
    descripcion: string;
    categoria: IncidentCategory | string;
    prioridad: IncidentPriority;
    estado: IncidentStatus;
    ubicacion: string;
    propietarioId: number;
    propietario_id?: number;
    viviendaId?: number;
    vivienda_id?: number;
    proveedor_id?: number;
    fechaCreacion: string;
    fecha_creacion?: string;
    creado_por_id?: number;
    creado_por_nombre?: string;
    creado_por_rol?: string;
    costeEstimado?: number;
    comentarios?: Comment[];
}

export interface Expense {
    id: number;
    fecha: string;
    concepto: string;
    categoria: string;
    importe: number;
    proveedor?: string;
    tipo?: 'ordinario' | 'extraordinario';
    pagado?: boolean;
    fechaPago?: string;
    metodoPago?: 'transferencia' | 'efectivo' | 'tarjeta' | 'domiciliacion';
    numeroFactura?: string;
    facturaUrl?: string; // Simulated file
}

export interface Document {
    id: number;
    nombre: string;
    categoria: string;
    fecha: string;
    url: string;
    tipo: 'pdf' | 'doc';
    acceso: 'publico' | 'presidente' | 'admin';
    descripcion?: string;
}

export interface Announcement {
    id: number;
    titulo: string;
    contenido: string;
    fecha: string;
    autorId: number;
    importancia: 'normal' | 'importante' | 'urgente';
}

export interface Event {
    id: number;
    titulo: string;
    fecha: string;
    tipo: 'reunion' | 'mantenimiento' | 'otro';
    descripcion?: string;
}

export interface BudgetLine {
    id: number;
    año: number;
    partida: string;
    categoria: string;
    presupuestado: number;
    ejecutado: number;
    porcentaje_ejecucion: number;
    observaciones?: string;
    creado_por: number;
    fecha_creacion: string;
    fecha_modificacion: string;
}

export interface Provider {
    id: number;
    nombre: string;
    cif: string;
    servicio: string; // fontanería, limpieza, electricista...
    contacto: string;
    telefono: string;
    email: string;
    valoracion: number; // 1-5
}

export type MaintenanceStatus = 'pendiente' | 'completado' | 'retrasado';

export interface Maintenance {
    id: number;
    titulo: string;
    descripcion: string;
    fecha: string; // ISO date
    proveedorId: number;
    coste: number;
    estado: MaintenanceStatus;
    tipo: 'preventivo' | 'correctivo';
}

export type ContractStatus = 'activo' | 'vencido' | 'cancelado';

export interface Contract {
    id: number;
    titulo: string;
    proveedorId: number;
    fechaInicio: string;
    fechaFin: string;
    importeAnual: number;
    estado: ContractStatus;
    documentoUrl?: string;
}
