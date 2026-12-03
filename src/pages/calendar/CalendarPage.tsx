import { useState } from 'react';
import { useData } from '../../context/DataContext';
import { Card } from '../../components/ui/Card';
import { Badge } from '../../components/ui/Badge';
import { ChevronLeft, ChevronRight, Clock, Plus, X, Save } from 'lucide-react';
import { format, startOfMonth, endOfMonth, eachDayOfInterval, isSameDay, isToday, addMonths, subMonths } from 'date-fns';
import { es } from 'date-fns/locale';
import { useToast } from '../../context/ToastContext';
import type { Event } from '../../types';

interface EventFormState {
    titulo: string;
    descripcion: string;
    fecha: string;
    hora: string;
    tipo: Event['tipo'];
}

const CalendarPage = () => {
    const { events, addEvent, currentUser } = useData();
    const { addToast } = useToast();
    const [currentDate, setCurrentDate] = useState(new Date());
    const [isAddModalOpen, setIsAddModalOpen] = useState(false);
    const [formData, setFormData] = useState<EventFormState>({
        titulo: '',
        descripcion: '',
        fecha: format(new Date(), 'yyyy-MM-dd'),
        hora: '09:00',
        tipo: 'otro'
    });

    const monthStart = startOfMonth(currentDate);
    const monthEnd = endOfMonth(currentDate);
    const days = eachDayOfInterval({ start: monthStart, end: monthEnd });

    const firstDayIndex = (monthStart.getDay() + 6) % 7; // Monday start
    const blanks = Array(firstDayIndex).fill(null);

    const nextMonth = () => setCurrentDate(addMonths(currentDate, 1));
    const prevMonth = () => setCurrentDate(subMonths(currentDate, 1));

    const getEventsForDay = (date: Date) => {
        return events.filter(e => isSameDay(new Date(e.fecha), date));
    };

    const handleAddEvent = async () => {
        try {
            if (!formData.titulo || !formData.fecha) {
                addToast('El título y la fecha son obligatorios', 'error');
                return;
            }
            await addEvent(formData);
            addToast('Evento añadido correctamente', 'success');
            setIsAddModalOpen(false);
            setFormData({
                titulo: '',
                descripcion: '',
                fecha: format(new Date(), 'yyyy-MM-dd'),
                hora: '09:00',
                tipo: 'otro'
            });
        } catch (err) {
            addToast('Error al añadir el evento', 'error');
        }
    };

    const isAdmin = currentUser?.role === 'admin' || currentUser?.role === 'presidente';

    return (
        <div className="space-y-6">
            <div className="flex justify-between items-center">
                <div>
                    <h1 className="text-2xl font-bold text-slate-900">Calendario</h1>
                    <p className="text-slate-500">Eventos y fechas importantes</p>
                </div>
                <div className="flex items-center gap-4">
                    {isAdmin && (
                        <button 
                            onClick={() => setIsAddModalOpen(true)}
                            className="bg-primary text-white px-4 py-2 rounded-lg hover:bg-blue-600 transition-colors flex items-center shadow-lg shadow-blue-500/20"
                        >
                            <Plus className="w-5 h-5 mr-2" /> Nuevo Evento
                        </button>
                    )}
                    <div className="flex items-center space-x-2 bg-white rounded-lg p-1 border border-slate-200">
                        <button onClick={prevMonth} className="p-2 hover:bg-slate-50 rounded-md">
                            <ChevronLeft className="w-5 h-5 text-slate-600" />
                        </button>
                        <span className="px-4 font-semibold text-slate-700 capitalize w-32 text-center">
                            {format(currentDate, 'MMMM yyyy', { locale: es })}
                        </span>
                        <button onClick={nextMonth} className="p-2 hover:bg-slate-50 rounded-md">
                            <ChevronRight className="w-5 h-5 text-slate-600" />
                        </button>
                    </div>
                </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                <Card className="lg:col-span-2 p-0 overflow-hidden shadow-xl shadow-slate-200/50 border-none">
                    <div className="grid grid-cols-7 border-b border-slate-100 bg-slate-50/50">
                        {['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom'].map(d => (
                            <div key={d} className="py-3 text-center text-[11px] font-black text-slate-400 uppercase tracking-widest">
                                {d}
                            </div>
                        ))}
                    </div>
                    <div className="grid grid-cols-7 auto-rows-[120px]">
                        {blanks.map((_, i) => (
                            <div key={`blank-${i}`} className="bg-slate-50/20 border-b border-r border-slate-50" />
                        ))}
                        {days.map((day) => {
                            const dailyEvents = getEventsForDay(day);
                            return (
                                <div
                                    key={day.toISOString()}
                                    className={`relative p-2 border-b border-r border-slate-50 hover:bg-white transition-all group ${isToday(day) ? 'bg-primary/5' : ''
                                        }`}
                                >
                                    <span className={`text-[11px] font-black w-7 h-7 flex items-center justify-center rounded-full mb-1 transition-all ${isToday(day) ? 'bg-primary text-white shadow-lg shadow-blue-500/30' : 'text-slate-400 group-hover:text-slate-900 group-hover:scale-110'
                                        }`}>
                                        {format(day, 'd')}
                                    </span>
                                    <div className="space-y-1 overflow-y-auto max-h-[80px] scrollbar-hide">
                                        {dailyEvents.map(evt => (
                                            <div
                                                key={evt.id}
                                                className={`text-[9px] px-1.5 py-1 rounded-md truncate font-black uppercase tracking-tighter ${
                                                    evt.tipo === 'reunion' ? 'bg-purple-100 text-purple-700' :
                                                    evt.tipo === 'mantenimiento' ? 'bg-amber-100 text-amber-700' :
                                                    'bg-blue-100 text-blue-700'
                                                }`}
                                            >
                                                {evt.titulo}
                                            </div>
                                        ))}
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                </Card>

                <div className="space-y-6">
                    <Card title="Próximos Eventos" className="border-none shadow-xl shadow-slate-200/50">
                        <div className="space-y-4">
                            {events
                                .filter(e => new Date(e.fecha) >= new Date())
                                .sort((a, b) => new Date(a.fecha).getTime() - new Date(b.fecha).getTime())
                                .slice(0, 5)
                                .map(evt => (
                                    <div key={evt.id} className="flex gap-4 pb-4 border-b border-slate-100 last:border-0 group cursor-pointer hover:bg-slate-50 p-2 rounded-xl transition-colors">
                                        <div className="flex-shrink-0 text-center bg-white border border-slate-100 rounded-2xl p-2.5 w-14 h-14 flex flex-col items-center justify-center shadow-sm group-hover:shadow-md transition-all">
                                            <span className="text-[10px] text-slate-400 uppercase font-black tracking-tighter">{format(new Date(evt.fecha), 'MMM', { locale: es })}</span>
                                            <span className="text-xl font-black text-slate-800 tracking-tighter">{format(new Date(evt.fecha), 'd')}</span>
                                        </div>
                                        <div className="flex-1 min-w-0">
                                            <h4 className="font-bold text-slate-800 text-sm truncate">{evt.titulo}</h4>
                                            <p className="text-[10px] text-slate-400 mt-1 flex items-center font-bold uppercase">
                                                <Clock className="w-3 h-3 mr-1" /> {(evt as Event & { hora?: string }).hora || format(new Date(evt.fecha), 'HH:mm')}
                                            </p>
                                            <Badge variant={evt.tipo === 'reunion' ? 'default' : evt.tipo === 'mantenimiento' ? 'warning' : 'info'} className="mt-2 text-[8px] font-black tracking-widest">
                                                {evt.tipo.toUpperCase()}
                                            </Badge>
                                        </div>
                                    </div>
                                ))}
                            {events.filter(e => new Date(e.fecha) >= new Date()).length === 0 && (
                                <p className="text-center text-slate-400 text-xs italic py-4">No hay eventos próximos</p>
                            )}
                        </div>
                    </Card>
                </div>
            </div>

            {/* ADD EVENT MODAL */}
            {isAddModalOpen && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm animate-in fade-in">
                    <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md overflow-hidden animate-in zoom-in-95">
                        <div className="px-6 py-4 border-b border-slate-100 flex justify-between items-center bg-slate-50/50">
                            <h3 className="font-bold text-lg text-slate-800">Nuevo Evento</h3>
                            <button onClick={() => setIsAddModalOpen(false)} className="text-slate-400 hover:text-slate-600">
                                <X className="w-5 h-5" />
                            </button>
                        </div>
                        <div className="p-6 space-y-4">
                            <div className="flex flex-col">
                                <label className="text-sm font-bold text-slate-700 mb-1 tracking-tight">TÍTULO DEL EVENTO</label>
                                <input 
                                    type="text" 
                                    value={formData.titulo}
                                    onChange={e => setFormData({...formData, titulo: e.target.value})}
                                    className="px-4 py-2 rounded-xl border border-slate-200 focus:ring-2 focus:ring-primary/20 outline-none transition-all placeholder:italic"
                                    placeholder="Ej: Reunión Ordinaria, Fumigación..."
                                />
                            </div>
                            <div className="flex flex-col">
                                <label className="text-sm font-bold text-slate-700 mb-1 tracking-tight">DESCRIPCIÓN</label>
                                <textarea 
                                    value={formData.descripcion}
                                    onChange={e => setFormData({...formData, descripcion: e.target.value})}
                                    className="px-4 py-2 rounded-xl border border-slate-200 focus:ring-2 focus:ring-primary/20 outline-none transition-all h-24 resize-none"
                                />
                            </div>
                            <div className="grid grid-cols-2 gap-4">
                                <div className="flex flex-col">
                                    <label className="text-sm font-bold text-slate-700 mb-1 tracking-tight">FECHA</label>
                                    <input 
                                        type="date" 
                                        value={formData.fecha}
                                        onChange={e => setFormData({...formData, fecha: e.target.value})}
                                        className="px-4 py-2 rounded-xl border border-slate-200 focus:ring-2 focus:ring-primary/20 outline-none"
                                    />
                                </div>
                                <div className="flex flex-col">
                                    <label className="text-sm font-bold text-slate-700 mb-1 tracking-tight">HORA</label>
                                    <input 
                                        type="time" 
                                        value={formData.hora}
                                        onChange={e => setFormData({...formData, hora: e.target.value})}
                                        className="px-4 py-2 rounded-xl border border-slate-200 focus:ring-2 focus:ring-primary/20 outline-none"
                                    />
                                </div>
                            </div>
                            <div className="flex flex-col">
                                <label className="text-sm font-bold text-slate-700 mb-1 tracking-tight">TIPO DE EVENTO</label>
                                <select 
                                    value={formData.tipo}
                                    onChange={e => setFormData({...formData, tipo: e.target.value as Event['tipo']})}
                                    className="px-4 py-2 rounded-xl border border-slate-200 focus:ring-2 focus:ring-primary/20 outline-none bg-white"
                                >
                                    <option value="otro">General</option>
                                    <option value="reunion">Reunión de Vecinos</option>
                                    <option value="mantenimiento">Mantenimiento</option>
                                </select>
                            </div>
                        </div>
                        <div className="p-6 bg-slate-50 border-t border-slate-100 flex justify-end gap-3">
                            <button onClick={() => setIsAddModalOpen(false)} className="px-4 py-2 text-slate-500 font-bold hover:text-slate-700">Cancelar</button>
                            <button onClick={handleAddEvent} className="px-6 py-2 bg-primary text-white font-black rounded-xl shadow-lg shadow-blue-500/20 flex items-center transform transition-transform active:scale-95">
                                <Save className="w-4 h-4 mr-2" /> GUARDAR EVENTO
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

export default CalendarPage;
