import { useMemo, type ReactNode } from 'react';
import { useData } from '../../context/DataContext';
import { Card } from '../../components/ui/Card';
import { 
    BarChart, 
    Bar, 
    XAxis, 
    YAxis, 
    CartesianGrid, 
    Tooltip, 
    Legend, 
    ResponsiveContainer,
    PieChart,
    Pie,
    Cell,
    LineChart,
    Line
} from 'recharts';
import { 
    TrendingUp, 
    TrendingDown, 
    DollarSign, 
    AlertTriangle, 
    Calendar
} from 'lucide-react';
import clsx from 'clsx';
import { format, subMonths, startOfMonth, endOfMonth, isWithinInterval } from 'date-fns';
import { es } from 'date-fns/locale';

const COLORS = ['#3b82f6', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6', '#ec4899'];

const AnalysisPage = () => {
    const { fees, expenses, incidents } = useData();

    // Data for Income vs Expenses (Last 6 months)
    const financialData = useMemo(() => {
        const last6Months = Array.from({ length: 6 }).map((_, i) => {
            const date = subMonths(new Date(), 5 - i);
            return {
                month: format(date, 'MMM', { locale: es }),
                fullName: format(date, 'MMMM yyyy', { locale: es }),
                date,
                income: 0,
                expenses: 0
            };
        });

        last6Months.forEach(m => {
            const start = startOfMonth(m.date);
            const end = endOfMonth(m.date);

            // Income from fees paid in this month
            fees.forEach(f => {
                const pagoDate = f.fechaPago || f.fecha_pago;
                if (!pagoDate) return;
                
                const fDate = new Date(pagoDate);
                const isPaid = f.estado === 'pagada' || (f as any).estado === 'pagada';
                
                if (isWithinInterval(fDate, { start, end }) && isPaid) {
                    m.income += Number(f.importe);
                }
            });

            // Expenses in this month
            expenses.forEach(e => {
                const eDate = new Date(e.fecha);
                if (isWithinInterval(eDate, { start, end })) {
                    m.expenses += Number(e.importe);
                }
            });
        });

        return last6Months;
    }, [fees, expenses]);

    // Data for Incidents by Category
    const incidentData = useMemo(() => {
        const categories: Record<string, number> = {};
        incidents.forEach(i => {
            const cat = i.categoria || 'Otros';
            categories[cat] = (categories[cat] || 0) + 1;
        });
        return Object.entries(categories).map(([name, value]) => ({ name, value }));
    }, [incidents]);

    // Top Expense Categories
    const expenseCategories = useMemo(() => {
        const cats: Record<string, number> = {};
        expenses.forEach(e => {
            cats[e.categoria] = (cats[e.categoria] || 0) + Number(e.importe);
        });
        return Object.entries(cats)
            .sort(([, a], [, b]) => b - a)
            .slice(0, 5)
            .map(([name, value]) => ({ name, value }));
    }, [expenses]);

    // Financial Summary
    const summary = useMemo(() => {
        const totalIncome = fees
            .filter(f => f.estado === 'pagada' || (f as any).estado === 'pagada')
            .reduce((sum, f) => sum + Number(f.importe), 0);
        const totalExpenses = expenses.reduce((sum, e) => sum + Number(e.importe), 0);
        const pendingFees = fees
            .filter(f => f.estado !== 'pagada' && (f as any).estado !== 'pagada')
            .reduce((sum, f) => sum + Number(f.importe), 0);

        return {
            totalIncome,
            totalExpenses,
            balance: totalIncome - totalExpenses,
            pendingFees
        };
    }, [fees, expenses]);

    return (
        <div className="space-y-6 pb-12">
            <div>
                <h1 className="text-2xl font-black text-slate-800 tracking-tight">Análisis Financiero</h1>
                <p className="text-slate-500 font-medium">Informes detallados y tendencias de la comunidad</p>
            </div>

            {/* Summary Cards */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                <Card className="p-6 border-none shadow-xl shadow-blue-500/5 bg-gradient-to-br from-blue-500 to-blue-600 text-white">
                    <div className="flex justify-between items-start">
                        <div>
                            <p className="text-blue-100 text-xs font-black uppercase tracking-widest mb-1">Ingresos Totales</p>
                            <h3 className="text-2xl font-black">{summary.totalIncome.toLocaleString()} €</h3>
                        </div>
                        <div className="p-2 bg-white/20 rounded-lg">
                            <TrendingUp className="w-5 h-5 text-white" />
                        </div>
                    </div>
                </Card>

                <Card className="p-6 border-none shadow-xl shadow-rose-500/5 bg-gradient-to-br from-rose-500 to-rose-600 text-white">
                    <div className="flex justify-between items-start">
                        <div>
                            <p className="text-rose-100 text-xs font-black uppercase tracking-widest mb-1">Gastos Totales</p>
                            <h3 className="text-2xl font-black">{summary.totalExpenses.toLocaleString()} €</h3>
                        </div>
                        <div className="p-2 bg-white/20 rounded-lg">
                            <TrendingDown className="w-5 h-5 text-white" />
                        </div>
                    </div>
                </Card>

                <Card className="p-6 border-none shadow-xl shadow-emerald-500/5 bg-gradient-to-br from-emerald-500 to-emerald-600 text-white">
                    <div className="flex justify-between items-start">
                        <div>
                            <p className="text-emerald-100 text-xs font-black uppercase tracking-widest mb-1">Balance Neto</p>
                            <h3 className="text-2xl font-black">{summary.balance.toLocaleString()} €</h3>
                        </div>
                        <div className="p-2 bg-white/20 rounded-lg">
                            <DollarSign className="w-5 h-5 text-white" />
                        </div>
                    </div>
                </Card>

                <Card className="p-6 border-none shadow-xl shadow-amber-500/5 bg-gradient-to-br from-amber-500 to-amber-600 text-white">
                    <div className="flex justify-between items-start">
                        <div>
                            <p className="text-amber-100 text-xs font-black uppercase tracking-widest mb-1">Cuotas Pendientes</p>
                            <h3 className="text-2xl font-black">{summary.pendingFees.toLocaleString()} €</h3>
                        </div>
                        <div className="p-2 bg-white/20 rounded-lg">
                            <AlertTriangle className="w-5 h-5 text-white" />
                        </div>
                    </div>
                </Card>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                {/* Income vs Expenses Chart */}
                <Card className="p-6">
                    <div className="flex items-center justify-between mb-6">
                        <h3 className="font-black text-slate-800 uppercase tracking-tight flex items-center gap-2">
                            <TrendingUp className="w-5 h-5 text-primary" /> Ingresos vs Gastos
                        </h3>
                        <Badge variant="default">Últimos 6 meses</Badge>
                    </div>
                    <div className="h-[300px]">
                        <ResponsiveContainer width="100%" height="100%">
                            <BarChart data={financialData}>
                                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                                <XAxis dataKey="month" axisLine={false} tickLine={false} tick={{fill: '#94a3b8', fontSize: 12}} />
                                <YAxis axisLine={false} tickLine={false} tick={{fill: '#94a3b8', fontSize: 12}} />
                                <Tooltip 
                                    contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.1)' }}
                                    cursor={{fill: '#f8fafc'}}
                                />
                                <Legend verticalAlign="top" align="right" iconType="circle" wrapperStyle={{paddingBottom: '20px'}} />
                                <Bar name="Ingresos" dataKey="income" fill="#3b82f6" radius={[4, 4, 0, 0]} />
                                <Bar name="Gastos" dataKey="expenses" fill="#f43f5e" radius={[4, 4, 0, 0]} />
                            </BarChart>
                        </ResponsiveContainer>
                    </div>
                </Card>

                {/* Incidents by Category */}
                <Card className="p-6">
                    <div className="flex items-center justify-between mb-6">
                        <h3 className="font-black text-slate-800 uppercase tracking-tight flex items-center gap-2">
                            <AlertTriangle className="w-5 h-5 text-amber-500" /> Incidencias por Categoría
                        </h3>
                    </div>
                    <div className="h-[300px] flex">
                        <ResponsiveContainer width="100%" height="100%">
                            <PieChart>
                                <Pie
                                    data={incidentData}
                                    cx="50%"
                                    cy="50%"
                                    innerRadius={60}
                                    outerRadius={80}
                                    paddingAngle={5}
                                    dataKey="value"
                                >
                                    {incidentData.map((_entry, index) => (
                                        <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                                    ))}
                                </Pie>
                                <Tooltip />
                                <Legend layout="vertical" align="right" verticalAlign="middle" />
                            </PieChart>
                        </ResponsiveContainer>
                    </div>
                </Card>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                {/* Top Expense Categories */}
                <Card className="p-6 lg:col-span-1">
                    <h3 className="font-black text-slate-800 uppercase tracking-tight mb-6 flex items-center gap-2">
                        <TrendingDown className="w-5 h-5 text-rose-500" /> Principales Gastos
                    </h3>
                    <div className="space-y-4">
                        {expenseCategories.map((cat, idx) => (
                            <div key={cat.name} className="space-y-2">
                                <div className="flex justify-between text-sm">
                                    <span className="font-bold text-slate-700">{cat.name}</span>
                                    <span className="font-black text-slate-900">{cat.value.toLocaleString()} €</span>
                                </div>
                                <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
                                    <div 
                                        className="h-full rounded-full transition-all duration-1000"
                                        style={{ 
                                            width: `${(cat.value / summary.totalExpenses) * 100}%`,
                                            backgroundColor: COLORS[idx % COLORS.length]
                                        }}
                                    />
                                </div>
                            </div>
                        ))}
                    </div>
                </Card>

                {/* Annual Trend (Fictional line chart for depth) */}
                <Card className="p-6 lg:col-span-2">
                    <h3 className="font-black text-slate-800 uppercase tracking-tight mb-6 flex items-center gap-2">
                        <Calendar className="w-5 h-5 text-emerald-500" /> Tendencia de Cobros (Cuotas)
                    </h3>
                    <div className="h-[250px]">
                        <ResponsiveContainer width="100%" height="100%">
                            <LineChart data={financialData}>
                                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                                <XAxis dataKey="month" axisLine={false} tickLine={false} tick={{fill: '#94a3b8', fontSize: 12}} />
                                <YAxis axisLine={false} tickLine={false} tick={{fill: '#94a3b8', fontSize: 12}} />
                                <Tooltip />
                                <Line 
                                    type="monotone" 
                                    dataKey="income" 
                                    stroke="#10b981" 
                                    strokeWidth={3} 
                                    dot={{ r: 4, fill: '#10b981' }}
                                    activeDot={{ r: 6, strokeWidth: 0 }}
                                />
                            </LineChart>
                        </ResponsiveContainer>
                    </div>
                </Card>
            </div>
        </div>
    );
};

// Helper Badge component if it's not exported or exists elsewhere
const Badge = ({ children, variant = 'default' }: { children: ReactNode; variant?: 'default' | 'success' | 'danger' | 'warning' | 'primary' }) => {
    const variants = {
        default: 'bg-slate-100 text-slate-600',
        success: 'bg-emerald-100 text-emerald-700',
        danger: 'bg-rose-100 text-rose-700',
        warning: 'bg-amber-100 text-amber-700',
        primary: 'bg-blue-100 text-blue-700',
    };
    return (
        <span className={clsx("px-2.5 py-1 rounded-full text-xs font-bold uppercase tracking-wider", variants[variant as keyof typeof variants])}>
            {children}
        </span>
    );
}

export default AnalysisPage;
