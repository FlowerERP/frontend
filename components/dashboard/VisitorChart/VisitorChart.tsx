'use client';

import { useState } from 'react';
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { Card } from '../../ui/Card/Card';
import { Tabs } from '../../ui/Tabs/Tabs';
import styles from './VisitorChart.module.css';

const mockData = [
  { date: '3 апр', mobile: 1200, desktop: 800 },
  { date: '9 апр', mobile: 2100, desktop: 1100 },
  { date: '15 апр', mobile: 1800, desktop: 900 },
  { date: '21 апр', mobile: 2400, desktop: 1300 },
  { date: '27 апр', mobile: 1500, desktop: 700 },
  { date: '3 мая', mobile: 3000, desktop: 1600 },
  { date: '9 мая', mobile: 2800, desktop: 1400 },
  { date: '15 мая', mobile: 1800, desktop: 800 },
  { date: '22 мая', mobile: 2600, desktop: 1200 },
  { date: '29 мая', mobile: 3200, desktop: 1700 },
  { date: '4 июн', mobile: 2200, desktop: 1000 },
  { date: '10 июн', mobile: 2900, desktop: 1500 },
  { date: '16 июн', mobile: 3500, desktop: 1900 },
  { date: '22 июн', mobile: 3100, desktop: 1600 },
  { date: '30 июн', mobile: 3800, desktop: 2100 },
];

const TAB_OPTIONS = [
  { id: '3m', label: 'Последние 3 месяца' },
  { id: '30d', label: 'Последние 30 дней' },
  { id: '7d', label: 'Последние 7 дней' },
];

export const VisitorChart = () => {
  const [activeTab, setActiveTab] = useState('3m');

  return (
    <Card className={styles['chart-card']}>
      <div className={styles['chart-card__header']}>
        <div className={styles['chart-card__title-group']}>
          <h2 className={styles['chart-card__title']}>Общая статистика</h2>
          <span className={styles['chart-card__subtitle']}>Данные за выбранный период</span>
        </div>
        
        <Tabs 
          tabs={TAB_OPTIONS} 
          activeTab={activeTab} 
          onChange={setActiveTab} 
        />
      </div>

      <div className={styles['chart-card__body']}>
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={mockData} margin={{ top: 10, right: 0, left: 0, bottom: 0 }}>
            <defs>
              {/* Используем наши новые переменные для градиента */}
              <linearGradient id="colorMobile" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="var(--chart-fill-start)" stopOpacity={1}/>
                <stop offset="95%" stopColor="var(--chart-fill-end)" stopOpacity={1}/>
              </linearGradient>
            </defs>
            
            <CartesianGrid strokeDasharray="3 3" stroke="var(--border-color)" vertical={false} opacity={0.3} />
            
            <XAxis 
              dataKey="date" 
              stroke="var(--text-muted)" 
              fontSize={12} 
              tickLine={false} 
              axisLine={false} 
              dy={10}
            />
            <YAxis hide />
            
            <Tooltip 
              contentStyle={{ 
                backgroundColor: 'var(--bg-main)', 
                borderColor: 'var(--border-color)',
                color: 'var(--text-main)',
                borderRadius: 'var(--radius-md)',
                boxShadow: '0 4px 12px rgba(0,0,0,0.1)'
              }} 
            />
            
            {/* Основная линия графика */}
            <Area 
              type="monotone" 
              dataKey="mobile" 
              stroke="var(--chart-line)" 
              strokeWidth={1.5}
              fillOpacity={1} 
              fill="url(#colorMobile)" 
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>
    </Card>
  );
};