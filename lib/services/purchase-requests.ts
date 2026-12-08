import { PurchaseRequest, RequestItem } from '../types';

const ACTIVE_KEY = 'flower-shop-active-request';
const HISTORY_KEY = 'flower-shop-request-history';

let cachedActive: PurchaseRequest | null = null;
let cachedHistory: PurchaseRequest[] | null = null;
let isInitialized = false;

const calculateTotal = (items: RequestItem[]) =>
    items.reduce((sum, item) => sum + item.customPrice * item.quantity, 0);

export const requestService = {
    getActiveRequest: (): PurchaseRequest | null => {
        if (typeof window === 'undefined') return null;
        if (isInitialized) return cachedActive;

        const stored = localStorage.getItem(ACTIVE_KEY);
        if (stored) cachedActive = JSON.parse(stored);
        isInitialized = true;
        return cachedActive;
    },

    saveActiveRequest: (items: RequestItem[]): void => {
        const request: PurchaseRequest = {
            id: crypto.randomUUID(),
            createdAt: new Date().toISOString(),
            status: 'active',
            totalAmount: calculateTotal(items),
            items,
        };
        localStorage.setItem(ACTIVE_KEY, JSON.stringify(request));
        cachedActive = request;
        isInitialized = true;
    },

    completeRequest: (): void => {
        if (!cachedActive) return;

        const completed: PurchaseRequest = {
            ...cachedActive,
            status: 'completed',
            completedAt: new Date().toISOString(),
        };

        // Добавляем в историю
        const history = requestService.getHistory();
        const updatedHistory = [completed, ...history || []];
        localStorage.setItem(HISTORY_KEY, JSON.stringify(updatedHistory));
        cachedHistory = updatedHistory;

        // Очищаем активную
        localStorage.removeItem(ACTIVE_KEY);
        cachedActive = null;
        isInitialized = true;
    },

    clearActiveRequest: (): void => {
        localStorage.removeItem(ACTIVE_KEY);
        cachedActive = null;
        isInitialized = true;
    },

    getHistory: (): PurchaseRequest[] | null => {
        if (typeof window === 'undefined') return [];
        if (cachedHistory) return cachedHistory;

        const stored = localStorage.getItem(HISTORY_KEY);
        if (stored) cachedHistory = JSON.parse(stored);
        else cachedHistory = [];
        return cachedHistory;
    }
};

export const subscribeToRequest = (callback: () => void) => {
    window.addEventListener('storage', callback);
    window.addEventListener('request-updated', callback);
    return () => {
        window.removeEventListener('storage', callback);
        window.removeEventListener('request-updated', callback);
    };
};