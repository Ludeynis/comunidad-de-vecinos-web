import React, { useState } from 'react';
import { useData } from '../../context/DataContext';
import { Card } from '../../components/ui/Card';
import { Badge } from '../../components/ui/Badge';
import { useToast } from '../../context/ToastContext';
import { Plus, FileText, X, Save, Upload } from 'lucide-react';
import { format } from 'date-fns';
import { es } from 'date-fns/locale';
import type { Expense } from '../../types';

const ExpensesPage = () => {
    const { expenses, currentUser, addExpense, providers } = useData();
    const { addToast } = useToast();
    const isAdmin = currentUser?.role === 'admin' || currentUser?.role === 'presidente';

    // Modal State
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [formData, setFormData] = useState<Partial<Expense>>({
        fecha: new Date().toISOString().split('T')[0],
        concepto: '',
        categoria: 'Mantenimiento',
        tipo: 'ordinario',
        importe: 0,
        proveedor: '',
        pagado: false,
        metodoPago: 'transferencia',
        numeroFactura: ''
    });

    const [files, setFiles] = useState<string | null>(null);

    const handleSave = (e: React.FormEvent) => {
        e.preventDefault();

        if (!formData.concepto || !formData.importe || formData.importe <= 0) {
            addToast('Por favor, completa los campos obligatorios', 'error');
            return;
        }

        addExpense({
            fecha: formData.fecha || new Date().toISOString(),
            concepto: formData.concepto!,
            categoria: formData.categoria!,
            importe: formData.importe!,
            proveedor: formData.proveedor,
            tipo: formData.tipo,
            pagado: formData.pagado,
            fechaPago: formData.pagado ? formData.fechaPago : undefined,
            metodoPago: formData.pagado ? formData.metodoPago : undefined,
            numeroFactura: formData.numeroFactura,
            facturaUrl: files || undefined
        });

        addToast('Gasto registrado correctamente', 'success');
        setIsModalOpen(false);
        setFormData({
            fecha: new Date().toISOString().split('T')[0],
            concepto: '',
            categoria: 'Mantenimiento',
            tipo: 'ordinario',
            importe: 0,
            proveedor: '',
            pagado: false,
            metodoPago: 'transferencia',
            numeroFactura: ''
        });
        setFiles(null);
    };

    const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        if (e.target.files && e.target.files[0]) {
            setFiles(e.target.files[0].name); // Simulando subida
            addToast(`Archivo adjuntado: ${e.target.files[0].name}`, 'info');
        }
    };

    if (!isAdmin) return <div className="p-8 text-center text-slate-500">No tienes permisos para ver esta sección.</div>;

    return (
        <div className="space-y-6">
            <div className="flex justify-between items-center">
                <div>
                    <h1 className="text-2xl font-bold text-slate-900">Gastos y Presupuestos</h1>
                    <p className="text-slate-500">Control de gastos de la comunidad</p>
                </div>
                <button
                    onClick={() => setIsModalOpen(true)}
                    className="px-4 py-2 bg-primary text-white rounded-lg hover:bg-blue-600 transition-colors flex items-center shadow-lg shadow-blue-500/30"
                >
                    <Plus className="w-5 h-5 mr-2" /> Registrar Gasto
                </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <Card className="bg-slate-800 text-white border-none">
                    <p className="text-slate-400 text-sm mb-1">Total Gastos (Año Actual)</p>
                    <h3 className="text-3xl font-bold">12.450,00 €</h3>
                </Card>
                <Card>
                    <p className="text-slate-500 text-sm mb-1">Presupuesto Ejecutado</p>
                    <h3 className="text-3xl font-bold text-slate-800">68%</h3>
                    <div className="w-full bg-slate-100 h-2 rounded-full mt-2">
                        <div className="bg-primary h-2 rounded-full" style={{ width: '68%' }}></div>
                    </div>
                </Card>
                <Card>
                    <p className="text-slate-500 text-sm mb-1">Próximo Vencimiento</p>
                    <h3 className="text-xl font-bold text-slate-800">Seguro Comunidad</h3>
                    <p className="text-sm text-red-500 font-medium">15 Ene 2026</p>
                </Card>
            </div>

            <Card className="overflow-hidden p-0" title="Histórico de Gastos">
                <div className="overflow-x-auto">
                    <table className="w-full text-sm text-left">
                        <thead className="bg-slate-50 text-slate-500 font-medium border-b border-slate-200">
                            <tr>
                                <th className="px-6 py-4">Fecha</th>
                                <th className="px-6 py-4">Concepto</th>
                                <th className="px-6 py-4">Categoría</th>
                                <th className="px-6 py-4">Proveedor</th>
                                <th className="px-6 py-4">Importe</th>
                                <th className="px-6 py-4">Factura</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                            {expenses.map((expense) => (
                                <tr key={expense.id} className="hover:bg-slate-50/50">
                                    <td className="px-6 py-4 text-slate-500">
                                        {format(new Date(expense.fecha), 'dd MMM yyyy', { locale: es })}
                                    </td>
                                    <td className="px-6 py-4 font-medium text-slate-800">
                                        {expense.concepto}
                                        {expense.tipo === 'extraordinario' && (
                                            <span className="ml-2 text-xs bg-amber-100 text-amber-700 px-2 py-0.5 rounded-full">Extra</span>
                                        )}
                                    </td>
                                    <td className="px-6 py-4">
                                        <Badge className="capitalize">{expense.categoria}</Badge>
                                    </td>
                                    <td className="px-6 py-4 text-slate-600">
                                        {expense.proveedor}
                                    </td>
                                    <td className="px-6 py-4 font-bold text-slate-700">
                                        {expense.importe.toFixed(2)} €
                                    </td>
                                    <td className="px-6 py-4">
                                        {expense.facturaUrl ? (
                                            <button className="text-primary hover:text-blue-700">
                                                <FileText className="w-5 h-5" />
                                            </button>
                                        ) : (
                                            <span className="text-slate-300">-</span>
                                        )}
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            </Card>

            {/* EXPENSE MODAL */}
            {isModalOpen && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm animate-in fade-in duration-200">
                    <div className="bg-white rounded-xl shadow-2xl w-full max-w-2xl max-h-[90vh] overflow-hidden flex flex-col animate-in zoom-in-95 duration-200">
                        <div className="px-6 py-4 border-b border-slate-100 flex justify-between items-center bg-slate-50/50 flex-shrink-0">
                            <h3 className="font-bold text-lg text-slate-800">Registrar Nuevo Gasto</h3>
                            <button onClick={() => setIsModalOpen(false)} className="text-slate-400 hover:text-slate-600">
                                <X className="w-5 h-5" />
                            </button>
                        </div>

                        <div className="flex-1 overflow-y-auto p-6">
                            <form onSubmit={handleSave} className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                <div className="md:col-span-2">
                                    <label className="text-sm font-medium text-slate-700 mb-1">Concepto <span className="text-red-500">*</span></label>
                                    <input
                                        type="text"
                                        required
                                        value={formData.concepto}
                                        onChange={e => setFormData({ ...formData, concepto: e.target.value })}
                                        className="w-full px-4 py-2 rounded-lg border border-slate-300 focus:ring-2 focus:ring-primary/20 outline-none"
                                    />
                                </div>

                                <div>
                                    <label className="text-sm font-medium text-slate-700 mb-1">Importe <span className="text-red-500">*</span></label>
                                    <input
                                        type="number"
                                        required
                                        min="0"
                                        step="0.01"
                                        value={formData.importe || ''}
                                        onChange={e => setFormData({ ...formData, importe: e.target.value === '' ? '' as any : Number(e.target.value) })}
                                        className="w-full px-4 py-2 rounded-lg border border-slate-300 focus:ring-2 focus:ring-primary/20 outline-none"
                                    />
                                </div>

                                <div>
                                    <label className="text-sm font-medium text-slate-700 mb-1">Fecha <span className="text-red-500">*</span></label>
                                    <input
                                        type="date"
                                        required
                                        value={formData.fecha}
                                        onChange={e => setFormData({ ...formData, fecha: e.target.value })}
                                        className="w-full px-4 py-2 rounded-lg border border-slate-300 focus:ring-2 focus:ring-primary/20 outline-none"
                                    />
                                </div>

                                <div>
                                    <label className="text-sm font-medium text-slate-700 mb-1">Categoría</label>
                                    <select
                                        value={formData.categoria}
                                        onChange={e => setFormData({ ...formData, categoria: e.target.value })}
                                        className="w-full px-4 py-2 rounded-lg border border-slate-300 focus:ring-2 focus:ring-primary/20 outline-none"
                                    >
                                        <option value="Mantenimiento">Mantenimiento</option>
                                        <option value="Servicios">Servicios</option>
                                        <option value="Seguros">Seguros</option>
                                        <option value="Reparaciones">Reparaciones</option>
                                        <option value="Limpieza">Limpieza</option>
                                        <option value="Administración">Administración</option>
                                        <option value="Suministros">Suministros</option>
                                        <option value="Otros">Otros</option>
                                    </select>
                                </div>

                                <div>
                                    <label className="text-sm font-medium text-slate-700 mb-1">Tipo de Gasto</label>
                                    <div className="flex gap-4 mt-2">
                                        <label className="flex items-center cursor-pointer">
                                            <input
                                                type="radio"
                                                name="tipo"
                                                value="ordinario"
                                                checked={formData.tipo === 'ordinario'}
                                                onChange={() => setFormData({ ...formData, tipo: 'ordinario' })}
                                                className="w-4 h-4 text-primary focus:ring-primary border-slate-300"
                                            />
                                            <span className="ml-2 text-slate-700">Ordinario</span>
                                        </label>
                                        <label className="flex items-center cursor-pointer">
                                            <input
                                                type="radio"
                                                name="tipo"
                                                value="extraordinario"
                                                checked={formData.tipo === 'extraordinario'}
                                                onChange={() => setFormData({ ...formData, tipo: 'extraordinario' })}
                                                className="w-4 h-4 text-primary focus:ring-primary border-slate-300"
                                            />
                                            <span className="ml-2 text-slate-700">Extraordinario</span>
                                        </label>
                                    </div>
                                </div>

                                <div>
                                    <label className="text-sm font-medium text-slate-700 mb-1">Proveedor</label>
                                    <select
                                        value={formData.proveedor}
                                        onChange={e => setFormData({ ...formData, proveedor: e.target.value })}
                                        className="w-full px-4 py-2 rounded-lg border border-slate-300 focus:ring-2 focus:ring-primary/20 outline-none"
                                    >
                                        <option value="">Seleccionar proveedor...</option>
                                        {providers.map(p => (
                                            <option key={p.id} value={p.nombre}>{p.nombre}</option>
                                        ))}
                                    </select>
                                </div>

                                <div>
                                    <label className="text-sm font-medium text-slate-700 mb-1">Nº Factura</label>
                                    <input
                                        type="text"
                                        value={formData.numeroFactura}
                                        onChange={e => setFormData({ ...formData, numeroFactura: e.target.value })}
                                        className="w-full px-4 py-2 rounded-lg border border-slate-300 focus:ring-2 focus:ring-primary/20 outline-none"
                                    />
                                </div>

                                <div className="md:col-span-2 p-4 bg-slate-50 rounded-lg border border-slate-100">
                                    <div className="flex items-center mb-4">
                                        <input
                                            type="checkbox"
                                            id="pagado"
                                            checked={formData.pagado}
                                            onChange={e => setFormData({ ...formData, pagado: e.target.checked })}
                                            className="w-5 h-5 text-primary rounded focus:ring-primary border-slate-300"
                                        />
                                        <label htmlFor="pagado" className="ml-2 font-medium text-slate-700">Gasto Pagado</label>
                                    </div>

                                    {formData.pagado && (
                                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 animate-in fade-in slide-in-from-top-2 duration-200">
                                            <div>
                                                <label className="text-sm font-medium text-slate-700 mb-1">Fecha de Pago</label>
                                                <input
                                                    type="date"
                                                    value={formData.fechaPago || ''}
                                                    onChange={e => setFormData({ ...formData, fechaPago: e.target.value })} // Fixed: was missing onChange logic potentially
                                                    className="w-full px-4 py-2 rounded-lg border border-slate-300 focus:ring-2 focus:ring-primary/20 outline-none"
                                                />
                                            </div>
                                            <div>
                                                <label className="text-sm font-medium text-slate-700 mb-1">Método de Pago</label>
                                                <select
                                                    value={formData.metodoPago}
                                                    onChange={e => setFormData({ ...formData, metodoPago: e.target.value as any })}
                                                    className="w-full px-4 py-2 rounded-lg border border-slate-300 focus:ring-2 focus:ring-primary/20 outline-none"
                                                >
                                                    <option value="transferencia">Transferencia</option>
                                                    <option value="efectivo">Efectivo</option>
                                                    <option value="tarjeta">Tarjeta</option>
                                                    <option value="domiciliacion">Domiciliación</option>
                                                </select>
                                            </div>
                                        </div>
                                    )}
                                </div>

                                <div className="md:col-span-2">
                                    <label className="text-sm font-medium text-slate-700 mb-1 flex items-center">
                                        Adjuntar Factura (PDF/Imagen)
                                    </label>
                                    <div className="border-2 border-dashed border-slate-300 rounded-lg p-6 text-center hover:bg-slate-50 transition-colors cursor-pointer relative">
                                        <input
                                            type="file"
                                            className="absolute inset-0 opacity-0 cursor-pointer"
                                            onChange={handleFileChange}
                                        />
                                        <Upload className="w-8 h-8 text-slate-400 mx-auto mb-2" />
                                        <p className="text-sm text-slate-500">
                                            {files ? <span className="text-primary font-medium">{files}</span> : "Haz clic para seleccionar un archivo"}
                                        </p>
                                    </div>
                                </div>

                            </form>
                        </div>

                        <div className="p-6 border-t border-slate-100 bg-slate-50/50 flex justify-end gap-3 flex-shrink-0">
                            <button
                                onClick={() => setIsModalOpen(false)}
                                className="px-4 py-2 text-slate-600 font-medium hover:bg-slate-100 rounded-lg transition-colors"
                            >
                                Cancelar
                            </button>
                            <button
                                onClick={handleSave}
                                className="px-6 py-2 bg-primary text-white font-medium rounded-lg hover:bg-blue-600 shadow-md shadow-blue-500/20 flex items-center"
                            >
                                <Save className="w-4 h-4 mr-2" /> Guardar Gasto
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

export default ExpensesPage;
