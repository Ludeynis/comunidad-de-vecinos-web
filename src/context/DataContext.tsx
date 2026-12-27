import React, { createContext, useContext, useState, useEffect } from 'react';
import type { User, Owner, Fee, Incident, Expense, Document, Announcement, Event, Property, BudgetLine, Provider, Maintenance, Contract, Community } from '../types';
import { BUDGET_LINES, PROPERTIES } from '../data/mockData';
import { api } from '../services/api';
import { supabase } from '../lib/supabase';
import { useAuth } from './AuthContext';

interface DataContextType {
    currentUser: User | null;
    loading: boolean;
    error: string | null;

    users: Owner[];
    owners: Owner[];
    properties: Property[];
    fees: Fee[];
    setFees: React.Dispatch<React.SetStateAction<Fee[]>>;
    addFee: (fee: Omit<Fee, 'id'>) => Promise<void>;
    addFees: (fees: Omit<Fee, 'id'>[]) => Promise<void>;
    deleteFee: (id: number) => Promise<void>;
    deleteFeesByPeriod: (comunidadId: number, mes: number, año: number) => Promise<void>;
    incidents: Incident[];
    expenses: Expense[];
    addExpense: (expense: Omit<Expense, 'id'>) => Promise<void>;
    documents: Document[];
    addDocument: (doc: Omit<Document, 'id'>) => Promise<void>;
    deleteDocument: (id: number) => Promise<void>;
    announcements: Announcement[];
    events: Event[];
    addEvent: (event: Omit<Event, 'id' | 'creadoPor'>) => Promise<void>;
    deleteEvent: (id: number) => Promise<void>;

    communities: Community[];

    // Actions
    login: (email: string, role: string) => void;
    logout: () => void;

    addIncident: (incident: Omit<Incident, 'id' | 'fechaCreacion' | 'estado'>) => Promise<void>;
    updateIncidentStatus: (id: number, status: Incident['estado']) => Promise<void>;
    updateIncident: (id: number, data: Partial<Incident>) => Promise<Incident>;
    addAnnouncement: (announcement: Omit<Announcement, 'id' | 'fecha' | 'autorId'>) => Promise<void>;

    // Owner CRUD
    addOwner: (owner: Omit<Owner, 'id'>) => Promise<void>;
    updateOwner: (id: number, data: Partial<Owner>) => Promise<void>;

    // Property CRUD
    addProperty: (property: Omit<Property, 'id'>) => void;
    updateProperty: (property: Property) => void;
    deleteProperty: (id: number) => void;

    // Budget CRUD
    budgetLines: BudgetLine[];
    addBudgetLine: (line: Omit<BudgetLine, 'id'>) => void;
    updateBudgetLine: (line: BudgetLine) => void;

    // Provider CRUD
    providers: Provider[];
    addProvider: (provider: Omit<Provider, 'id'>) => Promise<void>;
    updateProvider: (provider: Provider) => Promise<void>;
    deleteProvider: (id: number) => Promise<void>;

    // Maintenance CRUD
    maintenances: Maintenance[];
    addMaintenance: (maintenance: Omit<Maintenance, 'id'>) => Promise<void>;
    updateMaintenance: (maintenance: Maintenance) => Promise<void>;
    deleteMaintenance: (id: number) => Promise<void>;

    // Contract CRUD
    contracts: Contract[];
    addContract: (contract: Omit<Contract, 'id'>) => Promise<void>;
    updateContract: (contract: Contract) => Promise<void>;
    deleteContract: (id: number) => Promise<void>;

    // Fees Payment
    toggleFeePaymentStatus: (feeId: number, targetStatus: 'pagada' | 'pendiente') => Promise<void>;
    checkQuotasExist: (mes: number, año: number) => Promise<Fee[]>;

    // Settings
    settings: any;
    updateSettings: (settings: any) => void;
    clearError: () => void;
    refreshData: () => Promise<void>;
}

const DataContext = createContext<DataContextType | undefined>(undefined);

