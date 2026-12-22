'use client';

import { Dialog, DialogContent, DialogHeader, DialogTitle } from '../dialog';
import { cn } from '@/lib/utils';

interface ModalProps {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  children: React.ReactNode;
  size?: 'default' | 'large' | 'xl';
}

const SIZE_CLASS = {
  default: 'sm:max-w-lg',
  large: 'sm:max-w-2xl',
  xl: 'sm:max-w-4xl',
};

export const Modal = ({ isOpen, onClose, title, children, size = 'default' }: ModalProps) => {
  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className={cn('max-h-[90vh] overflow-y-auto', SIZE_CLASS[size])}>
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
        </DialogHeader>
        {children}
      </DialogContent>
    </Dialog>
  );
};
