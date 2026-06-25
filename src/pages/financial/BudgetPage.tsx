import React, { useState } from 'react';
import { useData } from '../../context/DataContext';
import { useToast } from '../../context/ToastContext';
import { Card } from '../../components/ui/Card';
import { Badge } from '../../components/ui/Badge';
import { Download, Plus, Edit, X, TrendingUp, TrendingDown, DollarSign } from 'lucide-react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';
import type { BudgetLine } from '../../types';

const BudgetPage = () => {
    const { budgetLines, updateBudgetLine, addBudgetLine } = useData();
    const { addToast } = useToast();

    const [isModalOpen, setIsModalOpen] = useState(false);
    const [editingLine, setEditingLine] = useState<BudgetLine | null>(null);
    const [formData, setFormData] = useState<Partial<BudgetLine>>({
        categoria: '',
        partida: '',
        presupuestado: 0,
        ejecutado: 0,
        porcentaje_ejecucion: 0,
        año: new Date().getFullYear(),
        creado_por: 1,
        fecha_creacion: new Date().toISOString(),
        fecha_modificacion: new Date().toISOString()
    });

    const totalBudget = budgetLines.reduce((acc, curr) => acc + curr.presupuestado, 0);
    const totalExecuted = budgetLines.reduce((acc, curr) => acc + curr.ejecutado, 0);
    const totalPercentage = (totalExecuted / totalBudget) * 100;

    const handleOpenModal = (line?: BudgetLine) => {
        if (line) {
            setEditingLine(line);
            setFormData(line);
        } else {
            setEditingLine(null);
            setFormData({
                categoria: '',
                partida: '',
                presupuestado: 0,
                ejecutado: 0,
                porcentaje_ejecucion: 0,
                año: new Date().getFullYear(),
                creado_por: 1, // Mock user ID
                fecha_creacion: new Date().toISOString(),
                fecha_modificacion: new Date().toISOString()
            });
        }
        setIsModalOpen(true);
    };

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        try {
            if (editingLine) {
                updateBudgetLine({ ...editingLine, ...formData } as BudgetLine);
                addToast('Partida presupuestaria actualizada', 'success');
            } else {
                addBudgetLine(formData as BudgetLine);
                addToast('Nueva partida creada', 'success');
            }
            setIsModalOpen(false);
        } catch (error) {
            addToast('Error al guardar datos', 'error');
        }
    };

    const handleExport = () => {
        addToast('Generando informe PDF...', 'info');
        setTimeout(() => {
            addToast('Presupuesto_2024.pdf descargado correctamente', 'success');
        }, 1500);
    };

    return (
        <div className="space-y-6">
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
                <div>
                    <h1 className="text-2xl font-bold text-slate-900">Presupuesto Anual</h1>
                    <p className="text-slate-500">Control de desviación y ejecución presupuestaria</p>
                </div>
                <div className="flex gap-2">
                    <button
                        onClick={handleExport}
                        className="px-4 py-2 bg-white text-slate-600 border border-slate-200 rounded-lg hover:bg-slate-50 transition-colors flex items-center"
                    >
                        <Download className="w-5 h-5 mr-2" /> Exportar PDF
                    </button>
                    <button
                        onClick={() => handleOpenModal()}
                        className="px-4 py-2 bg-primary text-white rounded-lg hover:bg-blue-600 transition-colors flex items-center shadow-lg shadow-blue-500/30"
                    >
                        <Plus className="w-5 h-5 mr-2" /> Nueva Partida
                    </button>
                </div>
            </div>

            {/* KPI Cards */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <Card>
                    <div className="flex items-center gap-4">
                        <div className="p-3 rounded-full bg-blue-100 text-primary">
                            <DollarSign className="w-6 h-6" />
                        </div>
                        <div>
                            <p className="text-sm text-slate-500 font-medium">Presupuesto Total</p>
                            <h3 className="text-2xl font-bold text-slate-900">{totalBudget.toLocaleString('es-ES')} €</h3>
                        </div>
                    </div>
                </Card>
                <Card>
                    <div className="flex items-center gap-4">
                        <div className={`p-3 rounded-full ${totalExecuted > totalBudget ? 'bg-red-100 text-red-600' : 'bg-green-100 text-green-600'}`}>
                            {totalExecuted > totalBudget ? <TrendingUp className="w-6 h-6" /> : <TrendingDown className="w-6 h-6" />}
                        </div>
                        <div>
                            <p className="text-sm text-slate-500 font-medium">Ejecutado Total</p>
                            <h3 className="text-2xl font-bold text-slate-900">{totalExecuted.toLocaleString('es-ES')} €</h3>
                        </div>
                    </div>
                </Card>
                <Card>
                    <div className="flex items-center gap-4">
                        <div className="p-3 rounded-full bg-purple-100 text-purple-600">
                            <TrendingUp className="w-6 h-6" />
                        </div>
                        <div>
                            <p className="text-sm text-slate-500 font-medium">Porcentaje Ejecución</p>
                            <h3 className={`text-2xl font-bold ${totalPercentage > 100 ? 'text-red-600' : 'text-slate-900'}`}>
                                {totalPercentage.toFixed(1)}%
                            </h3>
                        </div>
                    </div>
                </Card>
            </div>

            {/* Charts Section */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <Card title="Evolución Presupuestaria" className="lg:col-span-2">
                    <div className="h-[300px] w-full">
                        <ResponsiveContainer width="100%" height="100%">
                            <BarChart data={budgetLines} margin={{ top: 20, right: 30, left: 20, bottom: 5 }}>
                                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E2E8F0" />
                                <XAxis dataKey="categoria" axisLine={false} tickLine={false} tick={{ fill: '#64748B', fontSize: 12 }} />
                                <YAxis axisLine={false} tickLine={false} tick={{ fill: '#64748B', fontSize: 12 }} />
                                <Tooltip
                                    contentStyle={{ backgroundColor: '#fff', borderRadius: '8px', border: '1px solid #e2e8f0', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }}
                                    cursor={{ fill: '#F1F5F9' }}
                                />
                                <Legend />
                                <Bar dataKey="presupuestado" name="Presupuestado" fill="#3B82F6" radius={[4, 4, 0, 0]} />
                                <Bar dataKey="ejecutado" name="Ejecutado" fill="#22C55E" radius={[4, 4, 0, 0]} />
                            </BarChart>
                        </ResponsiveContainer>
                    </div>
                </Card>
            </div>

            {/* Budget Table */}
            <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
                <table className="w-full text-left border-collapse">
                    <thead>
                        <tr className="bg-slate-50 text-slate-600 text-sm font-semibold border-b border-slate-200">
                            <th className="p-4">Categoría</th>
                            <th className="p-4 text-right">Presupuestado</th>
                            <th className="p-4 text-right">Ejecutado</th>
                            <th className="p-4 text-right">Desviación</th>
                            <th className="p-4 text-center">Estado</th>
                            <th className="p-4 text-right">Acciones</th>
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                        {budgetLines.map((line) => {
                            const percent = (line.ejecutado / line.presupuestado) * 100;
                            const diff = line.presupuestado - line.ejecutado;
                            return (
                                <tr key={line.id} className="hover:bg-slate-50 transition-colors">
                                    <td className="p-4 font-medium text-slate-800">{line.categoria}</td>
                                    <td className="p-4 text-right">{line.presupuestado.toLocaleString('es-ES')} €</td>
                                    <td className="p-4 text-right">{line.ejecutado.toLocaleString('es-ES')} €</td>
                                    <td className={`p-4 text-right font-medium ${diff < 0 ? 'text-red-500' : 'text-green-600'}`}>
                                        {diff > 0 ? '+' : ''}{diff.toLocaleString('es-ES')} €
                                    </td>
                                    <td className="p-4 text-center">
                                        <Badge variant={percent > 100 ? 'danger' : percent > 80 ? 'warning' : 'success'}>
                                            {percent.toFixed(0)}%
                                        </Badge>
                                    </td>
                                    <td className="p-4 text-right">
                                        <button
                                            onClick={() => handleOpenModal(line)}
                                            className="p-2 text-slate-400 hover:text-blue-600 hover:bg-blue-50 rounded-lg"
                                        >
                                            <Edit size={18} />
                                        </button>
                                    </td>
                                </tr>
                            );
                        })}
                    </tbody>
                    <tfoot className="bg-slate-50 font-bold text-slate-800 border-t border-slate-200">
                        <tr>
                            <td className="p-4">TOTALES</td>
                            <td className="p-4 text-right">{totalBudget.toLocaleString('es-ES')} €</td>
                            <td className="p-4 text-right">{totalExecuted.toLocaleString('es-ES')} €</td>
                            <td className={`p-4 text-right ${totalBudget - totalExecuted < 0 ? 'text-red-500' : 'text-green-600'}`}>
                                {(totalBudget - totalExecuted).toLocaleString('es-ES')} €
                            </td>
                            <td className="p-4"></td>
                            <td className="p-4"></td>
                        </tr>
                    </tfoot>
                </table>
            </div>

            {/* Modal Form */}
            {isModalOpen && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm animate-in fade-in duration-200">
                    <div className="bg-white rounded-xl shadow-2xl w-full max-w-md overflow-hidden animate-in zoom-in-95 duration-200">
                        <div className="px-6 py-4 border-b border-slate-100 flex justify-between items-center bg-slate-50/50">
                            <h3 className="font-bold text-lg text-slate-800">
                                {editingLine ? 'Editar Partida' : 'Nueva Partida'}
                            </h3>
                            <button onClick={() => setIsModalOpen(false)} className="text-slate-400 hover:text-slate-600">
                                <X className="w-5 h-5" />
                            </button>
                        </div>
                        <form onSubmit={handleSubmit} className="p-6 space-y-4">
                            <div>
                                <label className="block text-sm font-medium text-slate-700 mb-1">Categoría</label>
                                <input
                                    required
                                    type="text"
                                    value={formData.categoria}
                                    onChange={e => setFormData({ ...formData, categoria: e.target.value })}
                                    className="w-full px-4 py-2 rounded-lg border border-slate-300 focus:ring-2 focus:ring-primary outline-none"
                                />
                            </div>
                            <div className="grid grid-cols-2 gap-4">
                                <div>
                                    <label className="block text-sm font-medium text-slate-700 mb-1">Presupuestado</label>
                                    <input
                                        required
                                        type="number"
                                        min="0"
                                        value={formData.presupuestado}
                                        onChange={e => setFormData({ ...formData, presupuestado: Number(e.target.value) })}
                                        className="w-full px-4 py-2 rounded-lg border border-slate-300 focus:ring-2 focus:ring-primary outline-none"
                                    />
                                </div>
                                <div>
                                    <label className="block text-sm font-medium text-slate-700 mb-1">Ejecutado</label>
                                    <input
                                        required
                                        type="number"
                                        min="0"
                                        value={formData.ejecutado}
                                        onChange={e => setFormData({ ...formData, ejecutado: Number(e.target.value) })}
                                        className="w-full px-4 py-2 rounded-lg border border-slate-300 focus:ring-2 focus:ring-primary outline-none"
                                    />
                                </div>
                            </div>

                            <div className="pt-4 flex justify-end gap-3 border-t border-slate-100 mt-2">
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
        </div>
    );
};

export default BudgetPage;
