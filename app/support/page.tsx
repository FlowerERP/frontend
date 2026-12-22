'use client';

import { useState } from 'react';
import {
  ChevronDown,
  Clock,
  LifeBuoy,
  Mail,
  MessageCircle,
  Search,
  Send,
} from 'lucide-react';
import {
  POPULAR_QUESTIONS,
  SUPPORT_CONTACTS,
  SUPPORT_FAQ_CATEGORIES,
  type SupportFaqItem,
} from '../../shared/constants/support';
import styles from './page.module.css';

const ALL_CATEGORIES_ID = 'all';

const CONTACT_ICONS: Record<string, typeof Mail> = {
  'support-email': Mail,
  'support-telegram': Send,
  'support-hours': Clock,
};

const normalizeText = (value: string): string => value.trim().toLowerCase();

export default function SupportPage() {
  const [query, setQuery] = useState('');
  const [activeCategoryId, setActiveCategoryId] = useState(ALL_CATEGORIES_ID);
  const [openItems, setOpenItems] = useState<Record<string, boolean>>({});

  const normalizedQuery = normalizeText(query);
  const isSearching = normalizedQuery.length > 0;

  const toggleItem = (id: string) => {
    setOpenItems((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const handleQueryChange = (value: string) => {
    setQuery(value);
    if (value.trim()) {
      setActiveCategoryId(ALL_CATEGORIES_ID);
    }
  };

  const isItemOpen = (item: SupportFaqItem): boolean => {
    if (isSearching) return true;

    return Boolean(openItems[item.id]);
  };

  const matchesQuery = (item: SupportFaqItem): boolean => {
    if (!isSearching) return true;

    return (
      normalizeText(item.question).includes(normalizedQuery) ||
      normalizeText(item.answer).includes(normalizedQuery)
    );
  };

  const visibleCategories = SUPPORT_FAQ_CATEGORIES.filter(
    (category) => activeCategoryId === ALL_CATEGORIES_ID || category.id === activeCategoryId,
  )
    .map((category) => ({
      ...category,
      items: category.items.filter(matchesQuery),
    }))
    .filter((category) => category.items.length > 0);

  const visiblePopularQuestions = POPULAR_QUESTIONS.filter(matchesQuery);

  const hasResults = visiblePopularQuestions.length > 0 || visibleCategories.length > 0;

  return (
    <div className={styles['support']}>
      <section className={styles['support__hero']}>
        <div className={styles['support__hero-icon']}>
          <LifeBuoy className="size-7" />
        </div>
        <div className={styles['support__hero-text']}>
          <h1 className={styles['support__title']}>Поддержка</h1>
          <p className={styles['support__subtitle']}>
            Поможем разобраться с подпиской, магазинами, ассортиментом и продажами.
            Ниже собрали самые популярные вопросы и подробный FAQ.
          </p>
        </div>
      </section>

      <div className={styles['support__search']}>
        <Search className={styles['support__search-icon']} aria-hidden="true" />
        <input
          type="search"
          className={styles['support__search-input']}
          placeholder="Поиск по вопросам и ответам..."
          aria-label="Поиск по вопросам и ответам"
          value={query}
          onChange={(event) => handleQueryChange(event.target.value)}
        />
      </div>

      {!hasResults && (
        <div className={styles['support__empty']}>
          <p className={styles['support__empty-title']}>Ничего не нашлось</p>
          <p className={styles['support__empty-text']}>
            Попробуйте изменить запрос или напишите нам — контакты поддержки есть внизу страницы.
          </p>
        </div>
      )}

      {visiblePopularQuestions.length > 0 && (
        <section className={styles['support__section']} aria-labelledby="popular-questions-title">
          <div className={styles['support__section-heading']}>
            <h2 id="popular-questions-title" className={styles['support__section-title']}>
              Самые популярные вопросы
            </h2>
            <p className={styles['support__section-description']}>
              Короткие ответы на то, что спрашивают чаще всего.
            </p>
          </div>

          <div className={styles['support__popular-grid']}>
            {visiblePopularQuestions.map((item, index) => {
              const isOpen = isItemOpen(item);
              const answerId = `${item.id}-answer`;

              return (
                <article
                  key={item.id}
                  className={`${styles['support__card']} ${
                    isOpen ? styles['support__card--open'] : ''
                  }`}
                >
                  <button
                    type="button"
                    className={styles['support__card-button']}
                    aria-expanded={isOpen}
                    aria-controls={answerId}
                    onClick={() => toggleItem(item.id)}
                  >
                    <span className={styles['support__card-number']}>
                      {String(index + 1).padStart(2, '0')}
                    </span>
                    <span className={styles['support__card-question']}>{item.question}</span>
                    <ChevronDown
                      className={`${styles['support__chevron']} ${
                        isOpen ? styles['support__chevron--open'] : ''
                      }`}
                      aria-hidden="true"
                    />
                  </button>
                  <div
                    id={answerId}
                    aria-hidden={!isOpen}
                    className={`${styles['support__answer']} ${
                      isOpen ? styles['support__answer--open'] : ''
                    }`}
                  >
                    <div className={styles['support__answer-inner']}>
                      <p className={styles['support__answer-text']}>{item.answer}</p>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        </section>
      )}

      <section className={styles['support__section']} aria-labelledby="faq-title">
        <div className={styles['support__section-heading']}>
          <h2 id="faq-title" className={styles['support__section-title']}>
            Часто задаваемые вопросы
          </h2>
          <p className={styles['support__section-description']}>
            Выберите тему или воспользуйтесь поиском, чтобы быстрее найти ответ.
          </p>
        </div>

        <div className={styles['support__filters']} role="tablist" aria-label="Темы FAQ">
          <button
            type="button"
            role="tab"
            aria-selected={activeCategoryId === ALL_CATEGORIES_ID}
            className={`${styles['support__filter']} ${
              activeCategoryId === ALL_CATEGORIES_ID ? styles['support__filter--active'] : ''
            }`}
            onClick={() => setActiveCategoryId(ALL_CATEGORIES_ID)}
          >
            Все темы
          </button>
          {SUPPORT_FAQ_CATEGORIES.map((category) => (
            <button
              key={category.id}
              type="button"
              role="tab"
              aria-selected={activeCategoryId === category.id}
              className={`${styles['support__filter']} ${
                activeCategoryId === category.id ? styles['support__filter--active'] : ''
              }`}
              onClick={() => setActiveCategoryId(category.id)}
            >
              {category.title}
            </button>
          ))}
        </div>

        {visibleCategories.length > 0 && (
          <div className={styles['support__faq']}>
            {visibleCategories.map((category) => (
              <div key={category.id} className={styles['support__faq-group']}>
                <h3 className={styles['support__faq-group-title']}>{category.title}</h3>
                <div className={styles['support__faq-list']}>
                  {category.items.map((item) => {
                    const isOpen = isItemOpen(item);
                    const answerId = `${item.id}-answer`;

                    return (
                      <div key={item.id} className={styles['support__faq-item']}>
                        <button
                          type="button"
                          className={styles['support__faq-question']}
                          aria-expanded={isOpen}
                          aria-controls={answerId}
                          onClick={() => toggleItem(item.id)}
                        >
                          <span>{item.question}</span>
                          <ChevronDown
                            className={`${styles['support__chevron']} ${
                              isOpen ? styles['support__chevron--open'] : ''
                            }`}
                            aria-hidden="true"
                          />
                        </button>
                        <div
                          id={answerId}
                          aria-hidden={!isOpen}
                          className={`${styles['support__answer']} ${
                            isOpen ? styles['support__answer--open'] : ''
                          }`}
                        >
                          <div className={styles['support__answer-inner']}>
                            <p className={styles['support__answer-text']}>{item.answer}</p>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      <section className={styles['support__section']} aria-labelledby="contacts-title">
        <div className={styles['support__section-heading']}>
          <h2 id="contacts-title" className={styles['support__section-title']}>
            Не нашли ответ?
          </h2>
          <p className={styles['support__section-description']}>
            Напишите нам удобным способом — команда поддержки поможет разобраться.
          </p>
        </div>

        <div className={styles['support__contacts']}>
          {SUPPORT_CONTACTS.map((contact) => {
            const Icon = CONTACT_ICONS[contact.id] ?? MessageCircle;
            const content = (
              <>
                <div className={styles['support__contact-icon']}>
                  <Icon className="size-5" />
                </div>
                <div className={styles['support__contact-body']}>
                  <span className={styles['support__contact-label']}>{contact.label}</span>
                  <span className={styles['support__contact-value']}>{contact.value}</span>
                  <span className={styles['support__contact-description']}>
                    {contact.description}
                  </span>
                </div>
              </>
            );

            if (!contact.href) {
              return (
                <div key={contact.id} className={styles['support__contact']}>
                  {content}
                </div>
              );
            }

            const isExternal = contact.href.startsWith('http');

            return (
              <a
                key={contact.id}
                className={`${styles['support__contact']} ${styles['support__contact--link']}`}
                href={contact.href}
                {...(isExternal ? { target: '_blank', rel: 'noopener noreferrer' } : {})}
              >
                {content}
              </a>
            );
          })}
        </div>
      </section>
    </div>
  );
}
