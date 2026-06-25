import React, { useState, useMemo } from 'react';
import { useData } from '../../context/DataContext';
import { useToast } from '../../context/ToastContext';
import { Card } from '../../components/ui/Card';
import { Badge } from '../../components/ui/Badge';
import { ConfirmationModal } from '../../components/ui/ConfirmationModal';
import { Plus, Search, Edit, Trash2, Phone, Mail, Briefcase, Star, Eye, FileText, Wrench, X } from 'lucide-react';
import type { Provider } from '../../types';
import { format } from 'date-fns';
import { es } from 'date-fns/locale';

const ProviderList = () => {
    const { providers, addProvider, updateProvider, deleteProvider, contracts, maintenances, expenses } = useData();
    const { addToast } = useToast();

    // State
    const [searchTerm, setSearchTerm] = useState('');
    const [filterService, setFilterService] = useState('all');
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [isDetailsOpen, setIsDetailsOpen] = useState(false);
    const [selectedProvider, setSelectedProvider] = useState<Provider | null>(null);
    const [editingProvider, setEditingProvider] = useState<Provider | null>(null);
    const [formData, setFormData] = useState<Partial<Provider>>({
        nombre: '',
        cif: '',
        servicio: '',
        contacto: '',
        telefono: '',
        email: '',
        valoracion: 5
    });
    const [deleteId, setDeleteId] = useState<number | null>(null);

    // Derived state
    const services = Array.from(new Set(providers.map(p => p.servicio)));

    const filteredProviders = useMemo(() => {
        return providers.filter(p => {
            const matchesSearch =
                p.nombre.toLowerCase().includes(searchTerm.toLowerCase()) ||
                p.servicio.toLowerCase().includes(searchTerm.toLowerCase());
            const matchesService = filterService === 'all' || p.servicio === filterService;
            return matchesSearch && matchesService;
        });
    }, [providers, searchTerm, filterService]);

    // Related Data for Details View
    const getRelatedData = (provider: Provider) => {
        const providerContracts = contracts.filter(c => c.proveedorId === provider.id);
        const providerMaintenance = maintenances.filter(m => m.proveedorId === provider.id);
        const providerExpenses = expenses.filter(e => e.proveedor === provider.nombre);
        return { providerContracts, providerMaintenance, providerExpenses };
    };

    // Handlers
    const handleOpenModal = (provider?: Provider) => {
        if (provider) {
            setEditingProvider(provider);
            setFormData(provider);
        } else {
            setEditingProvider(null);
            setFormData({
                nombre: '',
                cif: '',
                servicio: '',
                contacto: '',
                telefono: '',
                email: '',
                valoracion: 5
            });
        }
        setIsModalOpen(true);
    };

    const handleViewDetails = (provider: Provider) => {
        setSelectedProvider(provider);
        setIsDetailsOpen(true);
    };

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        try {
            if (editingProvider) {
                updateProvider({ ...editingProvider, ...formData } as Provider);
                addToast('Proveedor actualizado correctamente', 'success');
            } else {
                addProvider(formData as Provider);
                addToast('Proveedor añadido correctamente', 'success');
            }
            setIsModalOpen(false);
        } catch (error) {
            addToast('Error al guardar proveedor', 'error');
        }
    };

    const handleDeleteClick = (id: number) => {
        setDeleteId(id);
    };

    const confirmDelete = () => {
        if (deleteId) {
            deleteProvider(deleteId);
            addToast('Proveedor eliminado', 'success');
            setDeleteId(null);
        }
    };

    const renderStars = (rating: number) => {
        return (
            <div className="flex text-yellow-400">
                {[1, 2, 3, 4, 5].map((star) => (
                    <Star
                        key={star}
                        className={`w-4 h-4 ${star <= rating ? 'fill-current' : 'text-slate-200'}`}
                    />
                ))}
            </div>
        );
    };

    return (
        <div className="space-y-6">
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
                <div>
                    <h1 className="text-2xl font-bold text-slate-900">Proveedores</h1>
                    <p className="text-slate-500">Gestión de empresas y profesionales</p>
                </div>
                <button
                    onClick={() => handleOpenModal()}
                    className="px-4 py-2 bg-primary text-white rounded-lg hover:bg-blue-600 transition-colors flex items-center shadow-lg shadow-blue-500/30"
                >
                    <Plus className="w-5 h-5 mr-2" /> Nuevo Proveedor
                </button>
            </div>

            {/* Filters */}
            <Card>
                <div className="flex flex-col md:flex-row gap-4">
                    <div className="flex-1 relative">
                        <Search className="w-5 h-5 absolute left-3 top-2.5 text-slate-400" />
                        <input
                            type="text"
                            placeholder="Buscar proveedor..."
                            className="w-full pl-10 pr-4 py-2 rounded-lg border border-slate-200 outline-none focus:ring-2 focus:ring-primary/50"
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                        />
                    </div>
                    <select
                        className="px-4 py-2 rounded-lg border border-slate-200 outline-none focus:ring-2 focus:ring-primary/50 bg-white"
                        value={filterService}
                        onChange={(e) => setFilterService(e.target.value)}
                    >
                        <option value="all">Todos los servicios</option>
                        {services.map(s => <option key={s} value={s}>{s}</option>)}
                    </select>
                </div>
            </Card>

            {/* Providers Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {filteredProviders.length === 0 ? (
                    <div className="col-span-full py-12 text-center text-slate-500 bg-white rounded-xl border border-dashed border-slate-300">
                        No se encontraron proveedores
                    </div>
                ) : (
                    filteredProviders.map((provider) => (
                        <div key={provider.id} className="bg-white rounded-xl shadow-sm border border-slate-200 p-6 hover:shadow-md transition-shadow">
                            <div className="flex justify-between items-start mb-4">
                                <div className="p-3 bg-blue-50 text-blue-600 rounded-lg">
                                    <Briefcase size={24} />
                                </div>
                                <div className="flex gap-2">
                                    <button
                                        onClick={() => handleViewDetails(provider)}
                                        className="p-1.5 text-slate-400 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-colors"
                                        title="Ver detalles"
                                    >
                                        <Eye size={18} />
                                    </button>
                                    <button
                                        onClick={() => handleOpenModal(provider)}
                                        className="p-1.5 text-slate-400 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-colors"
                                        title="Editar"
                                    >
                                        <Edit size={18} />
                                    </button>
                                    <button
                                        onClick={() => handleDeleteClick(provider.id)}
                                        className="p-1.5 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                                        title="Eliminar"
                                    >
                                        <Trash2 size={18} />
                                    </button>
                                </div>
                            </div>

                            <h3 className="text-lg font-bold text-slate-900 mb-1">{provider.nombre}</h3>
                            <div className="flex items-center gap-2 mb-4">
                                <Badge variant="info">{provider.servicio}</Badge>
                                {renderStars(provider.valoracion)}
                            </div>

                            <div className="space-y-3 text-sm text-slate-600">
                                <div className="flex items-center">
                                    <Phone className="w-4 h-4 mr-3 text-slate-400" />
                                    {provider.telefono}
                                </div>
                                <div className="flex items-center">
                                    <Mail className="w-4 h-4 mr-3 text-slate-400" />
                                    {provider.email}
                                </div>
                                <div className="pt-3 mt-3 border-t border-slate-100 flex justify-between items-center text-xs text-slate-400">
                                    <span>CIF: {provider.cif}</span>
                                    <span>Cont: {provider.contacto}</span>
                                </div>
                            </div>
                        </div>
                    ))
                )}
            </div>

            {/* Modal ADD/EDIT */}
            {isModalOpen && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm animate-in fade-in duration-200">
                    <div className="bg-white rounded-xl shadow-2xl w-full max-w-lg overflow-hidden animate-in zoom-in-95 duration-200">
                        <div className="px-6 py-4 border-b border-slate-100 flex justify-between items-center bg-slate-50/50">
                            <h3 className="font-bold text-lg text-slate-800">
                                {editingProvider ? 'Editar Proveedor' : 'Nuevo Proveedor'}
                            </h3>
                            <button onClick={() => setIsModalOpen(false)} className="text-slate-400 hover:text-slate-600">
                                <X className="w-5 h-5" />
                            </button>
                        </div>
                        <form onSubmit={handleSubmit} className="p-6 space-y-4">
                            <div>
                                <label className="block text-sm font-medium text-slate-700 mb-1">Nombre Empresa</label>
                                <input
                                    required
                                    type="text"
                                    value={formData.nombre}
                                    onChange={e => setFormData({ ...formData, nombre: e.target.value })}
                                    className="w-full px-4 py-2 rounded-lg border border-slate-300 focus:ring-2 focus:ring-primary outline-none"
                                />
                            </div>
                            <div className="grid grid-cols-2 gap-4">
                                <div>
                                    <label className="block text-sm font-medium text-slate-700 mb-1">CIF</label>
                                    <input
                                        required
                                        type="text"
                                        value={formData.cif}
                                        onChange={e => setFormData({ ...formData, cif: e.target.value })}
                                        className="w-full px-4 py-2 rounded-lg border border-slate-300 focus:ring-2 focus:ring-primary outline-none"
                                    />
                                </div>
                                <div>
                                    <label className="block text-sm font-medium text-slate-700 mb-1">Servicio</label>
                                    <input
                                        required
                                        type="text"
                                        value={formData.servicio}
                                        onChange={e => setFormData({ ...formData, servicio: e.target.value })}
                                        className="w-full px-4 py-2 rounded-lg border border-slate-300 focus:ring-2 focus:ring-primary outline-none"
                                        placeholder="Ej. Fontanería"
                                    />
                                </div>
                            </div>
                            <div className="grid grid-cols-2 gap-4">
                                <div>
                                    <label className="block text-sm font-medium text-slate-700 mb-1">Teléfono</label>
                                    <input
                                        required
                                        type="tel"
                                        value={formData.telefono}
                                        onChange={e => setFormData({ ...formData, telefono: e.target.value })}
                                        className="w-full px-4 py-2 rounded-lg border border-slate-300 focus:ring-2 focus:ring-primary outline-none"
                                    />
                                </div>
                                <div>
                                    <label className="block text-sm font-medium text-slate-700 mb-1">Email</label>
                                    <input
                                        required
                                        type="email"
                                        value={formData.email}
                                        onChange={e => setFormData({ ...formData, email: e.target.value })}
                                        className="w-full px-4 py-2 rounded-lg border border-slate-300 focus:ring-2 focus:ring-primary outline-none"
                                    />
                                </div>
                            </div>
                            <div>
                                <label className="block text-sm font-medium text-slate-700 mb-1">Persona de Contacto</label>
                                <input
                                    type="text"
                                    value={formData.contacto}
                                    onChange={e => setFormData({ ...formData, contacto: e.target.value })}
                                    className="w-full px-4 py-2 rounded-lg border border-slate-300 focus:ring-2 focus:ring-primary outline-none"
                                />
                            </div>
                            <div>
                                <label className="block text-sm font-medium text-slate-700 mb-1">Valoración Inicial (1-5)</label>
                                <input
                                    type="number"
                                    min="1"
                                    max="5"
                                    step="0.1"
                                    value={formData.valoracion}
                                    onChange={e => setFormData({ ...formData, valoracion: Number(e.target.value) })}
                                    className="w-full px-4 py-2 rounded-lg border border-slate-300 focus:ring-2 focus:ring-primary outline-none"
                                />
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

            {/* DETAILS MODAL */}
            {isDetailsOpen && selectedProvider && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm animate-in fade-in duration-200">
                    <div className="bg-white rounded-xl shadow-2xl w-full max-w-2xl max-h-[85vh] overflow-hidden flex flex-col animate-in zoom-in-95 duration-200">
                        <div className="px-6 py-4 border-b border-slate-100 flex justify-between items-center bg-slate-50/50">
                            <div>
                                <h3 className="font-bold text-lg text-slate-800">{selectedProvider.nombre}</h3>
                                <div className="flex items-center gap-2 text-sm text-slate-500">
                                    <Badge>{selectedProvider.servicio}</Badge>
                                    <span className="flex items-center">{renderStars(selectedProvider.valoracion)}</span>
                                </div>
                            </div>
                            <button onClick={() => setIsDetailsOpen(false)} className="text-slate-400 hover:text-slate-600">
                                <X className="w-5 h-5" />
                            </button>
                        </div>

                        <div className="flex-1 overflow-y-auto p-6 space-y-6">
                            {/* Contract Section */}
                            <div>
                                <h4 className="font-semibold text-slate-700 mb-2 flex items-center">
                                    <FileText className="w-4 h-4 mr-2" /> Contratos Activos
                                </h4>
                                {getRelatedData(selectedProvider).providerContracts.length > 0 ? (
                                    <ul className="space-y-2">
                                        {getRelatedData(selectedProvider).providerContracts.map(c => (
                                            <li key={c.id} className="p-3 bg-slate-50 rounded-lg border border-slate-100 text-sm">
                                                <div className="flex justify-between font-medium">
                                                    <span>{c.titulo}</span>
                                                    <span className={c.estado === 'activo' ? 'text-green-600' : 'text-slate-500'}>{c.estado}</span>
                                                </div>
                                                <div className="text-slate-500 text-xs mt-1">
                                                    Inicio: {format(new Date(c.fechaInicio), 'dd/MM/yyyy', { locale: es })}
                                                </div>
                                            </li>
                                        ))}
                                    </ul>
                                ) : (
                                    <p className="text-sm text-slate-400 italic">No hay contratos registrados</p>
                                )}
                            </div>

                            {/* Maintenance Section */}
                            <div>
                                <h4 className="font-semibold text-slate-700 mb-2 flex items-center">
                                    <Wrench className="w-4 h-4 mr-2" /> Mantenimientos Recientes
                                </h4>
                                {getRelatedData(selectedProvider).providerMaintenance.length > 0 ? (
                                    <ul className="space-y-2">
                                        {getRelatedData(selectedProvider).providerMaintenance.map(m => (
                                            <li key={m.id} className="p-3 bg-slate-50 rounded-lg border border-slate-100 text-sm">
                                                <div className="font-medium">{m.titulo}</div>
                                                <div className="flex justify-between text-xs mt-1">
                                                    <span className="text-slate-500">{format(new Date(m.fecha), 'dd/MM/yyyy', { locale: es })}</span>
                                                    <span className="capitalize">{m.estado}</span>
                                                </div>
                                            </li>
                                        ))}
                                    </ul>
                                ) : (
                                    <p className="text-sm text-slate-400 italic">No hay mantenimientos registrados</p>
                                )}
                            </div>

                            {/* Expenses Section */}
                            <div>
                                <h4 className="font-semibold text-slate-700 mb-2 flex items-center">
                                    <FileText className="w-4 h-4 mr-2" /> Últimos Pagos
                                </h4>
                                {getRelatedData(selectedProvider).providerExpenses.length > 0 ? (
                                    <div className="overflow-x-auto">
                                        <table className="w-full text-sm text-left">
                                            <thead>
                                                <tr className="text-slate-500 border-b border-slate-100">
                                                    <th className="pb-2">Fecha</th>
                                                    <th className="pb-2">Concepto</th>
                                                    <th className="pb-2 text-right">Importe</th>
                                                </tr>
                                            </thead>
                                            <tbody className="divide-y divide-slate-100">
                                                {getRelatedData(selectedProvider).providerExpenses.slice(0, 5).map(e => (
                                                    <tr key={e.id}>
                                                        <td className="py-2 text-slate-500">{format(new Date(e.fecha), 'dd/MM/yy')}</td>
                                                        <td className="py-2">{e.concepto}</td>
                                                        <td className="py-2 text-right font-medium">{e.importe.toFixed(2)} €</td>
                                                    </tr>
                                                ))}
                                            </tbody>
                                        </table>
                                    </div>
                                ) : (
                                    <p className="text-sm text-slate-400 italic">No hay pagos registrados</p>
                                )}
                            </div>
                        </div>
                    </div>
                </div>
            )}

            <ConfirmationModal
                isOpen={!!deleteId}
                onClose={() => setDeleteId(null)}
                onConfirm={confirmDelete}
                title="Eliminar Proveedor"
                message="¿Estás seguro de que quieres eliminar este proveedor? Esta acción no se puede deshacer."
                confirmText="Eliminar"
                variant="danger"
            />
        </div>
    );
};

export default ProviderList;
