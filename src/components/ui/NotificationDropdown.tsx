import React from 'react';
import { useNotifications } from '../../context/NotificationContext';
import { Bell, Check, Info, AlertTriangle, CheckCircle } from 'lucide-react';
import clsx from 'clsx';
import { useNavigate, Link } from 'react-router-dom';
import type { Notification } from '../../context/NotificationContext';

interface NotificationDropdownProps {
    onClose: () => void;
}

import { useAuth } from '../../context/AuthContext';

const NotificationDropdown: React.FC<NotificationDropdownProps> = ({ onClose }) => {
    const { notifications, markAsRead, markAllAsRead, removeNotification } = useNotifications();
    const navigate = useNavigate();
    useAuth(); 

    const handleNavigate = (notification: Notification) => {
        markAsRead(notification.id);
        onClose();

        if (notification.enlace) {
            navigate(notification.enlace);
            return;
        }

        switch (notification.tipo) {
            case 'incidencia': navigate('/incidencias'); break;
            case 'cuota': navigate('/cuotas'); break;
            case 'documento': navigate('/documentos'); break;
            case 'anuncio': navigate('/tablon'); break;
            default: navigate('/'); break;
        }
    };

    // No need to filter here as the context already filters for the current user
    const filteredNotifications = notifications;

    return (
        <div className="absolute right-0 mt-2 w-80 bg-white rounded-lg shadow-xl border border-border z-50 overflow-hidden transform transition-all">
            <div className="p-3 border-b border-border flex justify-between items-center bg-slate-50">
                <h3 className="font-semibold text-slate-700 text-sm">Notificaciones</h3>
                {filteredNotifications.some(n => !n.leida) && (
                    <button
                        onClick={markAllAsRead}
                        className="text-xs text-primary hover:text-primary/80 font-medium"
                    >
                        Marcar todo leído
                    </button>
                )}
            </div>

            <div className="max-h-96 overflow-y-auto">
                {filteredNotifications.length === 0 ? (
                    <div className="p-8 text-center text-slate-500">
                        <Bell className="w-8 h-8 mx-auto mb-2 text-slate-300" />
                        <p className="text-sm">No tienes notificaciones</p>
                    </div>
                ) : (
                    <div className="divide-y divide-border">
                        {filteredNotifications.map((notification) => (
                            <div
                                key={notification.id}
                                className={clsx(
                                    "p-3 hover:bg-slate-50 transition-colors relative group",
                                    !notification.leida ? "bg-blue-50/30" : ""
                                )}
                            >
                                <div className="flex gap-3">
                                    <div className="mt-1 flex-shrink-0">
                                        {notification.tipo === 'anuncio' && <Info className="w-5 h-5 text-blue-500" />}
                                        {notification.tipo === 'cuota' && <AlertTriangle className="w-5 h-5 text-amber-500" />}
                                        {notification.tipo === 'incidencia' && <CheckCircle className="w-5 h-5 text-green-500" />}
                                        {notification.tipo === 'sistema' && <Info className="w-5 h-5 text-slate-500" />}
                                    </div>

                                    <div className="flex-1 min-w-0">
                                        <div className="flex justify-between items-start">
                                            <p className={clsx("text-sm font-medium", !notification.leida ? "text-slate-900" : "text-slate-600")}>
                                                {notification.titulo}
                                            </p>
                                            <button
                                                onClick={(e) => { e.stopPropagation(); removeNotification(notification.id); }}
                                                className="text-slate-400 hover:text-red-500 opacity-0 group-hover:opacity-100 transition-opacity"
                                                title="Eliminar"
                                            >
                                                &times;
                                            </button>
                                        </div>

                                        <p className="text-xs text-slate-500 mt-1 line-clamp-2">
                                            {notification.mensaje}
                                        </p>

                                        <div className="flex justify-between items-center mt-2">
                                            <span className="text-[10px] text-slate-400">
                                                {new Date(notification.fecha).toLocaleDateString()}
                                            </span>

                                            {!notification.leida && (
                                                <button
                                                    onClick={() => markAsRead(notification.id)}
                                                    className="flex items-center text-[10px] text-blue-600 hover:underline"
                                                >
                                                    <Check className="w-3 h-3 mr-1" />
                                                    Marcar leída
                                                </button>
                                            )}

                                            {(notification.enlace || notification.tipo) && (
                                                <button
                                                    onClick={() => handleNavigate(notification)}
                                                    className="text-[10px] text-primary hover:underline font-medium ml-auto"
                                                >
                                                    Ver detalles
                                                </button>
                                            )}
                                        </div>
                                    </div>
                                </div>
                            </div>
                        ))}
                    </div>
                )}
            </div>

            {notifications.length > 0 && (
                <div className="p-2 border-t border-border bg-slate-50 text-center">
                    <Link
                        to="/tablon"
                        onClick={onClose}
                        className="text-xs text-slate-500 hover:text-primary block py-1"
                    >
                        Ver todas las notificaciones
                    </Link>
                </div>
            )}
        </div>
    );
};

export default NotificationDropdown;
