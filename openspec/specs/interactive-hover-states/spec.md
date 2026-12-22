# interactive-hover-states Specification

## Purpose

TBD - created by archiving change improve-hover-affordances. Update Purpose after archive.

## Requirements

### Requirement: Sidebar inactive hover visibility
Неактивный пункт бокового меню при наведении SHALL получать заметную подложку, отличную от фона сайдбара, и контрастный текст. Активный пункт при наведении SHALL сохранять своё контрастное выделение.

#### Scenario: Hovering inactive sidebar item
- **WHEN** пользователь наводит курсор на неактивный пункт бокового меню
- **THEN** пункт получает заметную подложку и контрастный текст, визуально отличимые от состояния покоя

### Requirement: Hover feedback on filters and tabs
Фильтры и табы (категории на страницах продаж, закупок и ассортимента, вкладки истории, фильтры поддержки, кнопки периода статистики и компонент `Tabs`) SHALL иметь заметный ховер-эффект: изменение фона и/или рамки. Активный фильтр при наведении SHALL сохранять свою заливку.

#### Scenario: Hovering inactive filter
- **WHEN** пользователь наводит курсор на неактивный фильтр или таб
- **THEN** у элемента визуально меняется фон или рамка

#### Scenario: Hovering active filter keeps active styling
- **WHEN** пользователь наводит курсор на активный фильтр или таб
- **THEN** элемент сохраняет активную заливку и контрастный текст
