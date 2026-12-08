'use client';

import { useEffect, useRef } from 'react';
import styles from './Modal.module.css';

interface ModalProps {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  children: React.ReactNode;
  size?: 'default' | 'large';
}

export const Modal = ({ isOpen, onClose, title, children, size = 'default' }: ModalProps) => {
  const onCloseRef = useRef(onClose);
  const modalRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    onCloseRef.current = onClose;
  }, [onClose]);

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      // Закрытие по Esc
      if (event.key === 'Escape') {
        onCloseRef.current();
      }

      // Ловушка фокуса (Tab)
      if (event.key === 'Tab' && modalRef.current) {
        // Обновленный селектор: игнорируем все элементы с tabindex="-1"
        const focusableElements = modalRef.current.querySelectorAll(
            'a[href]:not([tabindex="-1"]), button:not([disabled]):not([tabindex="-1"]), textarea:not([tabindex="-1"]), input:not([tabindex="-1"]), select:not([tabindex="-1"]), [tabindex]:not([tabindex="-1"])'
        );

        if (focusableElements.length === 0) return;

        const firstElement = focusableElements[0] as HTMLElement;
        const lastElement = focusableElements[focusableElements.length - 1] as HTMLElement;

        if (event.shiftKey && document.activeElement === firstElement) {
          event.preventDefault();
          lastElement.focus();
        } else if (!event.shiftKey && document.activeElement === lastElement) {
          event.preventDefault();
          firstElement.focus();
        }
      }
    };

    if (isOpen) {
      document.addEventListener('keydown', handleKeyDown);
      document.body.style.overflow = 'hidden';

      // Автофокус на первый инпут при открытии (с задержкой для анимации)
      setTimeout(() => {
        if (modalRef.current) {
          const firstInput = modalRef.current.querySelector('input, select, textarea');
          if (firstInput) (firstInput as HTMLElement).focus();
        }
      }, 100);
    } else {
      document.body.style.overflow = 'unset';
    }

    return () => {
      document.removeEventListener('keydown', handleKeyDown);
      document.body.style.overflow = 'unset';
    };
  }, [isOpen]);

  if (!isOpen) return null;

  return (
      <div className={styles['modal-overlay']} onClick={onClose}>
        <div
            className={`${styles.modal} ${size === 'large' ? styles['modal--large'] : ''}`}
            onClick={(e) => e.stopPropagation()}
            ref={modalRef}
        >
          <div className={styles.modal__header}>
            <h3 className={styles.modal__title}>{title}</h3>
            {/* Кнопка закрытия исключена из Tab-навигации */}
            <button
                className={styles.modal__close}
                onClick={onClose}
                tabIndex={-1}
            >
              &times;
            </button>
          </div>
          <div className={styles.modal__body}>
            {children}
          </div>
        </div>
      </div>
  );
};