import React, { useState } from 'react';
import { useData } from '../../context/DataContext';
import { useToast } from '../../context/ToastContext';
import { Card } from '../../components/ui/Card';
import { Save, Building, Bell, Shield, Database } from 'lucide-react';

interface CommunitySettings {
    name: string;
    address: string;
    city: string;
    cif: string;
    email: string;
    phone: string;
}

interface NotificationSettings {
    emailAlerts: boolean;
    maintenanceUpdates: boolean;
    paymentReminders: boolean;
    newDocuments: boolean;
}

const SettingsPage = () => {
    const { addToast } = useToast();
    const { settings, updateSettings } = useData();

    // Initialize state from context settings
    const [communityInfo, setCommunityInfo] = useState<CommunitySettings>(settings?.communityInfo || {
        name: 'Comunidad de Propietarios Las Encinas',
        address: 'C/ Mayor, 123',
        city: '28001 Madrid',
        cif: 'H-12345678',
        email: 'admin@lasencinas.com',
        phone: '912345678'
    });

    const [notifications, setNotifications] = useState<NotificationSettings>(settings?.notifications || {
        emailAlerts: true,
        maintenanceUpdates: true,
        paymentReminders: true,
        newDocuments: false
    });

    const handleInfoChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        setCommunityInfo({ ...communityInfo, [e.target.name]: e.target.value });
    };

    const handleNotificationChange = (key: keyof NotificationSettings) => {
        setNotifications(prev => ({ ...prev, [key]: !prev[key] }));
    };

    const handleSave = (e: React.FormEvent) => {
        e.preventDefault();
        updateSettings({
            communityInfo,
            notifications
        });
        addToast('Configuración guardada correctamente', 'success');
    };

    return (
        <div className="space-y-6 max-w-4xl mx-auto">
            <div>
                <h1 className="text-2xl font-bold text-slate-900">Configuración</h1>
                <p className="text-slate-500">Administración general de la comunidad</p>
            </div>

            <form onSubmit={handleSave} className="space-y-6">
                {/* Community Info */}
                <Card>
                    <div className="flex items-center gap-3 mb-6 border-b border-slate-100 pb-4">
                        <div className="p-2 bg-blue-50 rounded-lg text-primary">
                            <Building className="w-6 h-6" />
                        </div>
                        <div>
                            <h3 className="font-bold text-slate-800">Datos de la Comunidad</h3>
                            <p className="text-sm text-slate-500">Información legal y de contacto</p>
                        </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        <div className="md:col-span-2">
                            <label className="block text-sm font-medium text-slate-700 mb-1">Nombre de la Comunidad</label>
                            <input
                                type="text"
                                name="name"
                                value={communityInfo.name}
                                onChange={handleInfoChange}
                                className="w-full px-4 py-2 rounded-lg border border-slate-300 focus:ring-2 focus:ring-primary outline-none"
                            />
                        </div>
                        <div>
                            <label className="block text-sm font-medium text-slate-700 mb-1">CIF</label>
                            <input
                                type="text"
                                name="cif"
                                value={communityInfo.cif}
                                onChange={handleInfoChange}
                                className="w-full px-4 py-2 rounded-lg border border-slate-300 focus:ring-2 focus:ring-primary outline-none bg-slate-50"
                                readOnly
                            />
                        </div>
                        <div>
                            <label className="block text-sm font-medium text-slate-700 mb-1">Teléfono</label>
                            <input
                                type="text"
                                name="phone"
                                value={communityInfo.phone}
                                onChange={handleInfoChange}
                                className="w-full px-4 py-2 rounded-lg border border-slate-300 focus:ring-2 focus:ring-primary outline-none"
                            />
                        </div>
                        <div className="md:col-span-2">
                            <label className="block text-sm font-medium text-slate-700 mb-1">Dirección</label>
                            <input
                                type="text"
                                name="address"
                                value={communityInfo.address}
                                onChange={handleInfoChange}
                                className="w-full px-4 py-2 rounded-lg border border-slate-300 focus:ring-2 focus:ring-primary outline-none"
                            />
                        </div>
                        <div className="md:col-span-2">
                            <label className="block text-sm font-medium text-slate-700 mb-1">Email de Contacto</label>
                            <input
                                type="email"
                                name="email"
                                value={communityInfo.email}
                                onChange={handleInfoChange}
                                className="w-full px-4 py-2 rounded-lg border border-slate-300 focus:ring-2 focus:ring-primary outline-none"
                            />
                        </div>
                    </div>
                </Card>

                {/* Notifications */}
                <Card>
                    <div className="flex items-center gap-3 mb-6 border-b border-slate-100 pb-4">
                        <div className="p-2 bg-amber-50 rounded-lg text-amber-600">
                            <Bell className="w-6 h-6" />
                        </div>
                        <div>
                            <h3 className="font-bold text-slate-800">Notificaciones</h3>
                            <p className="text-sm text-slate-500">Gestión de alertas automáticas</p>
                        </div>
                    </div>

                    <div className="space-y-4">
                        <div className="flex items-center justify-between p-3 rounded-lg hover:bg-slate-50">
                            <div>
                                <p className="font-medium text-slate-800">Alertas por Email</p>
                                <p className="text-xs text-slate-500">Recibir resumen semanal de actividad</p>
                            </div>
                            <label className="relative inline-flex items-center cursor-pointer">
                                <input
                                    type="checkbox"
                                    checked={notifications.emailAlerts}
                                    onChange={() => handleNotificationChange('emailAlerts')}
                                    className="sr-only peer"
                                />
                                <div className="w-11 h-6 bg-slate-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-blue-300 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-primary"></div>
                            </label>
                        </div>
                        <div className="flex items-center justify-between p-3 rounded-lg hover:bg-slate-50">
                            <div>
                                <p className="font-medium text-slate-800">Actualizaciones de Mantenimiento</p>
                                <p className="text-xs text-slate-500">Notificar al finalizar tareas programadas</p>
                            </div>
                            <label className="relative inline-flex items-center cursor-pointer">
                                <input
                                    type="checkbox"
                                    checked={notifications.maintenanceUpdates}
                                    onChange={() => handleNotificationChange('maintenanceUpdates')}
                                    className="sr-only peer"
                                />
                                <div className="w-11 h-6 bg-slate-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-blue-300 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-primary"></div>
                            </label>
                        </div>
                        <div className="flex items-center justify-between p-3 rounded-lg hover:bg-slate-50">
                            <div>
                                <p className="font-medium text-slate-800">Recordatorios de Pago</p>
                                <p className="text-xs text-slate-500">Enviar avisos automáticos de cuotas</p>
                            </div>
                            <label className="relative inline-flex items-center cursor-pointer">
                                <input
                                    type="checkbox"
                                    checked={notifications.paymentReminders}
                                    onChange={() => handleNotificationChange('paymentReminders')}
                                    className="sr-only peer"
                                />
                                <div className="w-11 h-6 bg-slate-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-blue-300 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-primary"></div>
                            </label>
                        </div>
                    </div>
                </Card>

                {/* System */}
                <Card>
                    <div className="flex items-center gap-3 mb-6 border-b border-slate-100 pb-4">
                        <div className="p-2 bg-slate-100 rounded-lg text-slate-600">
                            <Shield className="w-6 h-6" />
                        </div>
                        <div>
                            <h3 className="font-bold text-slate-800">Sistema y Seguridad</h3>
                            <p className="text-sm text-slate-500">Copias de seguridad y acceso</p>
                        </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div className="p-4 border border-slate-200 rounded-lg bg-slate-50">
                            <div className="flex items-center gap-2 mb-2">
                                <Database className="w-5 h-5 text-slate-400" />
                                <h4 className="font-medium text-slate-700">Copia de Seguridad</h4>
                            </div>
                            <p className="text-xs text-slate-500 mb-4">Última copia: Hace 2 días</p>
                            <button type="button" className="w-full py-2 bg-white border border-slate-300 rounded-lg text-sm text-slate-700 hover:bg-slate-50 transition-colors">
                                Descargar Copia
                            </button>
                        </div>
                        <div className="p-4 border border-slate-200 rounded-lg bg-slate-50">
                            <div className="flex items-center gap-2 mb-2">
                                <Shield className="w-5 h-5 text-slate-400" />
                                <h4 className="font-medium text-slate-700">Cifrado de Datos</h4>
                            </div>
                            <p className="text-xs text-slate-500 mb-4">Estado: <span className="text-green-600 font-medium">Activo (AES-256)</span></p>
                            <button type="button" className="w-full py-2 bg-white border border-slate-300 rounded-lg text-sm text-slate-700 hover:bg-slate-50 transition-colors" disabled>
                                Gestionar Claves
                            </button>
                        </div>
                    </div>
                </Card>

                <div className="flex justify-end pt-4">
                    <button
                        type="submit"
                        className="px-8 py-3 bg-primary text-white font-medium rounded-xl hover:bg-blue-600 shadow-lg shadow-blue-500/30 flex items-center gap-2 transform active:scale-95 transition-all"
                    >
                        <Save className="w-5 h-5" /> Guardar Cambios
                    </button>
                </div>
            </form>
        </div>
    );
};

export default SettingsPage;
