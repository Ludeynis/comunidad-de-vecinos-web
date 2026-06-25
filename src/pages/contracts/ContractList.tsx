import React, { useState, useMemo } from 'react';
import { useData } from '../../context/DataContext';
import { useToast } from '../../context/ToastContext';
import { Card } from '../../components/ui/Card';
import { Badge } from '../../components/ui/Badge';
import { ConfirmationModal } from '../../components/ui/ConfirmationModal';
import { Plus, Search, Edit, Trash2, FileText, Upload, AlertTriangle, Download, X } from 'lucide-react';
import type { Contract } from '../../types';
import { format, parseISO, differenceInDays } from 'date-fns';
import { es } from 'date-fns/locale';

const ContractList = () => {
    const { contracts, providers, addContract, updateContract, deleteContract } = useData();
    const { addToast } = useToast();

    // State
    const [searchTerm, setSearchTerm] = useState('');
    const [filterStatus, setFilterStatus] = useState<string>('all');

    // Modal State
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [editingCont, setEditingCont] = useState<Contract | null>(null);
    const [formData, setFormData] = useState<Partial<Contract>>({
        titulo: '',
        proveedorId: 0,
        fechaInicio: format(new Date(), 'yyyy-MM-dd'),
        fechaFin: format(new Date(), 'yyyy-MM-dd'),
        importeAnual: 0,
        estado: 'activo'
    });
    const [deleteId, setDeleteId] = useState<number | null>(null);

    // Derived Logic
    const filteredContracts = useMemo(() => {
        return contracts.filter(c => {
            const matchesSearch = c.titulo.toLowerCase().includes(searchTerm.toLowerCase());
            const matchesStatus = filterStatus === 'all' || c.estado === filterStatus;
            return matchesSearch && matchesStatus;
        }).sort((a, b) => new Date(b.fechaFin).getTime() - new Date(a.fechaFin).getTime());
    }, [contracts, searchTerm, filterStatus]);

    const getDaysRemaining = (endDate: string) => {
        return differenceInDays(parseISO(endDate), new Date());
    };

    // Handlers
    const handleOpenModal = (cont?: Contract) => {
        if (cont) {
            setEditingCont(cont);
            setFormData(cont);
        } else {
            setEditingCont(null);
            setFormData({
                titulo: '',
                proveedorId: 0,
                fechaInicio: format(new Date(), 'yyyy-MM-dd'),
                fechaFin: format(new Date(), 'yyyy-MM-dd'),
                importeAnual: 0,
                estado: 'activo'
            });
        }
        setIsModalOpen(true);
    };

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        try {
            if (!formData.proveedorId) {
                addToast('Debes seleccionar un proveedor', 'error');
                return;
            }

            if (editingCont) {
                updateContract({ ...editingCont, ...formData } as Contract);
                addToast('Contrato actualizado', 'success');
            } else {
                addContract(formData as Contract);
                addToast('Contrato creado', 'success');
            }
            setIsModalOpen(false);
        } catch (error) {
            addToast('Error al guardar', 'error');
        }
    };

    const handleDeleteClick = (id: number) => {
        setDeleteId(id);
    };

    const confirmDelete = () => {
        if (deleteId) {
            deleteContract(deleteId);
            addToast('Contrato eliminado', 'success');
            setDeleteId(null);
        }
    };

    const handleUpload = () => {
        addToast('Simulando subida de documento...', 'info');
        setTimeout(() => {
            addToast('Documento adjuntado correctamente', 'success');
        }, 1000);
    };

    return (
        <div className="space-y-6">
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
                <div>
                    <h1 className="text-2xl font-bold text-slate-900">Contratos</h1>
                    <p className="text-slate-500">Gestión de servicios y renovaciones</p>
                </div>
                <button
                    onClick={() => handleOpenModal()}
                    className="px-4 py-2 bg-primary text-white rounded-lg hover:bg-blue-600 transition-colors flex items-center shadow-lg shadow-blue-500/30"
                >
                    <Plus className="w-5 h-5 mr-2" /> Nuevo Contrato
                </button>
            </div>

            {/* Filters */}
            <Card>
                <div className="flex flex-col md:flex-row gap-4">
                    <div className="flex-1 relative">
                        <Search className="w-5 h-5 absolute left-3 top-2.5 text-slate-400" />
                        <input
                            type="text"
                            placeholder="Buscar contratos..."
                            className="w-full pl-10 pr-4 py-2 rounded-lg border border-slate-200 outline-none focus:ring-2 focus:ring-primary/50"
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                        />
                    </div>
                    <select
                        className="px-4 py-2 rounded-lg border border-slate-200 outline-none focus:ring-2 focus:ring-primary/50 bg-white"
                        value={filterStatus}
                        onChange={(e) => setFilterStatus(e.target.value)}
                    >
                        <option value="all">Todos los estados</option>
                        <option value="activo">Activos</option>
                        <option value="vencido">Vencidos</option>
                        <option value="cancelado">Cancelados</option>
                    </select>
                </div>
            </Card>

            {/* Contract List */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {filteredContracts.length === 0 ? (
                    <div className="col-span-full py-16 flex flex-col items-center justify-center text-center bg-white rounded-xl border border-dashed border-slate-300">
                        <FileText className="w-12 h-12 text-slate-300 mb-4" />
                        <h3 className="text-lg font-medium text-slate-900">No se encontraron contratos</h3>
                        <p className="text-slate-500 max-w-sm mt-1">
                            No hay contratos que coincidan con tu búsqueda. Prueba a cambiar los filtros.
                        </p>
                    </div>
                ) :
                    filteredContracts.map((contract) => {
                        const daysLeft = getDaysRemaining(contract.fechaFin);
                        const provider = providers.find(p => p.id === contract.proveedorId);

                        return (
                            <div key={contract.id} className="bg-white rounded-xl shadow-sm border border-slate-200 p-6 flex flex-col relative overflow-hidden">
                                {/* Status Stripe */}
                                <div className={`absolute top-0 left-0 w-1 h-full ${contract.estado === 'activo' ? 'bg-green-500' :
                                    contract.estado === 'vencido' ? 'bg-red-500' : 'bg-slate-300'
                                    }`} />

                                <div className="flex justify-between items-start mb-4 pl-2">
                                    <div className="p-3 bg-slate-50 text-slate-600 rounded-lg">
                                        <FileText size={24} />
                                    </div>
                                    <div className="flex gap-2">
                                        <button
                                            onClick={() => handleOpenModal(contract)}
                                            className="p-1.5 text-slate-400 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-colors"
                                        >
                                            <Edit size={18} />
                                        </button>
                                        <button
                                            onClick={() => handleDeleteClick(contract.id)}
                                            className="p-1.5 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                                        >
                                            <Trash2 size={18} />
                                        </button>
                                    </div>
                                </div>

                                <div className="pl-2 mb-4">
                                    <h3 className="text-lg font-bold text-slate-900 mb-1">{contract.titulo}</h3>
                                    <p className="text-sm text-slate-500">{provider?.nombre}</p>
                                </div>

                                <div className="pl-2 space-y-3 flex-1">
                                    <div className="flex justify-between items-center text-sm">
                                        <span className="text-slate-500">Estado</span>
                                        <Badge variant={contract.estado === 'activo' ? 'success' : contract.estado === 'vencido' ? 'danger' : 'default'}>
                                            {contract.estado.toUpperCase()}
                                        </Badge>
                                    </div>
                                    <div className="flex justify-between items-center text-sm">
                                        <span className="text-slate-500">Importe Anual</span>
                                        <span className="font-semibold text-slate-900">{contract.importeAnual.toLocaleString()} €</span>
                                    </div>
                                    <div className="flex justify-between items-center text-sm">
                                        <span className="text-slate-500">Vence el</span>
                                        <span className="font-medium text-slate-700">{format(parseISO(contract.fechaFin), 'dd MMM yyyy', { locale: es })}</span>
                                    </div>

                                    {contract.estado === 'activo' && daysLeft < 60 && (
                                        <div className="p-3 bg-orange-50 text-orange-700 text-xs rounded-lg flex items-center gap-2 mt-2">
                                            <AlertTriangle size={16} />
                                            <span>Renovación en {daysLeft} días</span>
                                        </div>
                                    )}
                                </div>

                                <div className="pl-2 pt-4 mt-4 border-t border-slate-100 flex gap-2">
                                    <button
                                        onClick={handleUpload}
                                        className="flex-1 px-3 py-2 text-sm bg-slate-50 text-slate-600 rounded-lg hover:bg-slate-100 flex items-center justify-center gap-2 transition-colors"
                                    >
                                        <Upload size={16} /> Adjuntar
                                    </button>
                                    <button className="px-3 py-2 text-sm bg-slate-50 text-slate-600 rounded-lg hover:bg-slate-100 transition-colors">
                                        <Download size={16} />
                                    </button>
                                </div>
                            </div>
                        );
                    })}
            </div>

            {/* Modal */}
            {isModalOpen && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm animate-in fade-in duration-200">
                    <div className="bg-white rounded-xl shadow-2xl w-full max-w-lg overflow-hidden animate-in zoom-in-95 duration-200">
                        <div className="px-6 py-4 border-b border-slate-100 flex justify-between items-center bg-slate-50/50">
                            <h3 className="font-bold text-lg text-slate-800">
                                {editingCont ? 'Editar Contrato' : 'Nuevo Contrato'}
                            </h3>
                            <button onClick={() => setIsModalOpen(false)} className="text-slate-400 hover:text-slate-600">
                                <X className="w-5 h-5" />
                            </button>
                        </div>
                        <form onSubmit={handleSubmit} className="p-6 space-y-4">
                            <div>
                                <label className="block text-sm font-medium text-slate-700 mb-1">Título del Contrato</label>
                                <input
                                    required
                                    type="text"
                                    value={formData.titulo}
                                    onChange={e => setFormData({ ...formData, titulo: e.target.value })}
                                    className="w-full px-4 py-2 rounded-lg border border-slate-300 focus:ring-2 focus:ring-primary outline-none"
                                />
                            </div>
                            <div>
                                <label className="block text-sm font-medium text-slate-700 mb-1">Proveedor</label>
                                <select
                                    className="w-full px-4 py-2 rounded-lg border border-slate-300 focus:ring-2 focus:ring-primary outline-none"
                                    value={formData.proveedorId}
                                    onChange={e => setFormData({ ...formData, proveedorId: Number(e.target.value) })}
                                >
                                    <option value={0}>Seleccionar proveedor...</option>
                                    {providers.map(p => (
                                        <option key={p.id} value={p.id}>{p.nombre} ({p.servicio})</option>
                                    ))}
                                </select>
                            </div>
                            <div className="grid grid-cols-2 gap-4">
                                <div>
                                    <label className="block text-sm font-medium text-slate-700 mb-1">Fecha Inicio</label>
                                    <input
                                        required
                                        type="date"
                                        value={formData.fechaInicio}
                                        onChange={e => setFormData({ ...formData, fechaInicio: e.target.value })}
                                        className="w-full px-4 py-2 rounded-lg border border-slate-300 focus:ring-2 focus:ring-primary outline-none"
                                    />
                                </div>
                                <div>
                                    <label className="block text-sm font-medium text-slate-700 mb-1">Fecha Fin</label>
                                    <input
                                        required
                                        type="date"
                                        value={formData.fechaFin}
                                        onChange={e => setFormData({ ...formData, fechaFin: e.target.value })}
                                        className="w-full px-4 py-2 rounded-lg border border-slate-300 focus:ring-2 focus:ring-primary outline-none"
                                    />
                                </div>
                            </div>
                            <div className="grid grid-cols-2 gap-4">
                                <div>
                                    <label className="block text-sm font-medium text-slate-700 mb-1">Importe Anual</label>
                                    <input
                                        type="number"
                                        min="0"
                                        value={formData.importeAnual || ''}
                                        onChange={e => setFormData({ ...formData, importeAnual: e.target.value === '' ? '' as any : Number(e.target.value) })}
                                        className="w-full px-4 py-2 rounded-lg border border-slate-300 focus:ring-2 focus:ring-primary outline-none"
                                    />
                                </div>
                                <div>
                                    <label className="block text-sm font-medium text-slate-700 mb-1">Estado</label>
                                    <select
                                        className="w-full px-4 py-2 rounded-lg border border-slate-300 focus:ring-2 focus:ring-primary outline-none"
                                        value={formData.estado}
                                        onChange={e => setFormData({ ...formData, estado: e.target.value as any })}
                                    >
                                        <option value="activo">Activo</option>
                                        <option value="vencido">Vencido</option>
                                        <option value="cancelado">Cancelado</option>
                                    </select>
                                </div>
                            </div>

                            <div className="pt-4 flex justify-end gap-3">
                                <button
                                    type="button"
                                    onClick={() => setIsModalOpen(false)}
                                    className="px-4 py-2 text-slate-600 font-medium hover:bg-slate-50 rounded-lg"
                                >
                                    Cancelar
                                </button>
                                <button
                                    type="submit"
                                    className="px-6 py-2 bg-primary text-white font-medium rounded-lg hover:bg-blue-600 shadow-md shadow-blue-500/20"
                                >
                                    Guardar
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            <ConfirmationModal
                isOpen={!!deleteId}
                onClose={() => setDeleteId(null)}
                onConfirm={confirmDelete}
                title="Eliminar Contrato"
                message="¿Estás seguro de que deseas eliminar este contrato? Esta acción no se puede deshacer."
                confirmText="Eliminar"
                variant="danger"
            />
        </div>
    );
};

export default ContractList;
