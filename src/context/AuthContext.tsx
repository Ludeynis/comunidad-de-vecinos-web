import React, { createContext, useContext, useState, useEffect } from 'react';
import { api } from '../services/api';
import type { User, Community } from '../types';
import { MOCK_COMUNIDADES } from '../data/mockData';

interface AuthContextType {
    user: User | null;
    selectedCommunityId: number | null;
    community: Community | null;
    isAuthenticated: boolean;
    isLoading: boolean;
    login: (email: string, password: string) => Promise<User | null>;
    logout: () => void;
    checkAuth: () => Promise<void>;
    selectCommunity: (id: number) => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

const setSelectedCommunityData = (id: number) => {
    localStorage.setItem('selected_community_id', id.toString());
    document.cookie = `selected_community=${id}; max-age=${30 * 24 * 60 * 60}; path=/`;
};

const getSelectedCommunityId = (): number | null => {
    const fromStorage = localStorage.getItem('selected_community_id');
    if (fromStorage) return parseInt(fromStorage);

    const match = document.cookie.match(/(?:^|; )selected_community=([^;]*)/);
    return match ? parseInt(match[1]) : null;
};

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
    const [user, setUser] = useState<User | null>(null);
    const [selectedCommunityId, setSelectedCommunityId] = useState<number | null>(getSelectedCommunityId());
    const [isLoading, setIsLoading] = useState<boolean>(true);

    const community = selectedCommunityId
        ? MOCK_COMUNIDADES.find(c => c.id === selectedCommunityId) || null
        : null;

    const checkAuth = async () => {
        try {
            const token = localStorage.getItem('auth_token');
            if (token) {
                const response = await api.auth.getCurrentUser();
                if (response.data) {
                    setUser(response.data);
                }
            } else {
                setUser(null);
            }
        } catch (error) {
            console.error('Auth check failed:', error);
            setUser(null);
            localStorage.removeItem('auth_token');
        } finally {
            setIsLoading(false);
        }
    };

    useEffect(() => {
        checkAuth();
    }, []);

    const login = async (email: string, password: string) => {
        setIsLoading(true);
        try {
            const response = await api.auth.login(email, password) as any;
            const { user: userData, token } = response.data;

            if (token) {
                localStorage.setItem('auth_token', token);
            }
            if (userData) {
                setUser(userData);
            }

            return userData;
        } catch (error) {
            console.error('Login error:', error);
            throw error;
        } finally {
            setIsLoading(false);
        }
    };

    const logout = async () => {
        try {
            await api.auth.logout();
        } catch (error) {
            console.error('Logout error:', error);
        } finally {
            localStorage.removeItem('auth_token');
            localStorage.removeItem('current_user');
            localStorage.removeItem('selected_community_id');
            document.cookie = "selected_community=; expires=Thu, 01 Jan 1970 00:00:00 UTC; path=/;";
            setUser(null);
            setSelectedCommunityId(null);
            window.location.href = '/login';
        }
    };

    const selectCommunity = (id: number) => {
        setSelectedCommunityId(id);
        setSelectedCommunityData(id);
    };

    return (
        <AuthContext.Provider value={{
            user,
            selectedCommunityId,
            community,
            isAuthenticated: !!user,
            isLoading,
            login,
            logout,
            checkAuth,
            selectCommunity
        }}>
            {children}
        </AuthContext.Provider>
    );
};

export const useAuth = () => {
    const context = useContext(AuthContext);
    if (!context) throw new Error('useAuth must be used within an AuthProvider');
    return context;
};
