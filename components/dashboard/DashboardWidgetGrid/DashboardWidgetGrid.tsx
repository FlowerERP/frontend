'use client';

import { useEffect, useRef, useState } from 'react';
import { Check, LayoutGrid, Plus, X } from 'lucide-react';
import {
  DashboardWidgetId,
  DashboardWidgetSize,
  DashboardWidgetSizes,
} from '../../../lib/types';
import {
  DASHBOARD_WIDGET_SIZES,
  DashboardWidgetMeta,
  DEFAULT_WIDGET_SIZE,
  getDashboardWidgetTitle,
} from '../../../lib/utils/dashboard-widgets';
import { cn } from '@/lib/utils';
import styles from './DashboardWidgetGrid.module.css';

const PREVIEW_BASE_WIDTH = 420;
const PREVIEW_FALLBACK_HEIGHT = 140;

interface DashboardWidgetGridProps {
  widgets: DashboardWidgetId[];
  sizes: DashboardWidgetSizes;
  hiddenWidgets: DashboardWidgetMeta[];
  isEditing: boolean;
  renderWidget: (widgetId: DashboardWidgetId) => React.ReactNode;
  onMove: (fromIndex: number, toIndex: number) => void;
  onRemove: (widgetId: DashboardWidgetId) => void;
  onResize: (widgetId: DashboardWidgetId, size: DashboardWidgetSize) => void;
  onAdd: (widgetId: DashboardWidgetId) => void;
  onDone: () => void;
}

interface WidgetPreviewProps {
  title: string;
  onAdd: () => void;
  children: React.ReactNode;
}

const WidgetPreview = ({ title, onAdd, children }: WidgetPreviewProps) => {
  const frameRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(1);
  const [frameHeight, setFrameHeight] = useState(PREVIEW_FALLBACK_HEIGHT);

  useEffect(() => {
    const frame = frameRef.current;
    const canvas = canvasRef.current;
    if (!frame || !canvas) return;

    const updateSize = () => {
      const width = frame.clientWidth;
      const height = canvas.offsetHeight;
      if (!width || !height) return;

      const nextScale = width / PREVIEW_BASE_WIDTH;
      setScale(nextScale);
      setFrameHeight(Math.ceil(height * nextScale));
    };

    const observer = new ResizeObserver(updateSize);
    observer.observe(frame);
    observer.observe(canvas);
    updateSize();

    return () => observer.disconnect();
  }, []);

  const handleKeyDown = (event: React.KeyboardEvent<HTMLDivElement>) => {
    if (event.key !== 'Enter' && event.key !== ' ') return;

    event.preventDefault();
    onAdd();
  };

  return (
    <div
      role="button"
      tabIndex={0}
      className={styles['widget-preview']}
      aria-label={`Добавить виджет «${title}»`}
      title={`Добавить «${title}»`}
      onClick={onAdd}
      onKeyDown={handleKeyDown}
    >
      <div
        ref={frameRef}
        className={styles['widget-preview__frame']}
        style={{ height: `${frameHeight}px` }}
      >
        <div
          ref={canvasRef}
          className={styles['widget-preview__canvas']}
          style={{ transform: `scale(${scale})` }}
          aria-hidden="true"
          inert={true}
        >
          {children}
        </div>
      </div>
      <span className={styles['widget-preview__add']} aria-hidden="true">
        <Plus size={16} />
      </span>
    </div>
  );
};

