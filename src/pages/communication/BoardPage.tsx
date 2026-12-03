import React, { useState } from 'react';
import { useData } from '../../context/DataContext';
import { useToast } from '../../context/ToastContext';
import { Card } from '../../components/ui/Card';
import { Badge } from '../../components/ui/Badge';
import { Bell, Plus, Pin, X } from 'lucide-react';
import { format } from 'date-fns';
import { es } from 'date-fns/locale';
import type { Announcement } from '../../types';

const BoardPage = () => {
    const { announcements, currentUser, addAnnouncement } = useData();
    const { addToast } = useToast();
    const userRole = (currentUser?.role || (currentUser as any)?.rol || '').toLowerCase();
    const canPost = userRole === 'admin' || userRole === 'presidente';

    console.log('=== BOARD PAGE ===');
    console.log('Anuncios:', announcements);
    console.log('Usuario:', currentUser);

    const [isModalOpen, setIsModalOpen] = useState(false);
    const [selectedAnnouncement, setSelectedAnnouncement] = useState<Announcement | null>(null);
    const [formData, setFormData] = useState({
        titulo: '',
        contenido: '',
        importancia: 'normal'
    });

    const [isSubmitting, setIsSubmitting] = useState(false);

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (isSubmitting) return;
        setIsSubmitting(true);
        try {
            await addAnnouncement({
                ...formData,
                importancia: formData.importancia as any
            });
            addToast("Anuncio publicado correctamente", 'success');
            setIsModalOpen(false);
            setFormData({ titulo: '', contenido: '', importancia: 'normal' });
        } catch (err) {
            console.error('Error al publicar anuncio:', err);
            addToast("Error al publicar el anuncio", 'error');
        } finally {
            setIsSubmitting(false);
        }
    };

    return (
        <div className="space-y-6 relative">
            <div className="flex justify-between items-center">
                <div>
                    <h1 className="text-2xl font-bold text-slate-900">Tablón de Anuncios</h1>
                    <p className="text-slate-500">Noticias y comunicados oficiales</p>
                </div>
                {canPost && (
                    <button
                        onClick={() => setIsModalOpen(true)}
                        className="px-4 py-2 bg-primary text-white rounded-lg hover:bg-blue-600 transition-colors flex items-center shadow-lg shadow-blue-500/30"
                    >
                        <Plus className="w-5 h-5 mr-2" /> Nuevo Anuncio
                    </button>
                )}
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <div className="md:col-span-2 space-y-6">
                    {announcements.length === 0 ? (
                        <div className="text-center py-12 bg-white rounded-xl border border-slate-200 border-dashed">
                            <div className="bg-slate-50 w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-4">
                                <Bell className="w-8 h-8 text-slate-400" />
                            </div>
                            <h3 className="text-lg font-medium text-slate-900">No hay anuncios publicados</h3>
                            <p className="text-slate-500 mt-1">Los comunicados oficiales aparecerán aquí.</p>
                        </div>
                    ) : (
                        announcements.map((ad: any) => (
                            <Card key={ad.id} className="border-l-4 border-l-primary hover:shadow-md transition-shadow">
                                <div className="flex justify-between items-start mb-4">
                                    <div>
                                        <div className="flex items-center gap-2 mb-1">
                                            <Badge variant={ad.importancia === 'urgente' ? 'danger' : ad.importancia === 'importante' ? 'warning' : 'info'}>
                                                {ad.importancia.toUpperCase()}
                                            </Badge>
                                            <span className="text-xs text-slate-400">
                                                {format(new Date(ad.fecha || ad.fecha_creacion || new Date()), 'PPP', { locale: es })}
                                            </span>
                                        </div>
                                        <h2 className="text-xl font-bold text-slate-800">{ad.titulo}</h2>
                                    </div>
                                    {ad.importancia === 'urgente' && <Pin className="w-5 h-5 text-red-500 transform rotate-45" />}
                                </div>
                                <div className="prose prose-slate max-w-none">
                                    <p className="text-slate-600 whitespace-pre-wrap line-clamp-3">{ad.contenido}</p>
                                </div>
                                <div className="mt-4 pt-4 border-t border-slate-100 flex items-center justify-between">
                                    <div className="text-sm text-slate-500">
                                        Publicado por <span className="font-medium text-slate-700">La Administración</span>
                                    </div>
                                    <button
                                        onClick={() => setSelectedAnnouncement(ad)}
                                        className="text-primary hover:underline text-sm font-medium"
                                    >
                                        Leer más
                                    </button>
                                </div>
                            </Card>
                        )))}
                </div>

                <div className="space-y-6">
                    <Card title="Información">
                        <div className="p-4 bg-blue-50 rounded-lg border border-blue-100 mb-4">
                            <h4 className="font-semibold text-blue-800 mb-2 flex items-center">
                                <Bell className="w-4 h-4 mr-2" /> Suscripción
                            </h4>
                            <p className="text-sm text-blue-700">Recibe notificaciones inmediatas de anuncios urgentes en tu email.</p>
                        </div>
                    </Card>
                </div>
            </div>

            {/* Create Modal */}
            {isModalOpen && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm animate-in fade-in duration-200">
                    <div className="bg-white rounded-xl shadow-2xl w-full max-w-lg overflow-hidden animate-in zoom-in-95 duration-200">
                        <div className="px-6 py-4 border-b border-slate-100 flex justify-between items-center bg-slate-50/50">
                            <h3 className="font-bold text-lg text-slate-800">Nuevo Anuncio</h3>
                            <button onClick={() => setIsModalOpen(false)} className="text-slate-400 hover:text-slate-600">
                                <X className="w-5 h-5" />
                            </button>
                        </div>
                        <form onSubmit={handleSubmit} className="p-6 space-y-4">
                            <div>
                                <label className="block text-sm font-medium text-slate-700 mb-1">Título</label>
                                <input
                                    required
                                    type="text"
                                    value={formData.titulo}
                                    onChange={e => setFormData({ ...formData, titulo: e.target.value })}
                                    className="w-full px-4 py-2 rounded-lg border border-slate-300 focus:ring-2 focus:ring-primary outline-none"
                                    placeholder="Resumen del anuncio"
                                />
                            </div>
                            <div>
                                <label className="block text-sm font-medium text-slate-700 mb-1">Importancia</label>
                                <select
                                    className="w-full px-4 py-2 rounded-lg border border-slate-300 focus:ring-2 focus:ring-primary outline-none"
                                    value={formData.importancia}
                                    onChange={e => setFormData({ ...formData, importancia: e.target.value })}
                                >
                                    <option value="normal">Normal - Informativo</option>
                                    <option value="importante">Importante - Requiere atención</option>
                                    <option value="urgente">Urgente - Acción inmediata</option>
                                </select>
                            </div>
                            <div>
                                <label className="block text-sm font-medium text-slate-700 mb-1">Contenido</label>
                                <textarea
                                    required
                                    rows={5}
                                    value={formData.contenido}
                                    onChange={e => setFormData({ ...formData, contenido: e.target.value })}
                                    className="w-full px-4 py-2 rounded-lg border border-slate-300 focus:ring-2 focus:ring-primary outline-none resize-none"
                                    placeholder="Escribe aquí el contenido completo del anuncio..."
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
                                    disabled={isSubmitting}
                                    className="px-6 py-2 bg-primary text-white font-medium rounded-lg hover:bg-blue-600 shadow-md shadow-blue-500/20 disabled:opacity-50 flex items-center"
                                >
                                    {isSubmitting && <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>}
                                    Publicar
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            {/* Read More Modal */}
            {selectedAnnouncement && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm animate-in fade-in duration-200">
                    <div className="bg-white rounded-xl shadow-2xl w-full max-w-2xl overflow-hidden animate-in zoom-in-95 duration-200">
                        <div className="bg-slate-50 px-6 py-4 border-b border-slate-100 flex justify-between items-start">
                            <div>
                                <div className="flex items-center gap-2 mb-2">
                                    <Badge variant={selectedAnnouncement.importancia === 'urgente' ? 'danger' : selectedAnnouncement.importancia === 'importante' ? 'warning' : 'info'}>
                                        {selectedAnnouncement.importancia.toUpperCase()}
                                    </Badge>
                                    <span className="text-sm text-slate-500">
                                        {format(new Date(selectedAnnouncement.fecha || (selectedAnnouncement as any).fecha_creacion || new Date()), 'PPP', { locale: es })}
                                    </span>
                                </div>
                                <h3 className="text-xl font-bold text-slate-900">{selectedAnnouncement.titulo}</h3>
                            </div>
                            <button onClick={() => setSelectedAnnouncement(null)} className="text-slate-400 hover:text-slate-600 p-1">
                                <X className="w-6 h-6" />
                            </button>
                        </div>
                        <div className="p-8 max-h-[70vh] overflow-y-auto">
                            <div className="prose prose-slate max-w-none">
                                <p className="text-slate-700 whitespace-pre-wrap text-lg leading-relaxed">{selectedAnnouncement.contenido}</p>
                            </div>
                        </div>
                        <div className="bg-slate-50 px-6 py-4 border-t border-slate-100 flex justify-end">
                            <button
                                onClick={() => setSelectedAnnouncement(null)}
                                className="px-4 py-2 bg-white border border-slate-300 shadow-sm text-slate-700 font-medium rounded-lg hover:bg-slate-50 transition-colors"
                            >
                                Cerrar
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

export default BoardPage;
