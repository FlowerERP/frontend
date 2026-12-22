import { Badge } from '../../ui/badge';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../../ui/card';
import { StatCardData } from '../../../lib/constants';

export const StatCard = ({ data }: { data: StatCardData }) => {
  return (
    <Card className="gap-4">
      <CardHeader className="flex-row items-center justify-between">
        <CardTitle className="text-sm font-medium text-muted-foreground">{data.title}</CardTitle>
        <Badge variant={data.badgeType === 'positive' ? 'secondary' : 'destructive'}>
          {data.badgeType === 'positive' ? '↗' : '↘'} {data.badgeValue}
        </Badge>
      </CardHeader>
      <CardContent className="flex flex-col gap-2">
        <div className="text-3xl font-bold tracking-tight">{data.value}</div>
        <div className="text-sm font-medium">
          {data.description} <span className="opacity-70">{data.trendIcon}</span>
        </div>
        <CardDescription>{data.subtext}</CardDescription>
      </CardContent>
    </Card>
  );
};