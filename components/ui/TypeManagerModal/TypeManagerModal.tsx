'use client';

import { useState } from 'react';
import { Check, Lock, Pencil, Trash2, X } from 'lucide-react';
import { ProductType } from '../../../lib/types';
import { isSystemTypeId } from '../../../lib/services/types';
import { Modal } from '../Modal/Modal';
import { Input } from '../Input/Input';
import { Button } from '../button';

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
            <form onSubmit={handleAdd} className="flex items-end gap-2">
                <Input
                    label="Новый тип"
                    id="newType"
                    className="min-w-0 flex-1"
                    value={newTypeName}
                    onChange={(e) => setNewTypeName(e.target.value)}
                />
                <Button type="submit" className="shrink-0">Добавить</Button>
            </form>

            <div className="mt-4 flex max-h-80 flex-col gap-2 overflow-y-auto">
                {types.map((type) => {
                    const isSystem = type.system || isSystemTypeId(type.id);

                    return (
                    <div key={type.id} className="flex min-h-10 items-center justify-between gap-3 rounded-md border px-3 py-2 hover:bg-muted">
                        {editingId === type.id ? (
                            <>
                                <input
                                    autoFocus
                                    value={editName}
                                    onChange={(e) => setEditName(e.target.value)}
                                    className="h-8 flex-1 rounded-md border border-input bg-transparent px-2 text-sm outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50"
                                    onKeyDown={(e) => e.key === 'Enter' && saveEdit()}
                                />
                                <div className="flex gap-1">
                                    <Button type="button" variant="ghost" size="icon" onClick={saveEdit} title="Сохранить" tabIndex={-1}>
                                        <Check size={16} />
                                    </Button>
                                    <Button type="button" variant="ghost" size="icon" onClick={() => setEditingId(null)} title="Отмена" tabIndex={-1}>
                                        <X size={16} />
                                    </Button>
                                </div>
                            </>
                        ) : (
                            <>
                                <span className="text-sm">{type.name}</span>
                                {isSystem ? (
                                    <span className="inline-flex items-center gap-1.5 text-xs whitespace-nowrap text-muted-foreground" title="Системный тип: недоступен для изменения и удаления">
                                        <Lock size={14} /> Системный
                                    </span>
                                ) : (
                                <div className="flex gap-1">
                                    <Button type="button" variant="ghost" size="icon" onClick={() => startEdit(type)} title="Редактировать" tabIndex={-1}>
                                        <Pencil size={16} />
                                    </Button>
                                    <Button type="button" variant="ghost" size="icon" className="hover:bg-destructive/10 hover:text-destructive" onClick={() => onDelete(type.id)} title="Удалить" tabIndex={-1}>
                                        <Trash2 size={16} />
                                    </Button>
                                </div>
                                )}
                            </>
                        )}
                    </div>
                    );
                })}
                {types.length === 0 && (
                    <div className="p-4 text-center text-sm text-muted-foreground">
                        Типы не созданы
                    </div>
                )}
            </div>
        </Modal>
    );
};