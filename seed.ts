import { createClient } from '@supabase/supabase-js';

const supabaseUrl = 'https://thcmfmvnbmozgvabaizy.supabase.co';
const supabaseKey = 'sb_publishable_Zq6uoyucc-sqtD_21_gXgQ_BJOzkWlt';
const supabase = createClient(supabaseUrl, supabaseKey);

const generateIds = (min: number, max: number) => Math.floor(Math.random() * (max - min + 1)) + min;

const NOMBRES = ['Alejandro', 'María', 'Jose', 'Carmen', 'David', 'Ana', 'Daniel', 'Laura', 'Javier', 'Isabel'];
const APELLIDOS = ['García', 'Rodríguez', 'González', 'Fernández', 'López', 'Martínez', 'Sánchez', 'Pérez', 'Gómez', 'Martín'];

const generarNombre = () => `${NOMBRES[generateIds(0, 9)]} ${APELLIDOS[generateIds(0, 9)]} ${APELLIDOS[generateIds(0, 9)]}`;
const generarPiso = () => `${generateIds(1, 8)}º${['A', 'B', 'C', 'D'][generateIds(0, 3)]}`;
const generarTel = () => `6${generateIds(10000000, 99999999)}`;

async function seed() {
    console.log('Seeding Database...');
    const { data: comunidades, error: commError } = await supabase.from('comunidades').select('id, nombre');
    
    if (commError || !comunidades) {
        console.error('Error fetching comunidades:', commError);
        return;
    }

    if (comunidades.length === 0) {
        console.log('No comunidades found. Please create some first.');
        return;
    }

    for (const comunidad of comunidades) {
        console.log(`\nSeeding for Comunidad: ${comunidad.nombre} (ID: ${comunidad.id})`);

        // 1. Usuarios (Vecinos + Presidente) - SKIP AS REQUESTED
        const { data: usuariosInsertados, error: usuariosError } = await supabase.from('usuarios').select('id, nombre').eq('comunidad_id', comunidad.id);
        if (usuariosError) console.error('Error fetching usuarios:', usuariosError);
        
        if (!usuariosInsertados || usuariosInsertados.length === 0) {
            console.log('No users found for this community, skipping related data.');
            continue;
        }

        // 2. Proveedores
        const proveedoresAInsertar = [
            { comunidad_id: comunidad.id, nombre: 'Limpiezas Brillante SL', cif: 'B12345678', servicio: 'Limpieza', contacto: 'Paco', telefono: '600111222', email: 'contacto@limpiezasbrillante.es' },
            { comunidad_id: comunidad.id, nombre: 'Ascensores Arriba SA', cif: 'A87654321', servicio: 'Mantenimiento ascensor', contacto: 'Luis', telefono: '600222333', email: 'info@ascensoresarriba.es' },
            { comunidad_id: comunidad.id, nombre: 'Electricidad Luz', cif: 'B55555555', servicio: 'Electricidad', contacto: 'Ana', telefono: '600333444', email: 'ana@electricidadluz.es' }
        ];
        const { data: proveedoresInsertados, error: provError } = await supabase.from('proveedores').insert(proveedoresAInsertar).select('id');
        if (provError) console.error('Error proveedores:', provError);

        // 3. Incidencias
        const estadosInc = ['nueva', 'en_progreso', 'resuelta'];
        const titulosInc = ['Ascensor averiado', 'Humedad en garaje', 'Luz escalera fundida', 'Gotera cubierta', 'Puerta portal no cierra', 'Cristal roto', 'Avería portero automático', 'Mal olor cañerías'];
        const incidenciasAInsertar = [];
        for (let i = 0; i < generateIds(6, 8); i++) {
            const fechaRandom = new Date();
            fechaRandom.setDate(fechaRandom.getDate() - generateIds(1, 180));
            incidenciasAInsertar.push({
                comunidad_id: comunidad.id,
                titulo: titulosInc[generateIds(0, titulosInc.length - 1)],
                descripcion: 'Se ha reportado este problema recientemente.',
                estado: estadosInc[generateIds(0, 2)],
                categoria: 'otros',
                prioridad: 'media',
                fecha_creacion: fechaRandom.toISOString(),
                propietario_id: usuariosInsertados[generateIds(0, usuariosInsertados.length - 1)].id
            });
        }
        const { error: incError } = await supabase.from('incidencias').insert(incidenciasAInsertar);
        if (incError) console.error('Error incidencias:', incError);

        // 4. Anuncios
        const anunciosAInsertar = [
            { comunidad_id: comunidad.id, titulo: 'Junta Ordinaria', contenido: 'Recordatorio: junta el próximo jueves', importancia: 'alta', fecha_creacion: new Date().toISOString() },
            { comunidad_id: comunidad.id, titulo: 'Obras programadas', contenido: 'Obras en el garaje a partir de las 8am', importancia: 'media', fecha_creacion: new Date().toISOString() },
            { comunidad_id: comunidad.id, titulo: 'Recordatorio cuotas', contenido: 'Se ruega pago de las cuotas pendientes', importancia: 'normal', fecha_creacion: new Date().toISOString() },
            { comunidad_id: comunidad.id, titulo: 'Corte de agua', contenido: 'El martes de 10:00 a 12:00 por avería.', importancia: 'alta', fecha_creacion: new Date().toISOString() }
        ];
        const { error: anuError } = await supabase.from('anuncios').insert(anunciosAInsertar);
        if (anuError) console.error('Error anuncios:', anuError);

        // 5. Gastos - SKIPPED

        // 6. Cuotas
        const cuotasAInsertar = [];
        for (const user of usuariosInsertados) {
            const currentDate = new Date();
            for (let m = 0; m < 3; m++) {
                const isPagada = Math.random() > 0.3; // 70% pagada
                cuotasAInsertar.push({
                    comunidad_id: comunidad.id,
                    propietario_id: user.id,
                    propietario_nombre: user.nombre,
                    importe: 65.50,
                    mes: currentDate.getMonth() === 0 ? 12 : currentDate.getMonth(),
                    año: currentDate.getMonth() === 0 ? currentDate.getFullYear() - 1 : currentDate.getFullYear(),
                    estado: isPagada ? 'pagada' : 'pendiente',
                    concepto: 'Cuota mensual ordinaria',
                    fecha_emision: new Date(currentDate.getFullYear(), currentDate.getMonth() - m, 1).toISOString()
                });
                currentDate.setMonth(currentDate.getMonth() - 1);
            }
        }
        const { error: cuoError } = await supabase.from('cuotas').insert(cuotasAInsertar);
        if (cuoError) console.error('Error cuotas:', cuoError);

        // 7. Eventos Calendario - SKIPPED
        // 8. Mantenimientos - SKIPPED

        // 9. Documentos
        const documentosAInsertar = [
            { comunidad_id: comunidad.id, nombre: 'Acta Junta 2023', categoria: 'Actas', acceso: 'publico', tipo: 'pdf', fecha_subida: new Date().toISOString(), url: 'dummy.pdf' },
            { comunidad_id: comunidad.id, nombre: 'Presupuesto Anual 2024', categoria: 'Cuentas', acceso: 'publico', tipo: 'pdf', fecha_subida: new Date().toISOString(), url: 'dummy.pdf' },
            { comunidad_id: comunidad.id, nombre: 'Contrato de Limpieza', categoria: 'Contratos', acceso: 'presidente', tipo: 'pdf', fecha_subida: new Date().toISOString(), url: 'dummy.pdf' },
            { comunidad_id: comunidad.id, nombre: 'Póliza Seguro Comunidad', categoria: 'Seguros', acceso: 'presidente', tipo: 'pdf', fecha_subida: new Date().toISOString(), url: 'dummy.pdf' }
        ];
        const { error: docError } = await supabase.from('documentos').insert(documentosAInsertar);
        if (docError) console.error('Error documentos:', docError);

        // 10. Contratos - SKIPPED

        console.log(`Done seeding Comunidad: ${comunidad.nombre}`);
    }
    
    console.log('Seeding complete.');
}

seed().catch(console.error);
