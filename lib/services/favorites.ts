const STORAGE_KEY = 'flower-shop-favorite-types';
let cachedFavorites: string[] | null = null;

export const favoritesService = {
    getFavorites: (): string[] => {
        if (typeof window === 'undefined') return [];
        if (cachedFavorites) return cachedFavorites;

        const stored = localStorage.getItem(STORAGE_KEY);
        if (!stored) {
            cachedFavorites = [];
            return cachedFavorites;
        }
        cachedFavorites = JSON.parse(stored);
        return cachedFavorites!;
    },

    toggleFavorite: (typeId: string): void => {
        const favorites = favoritesService.getFavorites();
        let updated;
        if (favorites.includes(typeId)) {
            updated = favorites.filter((id) => id !== typeId);
        } else {
            updated = [...favorites, typeId];
        }
        localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
        cachedFavorites = updated;
    }
};

export const subscribeToFavorites = (callback: () => void) => {
    window.addEventListener('storage', callback);
    window.addEventListener('favorites-updated', callback);
    return () => {
        window.removeEventListener('storage', callback);
        window.removeEventListener('favorites-updated', callback);
    };
};