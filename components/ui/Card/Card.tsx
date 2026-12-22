import { Card as ShadcnCard } from "../card";
import { cn } from "@/lib/utils";

interface CardProps extends React.HTMLAttributes<HTMLDivElement> {
  hoverable?: boolean;
}

export const Card = ({ children, hoverable = false, className = "", ...props }: CardProps) => {
  return (
    <ShadcnCard
      className={cn("px-6", hoverable && "transition-colors hover:bg-accent/40", className)}
      {...props}
    >
      {children}
    </ShadcnCard>
  );
};