export const DashboardWidgetGrid = ({
  widgets,
  sizes,
  hiddenWidgets,
  isEditing,
  renderWidget,
  onMove,
  onRemove,
  onResize,
  onAdd,
  onDone,
}: DashboardWidgetGridProps) => {
  const [dragIndex, setDragIndex] = useState<number | null>(null);
  const [dragOverIndex, setDragOverIndex] = useState<number | null>(null);

  const handleDragStart = (index: number, event: React.DragEvent<HTMLDivElement>) => {
    if (!isEditing) return;

    setDragIndex(index);
    event.dataTransfer.effectAllowed = 'move';
    event.dataTransfer.setData('text/plain', String(index));
  };

  const handleDragOver = (index: number, event: React.DragEvent<HTMLDivElement>) => {
    if (!isEditing || dragIndex === null) return;

    event.preventDefault();
    event.dataTransfer.dropEffect = 'move';
    if (dragOverIndex !== index) setDragOverIndex(index);
  };

  const handleDrop = (index: number, event: React.DragEvent<HTMLDivElement>) => {
    if (!isEditing) return;

    event.preventDefault();
    const sourceIndex = dragIndex ?? Number(event.dataTransfer.getData('text/plain'));
    if (Number.isInteger(sourceIndex)) onMove(sourceIndex, index);

    setDragIndex(null);
    setDragOverIndex(null);
  };

  const handleDragEnd = () => {
    setDragIndex(null);
    setDragOverIndex(null);
  };

  return (
    <>
      {isEditing && (
        <>
          <div
            className={cn(styles['widget-editor__backdrop'], 'backdrop-blur-[6px]')}
            aria-hidden="true"
          />

          <aside
            className={cn(
              styles['widget-editor__panel'],
              'backdrop-blur-[28px] backdrop-saturate-[1.6]',
            )}
            aria-label="Добавить виджет"
          >
            <header className={styles['widget-editor__header']}>
              <h2 className={styles['widget-editor__title']}>
                <LayoutGrid size={18} /> Добавить виджет
              </h2>
              <p className={styles['widget-editor__subtitle']}>
                Нажмите на виджет, чтобы добавить его на главную
              </p>
            </header>

            <div className={styles['widget-editor__scroll']}>
              {hiddenWidgets.length > 0 ? (
                hiddenWidgets.map((widget) => (
                  <WidgetPreview
                    key={widget.id}
                    title={widget.title}
                    onAdd={() => onAdd(widget.id)}
                  >
                    {renderWidget(widget.id)}
                  </WidgetPreview>
                ))
              ) : (
                <p className={styles['widget-editor__empty']}>Все виджеты уже на главной</p>
              )}
            </div>
          </aside>

          <div
            className={cn(
              styles['widget-editor__toolbar'],
              'backdrop-blur-[24px] backdrop-saturate-[1.5]',
            )}
          >
            <span className={styles['widget-editor__toolbar-label']}>Настройка главной</span>
            <button type="button" className={styles['widget-editor__done']} onClick={onDone}>
              <Check size={16} />
              Готово
            </button>
          </div>
        </>
      )}

      <div
        className={cn(
          styles['editable-layer'],
          isEditing && styles['editable-layer--active'],
        )}
      >
        {widgets.length > 0 ? (
          <div className={styles.grid} data-editing={isEditing || undefined}>
            {widgets.map((widgetId, index) => {
              const size = sizes[widgetId] ?? DEFAULT_WIDGET_SIZE;
              const title = getDashboardWidgetTitle(widgetId);

              return (
                <div
                  key={widgetId}
                  className={cn(
                    styles.slot,
                    styles[`slot--${size}`],
                    isEditing && styles['slot--editing'],
                    dragIndex === index && styles['slot--dragging'],
                    dragOverIndex === index && styles['slot--drag-over'],
                  )}
                  data-widget-size={size}
                  draggable={isEditing}
                  onDragStart={(event) => handleDragStart(index, event)}
                  onDragOver={(event) => handleDragOver(index, event)}
                  onDrop={(event) => handleDrop(index, event)}
                  onDragEnd={handleDragEnd}
                >
                  <div className={styles['slot__content']}>{renderWidget(widgetId)}</div>

                  {isEditing && (
                    <>
                      <div
                        className={styles['slot__toolbar']}
                        draggable={false}
                        onDragStart={(event) => event.stopPropagation()}
                      >
                        <button
                          type="button"
                          draggable={false}
                          className={cn(styles['slot__button'], styles['slot__button--remove'])}
                          aria-label={`Удалить виджет «${title}»`}
                          title="Удалить виджет"
                          onClick={() => onRemove(widgetId)}
                        >
                          <X size={16} />
                        </button>
                      </div>

                      <div
                        className={styles['slot__size-picker']}
                        role="group"
                        aria-label={`Размер виджета «${title}»`}
                        draggable={false}
                        onDragStart={(event) => event.stopPropagation()}
                      >
                        {DASHBOARD_WIDGET_SIZES.map((option) => {
                          const isActive = size === option.id;

                          return (
                            <button
                              key={option.id}
                              type="button"
                              draggable={false}
                              className={cn(
                                styles['slot__size-btn'],
                                isActive && styles['slot__size-btn--active'],
                              )}
                              aria-label={option.title}
                              aria-pressed={isActive}
                              title={option.title}
                              onClick={(event) => {
                                event.stopPropagation();
                                onResize(widgetId, option.id);
                              }}
                            >
                              <span
                                className={cn(
                                  styles['size-icon'],
                                  styles[`size-icon--${option.id}`],
                                )}
                                aria-hidden="true"
                              />
                            </button>
                          );
                        })}
                      </div>
                    </>
                  )}
                </div>
              );
            })}
          </div>
        ) : (
          <div className={styles.empty}>
            {isEditing
              ? 'На главной нет виджетов. Добавьте нужные из списка слева.'
              : 'Все виджеты скрыты. Нажмите «Изменить», чтобы добавить их обратно.'}
          </div>
        )}
      </div>
    </>
  );
};
