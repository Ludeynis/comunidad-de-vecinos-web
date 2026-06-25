import React, { useState, useMemo } from 'react';
import { useData } from '../../context/DataContext';
import { useToast } from '../../context/ToastContext';
import { Card } from '../../components/ui/Card';
import { Badge } from '../../components/ui/Badge';
import { Plus, Search, Edit, Trash2, Home, Building, X } from 'lucide-react';
import type { Property } from '../../types';

const PropertyList = () => {
    const { properties, owners, addProperty, updateProperty, deleteProperty } = useData();
    const { addToast } = useToast();

    // State for Search & Filters
    const [searchTerm, setSearchTerm] = useState('');
    const [filterType, setFilterType] = useState<string>('all');
    const [filterBlock, setFilterBlock] = useState<string>('all');

    // State for Modal
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [editingProperty, setEditingProperty] = useState<Property | null>(null);
    const [formData, setFormData] = useState<Partial<Property>>({
        propietarioId: 0,
        piso: '',
        puerta: '',
        bloque: '',
        tipo: 'vivienda',
        coeficiente: 0,
        metrosCuadrados: 0
    });

    // Computed properies
    const filteredProperties = useMemo(() => {
        return properties.filter(p => {
            const matchesSearch =
                p.piso.toLowerCase().includes(searchTerm.toLowerCase()) ||
                p.puerta.toLowerCase().includes(searchTerm.toLowerCase()) ||
                owners.find(o => o.id === p.propietarioId)?.nombre.toLowerCase().includes(searchTerm.toLowerCase());

            const matchesType = filterType === 'all' || p.tipo === filterType;
            const matchesBlock = filterBlock === 'all' || p.bloque === filterBlock;

            return matchesSearch && matchesType && matchesBlock;
        });
    }, [properties, searchTerm, filterType, filterBlock, owners]);

    const uniqueBlocks = Array.from(new Set(properties.map(p => p.bloque).filter(Boolean)));

    // Handlers
    const handleOpenModal = (property?: Property) => {
        if (property) {
            setEditingProperty(property);
            setFormData(property);
        } else {
            setEditingProperty(null);
            setFormData({
                propietarioId: 0,
                piso: '',
                puerta: '',
                bloque: '',
                tipo: 'vivienda',
                coeficiente: 0,
                metrosCuadrados: 0
            });
        }
        setIsModalOpen(true);
    };

    const handleDelete = (id: number) => {
        if (window.confirm('¿Seguro que quieres eliminar esta propiedad?')) {
            deleteProperty(id);
            addToast('Propiedad eliminada correctamente', 'success');
        }
    };

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        try {
            if (editingProperty) {
                updateProperty({ ...editingProperty, ...formData } as Property);
                addToast('Propiedad actualizada correctamente', 'success');
            } else {
                addProperty(formData as Property);
                addToast('Propiedad creada correctamente', 'success');
            }
            setIsModalOpen(false);
        } catch (error) {
            addToast('Error al guardar la propiedad', 'error');
        }
    };

    return (
        <div className="space-y-6">
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
                <div>
                    <h1 className="text-2xl font-bold text-slate-900">Viviendas y Locales</h1>
                    <p className="text-slate-500">Gestión del catastro de la comunidad</p>
                </div>
                <button
                    onClick={() => handleOpenModal()}
                    className="px-4 py-2 bg-primary text-white rounded-lg hover:bg-blue-600 transition-colors flex items-center shadow-lg shadow-blue-500/30"
                >
                    <Plus className="w-5 h-5 mr-2" /> Nueva Propiedad
                </button>
            </div>

            {/* Filters */}
            <Card>
                <div className="flex flex-col md:flex-row gap-4">
                    <div className="flex-1 relative">
                        <Search className="w-5 h-5 absolute left-3 top-2.5 text-slate-400" />
                        <input
                            type="text"
                            placeholder="Buscar por piso, puerta o propietario..."
                            className="w-full pl-10 pr-4 py-2 rounded-lg border border-slate-200 outline-none focus:ring-2 focus:ring-primary/50"
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                        />
                    </div>
                    <div className="flex gap-4">
                        <select
                            className="px-4 py-2 rounded-lg border border-slate-200 outline-none focus:ring-2 focus:ring-primary/50 bg-white"
                            value={filterType}
                            onChange={(e) => setFilterType(e.target.value)}
                        >
                            <option value="all">Todos los tipos</option>
                            <option value="vivienda">Vivienda</option>
                            <option value="local">Local</option>
                            <option value="garaje">Garaje</option>
                            <option value="trastero">Trastero</option>
                        </select>
                        <select
                            className="px-4 py-2 rounded-lg border border-slate-200 outline-none focus:ring-2 focus:ring-primary/50 bg-white"
                            value={filterBlock}
                            onChange={(e) => setFilterBlock(e.target.value)}
                        >
                            <option value="all">Todos los bloques</option>
                            {uniqueBlocks.map(b => (
                                <option key={b} value={b}>Bloque {b}</option>
                            ))}
                        </select>
                    </div>
                </div>
            </Card>

            {/* Table */}
            <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
                <table className="w-full text-left border-collapse">
                    <thead>
                        <tr className="bg-slate-50 text-slate-600 text-sm font-semibold border-b border-slate-200">
                            <th className="p-4">Tipo/Ubicación</th>
                            <th className="p-4">Propietario</th>
                            <th className="p-4">Superficie</th>
                            <th className="p-4">Coeficiente</th>
                            <th className="p-4 text-right">Acciones</th>
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                        {filteredProperties.length === 0 ? (
                            <tr>
                                <td colSpan={5} className="p-12 text-center text-slate-500">
                                    <div className="flex flex-col items-center justify-center">
                                        <div className="w-16 h-16 bg-slate-50 rounded-full flex items-center justify-center mb-4">
                                            <Search className="w-8 h-8 text-slate-300" />
                                        </div>
                                        <p className="font-medium text-slate-600 mb-1">No se encontraron propiedades</p>
                                        <p className="text-sm text-slate-400">Prueba a ajustar los filtros de búsqueda</p>
                                    </div>
                                </td>
                            </tr>
                        ) : (
                            filteredProperties.map((prop) => {
                                const owner = owners.find(o => o.id === prop.propietarioId);
                                return (
                                    <tr key={prop.id} className="hover:bg-slate-50 transition-colors">
                                        <td className="p-4">
                                            <div className="flex items-center">
                                                <div className={`w-10 h-10 rounded-lg flex items-center justify-center mr-3 ${prop.tipo === 'vivienda' ? 'bg-blue-100 text-blue-600' :
                                                    prop.tipo === 'local' ? 'bg-purple-100 text-purple-600' :
                                                        'bg-slate-100 text-slate-600'
                                                    }`}>
                                                    {prop.tipo === 'vivienda' ? <Home size={20} /> : <Building size={20} />}
                                                </div>
                                                <div>
                                                    <div className="font-semibold text-slate-800 capitalize">
                                                        {prop.tipo}
                                                    </div>
                                                    <div className="text-sm text-slate-500">
                                                        {prop.bloque ? `Bloque ${prop.bloque}, ` : ''}
                                                        {prop.piso}º {prop.puerta}
                                                    </div>
                                                </div>
                                            </div>
                                        </td>
                                        <td className="p-4">
                                            {owner ? (
                                                <span className="text-slate-700 font-medium">{owner.nombre} {owner.apellidos}</span>
                                            ) : (
                                                <span className="text-slate-400 italic">Sin asignar</span>
                                            )}
                                        </td>
                                        <td className="p-4 text-slate-600">
                                            {prop.metrosCuadrados} m²
                                        </td>
                                        <td className="p-4">
                                            <Badge variant="info">{prop.coeficiente}%</Badge>
                                        </td>
                                        <td className="p-4 text-right">
                                            <div className="flex justify-end gap-2">
                                                <button
                                                    onClick={() => handleOpenModal(prop)}
                                                    className="p-2 text-slate-400 hover:text-blue-600 hover:bg-blue-50 rounded-lg"
                                                    title="Editar"
                                                >
                                                    <Edit size={18} />
                                                </button>
                                                <button
                                                    onClick={() => handleDelete(prop.id)}
                                                    className="p-2 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-lg"
                                                    title="Eliminar"
                                                >
                                                    <Trash2 size={18} />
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

            {/* Modal Form */}
            {isModalOpen && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm animate-in fade-in duration-200">
                    <div className="bg-white rounded-xl shadow-2xl w-full max-w-2xl overflow-hidden animate-in zoom-in-95 duration-200">
                        <div className="px-6 py-4 border-b border-slate-100 flex justify-between items-center bg-slate-50/50">
                            <h3 className="font-bold text-lg text-slate-800">
                                {editingProperty ? 'Editar Propiedad' : 'Nueva Propiedad'}
                            </h3>
                            <button onClick={() => setIsModalOpen(false)} className="text-slate-400 hover:text-slate-600">
                                <X className="w-5 h-5" />
                            </button>
                        </div>
                        <form onSubmit={handleSubmit} className="p-6 grid grid-cols-1 md:grid-cols-2 gap-4">
                            <div>
                                <label className="block text-sm font-medium text-slate-700 mb-1">Tipo</label>
                                <select
                                    className="w-full px-4 py-2 rounded-lg border border-slate-300 focus:ring-2 focus:ring-primary outline-none"
                                    value={formData.tipo}
                                    onChange={e => setFormData({ ...formData, tipo: e.target.value as Property['tipo'] })}
                                >
                                    <option value="vivienda">Vivienda</option>
                                    <option value="local">Local</option>
                                    <option value="garaje">Garaje</option>
                                    <option value="trastero">Trastero</option>
                                </select>
                            </div>
                            <div>
                                <label className="block text-sm font-medium text-slate-700 mb-1">Propietario</label>
                                <select
                                    className="w-full px-4 py-2 rounded-lg border border-slate-300 focus:ring-2 focus:ring-primary outline-none"
                                    value={formData.propietarioId}
                                    onChange={e => setFormData({ ...formData, propietarioId: Number(e.target.value) })}
                                >
                                    <option value={0}>Seleccionar propietario...</option>
                                    {owners.map(o => (
                                        <option key={o.id} value={o.id}>{o.nombre} {o.apellidos}</option>
                                    ))}
                                </select>
                            </div>

                            <div>
                                <label className="block text-sm font-medium text-slate-700 mb-1">Bloque</label>
                                <input
                                    type="text"
                                    value={formData.bloque || ''}
                                    onChange={e => setFormData({ ...formData, bloque: e.target.value })}
                                    className="w-full px-4 py-2 rounded-lg border border-slate-300 focus:ring-2 focus:ring-primary outline-none"
                                    placeholder="Ej. 1"
                                />
                            </div>
                            <div>
                                <label className="block text-sm font-medium text-slate-700 mb-1">Piso</label>
                                <input
                                    required
                                    type="text"
                                    value={formData.piso || ''}
                                    onChange={e => setFormData({ ...formData, piso: e.target.value })}
                                    className="w-full px-4 py-2 rounded-lg border border-slate-300 focus:ring-2 focus:ring-primary outline-none"
                                    placeholder="Ej. 3"
                                />
                            </div>

                            <div>
                                <label className="block text-sm font-medium text-slate-700 mb-1">Puerta</label>
                                <input
                                    required
                                    type="text"
                                    value={formData.puerta || ''}
                                    onChange={e => setFormData({ ...formData, puerta: e.target.value })}
                                    className="w-full px-4 py-2 rounded-lg border border-slate-300 focus:ring-2 focus:ring-primary outline-none"
                                    placeholder="Ej. A"
                                />
                            </div>
                            <div>
                                <label className="block text-sm font-medium text-slate-700 mb-1">Superficie (m²)</label>
                                <input
                                    required
                                    type="number"
                                    min="0"
                                    value={formData.metrosCuadrados || ''}
                                    onChange={e => setFormData({ ...formData, metrosCuadrados: Number(e.target.value) })}
                                    className="w-full px-4 py-2 rounded-lg border border-slate-300 focus:ring-2 focus:ring-primary outline-none"
                                />
                            </div>

                            <div>
                                <label className="block text-sm font-medium text-slate-700 mb-1">Coeficiente (%)</label>
                                <input
                                    required
                                    type="number"
                                    min="0"
                                    step="0.01"
                                    value={formData.coeficiente || ''}
                                    onChange={e => setFormData({ ...formData, coeficiente: Number(e.target.value) })}
                                    className="w-full px-4 py-2 rounded-lg border border-slate-300 focus:ring-2 focus:ring-primary outline-none"
                                />
                            </div>

                            <div className="md:col-span-2 pt-4 flex justify-end gap-3 border-t border-slate-100 mt-2">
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
                                    {editingProperty ? 'Guardar Cambios' : 'Crear Propiedad'}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </div>
    );
};

export default PropertyList;
