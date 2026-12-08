'use client';

import { useState, useEffect } from 'react';
import { Flower } from '../types';

export interface CartItem {
    flower: Flower;
    quantity: number;
    customPrice: number;
}

export const usePersistentCart = (storageKey: string, allFlowers: Flower[]) => {
    const [cart, setCart] = useState<CartItem[]>([]);
    const [isHydrated, setIsHydrated] = useState(false);

    // 1. Загрузка из localStorage при монтировании
    useEffect(() => {
        const saved = localStorage.getItem(storageKey);
        if (saved) {
            try {
                const parsed = JSON.parse(saved);
                // Восстанавливаем ссылки на актуальные цветы
                const restoredCart = parsed
                    .map((item: any) => {
                        const flower = allFlowers.find((f) => f.id === item.flowerId);
                        if (flower) {
                            return { flower, quantity: item.quantity, customPrice: item.customPrice };
                        }
                        return null;
                    })
                    .filter(Boolean) as CartItem[];

                setCart(restoredCart);
            } catch (e) {
                console.error('Failed to parse cart from storage', e);
            }
        }
        setIsHydrated(true);
    }, [storageKey, allFlowers]); // Зависимость от allFlowers нужна, чтобы при загрузке цветов найти их

    // 2. Сохранение в localStorage при изменении корзины
    useEffect(() => {
        if (isHydrated) {
            const toSave = cart.map((item) => ({
                flowerId: item.flower.id,
                quantity: item.quantity,
                customPrice: item.customPrice,
            }));
            localStorage.setItem(storageKey, JSON.stringify(toSave));
        }
    }, [cart, storageKey, isHydrated]);

    return { cart, setCart, isHydrated };
};