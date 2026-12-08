'use client';

import { CheckCircle2, XCircle, Info, X } from 'lucide-react';
import styles from './Toast.module.css';

export type ToastType = 'success' | 'error' | 'info';

interface ToastProps {
    message: string;
    type: ToastType;
    onClose: () => void;
}

export const Toast = ({ message, type, onClose }: ToastProps) => {
    const icons = {
        success: <CheckCircle2 size={18} color="#22c55e" />,
        error: <XCircle size={18} color="#ef4444" />,
        info: <Info size={18} color="var(--primary)" />,
    };

    return (
        <div className={`${styles.toast} ${styles[`toast--${type}`]}`}>
            {icons[type]}
            <span className={styles.toast__message}>{message}</span>
            <button onClick={onClose} className={styles.toast__close} tabIndex={-1}>
                <X size={16} />
            </button>
        </div>
    );
};