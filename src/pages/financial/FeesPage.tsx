import { useState } from 'react';
import { useData } from '../../context/DataContext';
import { Card } from '../../components/ui/Card';
import { Badge } from '../../components/ui/Badge';
import { useToast } from '../../context/ToastContext';
import { Plus, Download, Save, AlertCircle, Eye, CheckCircle, X, Trash2 } from 'lucide-react';
import { format, differenceInDays } from 'date-fns';
import { es } from 'date-fns/locale';
import jsPDF from 'jspdf';
import type { Fee } from '../../types';

const FeesPage = () => {
    const { fees, currentUser, owners, addFees, toggleFeePaymentStatus, deleteFee, deleteFeesByPeriod, communities } = useData();
    const { addToast } = useToast();

    const [yearFilter, setYearFilter] = useState(new Date().getFullYear());
    const [monthFilter, setMonthFilter] = useState<number | 'all'>('all');

    // Modal States
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [isDetailModalOpen, setIsDetailModalOpen] = useState(false);
    const [selectedFee, setSelectedFee] = useState<Fee | null>(null);

    const [genData, setGenData] = useState({
        month: new Date().getMonth() + 1,
        year: new Date().getFullYear(),
        amount: 50.00,
        concept: 'Cuota Mensual Comunidad'
    });

    const filteredFees = fees.filter(fee => {
        const feePropietarioId = fee.propietarioId ?? (fee as any).propietario_id;
        const feeAnio = fee.año ?? (fee as any).anio ?? (fee as any).año;
        const feeMes = fee.mes ?? (fee as any).mes;

        let matchesRole = true;
        if (currentUser?.role === 'propietario' || (currentUser as any)?.rol === 'propietario') {
            matchesRole = Number(feePropietarioId) === Number(currentUser?.id);
        }

        const matchesYear = Number(feeAnio) === yearFilter;
        const matchesMonth = monthFilter === 'all' || Number(feeMes) === monthFilter;

        return matchesRole && matchesYear && matchesMonth;
    });

    const getOwnerName = (id: number) => {
        const owner = owners.find(o => o.id === id);
        if (!owner) return 'Desconocido';
        // Use nombre if it exists (usually full name in our schema)
        // Check if apellidos exists separately
        const fullName = owner.nombre || (owner as any).name || '';
        const lastName = (owner as any).apellidos || '';
        
        if (lastName && !fullName.includes(lastName)) {
            return `${fullName} ${lastName}`.trim();
        }
        return fullName;
    };

    const getDaysInfo = (fee: Fee) => {
        const feeFechaVencimiento = fee.fechaVencimiento ?? (fee as any).fecha_vencimiento;
        const feeAnio = fee.año ?? (fee as any).anio;
        const dueDate = feeFechaVencimiento ? new Date(feeFechaVencimiento) : new Date(feeAnio, fee.mes - 1, 5);
        const today = new Date();
        const daysDiff = differenceInDays(dueDate, today);
        return {
            daysDiff,
            isOverdue: daysDiff < 0 && fee.estado !== 'pagada',
            isSoon: daysDiff >= 0 && daysDiff <= 7 && fee.estado !== 'pagada'
        };
    };

    const handleOpenGenerateModal = () => {
        const currentCommunityId = Number(localStorage.getItem('selected_community_id')) || 1;
        const community = communities.find(c => c.id === currentCommunityId);
        
        setGenData({
            month: new Date().getMonth() + 1,
            year: new Date().getFullYear(),
            amount: community?.cuota_mensual ? Number(community.cuota_mensual) : 50.00,
            concept: 'Cuota Mensual Comunidad'
        });
        setIsModalOpen(true);
    };

    const handleGenerateFees = async () => {
        try {
            const currentCommunityId = Number(localStorage.getItem('selected_community_id')) || 1;
            const targetMonth = genData.month;
            const targetYear = genData.year;
            
            const existingFees = fees.filter(f => (f.comunidad_id ?? f.comunidadId) === currentCommunityId && (f.mes ?? f.mes) === targetMonth && (f.año ?? f.año ?? f.anio) === targetYear);
                
            if (existingFees.length > 0) {
                const proceed = window.confirm(`Ya existen cuotas para este mes. ¿Deseas regenerarlas?`);
                if (!proceed) return;

                await deleteFeesByPeriod(currentCommunityId, targetMonth, targetYear);
            }
            
            const newFees: any[] = [];
            const propietarios = owners.filter(o => o.rol === 'propietario' || o.role === 'propietario');
            
            propietarios.forEach(owner => {
                newFees.push({
                    comunidad_id: currentCommunityId,
                    propietario_id: owner.id,
                    propietario_nombre: owner.nombre,
                    piso: owner.piso || 'Sin piso',
                    concepto: genData.concept,
                    importe: genData.amount,
                    mes: targetMonth,
                    año: targetYear,
                    fecha_emision: new Date().toISOString().split('T')[0],
                    fecha_vencimiento: new Date(targetYear, targetMonth - 1, 10).toISOString().split('T')[0],
                    estado: 'pendiente',
                    fecha_pago: null
                });
            });

            if (newFees.length === 0) {
                alert('No hay propietarios activos para generar cuotas.');
                return;
            }

            await addFees(newFees);
            addToast(`${newFees.length} cuotas generadas correctamente`, 'success');
            setIsModalOpen(false);
            
        } catch(e: any) {
            console.error('Error:', e);
            alert('Error: ' + e.message);
        }
    };

    const handleTogglePayment = async (feeId: number, currentStatus: string) => {
        try {
            const newStatus = currentStatus === 'pagada' ? 'pendiente' : 'pagada';
            await toggleFeePaymentStatus(feeId, newStatus);
            addToast(newStatus === 'pagada' ? 'Cuota marcada como pagada' : 'Cuota marcada como pendiente', 'success');
            if (isDetailModalOpen && selectedFee?.id === feeId) {
                // Update selected fee visually
                setSelectedFee(prev => prev ? Object.assign({}, prev, { estado: newStatus, fecha_pago: newStatus === 'pagada' ? new Date().toISOString() : null, fechaPago: newStatus === 'pagada' ? new Date().toISOString() : null }) : null);
            }
        } catch (err: any) {
            console.error('Error al actualizar cuota:', err);
            addToast('Error al actualizar el estado', 'error');
        }
    };

    const handleDeleteFee = async (id: number) => {
        if (!window.confirm('¿Estás seguro de que quieres eliminar esta cuota?')) return;
        try {
            await deleteFee(id);
            addToast('Cuota eliminada correctamente', 'success');
        } catch (error) {
            addToast('Error al eliminar la cuota', 'error');
        }
    };

    const formatFeeTipo = (tipo?: string) => {
        switch ((tipo || 'cuota mensual').toLowerCase()) {
            case 'derrama': return 'Derrama';
            case 'morosidad': return 'Morosidad';
            case 'otros': return 'Otros';
            case 'cuota mensual':
            default: return 'Cuota mensual';
        }
    };

    async function downloadReceipt(fee: Fee) {
        const feeAnio = fee.año ?? (fee as any).anio;
        const feeMes = fee.mes ?? (fee as any).mes;
        const feeConcepto = fee.concepto ?? (fee as any).concepto;
        const feeTipo = formatFeeTipo((fee as Fee & { tipo?: string }).tipo);
        const feeImporte = fee.importe ?? (fee as any).importe;
        const feeFechaPago = fee.fechaPago ?? (fee as any).fecha_pago;
        const feeFechaEmision = fee.fechaEmision ?? (fee as any).fecha_emision;
        const propietarioId = fee.propietarioId ?? (fee as any).propietario_id;
        const feeRecibo = (fee as Fee & { numero_recibo?: string }).numero_recibo ?? fee.recibo ?? `REC-${feeAnio}-${String(fee.id).padStart(6, '0')}`;
        
        const community =
            communities.find(c => c.id === (fee.comunidad_id ?? fee.comunidadId)) ||
            communities.find(c => c.id === currentUser?.communities?.[0]);
        const communityName = community?.nombre || 'Comunidad de Vecinos';
        const communityAddress = community?.direccion || 'Dirección de la comunidad';

        const owner = owners.find(o => o.id === propietarioId);
        const ownerName = getOwnerName(propietarioId);
        const ownerPiso = fee.piso || owner?.piso || 'N/A';
        const ownerPuerta = owner?.puerta || '';
        const propertyLabel = `Piso ${ownerPiso}${ownerPuerta ? ` - Pto ${ownerPuerta}` : ''}`;

        const doc = new jsPDF();
        
        // --- COLORES Y ESTILOS ---
        const primaryColor = [30, 41, 59]; // Slate 800
        const accentColor = [241, 245, 249]; // Slate 100
        const textColor = [51, 65, 85]; // Slate 700
        const headerTextColor = [255, 255, 255]; // White

        // --- HEADER BAR ---
        doc.setFillColor(primaryColor[0], primaryColor[1], primaryColor[2]);
        doc.rect(0, 0, 210, 35, 'F');
        
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(24);
        doc.setTextColor(headerTextColor[0], headerTextColor[1], headerTextColor[2]);
        doc.text('RECIBO DE PAGO', 105, 22, { align: 'center' });

        // --- COMMUNITY HEADER ---
        doc.setTextColor(textColor[0], textColor[1], textColor[2]);
        doc.setFontSize(16);
        doc.setFont('helvetica', 'bold');
        doc.text(communityName.toUpperCase(), 105, 52, { align: 'center' });
        doc.setFontSize(10);
        doc.setFont('helvetica', 'normal');
        doc.text(communityAddress, 105, 58, { align: 'center' });

        // --- LAYOUT GRID (BORDERS) ---
        doc.setDrawColor(203, 213, 225); // Slate 300
        doc.line(20, 68, 190, 68); // Top line

        // --- TWO COLUMN DATA ---
        let currentY = 82;
        
        // Col 1: Receipt Data
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(11);
        doc.text('DETALLES DEL RECIBO', 25, currentY);
        
        doc.setFont('helvetica', 'normal');
        doc.setFontSize(10);
        doc.text(`Nº de Recibo:`, 25, currentY + 10);
        doc.text(String(feeRecibo), 60, currentY + 10);
        
        doc.text(`Fecha Emisión:`, 25, currentY + 17);
        doc.text(feeFechaEmision ? new Date(feeFechaEmision).toLocaleDateString('es-ES') : new Date().toLocaleDateString('es-ES'), 60, currentY + 17);
        
        doc.text(`Fecha de Pago:`, 25, currentY + 24);
        doc.text(feeFechaPago ? new Date(feeFechaPago).toLocaleDateString('es-ES') : 'Pendiente', 60, currentY + 24);

        doc.text(`Tipo:`, 25, currentY + 31);
        doc.text(feeTipo, 60, currentY + 31);

        // Col 2: Propietario Data
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(11);
        doc.text('DATOS DEL PROPIETARIO', 115, currentY);
        
        doc.setFont('helvetica', 'normal');
        doc.setFontSize(10);
        doc.text(`Nombre:`, 115, currentY + 10);
        doc.text(ownerName, 140, currentY + 10);
        
        doc.text(`Propiedad:`, 115, currentY + 17);
        doc.text(propertyLabel, 140, currentY + 17);
        
        doc.text(`NIF/DNI:`, 115, currentY + 24);
        doc.text((owner as any)?.dni || '---', 140, currentY + 24);

        // --- TABLE SECTION ---
        currentY += 45;
        doc.setFillColor(primaryColor[0], primaryColor[1], primaryColor[2]);
        doc.rect(20, currentY, 170, 10, 'F');
        
        doc.setTextColor(255, 255, 255);
        doc.setFont('helvetica', 'bold');
        doc.text('CONCEPTO DE PAGO', 25, currentY + 6.5);
        doc.text('IMPORTE', 185, currentY + 6.5, { align: 'right' });

        currentY += 10;
        doc.setTextColor(textColor[0], textColor[1], textColor[2]);
        doc.setFont('helvetica', 'normal');
        doc.rect(20, currentY, 170, 25); // Item box
        
        const conceptText = feeConcepto || `${feeTipo} - ${format(new Date(feeAnio, feeMes - 1), 'MMMM yyyy', { locale: es })}`;
        // Wrap text if needed
        const splitConcept = doc.splitTextToSize(conceptText, 120);
        doc.text(splitConcept, 25, currentY + 12);
        doc.text(`${Number(feeImporte).toFixed(2)} €`, 185, currentY + 12, { align: 'right' });

        // --- TOTAL ROW ---
        currentY += 25;
        doc.setFillColor(accentColor[0], accentColor[1], accentColor[2]);
        doc.rect(20, currentY, 170, 15, 'F');
        doc.rect(20, currentY, 170, 15); // Border
        
        doc.setFontSize(14);
        doc.setFont('helvetica', 'bold');
        doc.text('TOTAL PAGADO', 25, currentY + 10);
        doc.setTextColor(primaryColor[0], primaryColor[1], primaryColor[2]);
        doc.text(`${Number(feeImporte).toFixed(2)} €`, 185, currentY + 10, { align: 'right' });

        // --- FOOTER ---
        doc.setFontSize(9);
        doc.setTextColor(150, 150, 150);
        doc.setFont('helvetica', 'italic');
        doc.text('Este recibo es un documento oficial de la comunidad de vecinos.', 105, 270, { align: 'center' });
        doc.text('Generado automáticamente por el Sistema de Gestión de Comunidades.', 105, 275, { align: 'center' });

        // --- DOWNLOAD ---
        doc.save(`Recibo_${feeRecibo}.pdf`);
        addToast('Recibo generado con éxito', 'success');
    };

    if (currentUser?.role === 'propietario') {
        // Para propietario autenticado con Supabase, la RLS ya devuelve únicamente sus cuotas
        const ownerFees = [...fees].sort(
            (a, b) =>
                (Number(b.año ?? (b as any).anio ?? 0) * 12 + Number(b.mes ?? 0)) -
                (Number(a.año ?? (a as any).anio ?? 0) * 12 + Number(a.mes ?? 0))
        );
        const totalPaid = ownerFees
            .filter(f => f.estado === 'pagada')
            .reduce((acc, f) => acc + Number(f.importe ?? 0), 0);
        const totalPending = ownerFees
            .filter(f => f.estado === 'pendiente' || f.estado === 'vencida' || f.estado === 'parcial')
            .reduce((acc, f) => acc + Number(f.importe ?? 0), 0);
        const nextDue = ownerFees
            .filter(f => f.estado === 'pendiente' || f.estado === 'vencida' || f.estado === 'parcial')
            .sort(
                (a, b) =>
                    (Number(a.año ?? (a as any).anio ?? 0) * 12 + Number(a.mes ?? 0)) -
                    (Number(b.año ?? (b as any).anio ?? 0) * 12 + Number(b.mes ?? 0))
            )[0];
        const isDelinquent = ownerFees.some(f => f.estado === 'vencida');

        return (
            <div className="space-y-6">
                <div className="flex justify-between items-center">
                    <div>
                        <h1 className="text-2xl font-bold text-slate-900 flex items-center gap-2">
                            Mis Cuotas
                            {isDelinquent && (
                                <Badge variant="danger" className="animate-pulse bg-red-600 text-white">
                                    ESTADO DE MOROSO
                                </Badge>
                            )}
                        </h1>
                        <p className="text-slate-500">Historial de pagos y recibos</p>
                    </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                    <Card className="bg-emerald-50 border-emerald-100 p-6 flex items-center gap-4">
                        <div className="p-3 bg-emerald-500 rounded-xl text-white">
                            <CheckCircle className="w-8 h-8" />
                        </div>
                        <div>
                            <p className="text-sm font-medium text-emerald-600">Total Pagado</p>
                            <h3 className="text-3xl font-bold text-emerald-900">{totalPaid.toFixed(2)} €</h3>
                        </div>
                    </Card>
                    <Card className="bg-red-50 border-red-100 p-6 flex items-center gap-4">
                        <div className="p-3 bg-red-500 rounded-xl text-white">
                            <AlertCircle className="w-8 h-8" />
                        </div>
                        <div>
                            <p className="text-sm font-medium text-red-600">Total Pendiente</p>
                            <h3 className="text-3xl font-bold text-red-900">{totalPending.toFixed(2)} €</h3>
                        </div>
                    </Card>
                    <Card className="bg-blue-50 border-blue-100 p-6 flex items-center gap-4">
                        <div className="p-3 bg-blue-500 rounded-xl text-white">
                            <Plus className="w-8 h-8" />
                        </div>
                        <div>
                            <p className="text-sm font-medium text-blue-600">Próximo Vencimiento</p>
                            <h3 className="text-2xl font-bold text-blue-900">
                                {nextDue ? format(new Date(nextDue.año, nextDue.mes - 1), 'MMMM yyyy', { locale: es }) : 'Al día'}
                            </h3>
                        </div>
                    </Card>
                </div>

                <Card className="overflow-hidden border-slate-200">
                    <div className="overflow-x-auto">
                        <table className="w-full text-sm text-left">
                            <thead className="bg-slate-50 text-slate-500 font-medium border-b border-slate-200">
                                <tr>
                                    <th className="px-6 py-4">Tipo</th>
                                    <th className="px-6 py-4">Concepto</th>
                                    <th className="px-6 py-4">F. Emisión</th>
                                    <th className="px-6 py-4">Importe</th>
                                    <th className="px-6 py-4">Estado</th>
                                    <th className="px-6 py-4 text-right">Acciones</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100">
                                {ownerFees.map(fee => {
                                    const feeAnio = fee.año ?? (fee as any).año ?? (fee as any).anio;
                                    const feeMes = fee.mes ?? (fee as any).mes;
                                    const feeConcepto = fee.concepto ?? (fee as any).concepto;
                                    const feeTipo = formatFeeTipo((fee as Fee & { tipo?: string }).tipo);
                                    const feeFechaEmision = fee.fechaEmision ?? (fee as any).fecha_emision;
                                    const feeImporte = Number(fee.importe ?? 0);
                                    const feeEstado = fee.estado ?? (fee as any).estado;
                                    return (
                                        <tr key={fee.id} className="hover:bg-slate-50/50 transition-colors group cursor-pointer" onClick={() => { setSelectedFee(fee); setIsDetailModalOpen(true); }}>
                                            <td className="px-6 py-4">
                                                <Badge variant="info">
                                                    <span className="text-[11px] font-semibold">{feeTipo}</span>
                                                </Badge>
                                            </td>
                                            <td className="px-6 py-4 font-medium text-slate-700">
                                                <div>{feeConcepto || `Cuota Mensual ${format(new Date(feeAnio, feeMes - 1), 'MMMM yyyy', { locale: es })}`}</div>
                                                <div className="text-xs text-slate-400 capitalize">
                                                    {format(new Date(feeAnio, feeMes - 1), 'MMMM yyyy', { locale: es })}
                                                </div>
                                            </td>
                                            <td className="px-6 py-4 text-slate-500">
                                                {feeFechaEmision ? format(new Date(feeFechaEmision), 'dd/MM/yyyy') : `01/${feeMes.toString().padStart(2, '0')}/${feeAnio}`}
                                            </td>
                                            <td className="px-6 py-4 font-bold text-slate-900 text-lg">
                                                {feeImporte.toFixed(2)} €
                                            </td>
                                        <td className="px-6 py-4">
                                            <Badge variant={feeEstado === 'pagada' ? 'success' : feeEstado === 'vencida' ? 'danger' : 'warning'}>
                                                <span className="capitalize font-semibold text-xs">
                                                    {feeEstado === 'pagada' ? 'PAGADA' : feeEstado === 'pendiente' ? 'PENDIENTE' : 'VENCIDA'}
                                                </span>
                                            </Badge>
                                        </td>
                                        <td className="px-6 py-4 text-right">
                                            <div className="flex justify-end gap-2" onClick={e => e.stopPropagation()}>
                                                <button
                                                    onClick={() => { setSelectedFee(fee); setIsDetailModalOpen(true); }}
                                                    className="p-2 text-slate-400 hover:text-primary transition-colors hover:bg-white rounded-lg border border-transparent hover:border-slate-200"
                                                    title="Ver Detalles"
                                                >
                                                    <Eye className="w-5 h-5" />
                                                </button>
                                                {feeEstado === 'pagada' && (
                                                    <button
                                                        onClick={() => downloadReceipt(fee as Fee)}
                                                        className="p-2 text-emerald-500 hover:text-emerald-700 hover:bg-emerald-50 rounded-lg border border-transparent hover:border-emerald-100"
                                                        title="Descargar Recibo"
                                                    >
                                                        <Download className="w-5 h-5" />
                                                    </button>
                                                )}
                                            </div>
                                        </td>
                                        </tr>
                                    );
                                })}
                            </tbody>
                        </table>
                    </div>
                </Card>

                {renderModals()}
            </div>
        );
    }

    function renderModals() {
        if (!selectedFee) return null;
        
        const sImporte = selectedFee.importe ?? 0;
        const sAnio = selectedFee.año ?? (selectedFee as any).anio;
        const sMes = selectedFee.mes;
        const sConcepto = selectedFee.concepto;
        const sTipo = formatFeeTipo((selectedFee as Fee & { tipo?: string }).tipo);
        const sFechaEmision = selectedFee.fechaEmision ?? (selectedFee as any).fecha_emision;
        const sFechaVencimiento = selectedFee.fechaVencimiento ?? (selectedFee as any).fecha_vencimiento;
        const sEstado = selectedFee.estado;
        const sFechaPago = selectedFee.fechaPago ?? (selectedFee as any).fecha_pago;
        const sRecibo = (selectedFee as Fee & { numero_recibo?: string }).numero_recibo ?? selectedFee.recibo;
        const isOwnerView = currentUser?.role === 'propietario';

        const { daysDiff, isOverdue } = getDaysInfo(selectedFee);

        return (
            <>
                {/* DETAIL MODAL */}
                {isDetailModalOpen && (
                    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm animate-in fade-in">
                        <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md overflow-hidden animate-in zoom-in-95">
                            <div className="px-6 py-4 border-b border-slate-100 flex justify-between items-center bg-slate-50">
                                <div>
                                    <h3 className="font-bold text-lg text-slate-800">Detalles de la Cuota</h3>
                                    <p className="text-xs text-slate-500">ID: #{selectedFee.id}</p>
                                </div>
                                <button onClick={() => setIsDetailModalOpen(false)} className="p-2 text-slate-400 hover:text-slate-600 hover:bg-slate-200 rounded-full transition-colors">
                                    <X className="w-5 h-5" />
                                </button>
                            </div>
                            <div className="p-8 space-y-6">
                                <div className="text-center">
                                    <p className="text-sm text-slate-500 mb-1">Importe Total</p>
                                    <h2 className="text-4xl font-black text-slate-900">{Number(sImporte).toFixed(2)} €</h2>
                                </div>
                                <div className="grid grid-cols-2 gap-4 text-sm">
                                    <div className="p-3 bg-slate-50 rounded-xl border border-slate-100">
                                        <p className="text-slate-500 font-medium mb-1">Fecha Emisión</p>
                                        <p className="text-slate-900 font-bold">
                                            {sFechaEmision ? format(new Date(sFechaEmision), 'dd/MM/yyyy') : `01/${String(sMes).padStart(2, '0')}/${sAnio}`}
                                        </p>
                                    </div>
                                    <div className="p-3 bg-slate-50 rounded-xl border border-slate-100">
                                        <p className="text-slate-500 font-medium mb-1">Fecha Vencimiento</p>
                                        <p className="text-slate-900 font-bold">
                                            {sFechaVencimiento ? format(new Date(sFechaVencimiento), 'dd/MM/yyyy') : `05/${String(sMes).padStart(2, '0')}/${sAnio}`}
                                        </p>
                                    </div>
                                </div>
                                <div className="p-4 rounded-xl border border-dashed border-slate-200 space-y-2">
                                    <div className="flex items-center justify-between">
                                        <p className="text-slate-500 text-xs uppercase tracking-wider font-bold">Concepto</p>
                                        <Badge variant="info">{sTipo}</Badge>
                                    </div>
                                    <p className="text-slate-800 italic">"{sConcepto || `${sTipo} para el mes de ${format(new Date(sAnio, sMes - 1), 'MMMM', { locale: es })}`}"</p>
                                </div>

                                {sEstado === 'pagada' ? (
                                    <div className="p-4 bg-emerald-50 rounded-xl border border-emerald-100">
                                        <div className="flex items-center gap-3 mb-2">
                                            <CheckCircle className="w-5 h-5 text-emerald-600" />
                                            <p className="text-emerald-800 font-bold">Pago Completado</p>
                                        </div>
                                        <div className="text-xs text-emerald-700 flex justify-between">
                                            <span>Pagado el: {sFechaPago ? format(new Date(sFechaPago), 'dd/MM/yyyy HH:mm') : 'N/A'}</span>
                                            <span>Nº Recibo: {sRecibo || 'N/A'}</span>
                                        </div>
                                    </div>
                                ) : (
                                    <div className={`p-4 rounded-xl border ${isOverdue ? 'bg-red-50 border-red-100 text-red-800' : 'bg-orange-50 border-orange-100 text-orange-800'}`}>
                                        <div className="flex items-center gap-3 mb-1">
                                            <AlertCircle className="w-5 h-5" />
                                            <p className="font-bold uppercase text-xs tracking-wider">
                                                {isOverdue ? 'Cuota Vencida' : 'Pendiente de Pago'}
                                            </p>
                                        </div>
                                        <p className="text-lg font-black italic">
                                            {isOverdue
                                                ? `Retraso de ${Math.abs(daysDiff)} días`
                                                : `Quedan ${daysDiff} días para el vencimiento`
                                            }
                                        </p>
                                    </div>
                                )}
                            </div>
                            <div className="p-6 bg-slate-50 border-t border-slate-100 flex gap-4">
                                {sEstado === 'pagada' ? (
                                    <button
                                        onClick={() => downloadReceipt(selectedFee)}
                                        className="flex-1 py-3 bg-emerald-600 text-white rounded-xl font-bold hover:bg-emerald-700 shadow-xl shadow-emerald-500/20 flex items-center justify-center transform transition-transform active:scale-95"
                                    >
                                        <Download className="w-5 h-5 mr-2" /> Descargar Recibo
                                    </button>
                                ) : isOwnerView ? (
                                    <div className="flex-1 text-center text-xs text-slate-500 font-medium py-2">
                                        El estado de pago se actualiza automáticamente tras confirmar el pago.
                                    </div>
                                ) : (
                                    <div className="flex-1 text-center text-xs text-slate-500 font-medium py-2">
                                        Solo el servidor (service role) puede marcar una cuota como pagada.
                                    </div>
                                )}
                            </div>
                        </div>
                    </div>
                )}

                {/* PAYMENT MODAL REMOVED */}
            </>
        );
    };

    // ADMIN VIEW Calculations (uses filteredFees which already respects year+month filters)
    const communityPaid = filteredFees.filter(f => f.estado === 'pagada').reduce((acc, f) => acc + Number(f.importe), 0);
    const communityPending = filteredFees.filter(f => f.estado === 'pendiente' || f.estado === 'vencida').reduce((acc, f) => acc + Number(f.importe), 0);

    // Count owners with 2+ pending/overdue fees across all time
    const delinquentOwners = owners.filter(o => {
        const ownerUnpaidCount = fees.filter(f =>
            (f.propietarioId ?? (f as any).propietario_id) === o.id &&
            (f.estado === 'vencida' || (
                f.estado === 'pendiente' &&
                new Date((f.fechaVencimiento ?? f.fecha_vencimiento) || new Date()) < new Date()
            ))
        ).length;
        return ownerUnpaidCount >= 2;
    });

    return (
        <div className="space-y-6">
            <div className="flex justify-between items-center">
                <div>
                    <h1 className="text-2xl font-bold text-slate-900">Gestión de Cuotas</h1>
                    <p className="text-slate-500">Control de cobros de la comunidad - Año {yearFilter}</p>
                </div>
                <div className="flex items-center gap-2">
                    <select
                        className="px-3 py-2 border border-slate-300 rounded-lg outline-none focus:ring-2 focus:ring-primary bg-white text-sm"
                        value={monthFilter}
                        onChange={(e) => setMonthFilter(e.target.value === 'all' ? 'all' : Number(e.target.value))}
                    >
                        <option value="all">Todos los meses</option>
                        {Array.from({ length: 12 }, (_, i) => i + 1).map(m => (
                            <option key={m} value={m}>{format(new Date(2000, m - 1), 'MMMM', { locale: es })}</option>
                        ))}
                    </select>
                    <select
                        className="px-3 py-2 border border-slate-300 rounded-lg outline-none focus:ring-2 focus:ring-primary bg-white text-sm"
                        value={yearFilter}
                        onChange={(e) => setYearFilter(Number(e.target.value))}
                    >
                        <option value={2026}>2026</option>
                        <option value={2025}>2025</option>
                        <option value={2024}>2024</option>
                    </select>
                    <button
                        onClick={handleOpenGenerateModal}
                        className="px-4 py-2 bg-primary text-white rounded-lg hover:bg-blue-600 transition-colors flex items-center shadow-lg shadow-blue-500/30"
                    >
                        <Plus className="w-5 h-5 mr-2" /> Generar Cuotas
                    </button>
                </div>
            </div>

            {/* Admin Summary Cards */}
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                <Card className="bg-emerald-50 border-emerald-100 p-5 flex items-center gap-4">
                    <div className="p-3 bg-emerald-500 rounded-xl text-white">
                        <CheckCircle className="w-6 h-6" />
                    </div>
                    <div>
                        <p className="text-[10px] font-bold text-emerald-600 uppercase tracking-widest">Recaudado</p>
                        <h3 className="text-2xl font-black text-emerald-900">{communityPaid.toFixed(2)} €</h3>
                    </div>
                </Card>
                <Card className="bg-red-50 border-red-100 p-5 flex items-center gap-4">
                    <div className="p-3 bg-red-500 rounded-xl text-white">
                        <AlertCircle className="w-6 h-6" />
                    </div>
                    <div>
                        <p className="text-[10px] font-bold text-red-600 uppercase tracking-widest">Pendiente</p>
                        <h3 className="text-2xl font-black text-red-900">{communityPending.toFixed(2)} €</h3>
                    </div>
                </Card>
                <Card className="bg-orange-50 border-orange-100 p-5 flex items-center gap-4">
                    <div className="p-3 bg-orange-500 rounded-xl text-white">
                        <AlertCircle className="w-6 h-6" />
                    </div>
                    <div>
                        <p className="text-[10px] font-bold text-orange-600 uppercase tracking-widest">Morosos</p>
                        <h3 className="text-2xl font-black text-orange-900">{delinquentOwners.length}</h3>
                    </div>
                </Card>
                <Card className="bg-blue-50 border-blue-100 p-5 flex items-center gap-4">
                    <div className="p-3 bg-blue-500 rounded-xl text-white">
                        <Save className="w-6 h-6" />
                    </div>
                    <div>
                        <p className="text-[10px] font-bold text-blue-600 uppercase tracking-widest">Total Cuotas</p>
                        <h3 className="text-2xl font-black text-blue-900">{filteredFees.length}</h3>
                    </div>
                </Card>
            </div>

            <Card className="overflow-hidden border-slate-200">
                <div className="overflow-x-auto">
                    <table className="w-full text-sm text-left">
                        <thead className="bg-slate-50 text-slate-500 font-bold uppercase text-[11px] tracking-wider border-b border-slate-200">
                            <tr>
                                <th className="px-6 py-4">Vecino / Propiedad</th>
                                <th className="px-6 py-4 text-center">Mes / Concepto</th>
                                <th className="px-6 py-4 text-center">Importe</th>
                                <th className="px-6 py-4 text-center">Estado</th>
                                <th className="px-6 py-4 text-right">Acciones</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                            {filteredFees.length === 0 ? (
                                <tr>
                                    <td colSpan={5} className="px-6 py-12 text-center text-slate-400 italic font-medium">
                                        No se han cargado cuotas para el periodo seleccionado
                                    </td>
                                </tr>
                            ) : (
                                filteredFees.sort((a: Fee, b: Fee) => ((b.año ?? (b as any).anio) * 12 + (b.mes ?? (b as any).mes)) - ((a.año ?? (a as any).anio) * 12 + (a.mes ?? (a as any).mes))).map((fee: Fee) => {
                                    const feePropietarioId = fee.propietarioId ?? (fee as any).propietario_id;
                                    const feeAnio = fee.año ?? (fee as any).anio;
                                    const feeMes = fee.mes ?? (fee as any).mes;
                                    const feeImporte = fee.importe ?? (fee as any).importe;
                                    const feeConcepto = fee.concepto ?? (fee as any).concepto;
                                    const feePiso = fee.piso ?? (fee as any).piso;
                                    const feeEstado = fee.estado ?? (fee as any).estado;

                                    const isDelinquent = fees.some(f => (f.propietarioId ?? (f as any).propietario_id) === feePropietarioId && (f.estado ?? (f as any).estado) === 'vencida');
                                    return (
                                        <tr key={fee.id} className="hover:bg-slate-50/50 transition-colors group">
                                            <td className="px-6 py-4">
                                                <div className="flex flex-col">
                                                    <span className="font-bold text-slate-800">{getOwnerName(feePropietarioId)}</span>
                                                    <div className="flex items-center gap-2">
                                                        <span className="text-[10px] text-slate-400">Piso {feePiso}</span>
                                                        {isDelinquent && (
                                                            <span className="text-[9px] bg-red-100 text-red-700 px-1.5 py-0.5 rounded font-black uppercase tracking-tighter self-start">Moroso</span>
                                                        )}
                                                    </div>
                                                </div>
                                            </td>
                                            <td className="px-6 py-4 capitalize text-slate-600 text-center font-medium">
                                                {feeConcepto || format(new Date(feeAnio, feeMes - 1), 'MMMM yyyy', { locale: es })}
                                            </td>
                                            <td className="px-6 py-4 text-center">
                                                <span className="font-black text-slate-900 text-lg">{feeImporte.toFixed(2)} €</span>
                                            </td>
                                            <td className="px-6 py-4 text-center">
                                                <Badge variant={feeEstado === 'pagada' ? 'success' : feeEstado === 'vencida' ? 'danger' : 'warning'}>
                                                    <span className="capitalize font-black text-[10px]">
                                                        {feeEstado === 'pagada' ? 'PAGADA' : feeEstado === 'pendiente' ? 'PENDIENTE' : 'VENCIDA'}
                                                    </span>
                                                </Badge>
                                            </td>
                                            <td className="px-6 py-4 text-right">
                                                <div className="flex justify-end gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                                                    <button
                                                        onClick={() => { setSelectedFee(fee); setIsDetailModalOpen(true); }}
                                                        className="p-1.5 text-slate-400 hover:text-primary hover:bg-white rounded-lg border border-transparent hover:border-slate-100"
                                                        title="Ver Detalles"
                                                    >
                                                        <Eye className="w-5 h-5" />
                                                    </button>
                                                    {feeEstado === 'pagada' ? (
                                                        <button
                                                            onClick={() => downloadReceipt(fee as Fee)}
                                                            className="p-1.5 text-emerald-500 hover:text-emerald-700 hover:bg-emerald-50 rounded-lg"
                                                            title="Descargar Recibo"
                                                        >
                                                            <Download className="w-5 h-5" />
                                                        </button>
                                                    ) : (
                                                        <button
                                                            onClick={() => handleTogglePayment(fee.id, feeEstado)}
                                                            className="p-1.5 text-blue-600 hover:text-blue-700 hover:bg-blue-50 rounded-lg"
                                                            title="Marcar como Pagada"
                                                        >
                                                            <CheckCircle className="w-5 h-5" />
                                                        </button>
                                                    )}
                                                    <button
                                                        onClick={() => handleDeleteFee(fee.id)}
                                                        className="p-1.5 text-red-400 hover:text-red-600 hover:bg-red-50 rounded-lg border border-transparent hover:border-red-100"
                                                        title="Eliminar Cuota"
                                                    >
                                                        <Trash2 className="w-5 h-5" />
                                                    </button>
                                                </div>
                                            </td>
                                        </tr>
                                    );
                                })
                            )}
                        </tbody>
                    </table>
                </div>
            </Card>

            {/* GENERATE FEES MODAL */}
            {isModalOpen && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm animate-in fade-in">
                    <div className="bg-white rounded-xl shadow-2xl w-full max-w-lg overflow-hidden animate-in zoom-in-95">
                        <div className="px-6 py-4 border-b border-slate-100 flex justify-between items-center bg-slate-50/50">
                            <h3 className="font-bold text-lg text-slate-800">Generar Cuotas Mensuales</h3>
                            <button onClick={() => setIsModalOpen(false)} className="text-slate-400 hover:text-slate-600">
                                <X className="w-5 h-5" />
                            </button>
                        </div>

                        <div className="p-6 space-y-4">
                            <div className="bg-blue-50 p-4 rounded-lg flex items-start">
                                <AlertCircle className="w-5 h-5 text-blue-600 mt-0.5 mr-3 flex-shrink-0" />
                                <div className="text-sm text-blue-800">
                                    Se generarán <strong>{owners.filter(o => o.activo).length} cuotas</strong> para todos los propietarios activos.
                                </div>
                            </div>

                            <div className="grid grid-cols-2 gap-4">
                                <div className="flex flex-col">
                                    <label className="text-sm font-medium text-slate-700 mb-1">Mes</label>
                                    <select
                                        value={genData.month}
                                        onChange={e => setGenData({ ...genData, month: Number(e.target.value) })}
                                        className="px-4 py-2 rounded-lg border border-slate-300 focus:ring-2 focus:ring-primary/20 outline-none"
                                    >
                                        {Array.from({ length: 12 }, (_, i) => i + 1).map(m => (
                                            <option key={m} value={m}>{format(new Date(2000, m - 1), 'MMMM', { locale: es })}</option>
                                        ))}
                                    </select>
                                </div>
                                <div className="flex flex-col">
                                    <label className="text-sm font-medium text-slate-700 mb-1">Año</label>
                                    <select
                                        value={genData.year}
                                        onChange={e => setGenData({ ...genData, year: Number(e.target.value) })}
                                        className="px-4 py-2 rounded-lg border border-slate-300 focus:ring-2 focus:ring-primary/20 outline-none"
                                    >
                                        <option value={2024}>2024</option>
                                        <option value={2025}>2025</option>
                                        <option value={2026}>2026</option>
                                    </select>
                                </div>
                            </div>

                            <div className="flex flex-col">
                                <label className="text-sm font-medium text-slate-700 mb-1">Concepto</label>
                                <input
                                    type="text"
                                    value={genData.concept}
                                    onChange={e => setGenData({ ...genData, concept: e.target.value })}
                                    className="px-4 py-2 rounded-lg border border-slate-300 focus:ring-2 focus:ring-primary/20 outline-none"
                                />
                            </div>

                            <div className="flex flex-col">
                                <label className="text-sm font-medium text-slate-700 mb-1">Importe Base (€)</label>
                                <input
                                    type="number"
                                    value={genData.amount}
                                    onChange={e => setGenData({ ...genData, amount: Number(e.target.value) })}
                                    className="px-4 py-2 rounded-lg border border-slate-300 focus:ring-2 focus:ring-primary/20 outline-none"
                                />
                            </div>
                        </div>

                        <div className="p-6 border-t border-slate-100 bg-slate-50/50 flex justify-end gap-3">
                            <button
                                onClick={() => setIsModalOpen(false)}
                                className="px-4 py-2 text-slate-600 font-medium hover:bg-slate-100 rounded-lg transition-colors"
                            >
                                Cancelar
                            </button>
                            <button
                                onClick={handleGenerateFees}
                                className="px-6 py-2 bg-primary text-white font-medium rounded-lg hover:bg-blue-600 shadow-md shadow-blue-500/20 flex items-center"
                            >
                                <Save className="w-4 h-4 mr-2" /> Generar Cuotas
                            </button>
                        </div>
                    </div>
                </div>
            )}
            {renderModals()}
        </div>
    );
};

export default FeesPage;
