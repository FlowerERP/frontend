## REMOVED Requirements

### Requirement: Archive data page access
**Reason**: Пункт «Архивные данные» переносится из бокового меню в выпадающее меню пользователя, так как нужен редко.

**Migration**: Доступ к `/archive` для владельца теперь описан в требовании `Archive access via user menu`.

## ADDED Requirements

### Requirement: Archive access via user menu
Страница `/archive` SHALL быть доступна владельцу через пункт «Архивные данные» выпадающего меню пользователя сразу под пунктом «Сотрудники». Страница объясняет назначение раздела, SHALL NOT отображаться в боковом меню и SHALL NOT быть доступна флористу.

#### Scenario: Owner opens archive page from user menu
- **WHEN** владелец открывает выпадающее меню пользователя и нажимает «Архивные данные»
- **THEN** открывается страница `/archive` с формой внесения архивной записи и списком внесённых архивных записей

#### Scenario: Archive item is absent from sidebar
- **WHEN** владелец открывает приложение
- **THEN** пункт «Архивные данные» не отображается в боковом меню

#### Scenario: Florist has no archive access
- **WHEN** флорист открывает приложение
- **THEN** пункт «Архивные данные» не отображается в меню пользователя, а прямой переход на `/archive` перенаправляет на страницу продаж
