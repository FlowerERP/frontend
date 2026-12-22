'use client';

import { useRef, useState } from 'react';
import Image from 'next/image';
import { Upload } from 'lucide-react';
import { useToast } from '../../../providers/ToastProvider';
import { Label } from '../label';

interface FileInputProps {
  label: string;
  onChange: (base64: string) => void;
  initialImage?: string;
}

export const FileInput = ({ label, onChange, initialImage }: FileInputProps) => {
  const [selectedPreview, setSelectedPreview] = useState<string | null>(null);
  const [fileName, setFileName] = useState<string>('');
  const fileInputRef = useRef<HTMLInputElement>(null);
  const { showToast } = useToast();
  const preview = selectedPreview ?? initialImage ?? null;

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const isHeic = file.type === 'image/heic'
      || file.type === 'image/heif'
      || file.name.toLowerCase().endsWith('.heic')
      || file.name.toLowerCase().endsWith('.heif');

    if (!file.type.startsWith('image/') || isHeic) {
      showToast('Формат HEIC/HEIF не поддерживается. Пожалуйста, выберите JPG, PNG или WebP.', 'error');
      if (fileInputRef.current) fileInputRef.current.value = '';
      return;
    }

    const reader = new FileReader();
    reader.onloadend = () => {
      const base64String = reader.result as string;
      setSelectedPreview(base64String);
      setFileName(file.name);
      onChange(base64String);
    };
    reader.readAsDataURL(file);
  };

  return (
    <div className="flex flex-col gap-2">
      <Label>{label}</Label>
      <div
        className="cursor-pointer rounded-md border border-dashed border-input bg-transparent p-6 text-center transition-colors hover:border-ring hover:bg-accent/40"
        onClick={() => fileInputRef.current?.click()}
      >
        <input
          type="file"
          accept="image/jpeg,image/png,image/webp,image/gif"
          className="hidden"
          ref={fileInputRef}
          onChange={handleFileChange}
        />

        {preview ? (
          <div className="flex items-center gap-4 text-left">
            <div className="relative size-[60px] overflow-hidden rounded-md border">
              <Image src={preview} alt="Preview" fill className="object-cover" unoptimized />
            </div>
            <div className="flex flex-col gap-1">
              <span className="text-sm font-medium">{fileName || 'Текущее фото'}</span>
              <span className="text-xs text-muted-foreground">Нажмите, чтобы изменить</span>
            </div>
          </div>
        ) : (
          <div className="flex flex-col items-center gap-2 text-muted-foreground">
            <Upload size={24} />
            <span className="text-xs">Нажмите, чтобы загрузить фото</span>
          </div>
        )}
      </div>
    </div>
  );
};
