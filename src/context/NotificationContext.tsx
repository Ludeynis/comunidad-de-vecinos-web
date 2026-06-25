import React, { createContext, useContext, useState, useEffect } from 'react';
import { useAuth } from './AuthContext';

export interface Notification {
    id: number;
    usuario_id: number; // For whom it is intended
    tipo: 'incidencia' | 'cuota' | 'documento' | 'anuncio' | 'sistema';
    titulo: string;
    mensaje: string;
    enlace?: string;
    leida: boolean;
    fecha: string;
}

interface NotificationContextType {
    notifications: Notification[];
    unreadCount: number;
    markAsRead: (id: number) => void;
    markAllAsRead: () => void;
    addNotification: (usuarioId: number, data: Omit<Notification, 'id' | 'leida' | 'fecha'>) => void;
    removeNotification: (id: number) => void;
}

const NotificationContext = createContext<NotificationContextType | undefined>(undefined);

export const NotificationProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
    const { user: currentUser } = useAuth();
    const [notifications, setNotifications] = useState<Notification[]>([]);

    const addNotification = (usuarioId: number, notif: Omit<Notification, 'id' | 'leida' | 'fecha'>) => {
        const key = `notifications_${usuarioId}`;
        const existing = JSON.parse(localStorage.getItem(key) || '[]');
        const nueva = { ...notif, id: Date.now(), fecha: new Date().toISOString(), leida: false };
        localStorage.setItem(key, JSON.stringify([nueva, ...existing]));

        // Sync local state if current user is the target
        if (currentUser && usuarioId === currentUser.id) {
            setNotifications(prev => [nueva as Notification, ...prev]);
        }
    };

    // 1. Load notifications for the CURRENT user
    useEffect(() => {
        if (!currentUser) {
            setNotifications([]);
            return;
        }

        const loadNotificationsFromServer = () => {
            const key = `notifications_${currentUser.id}`;
            const userNotifs = JSON.parse(localStorage.getItem(key) || '[]');
            setNotifications(userNotifs);
        };

        loadNotificationsFromServer();

        // Listen for storage changes (to sync across tabs/components)
        window.addEventListener('storage', loadNotificationsFromServer);
        return () => window.removeEventListener('storage', loadNotificationsFromServer);
    }, [currentUser]);

    const unreadCount = notifications.filter(n => !n.leida).length;

    const markAsRead = (id: number) => {
        if (!currentUser) return;
        const key = `notifications_${currentUser.id}`;
        const existing: Notification[] = JSON.parse(localStorage.getItem(key) || '[]');
        const updated = existing.map(n => n.id === id ? { ...n, leida: true } : n);
        localStorage.setItem(key, JSON.stringify(updated));
        setNotifications(updated);
    };

    const markAllAsRead = () => {
        if (!currentUser) return;
        const key = `notifications_${currentUser.id}`;
        const existing: Notification[] = JSON.parse(localStorage.getItem(key) || '[]');
        const updated = existing.map(n => ({ ...n, leida: true }));
        localStorage.setItem(key, JSON.stringify(updated));
        setNotifications(updated);
    };

    const removeNotification = (id: number) => {
        if (!currentUser) return;
        const key = `notifications_${currentUser.id}`;
        const existing: Notification[] = JSON.parse(localStorage.getItem(key) || '[]');
        const updated = existing.filter(n => n.id !== id);
        localStorage.setItem(key, JSON.stringify(updated));
        setNotifications(updated);
    };

    return (
        <NotificationContext.Provider value={{
            notifications,
            unreadCount,
            markAsRead,
            markAllAsRead,
            addNotification,
            removeNotification
        }}>
            {children}
        </NotificationContext.Provider>
    );
};

export const useNotifications = () => {
    const context = useContext(NotificationContext);
    if (context === undefined) {
        throw new Error('useNotifications must be used within a NotificationProvider');
    }
    return context;
};