export const DataProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
    const { user: currentUser, logout: authLogout, selectedCommunityId } = useAuth();

    const [loading, setLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);

    // Data States
    const [incidents, setIncidents] = useState<Incident[]>([]);
    const [announcements, setAnnouncements] = useState<Announcement[]>([]);
    const [owners, setOwners] = useState<Owner[]>([]);
    const [expenses, setExpenses] = useState<Expense[]>([]);
    const [documents, setDocuments] = useState<Document[]>([]);
    const [providers, setProviders] = useState<Provider[]>([]);
    const [fees, setFees] = useState<Fee[]>([]);
    const [maintenances, setMaintenances] = useState<Maintenance[]>([]);
    const [contracts, setContracts] = useState<Contract[]>([]);
    const [events, setEvents] = useState<Event[]>([]);
    const [communities, setCommunities] = useState<Community[]>([]);

    const [properties, setProperties] = useState<Property[]>(PROPERTIES);
    const [budgetLines, setBudgetLines] = useState<BudgetLine[]>(BUDGET_LINES);

    useEffect(() => {
        loadAllData();
    }, [currentUser, selectedCommunityId]);

    const [settings, setSettings] = useState(() => {
        const saved = localStorage.getItem('appSettings');
        return saved ? JSON.parse(saved) : {
            communityInfo: {
                name: 'Comunidad de Propietarios Las Encinas',
                address: 'C/ Mayor, 123',
                city: '28001 Madrid',
                cif: 'H-12345678',
                email: 'admin@lasencinas.com',
                phone: '912345678'
            },
            notifications: {
                emailAlerts: true,
                maintenanceUpdates: true,
                paymentReminders: true,
                newDocuments: false
            }
        };
    });

    const updateSettings = (newSettings: any) => {
        setSettings(newSettings);
        localStorage.setItem('appSettings', JSON.stringify(newSettings));
    };

    const clearError = () => setError(null);

    const loadAllData = async () => {
        if (!currentUser) return;
        if (currentUser.estado === 'pendiente' || currentUser.estado === 'rechazado') return;
        setLoading(true);
        console.log('=== CARGANDO DATOS ===');
        const cid = selectedCommunityId || undefined;
        const isOwner = currentUser.role === 'propietario' || currentUser.rol === 'propietario';
        try {
            // Fetch communities separately so they always load even if scoped requests fail
            try {
                const commsRes = await api.communities.getAll();
                if (commsRes.data) {
                    setCommunities(commsRes.data);
                }
            } catch (commErr) {
                console.warn('Error cargando comunidades:', commErr);
            }

            if (isOwner) {
                // Para propietarios: cargar solo lo necesario (no propietarios, proveedores, gastos, mantenimientos ni contratos).
                // Las cuotas se consultan sin filtro en cliente: RLS ya devuelve únicamente las suyas.
                const [incidentsRes, docsRes, feesRes, annRes, eventsRes] = await Promise.allSettled([
                    api.incidents.getAll(cid),
                    api.documents.getAll(cid),
                    api.quotas.getAll(),
                    api.announcements.getAll(cid),
                    api.events.getAll(cid),
                ]);

                setIncidents(incidentsRes.status === 'fulfilled' ? (incidentsRes.value.data || []) : []);
                setDocuments(docsRes.status === 'fulfilled' ? (docsRes.value.data || []) : []);
                setFees(feesRes.status === 'fulfilled' ? (feesRes.value.data || []) : []);
                setAnnouncements(annRes.status === 'fulfilled' ? (annRes.value.data || []) : []);
                setEvents(eventsRes.status === 'fulfilled' ? (eventsRes.value.data || []) : []);

                // No cargar ni exponer colecciones de gestión al propietario
                setOwners([]);
                setExpenses([]);
                setProviders([]);
                setMaintenances([]);
                setContracts([]);

                if (feesRes.status === 'rejected') {
                    console.error('Error cargando cuotas del propietario:', feesRes.reason);
                }
                return;
            }

            const [
                incidentsRes, ownersRes, expensesRes,
                docsRes, provRes, feesRes, annRes,
                maintRes, contRes, eventsRes
            ] = await Promise.all([
                api.incidents.getAll(cid),
                api.users.getAll(cid),
                api.expenses.getAll(cid),
                api.documents.getAll(cid),
                api.providers.getAll(cid),
                api.quotas.getAll(cid),
                api.announcements.getAll(cid),
                api.maintenances.getAll(cid),
                api.contracts.getAll(cid),
                api.events.getAll(cid)
            ]);

            console.log('Incidencias:', incidentsRes.data?.length);
            console.log('Propietarios:', ownersRes.data?.length);
            console.log('Cuotas:', feesRes.data?.length);
            console.log('Proveedores:', provRes.data?.length);
            console.log('Gastos:', expensesRes.data?.length);

            setIncidents(incidentsRes.data || []);
            setOwners(ownersRes.data || []);
            setExpenses(expensesRes.data || []);
            setDocuments(docsRes.data || []);
            setProviders(provRes.data || []);
            setFees(feesRes.data || []);
            setAnnouncements(annRes.data || []);
            setMaintenances(maintRes.data || []);
            setContracts(contRes.data || []);
            setEvents(eventsRes.data || []);

        } catch (err: any) {
            console.error('Error loading data', err);
            setError(err.message);
        } finally {
            setLoading(false);
        }
    };

    const login = (_email: string, _role: string) => {
        console.warn('DataContext.login is deprecated. Use useAuth().login');
    };

    const logout = () => authLogout();

    const addIncident = async (newIncident: any) => {
        try {
            setLoading(true);
            const res = await api.incidents.create(newIncident);
            setIncidents(prev => [...prev, res.data]);
        } catch (err) { setError('Error creating incident'); throw err; } finally { setLoading(false); }
    };

    const updateIncidentStatus = async (id: number, status: Incident['estado']) => {
        try {
            const res = await api.incidents.update(id, { estado: status });
            setIncidents(prev => prev.map(i => i.id === id ? res.data : i));
        } catch (err) { setError('Error updating incident status'); throw err; }
    };

    const updateIncident = async (id: number, data: Partial<Incident>): Promise<Incident> => {
        try {
            setLoading(true);
            const res = await api.incidents.update(id, data);
            setIncidents(prev => prev.map(i => i.id === id ? res.data : i));
            return res.data;
        } catch (err) { setError('Error updating incident'); throw err; } finally { setLoading(false); }
    };

    const addAnnouncement = async (newAd: any) => {
        try {
            setLoading(true);
            const cid = selectedCommunityId || currentUser?.comunidad_id || (currentUser as any)?.comunidadId || 1;
            await api.announcements.create({
                ...newAd,
                autorId: currentUser?.id,
                comunidad_id: cid
            });
            const { data: updated } = await api.announcements.getAll(cid);
            if (updated) setAnnouncements(updated);
        } catch (err) { setError('Error creating announcement'); throw err; } finally { setLoading(false); }
    };

    const addOwner = async (newOwner: any) => {
        try {
            setLoading(true);
            const res = await api.users.create(newOwner);
            setOwners(prev => [...prev, res.data]);
        } catch (err) { setError('Error adding owner'); throw err; } finally { setLoading(false); }
    };

    const updateOwner = async (id: number, data: Partial<Owner>) => {
        try {
            setLoading(true);
            const res = await api.users.update(id, data);
            setOwners(prev => prev.map(o => o.id === id ? res.data : o));
        } catch (err) { setError('Error updating owner'); throw err; } finally { setLoading(false); }
    };

    const addExpense = async (newExpense: any) => {
        try {
            setLoading(true);
            await api.expenses.create(newExpense);

            const mapExpenseFromSupabase = (e: any) => ({
                ...e,
                fechaPago: e.fecha_pago ?? e.fechaPago,
                metodoPago: e.metodo_pago ?? e.metodoPago,
                numeroFactura: e.numero_factura ?? e.numeroFactura,
                facturaUrl: e.factura_url ?? e.facturaUrl
            });

            // Recargar gastos desde Supabase después de insertar
            let query = supabase.from('gastos').select('*');
            if (selectedCommunityId) query = query.eq('comunidad_id', selectedCommunityId);
            const { data: gastosRefrescados } = await query.order('fecha', { ascending: false });
            if (gastosRefrescados) {
                setExpenses(gastosRefrescados.map(mapExpenseFromSupabase));
            }
        } catch (err) { setError('Error adding expense'); throw err; } finally { setLoading(false); }
    };

    const addDocument = async (newDoc: any) => {
        try {
            setLoading(true);
            const res = await api.documents.create(newDoc);
            setDocuments(prev => [...prev, res.data]);
        } catch (err) { setError('Error adding document'); throw err; } finally { setLoading(false); }
    };

    const deleteDocument = async (id: number) => {
        try { await api.documents.delete(id); setDocuments(prev => prev.filter(d => d.id !== id)); } catch (err) { setError('Error deleting document'); throw err; }
    };

    const addProvider = async (newProv: any) => {
        try { setLoading(true); const res = await api.providers.create(newProv); setProviders(prev => [...prev, res.data]); } catch (err) { setError('Error adding provider'); throw err; } finally { setLoading(false); }
    };

    const updateProvider = async (updated: Provider) => {
        try { const res = await api.providers.update(updated.id, updated); setProviders(prev => prev.map(p => p.id === updated.id ? res.data : p)); } catch (err) { setError('Error updating provider'); throw err; }
    };

    const deleteProvider = async (id: number) => {
        try { await api.providers.delete(id); setProviders(prev => prev.filter(p => p.id !== id)); } catch (err) { setError('Error deleting provider'); throw err; }
    };

    const addFee = async (newFee: any) => {
        try { setLoading(true); const res = await api.quotas.create(newFee); setFees(prev => [...prev, res.data]); } catch (err) { setError('Error adding fee'); throw err; } finally { setLoading(false); }
    };

    const addFees = async (newFees: any[]) => {
        try {
            setLoading(true);
            for (const f of newFees) { await api.quotas.create(f); }
            const { data: updated } = await api.quotas.getAll(selectedCommunityId || undefined);
            if (updated) setFees(updated);
        } catch (err) { setError('Error adding fees'); throw err; } finally { setLoading(false); }
    };

    const addMaintenance = async (newMaint: any) => {
        try { setLoading(true); const res = await api.maintenances.create(newMaint); setMaintenances(prev => [...prev, res.data]); } catch (err) { setError('Error adding maintenance'); throw err; } finally { setLoading(false); }
    };

    const updateMaintenance = async (updated: Maintenance) => {
        try { const res = await api.maintenances.update(updated.id, updated); setMaintenances(prev => prev.map(m => m.id === updated.id ? res.data : m)); } catch (err) { setError('Error updating maintenance'); throw err; }
    };

    const deleteMaintenance = async (id: number) => {
        try { await api.maintenances.delete(id); setMaintenances(prev => prev.filter(m => m.id !== id)); } catch (err) { setError('Error deleting maintenance'); throw err; }
    };

    const addContract = async (newCont: any) => {
        try { setLoading(true); const res = await api.contracts.create(newCont); setContracts(prev => [...prev, res.data]); } catch (err) { setError('Error adding contract'); throw err; } finally { setLoading(false); }
    };

    const updateContract = async (updated: Contract) => {
        try { const res = await api.contracts.update(updated.id, updated); setContracts(prev => prev.map(c => c.id === updated.id ? res.data : c)); } catch (err) { setError('Error updating contract'); throw err; }
    };

    const deleteContract = async (id: number) => {
        try { await api.contracts.delete(id); setContracts(prev => prev.filter(c => c.id !== id)); } catch (err) { setError('Error deleting contract'); throw err; }
    };

    const addEvent = async (newEvent: any) => {
        try {
            setLoading(true);
            await api.events.create({ ...newEvent, creadoPor: currentUser?.id, comunidadId: selectedCommunityId || currentUser?.communities?.[0] || 1 });
            const { data: updated } = await api.events.getAll(selectedCommunityId || undefined);
            if (updated) setEvents(updated);
        } catch (err) { setError('Error adding event'); throw err; } finally { setLoading(false); }
    };

    const deleteEvent = async (id: number) => {
        try { await api.events.delete(id); setEvents(prev => prev.filter(e => e.id !== id)); } catch (err) { setError('Error deleting event'); throw err; }
    };

    const checkQuotasExist = async (mes: number, año: number) => {
        const res = await api.quotas.getByPeriod(mes, año);
        return res.data || [];
    };

    const toggleFeePaymentStatus = async (feeId: number, targetStatus: 'pagada' | 'pendiente') => {
        try {
            setLoading(true);
            const fee = fees.find(f => f.id === feeId);
            if (!fee) return;
            const res = await api.quotas.togglePaymentStatus(feeId, targetStatus);
            setFees(prev => prev.map(f => f.id === feeId ? res.data : f));
        } catch (err) { setError('Error updating fee status'); throw err; } finally { setLoading(false); }
    };

    const deleteFeesByPeriod = async (comunidadId: number, mes: number, año: number) => {
        try {
            await api.quotas.deleteByPeriod(comunidadId, mes, año);
            setFees(prev => prev.filter(f => !(((f as any).comunidad_id ?? (f as any).comunidadId) === comunidadId && ((f as any).mes ?? f.mes) === mes && ((f as any).año ?? f.año ?? (f as any).anio) === año)));
        } catch (err) { setError('Error deleting fees by period'); throw err; }
    };

    const deleteFee = async (id: number) => {
        try { await api.quotas.delete(id); setFees(prev => prev.filter(f => f.id !== id)); } catch (err) { setError('Error deleting fee'); throw err; }
    };

    const addProperty = (newProp: Omit<Property, 'id'>) => {
        const prop = { ...newProp, id: Math.max(...properties.map(p => p.id), 0) + 1 };
        setProperties([...properties, prop]);
    };
    const updateProperty = (updatedProp: Property) => {
        setProperties(properties.map(p => p.id === updatedProp.id ? updatedProp : p));
    };
    const deleteProperty = (id: number) => {
        setProperties(properties.filter(p => p.id !== id));
    };

    const addBudgetLine = (newLine: Omit<BudgetLine, 'id'>) => {
        const line = { ...newLine, id: Math.max(...budgetLines.map(b => b.id), 0) + 1 };
        setBudgetLines([...budgetLines, line]);
    }
    const updateBudgetLine = (updatedLine: BudgetLine) => {
        setBudgetLines(budgetLines.map(b => b.id === updatedLine.id ? updatedLine : b));
    }

    return (
        <DataContext.Provider value={{
            currentUser, loading, error, users: owners, owners, properties, fees, addFee, addFees, deleteFee, deleteFeesByPeriod, toggleFeePaymentStatus, incidents, expenses, addExpense, documents, addDocument, deleteDocument, announcements, events, addEvent, deleteEvent, communities, login, logout, addIncident, updateIncidentStatus, updateIncident, addAnnouncement, addOwner, updateOwner, addProperty, updateProperty, deleteProperty, budgetLines, addBudgetLine, updateBudgetLine, providers, addProvider, updateProvider, deleteProvider, maintenances, addMaintenance, updateMaintenance, deleteMaintenance, contracts, addContract, updateContract, deleteContract, checkQuotasExist, settings, updateSettings, clearError, setFees, refreshData: loadAllData
        }}>
            {children}
        </DataContext.Provider>
    );
};

export const useData = () => {
    const context = useContext(DataContext);
    if (!context) throw new Error('useData must be used within a DataProvider');
    return context;
};
