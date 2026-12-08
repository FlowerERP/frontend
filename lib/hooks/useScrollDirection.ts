'use client';

import { useState, useEffect } from 'react';

export const useScrollDirection = () => {
  const [isScrollingDown, setIsScrollingDown] = useState(false);
  const [lastScrollY, setLastScrollY] = useState(0);

  useEffect(() => {
    const handleScroll = () => {
      const currentScrollY = window.scrollY;
      
      // Игнорируем микро-скроллы (менее 10px)
      if (Math.abs(currentScrollY - lastScrollY) < 10) return;

      // Если скроллим вниз и ушли дальше 50px от верха — прячем
      if (currentScrollY > lastScrollY && currentScrollY > 50) {
        setIsScrollingDown(true);
      } 
      // Если скроллим вверх — показываем
      else if (currentScrollY < lastScrollY) {
        setIsScrollingDown(false);
      }

      setLastScrollY(currentScrollY);
    };

    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, [lastScrollY]);

  return { isScrollingDown };
};