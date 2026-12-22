'use client';

import { Label } from '../label';
import { Switch as SwitchPrimitive } from '../switch';

interface SwitchProps {
  id: string;
  label: string;
  description?: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
}

export const Switch = ({ id, label, description, checked, onChange }: SwitchProps) => {
  return (
    <div className="flex items-center justify-between gap-4 border-b border-border py-4 last:border-b-0">
      <div className="grid gap-1">
        <Label htmlFor={id}>{label}</Label>
        {description && <span className="text-sm text-muted-foreground">{description}</span>}
      </div>
      <SwitchPrimitive id={id} checked={checked} onCheckedChange={onChange} />
    </div>
  );
};
