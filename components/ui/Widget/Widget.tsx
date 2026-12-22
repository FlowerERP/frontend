import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../card';

interface WidgetProps {
  title: string;
  icon: React.ReactNode;
  value: string | number;
  footer?: React.ReactNode;
}

export const Widget = ({ title, icon, value, footer }: WidgetProps) => {
  return (
    <Card className="min-w-0 gap-3 py-5">
      <CardHeader className="gap-0">
        <CardTitle className="flex min-w-0 items-center gap-2 text-sm font-medium text-muted-foreground">
          <span className="shrink-0">{icon}</span>
          <span className="min-w-0 break-words">{title}</span>
        </CardTitle>
      </CardHeader>
      <CardContent className="flex min-w-0 flex-col gap-2">
        <div className="text-2xl font-bold tracking-tight break-words sm:text-3xl">{value}</div>
        {footer && <CardDescription>{footer}</CardDescription>}
      </CardContent>
    </Card>
  );
};
