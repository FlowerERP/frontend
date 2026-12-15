'use client';

import { useRef, useState, useEffect } from 'react';
import Image from 'next/image';
import { Upload } from 'lucide-react';
import { useToast } from '../../../providers/ToastProvider';
import styles from './FileInput.module.css';

interface FileInputProps {
  label: string;
  onChange: (base64: string) => void;
  initialImage?: string; // <--- Для отображения текущей картинки при редактировании
}

export const FileInput = ({ label, onChange, initialImage }: FileInputProps) => {
  const [preview, setPreview] = useState<string | null>(initialImage || null);
  const [fileName, setFileName] = useState<string>('');
  const fileInputRef = useRef<HTMLInputElement>(null);
  const { showToast } = useToast();

  // Обновляем превью, если пришел initialImage (при открытии модалки редактирования)
  useEffect(() => {
    if (initialImage) {
      setPreview(initialImage);
    }
  }, [initialImage]);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    // Проверка на поддерживаемые форматы (исключаем HEIC)
    const isHeic = file.type === 'image/heic' || file.type === 'image/heif' || file.name.toLowerCase().endsWith('.heic') || file.name.toLowerCase().endsWith('.heif');

    if (!file.type.startsWith('image/') || isHeic) {
      showToast('Формат HEIC/HEIF не поддерживается. Пожалуйста, выберите JPG, PNG или WebP.', 'error');
      // Сбрасываем значение инпута, чтобы можно было выбрать другой файл
      if (fileInputRef.current) fileInputRef.current.value = '';
      return;
    }

    const reader = new FileReader();
    reader.onloadend = () => {
      const base64String = reader.result as string;
      setPreview(base64String);
      setFileName(file.name);
      onChange(base64String); // Отдаем Base64 наверх в форму
    };
    reader.readAsDataURL(file);
  };

  return (
      <div className={styles['file-input-wrapper']}>
        <span className={styles['file-input-label-text']}>{label}</span>

        <div
            className={styles['file-input-dropzone']}
            onClick={() => fileInputRef.current?.click()}
        >
          <input
              type="file"
              accept="image/jpeg,image/png,image/webp,image/gif" // <--- Явно разрешаем только безопасные форматы
              className={styles['file-input-hidden']}
              ref={fileInputRef}
              onChange={handleFileChange}
          />

          {preview ? (
              <div className={styles['file-input-preview']}>
                <div style={{ position: 'relative', width: 60, height: 60 }}>
                  <Image
                      src={preview}
                      alt="Preview"
                      fill
                      style={{ objectFit: 'cover', borderRadius: 'var(--radius-md)' }}
                      unoptimized={true}
                  />
                </div>
                <div className={styles['file-input-info']}>
                  <span className={styles['file-input-filename']}>{fileName || 'Текущее фото'}</span>
                  <span className={styles['file-input-hint']}>Нажмите, чтобы изменить</span>
                </div>
              </div>
          ) : (
              <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '8px' }}>
                <Upload size={24} color="var(--text-muted)" />
                <span className={styles['file-input-hint']}>Нажмите, чтобы загрузить фото</span>
              </div>
          )}
        </div>
      </div>
  );
};