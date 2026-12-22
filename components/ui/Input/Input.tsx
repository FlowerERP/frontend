import { Input as InputPrimitive } from "../input";
import { Label } from "../label";
import { cn } from "@/lib/utils";

interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label: string;
}

export const Input = ({ label, id, className = "", ...props }: InputProps) => {
  return (
    <div className={cn("flex flex-col gap-2", className)}>
      <Label htmlFor={id}>{label}</Label>
      <InputPrimitive id={id} {...props} />
    </div>
  );
};
