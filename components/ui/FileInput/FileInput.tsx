'use client';

import { useRef, useState } from 'react';
import Image from 'next/image'; // Импортируем Image
import { Upload } from 'lucide-react';
import styles from './FileInput.module.css';

interface FileInputProps {
  label: string;
  onChange: (base64: string) => void;
}

export const FileInput = ({ label, onChange }: FileInputProps) => {
  const [preview, setPreview] = useState<string | null>(null);
  const [fileName, setFileName] = useState<string>('');
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      alert('Пожалуйста, выберите изображение (JPEG, PNG и т.д.)');
      return;
    }

    const reader = new FileReader();
    reader.onloadend = () => {
      const base64String = reader.result as string;
      setPreview(base64String);
      setFileName(file.name);
      onChange(base64String); 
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
          accept="image/*"
          className={styles['file-input-hidden']}
          ref={fileInputRef}
          onChange={handleFileChange}
        />
        
        {preview ? (
          <div className={styles['file-input-preview']}>
            {/* Обертка для next/image с фиксированными размерами */}
            <div style={{ position: 'relative', width: 60, height: 60 }}>
                <Image 
                    src={preview} 
                    alt="Preview" 
                    fill
                    sizes="60px" // <-- Добавили sizes
                    style={{ objectFit: 'cover', borderRadius: 'var(--radius-md)' }}
                    unoptimized={true}
                />
            </div>
            <div className={styles['file-input-info']}>
              <span className={styles['file-input-filename']}>{fileName}</span>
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