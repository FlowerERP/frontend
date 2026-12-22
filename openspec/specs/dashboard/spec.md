# dashboard Specification

## Purpose

Описывает состав главной страницы (дашборда) магазина.

## Requirements

### Requirement: Dashboard without quick action buttons
Главная страница SHALL не содержать блок быстрых действий с кнопками «Продажа» и «Закупка»; переход в эти разделы остаётся через боковую навигацию.

#### Scenario: Quick action buttons are absent
- **WHEN** владелец открывает главную страницу
- **THEN** кнопки «Продажа» и «Закупка» отсутствуют

### Requirement: Recent sales link to operation details
Каждая запись в блоке «Последние продажи» на главной странице SHALL быть ссылкой на страницу деталей этой операции `/history/<id>`, аналогично списку в истории операций.

#### Scenario: Click recent sale opens details
- **WHEN** пользователь нажимает на запись в «Последние продажи»
- **THEN** открывается страница деталей операции `/history/<id>` с информацией об этой продаже
