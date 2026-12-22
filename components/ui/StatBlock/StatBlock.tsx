import { Card, CardContent, CardHeader, CardTitle } from '../card';
import { cn } from '@/lib/utils';

interface StatBlockProps {
  title: string;
  value: string | number;
  trend?: number;
  isPositive?: boolean;
}

export const StatBlock = ({ title, value, trend, isPositive }: StatBlockProps) => {
  return (
    <Card className="gap-2 py-5">
      <CardHeader className="gap-0">
        <CardTitle className="text-sm font-medium text-muted-foreground">{title}</CardTitle>
      </CardHeader>
      <CardContent className="flex flex-col gap-2">
        <div className="text-2xl font-semibold tracking-tight">{value}</div>
        {trend !== undefined && (
          <div className={cn('text-sm font-semibold', isPositive ? 'text-emerald-500' : 'text-destructive')}>
            {isPositive ? '↗' : '↘'} {trend}%
          </div>
        )}
      </CardContent>
    </Card>
  );
};
