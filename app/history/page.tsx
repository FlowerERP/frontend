'use client';

import { Suspense, useMemo, useState, useSyncExternalStore } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { ChevronRight, History, Package, Receipt, RotateCcw } from 'lucide-react';
import { RepeatPurchaseModal } from '../../components/history/RepeatPurchaseModal/RepeatPurchaseModal';
import { useIsHydrated } from '../../lib/hooks/useIsHydrated';
import { flowerService, subscribeToFlowers } from '../../lib/services/flowers';
import { historyService, subscribeToHistory } from '../../lib/services/history';
import { requestService, subscribeToRequest } from '../../lib/services/purchase-requests';
import { Flower, OperationRecord, OperationType, RequestItem } from '../../lib/types';
import {
  formatDate,
  formatDateTime,
  formatMoney,
  formatOperationComposition,
  formatPaymentMethod,
} from '../../lib/utils/format';
import { useToast } from '../../providers/ToastProvider';
import styles from './page.module.css';

type HistoryTab = 'sales' | 'purchases';

interface TabConfig {
  id: HistoryTab;
  label: string;
  type: OperationType;
  icon: typeof Receipt;
}

const TABS: TabConfig[] = [
  { id: 'sales', label: 'Продажи', type: 'sale', icon: Receipt },
  { id: 'purchases', label: 'Закупки', type: 'purchase', icon: Package },
];

const EMPTY_ARRAY: OperationRecord[] = [];
const EMPTY_FLOWERS: Flower[] = [];

const resolveTab = (value: string | null): HistoryTab => {
  return value === 'purchases' ? 'purchases' : 'sales';
};

const getTabByType = (type: OperationType): TabConfig => {
  return type === 'purchase' ? TABS[1] : TABS[0];
};

function HistoryList() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { showToast } = useToast();
  const activeTab = resolveTab(searchParams.get('tab'));
  const isHydrated = useIsHydrated();
  const [repeatRecord, setRepeatRecord] = useState<OperationRecord | null>(null);

  const history = useSyncExternalStore(
    subscribeToHistory,
    () => historyService.getHistory(),
    () => EMPTY_ARRAY
  );
  const flowers = useSyncExternalStore(
    subscribeToFlowers,
    () => flowerService.getFlowers(),
    () => EMPTY_FLOWERS
  );
  const activeRequest = useSyncExternalStore(
    subscribeToRequest,
    () => requestService.getActiveRequest(),
    () => null
  );

  const activeTabConfig = TABS.find((tab) => tab.id === activeTab) ?? TABS[0];

  const operations = useMemo(() => {
    return history
      .filter((record) => record.type === activeTabConfig.type)
      .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
  }, [history, activeTabConfig.type]);

  const handleTabChange = (tab: HistoryTab) => {
    if (tab === activeTab) return;

    router.replace(`/history?tab=${tab}`, { scroll: false });
  };

  const handleConfirmRepeat = (items: RequestItem[]) => {
    if (items.length === 0) return;

    requestService.saveActiveRequest(items);
    window.dispatchEvent(new Event('request-updated'));
    showToast('Заявка на закупку создана', 'success');
    setRepeatRecord(null);
  };

  return (
    <div className={styles.page}>
      <div className={styles.header}>
        <h1 className={styles.title}>
          <History size={24} /> История операций
        </h1>
        <p className={styles.subtitle}>Список всех продаж и закупок магазина</p>
      </div>

      <div className={styles.tabs} role="tablist" aria-label="Тип операций">
        {TABS.map((tab) => {
          const Icon = tab.icon;
          const isActive = tab.id === activeTab;

          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={isActive}
              className={`${styles.tab} ${isActive ? styles['tab--active'] : ''}`}
              onClick={() => handleTabChange(tab.id)}
            >
              <Icon size={16} />
              {tab.label}
            </button>
          );
        })}
      </div>

      {!isHydrated ? (
        <div className={styles.state}>Загрузка операций...</div>
      ) : operations.length === 0 ? (
        <div className={styles.state}>
          {activeTab === 'sales' ? 'Продаж пока нет' : 'Закупок пока нет'}
        </div>
      ) : (
        <div className={styles.list} role="tabpanel">
          {operations.map((record) => {
            const tabConfig = getTabByType(record.type);
            const Icon = tabConfig.icon;
            const positionsCount = record.items?.length ?? 0;
            const composition = formatOperationComposition(record.items);
            const canRepeat = record.type === 'purchase' && positionsCount > 0;

            return (
              <div key={record.id} className={styles.row}>
                <Link href={`/history/${record.id}`} className={styles.row__link}>
                  <span
                    className={`${styles.row__icon} ${
                      record.type === 'sale' ? styles['row__icon--sale'] : styles['row__icon--purchase']
                    }`}
                  >
                    <Icon size={20} />
                  </span>
                  <span className={styles.row__body}>
                    {composition && (
                      <span className={styles.row__composition} title={composition}>
                        Состав: {composition}
                      </span>
                    )}
                    <span className={styles.row__meta}>
                      <span>
                        {record.isArchived ? formatDate(record.date) : formatDateTime(record.date)}
                      </span>
                      {record.isArchived && <span className={styles['row__archive']}>Архив</span>}
                      {record.type === 'sale' && record.paymentMethod && (
                        <span>{formatPaymentMethod(record.paymentMethod)}</span>
                      )}
                      {record.employeeName && <span>Сотрудник: {record.employeeName}</span>}
                      {record.itemsCount > 0 ? (
                        <span>{record.itemsCount} шт.</span>
                      ) : record.isArchived ? (
                        <span>Без детализации</span>
                      ) : null}
                      {positionsCount > 0 && <span>Позиций: {positionsCount}</span>}
                    </span>
                  </span>
                  <span className={styles.row__amount}>{formatMoney(record.amount)}</span>
                  <ChevronRight size={18} className={styles.row__chevron} />
                </Link>
                {canRepeat && (
                  <button
                    type="button"
                    className={styles.row__repeat}
                    aria-label="Повторить закупку"
                    title="Повторить закупку"
                    onClick={() => setRepeatRecord(record)}
                  >
                    <RotateCcw size={18} />
                  </button>
                )}
              </div>
            );
          })}
        </div>
      )}

      {repeatRecord && (
        <RepeatPurchaseModal
          key={repeatRecord.id}
          record={repeatRecord}
          flowers={flowers}
          hasActiveRequest={activeRequest !== null}
          onClose={() => setRepeatRecord(null)}
          onConfirm={handleConfirmRepeat}
        />
      )}
    </div>
  );
}

export default function HistoryPage() {
  return (
    <Suspense
      fallback={
        <div className={styles.page}>
          <div className={styles.state}>Загрузка операций...</div>
        </div>
      }
    >
      <HistoryList />
    </Suspense>
  );
}
