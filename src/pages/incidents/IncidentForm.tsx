import React, { useState } from 'react';
import { useData } from '../../context/DataContext';
import { Card } from '../../components/ui/Card';
import { useNavigate } from 'react-router-dom';
import { Camera } from 'lucide-react';

const IncidentForm = () => {
    const { addIncident, currentUser } = useData();
    const navigate = useNavigate();

    const [formData, setFormData] = useState({
        titulo: '',
        descripcion: '',
        categoria: 'general',
        prioridad: 'media',
        ubicacion: ''
    });

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        addIncident({
            ...formData,
            prioridad: formData.prioridad as any, // Cast for demo
            categoria: formData.categoria as any,
            propietarioId: currentUser?.propietarioId || 0,
            creado_por_id: currentUser?.id,
            creado_por_nombre: currentUser?.name || currentUser?.nombre,
            creado_por_rol: currentUser?.role || currentUser?.rol
        });
        navigate('/incidencias');
    };

    return (
        <div className="max-w-3xl mx-auto space-y-6">
            <h1 className="text-2xl font-bold text-slate-900">Nueva Incidencia</h1>

            <form onSubmit={handleSubmit}>
                <Card>
                    <div className="space-y-6">
                        <div>
                            <label className="block text-sm font-medium text-slate-700 mb-2">Título del problema</label>
                            <input
                                required
                                type="text"
                                className="w-full px-4 py-2 rounded-lg border border-slate-300 focus:ring-2 focus:ring-primary focus:border-primary outline-none"
                                placeholder="Ej: Luz fundida en el 2º piso"
                                value={formData.titulo}
                                onChange={e => setFormData({ ...formData, titulo: e.target.value })}
                            />
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                            <div>
                                <label className="block text-sm font-medium text-slate-700 mb-2">Categoría</label>
                                <select
                                    className="w-full px-4 py-2 rounded-lg border border-slate-300 focus:ring-2 focus:ring-primary outline-none"
                                    value={formData.categoria}
                                    onChange={e => setFormData({ ...formData, categoria: e.target.value })}
                                >
                                    <option value="electricidad">Electricidad</option>
                                    <option value="fontaneria">Fontanería</option>
                                    <option value="ascensor">Ascensor</option>
                                    <option value="limpieza">Limpieza</option>
                                    <option value="porteria">Portería</option>
                                    <option value="otros">Otros</option>
                                </select>
                            </div>
                            <div>
                                <label className="block text-sm font-medium text-slate-700 mb-2">Ubicación</label>
                                <input
                                    type="text"
                                    className="w-full px-4 py-2 rounded-lg border border-slate-300 focus:ring-2 focus:ring-primary outline-none"
                                    placeholder="Ej: Rellano escalera A"
                                    value={formData.ubicacion}
                                    onChange={e => setFormData({ ...formData, ubicacion: e.target.value })}
                                />
                            </div>
                        </div>

                        <div>
                            <label className="block text-sm font-medium text-slate-700 mb-2">Descripción Detallada</label>
                            <textarea
                                required
                                rows={4}
                                className="w-full px-4 py-2 rounded-lg border border-slate-300 focus:ring-2 focus:ring-primary outline-none"
                                placeholder="Describa el problema con el mayor detalle posible..."
                                value={formData.descripcion}
                                onChange={e => setFormData({ ...formData, descripcion: e.target.value })}
                            />
                        </div>

                        <div>
                            <label className="block text-sm font-medium text-slate-700 mb-2">Fotos (Opcional)</label>
                            <div className="border-2 border-dashed border-slate-300 rounded-lg p-8 flex flex-col items-center justify-center text-slate-500 hover:border-primary hover:bg-slate-50 transition-all cursor-pointer">
                                <Camera className="w-8 h-8 mb-2" />
                                <span className="text-sm">Haga clic para subir fotos o arrastre aquí</span>
                            </div>
                        </div>
                    </div>

                    <div className="mt-8 flex justify-end gap-3 pt-6 border-t border-slate-100">
                        <button
                            type="button"
                            onClick={() => navigate('/incidencias')}
                            className="px-6 py-2 rounded-lg border border-slate-300 text-slate-700 font-medium hover:bg-slate-50"
                        >
                            Cancelar
                        </button>
                        <button
                            type="submit"
                            className="px-6 py-2 rounded-lg bg-primary text-white font-medium hover:bg-blue-600 shadow-lg shadow-blue-500/30"
                        >
                            Crear Incidencia
                        </button>
                    </div>
                </Card>
            </form>
        </div>
    );
};

export default IncidentForm;
