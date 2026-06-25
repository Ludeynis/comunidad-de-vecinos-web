import React, { useState } from 'react';
import { useData } from '../../context/DataContext';
import { useToast } from '../../context/ToastContext';
import { Card } from '../../components/ui/Card';
import { Folder, FileText, Download, Upload, Lock, Search, Trash2, X } from 'lucide-react';
import { format } from 'date-fns';
import { es } from 'date-fns/locale';
import { ConfirmationModal } from '../../components/ui/ConfirmationModal';

const DocumentsPage = () => {
    const { documents, currentUser, addDocument, deleteDocument } = useData();
    const { addToast } = useToast();

    // State
    const [selectedCategory, setSelectedCategory] = useState<string>('Todas');
    const [searchTerm, setSearchTerm] = useState('');
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [deleteId, setDeleteId] = useState<number | null>(null);
    const [files, setFiles] = useState<string | null>(null);

    // Form State
    const [formData, setFormData] = useState({
        nombre: '',
        categoria: 'Actas',
        acceso: 'publico' as 'publico' | 'admin' | 'presidente',
        descripcion: ''
    });

    // Filter Logic
    const visibleDocs = documents.filter(doc => {
        // Permission check
        const hasPermission =
            currentUser?.role === 'admin' ||
            (currentUser?.role === 'presidente' && doc.acceso !== 'admin') ||
            doc.acceso === 'publico';

        if (!hasPermission) return false;

        // Search check
        const matchesSearch = doc.nombre.toLowerCase().includes(searchTerm.toLowerCase());

        // Category check
        const matchesCategory = selectedCategory === 'Todas' || doc.categoria === selectedCategory;

        return matchesSearch && matchesCategory;
    });

    const categories = ['Todas', ...Array.from(new Set(documents.map(d => d.categoria)))];

    // Handlers
    const handleUpload = (e: React.FormEvent) => {
        e.preventDefault();

        if (!formData.nombre || !files) {
            addToast('Por favor, completa los campos y sube un archivo', 'error');
            return;
        }

        addDocument({
            nombre: formData.nombre,
            categoria: formData.categoria,
            fecha: new Date().toISOString(),
            tipo: (files.split('.').pop() || 'pdf') as 'pdf' | 'doc',
            url: '#', // Simulated URL
            acceso: formData.acceso,
            descripcion: formData.descripcion
        });

        addToast('Documento subido correctamente', 'success');
        setIsModalOpen(false);
        setFormData({
            nombre: '',
            categoria: 'Actas',
            acceso: 'publico',
            descripcion: ''
        });
        setFiles(null);
    };

    const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        if (e.target.files && e.target.files[0]) {
            setFiles(e.target.files[0].name);
        }
    };

    const confirmDelete = () => {
        if (deleteId) {
            deleteDocument(deleteId);
            addToast('Documento eliminado', 'success');
            setDeleteId(null);
        }
    };

    const handleDownload = (doc: any) => {
        // Simular archivo de texto
        const content = `Documento: ${doc.nombre}\nCategoría: ${doc.categoria}\nFecha: ${doc.fecha}\nTipo: ${doc.tipo}\nAcceso: ${doc.acceso}`;
        const blob = new Blob([content], { type: 'text/plain' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `${doc.nombre}.${doc.tipo === 'pdf' ? 'txt' : 'txt'}`; // Simulating txt download for demo
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
        addToast('Documento descargado correctamente', 'success');
    };

    return (
        <div className="flex flex-col md:flex-row gap-6 h-[calc(100vh-100px)]">
            {/* Sidebar Categories */}
            <div className="w-full md:w-64 flex-shrink-0">
                <Card className="h-full">
                    <h3 className="font-bold text-slate-800 mb-4 px-2">Carpetas</h3>
                    <nav className="space-y-1">
                        {categories.map(cat => (
                            <button
                                key={cat}
                                onClick={() => setSelectedCategory(cat)}
                                className={`w-full flex items-center px-3 py-2 rounded-lg text-sm font-medium transition-colors ${selectedCategory === cat
                                    ? 'bg-primary/10 text-primary'
                                    : 'text-slate-600 hover:bg-slate-50'
                                    }`}
                            >
                                <Folder className={`w-4 h-4 mr-3 ${selectedCategory === cat ? 'fill-current' : ''}`} />
                                <span className="capitalize">{cat}</span>
                                {cat !== 'Todas' && (
                                    <span className="ml-auto text-xs text-slate-400 bg-slate-100 px-1.5 py-0.5 rounded-full">
                                        {documents.filter(d => d.categoria === cat).length}
                                    </span>
                                )}
                            </button>
                        ))}
                    </nav>
                </Card>
            </div>

            {/* Main Content */}
            <div className="flex-1 flex flex-col space-y-6 overflow-hidden">
                <div className="flex justify-between items-center">
                    <div>
                        <h1 className="text-2xl font-bold text-slate-900">Documentación</h1>
                        <p className="text-slate-500">Archivo digital de la comunidad</p>
                    </div>
                    {currentUser?.role === 'admin' && (
                        <button
                            onClick={() => setIsModalOpen(true)}
                            className="px-4 py-2 bg-primary text-white rounded-lg hover:bg-blue-600 transition-colors flex items-center shadow-lg shadow-blue-500/30"
                        >
                            <Upload className="w-5 h-5 mr-2" /> Subir Documento
                        </button>
                    )}
                </div>

                {/* Search Bar */}
                <div className="relative">
                    <Search className="w-5 h-5 absolute left-3 top-2.5 text-slate-400" />
                    <input
                        type="text"
                        placeholder="Buscar documentos..."
                        className="w-full pl-10 pr-4 py-2 rounded-lg border border-slate-200 outline-none focus:ring-2 focus:ring-primary/50 bg-white"
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                    />
                </div>

                {/* Documents List */}
                <Card className="flex-1 overflow-y-auto">
                    <div className="space-y-1">
                        {visibleDocs.length === 0 ? (
                            <div className="text-center py-12 text-slate-500">
                                <p>No se encontraron documentos en esta categoría.</p>
                            </div>
                        ) : (
                            visibleDocs.map((doc) => (
                                <div key={doc.id} className="flex items-center justify-between p-3 hover:bg-slate-50 rounded-lg group transition-colors border-b border-slate-50 last:border-0">
                                    <div className="flex items-center flex-1 min-w-0">
                                        <div className="bg-slate-100 p-2.5 rounded-lg mr-4 text-slate-500 group-hover:bg-white group-hover:text-primary transition-colors shadow-sm">
                                            <FileText className="w-5 h-5" />
                                        </div>
                                        <div className="min-w-0">
                                            <h4 className="font-medium text-slate-800 truncate pr-4">{doc.nombre}</h4>
                                            <div className="flex items-center text-xs text-slate-500 mt-0.5 space-x-2">
                                                <span className="capitalize bg-slate-100 px-1.5 py-0.5 rounded">{doc.categoria}</span>
                                                <span>•</span>
                                                <span>{format(new Date(doc.fecha), 'd MMM yyyy', { locale: es })}</span>
                                                {doc.acceso !== 'publico' && (
                                                    <span className="flex items-center text-amber-600 bg-amber-50 px-1.5 py-0.5 rounded">
                                                        <Lock className="w-3 h-3 mr-1" /> {doc.acceso}
                                                    </span>
                                                )}
                                            </div>
                                        </div>
                                    </div>
                                    <div className="flex items-center gap-2">
                                        <button
                                            onClick={() => handleDownload(doc)}
                                            className="p-2 text-slate-400 hover:text-primary hover:bg-blue-50 rounded-lg transition-colors" title="Descargar">
                                            <Download className="w-5 h-5" />
                                        </button>
                                        {currentUser?.role === 'admin' && (
                                            <button
                                                onClick={() => setDeleteId(doc.id)}
                                                className="p-2 text-slate-400 hover:text-red-500 hover:bg-red-50 rounded-lg transition-colors"
                                                title="Eliminar"
                                            >
                                                <Trash2 className="w-5 h-5" />
                                            </button>
                                        )}
                                    </div>
                                </div>
                            ))
                        )}
                    </div>
                </Card>
            </div>

            {/* Upload Modal */}
            {isModalOpen && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm animate-in fade-in duration-200">
                    <div className="bg-white rounded-xl shadow-2xl w-full max-w-lg overflow-hidden animate-in zoom-in-95 duration-200">
                        <div className="px-6 py-4 border-b border-slate-100 flex justify-between items-center bg-slate-50/50">
                            <h3 className="font-bold text-lg text-slate-800">Subir Nuevo Documento</h3>
                            <button onClick={() => setIsModalOpen(false)} className="text-slate-400 hover:text-slate-600">
                                <X className="w-5 h-5" />
                            </button>
                        </div>

                        <form onSubmit={handleUpload} className="p-6 space-y-4">
                            <div>
                                <label className="block text-sm font-medium text-slate-700 mb-1">Nombre del Documento</label>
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
                                    <label className="block text-sm font-medium text-slate-700 mb-1">Categoría</label>
                                    <select
                                        value={formData.categoria}
                                        onChange={e => setFormData({ ...formData, categoria: e.target.value })}
                                        className="w-full px-4 py-2 rounded-lg border border-slate-300 focus:ring-2 focus:ring-primary outline-none"
                                    >
                                        <option value="Actas">Actas</option>
                                        <option value="Estatutos">Estatutos</option>
                                        <option value="Contratos">Contratos</option>
                                        <option value="Presupuestos">Presupuestos</option>
                                        <option value="Informes">Informes</option>
                                        <option value="Otros">Otros</option>
                                    </select>
                                </div>
                                <div>
                                    <label className="block text-sm font-medium text-slate-700 mb-1">Acceso</label>
                                    <select
                                        value={formData.acceso}
                                        onChange={e => setFormData({ ...formData, acceso: e.target.value as any })}
                                        className="w-full px-4 py-2 rounded-lg border border-slate-300 focus:ring-2 focus:ring-primary outline-none"
                                    >
                                        <option value="publico">Público (Todos)</option>
                                        <option value="privado">Solo Propietarios</option>
                                        <option value="presidente">Presidente/Admin</option>
                                    </select>
                                </div>
                            </div>

                            <div>
                                <label className="block text-sm font-medium text-slate-700 mb-1">Descripción (Opcional)</label>
                                <input
                                    type="text"
                                    value={formData.descripcion}
                                    onChange={e => setFormData({ ...formData, descripcion: e.target.value })}
                                    className="w-full px-4 py-2 rounded-lg border border-slate-300 focus:ring-2 focus:ring-primary outline-none"
                                />
                            </div>

                            <div>
                                <label className="block text-sm font-medium text-slate-700 mb-1">Archivo</label>
                                <div className="border-2 border-dashed border-slate-300 rounded-lg p-6 text-center hover:bg-slate-50 transition-colors cursor-pointer relative">
                                    <input
                                        type="file"
                                        className="absolute inset-0 opacity-0 cursor-pointer"
                                        onChange={handleFileChange}
                                        required
                                    />
                                    <Upload className="w-8 h-8 text-slate-400 mx-auto mb-2" />
                                    <p className="text-sm text-slate-500">
                                        {files ? <span className="text-primary font-medium">{files}</span> : "Haz clic para seleccionar un archivo"}
                                    </p>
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
                                    Subir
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
                title="Eliminar Documento"
                message="¿Estás seguro de que quieres eliminar este documento? Esta acción no se puede deshacer."
                confirmText="Eliminar"
                variant="danger"
            />
        </div>
    );
};

export default DocumentsPage;
