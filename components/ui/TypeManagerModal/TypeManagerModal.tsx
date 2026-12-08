'use client';

import { useState } from 'react';
import { Check, Pencil, Trash2, X } from 'lucide-react';
import { ProductType } from '../../../lib/types';
import { Modal } from '../Modal/Modal';
import { Input } from '../Input/Input';
import styles from './TypeManagerModal.module.css';

interface TypeManagerModalProps {
    isOpen: boolean;
    onClose: () => void;
    types: ProductType[];
    onAdd: (name: string) => void;
    onUpdate: (id: string, name: string) => void;
    onDelete: (id: string) => void;
}

export const TypeManagerModal = ({ isOpen, onClose, types, onAdd, onUpdate, onDelete }: TypeManagerModalProps) => {
    const [newTypeName, setNewTypeName] = useState('');
    const [editingId, setEditingId] = useState<string | null>(null);
    const [editName, setEditName] = useState('');

    const handleAdd = (e: React.FormEvent) => {
        e.preventDefault();
        if (newTypeName.trim()) {
            onAdd(newTypeName.trim());
            setNewTypeName('');
        }
    };

    const startEdit = (type: ProductType) => {
        setEditingId(type.id);
        setEditName(type.name);
    };

    const saveEdit = () => {
        if (editingId && editName.trim()) {
            onUpdate(editingId, editName.trim());
            setEditingId(null);
        }
    };

    return (
        <Modal isOpen={isOpen} onClose={onClose} title="Управление типами">
            {/* Форма добавления нового типа */}
            <form onSubmit={handleAdd} style={{ display: 'flex', gap: '8px', alignItems: 'flex-end' }}>
                <Input
                    label="Новый тип"
                    id="newType"
                    value={newTypeName}
                    onChange={(e) => setNewTypeName(e.target.value)}
                />
                <button
                    type="submit"
                    className="btn-submit"
                    style={{
                        height: '40px',
                        backgroundColor: 'var(--primary)',
                        color: 'white',
                        padding: '0 16px',
                        borderRadius: 'var(--radius-md)',
                        fontWeight: 500,
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center'
                    }}
                >
                    Добавить
                </button>
            </form>

            {/* Список типов */}
            <div className={styles.list}>
                {types.map((type) => (
                    <div key={type.id} className={styles.item}>
                        {editingId === type.id ? (
                            <>
                                <input
                                    autoFocus
                                    value={editName}
                                    onChange={(e) => setEditName(e.target.value)}
                                    className={styles.input}
                                    onKeyDown={(e) => e.key === 'Enter' && saveEdit()}
                                />
                                <div className={styles.actions}>
                                    {/* Убрали из Tab-навигации */}
                                    <button onClick={saveEdit} className={styles['btn-icon']} title="Сохранить" tabIndex={-1}>
                                        <Check size={16} />
                                    </button>
                                    <button onClick={() => setEditingId(null)} className={styles['btn-icon']} title="Отмена" tabIndex={-1}>
                                        <X size={16} />
                                    </button>
                                </div>
                            </>
                        ) : (
                            <>
                                <span style={{ fontSize: '0.9rem', color: 'var(--text-main)' }}>{type.name}</span>
                                <div className={styles.actions}>
                                    {/* Убрали из Tab-навигации */}
                                    <button onClick={() => startEdit(type)} className={styles['btn-icon']} title="Редактировать" tabIndex={-1}>
                                        <Pencil size={16} />
                                    </button>
                                    <button onClick={() => onDelete(type.id)} className={`${styles['btn-icon']} ${styles['btn-icon--danger']}`} title="Удалить" tabIndex={-1}>
                                        <Trash2 size={16} />
                                    </button>
                                </div>
                            </>
                        )}
                    </div>
                ))}
                {types.length === 0 && (
                    <div style={{ color: 'var(--text-muted)', fontSize: '0.9rem', textAlign: 'center', padding: '16px' }}>
                        Типы не созданы
                    </div>
                )}
            </div>
        </Modal>
    );
};