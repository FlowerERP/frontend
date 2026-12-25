# form-inputs Specification

## Purpose

TBD - created by archiving change numeric-inputs-without-spinners. Update Purpose after archive.

## Requirements

### Requirement: Numeric inputs without spinners
Все поля для ввода чисел в приложении SHALL использовать текстовый ввод (`type="text"`) с цифровой клавиатурой (`inputMode="numeric"`) вместо `type="number"`, чтобы не отображать браузерные стрелки изменения значения. В такие поля SHALL допускаться только цифры: любые другие символы при вводе или вставке SHALL отбрасываться. Поведение форм и корзин при вводе чисел SHALL сохраняться.

#### Scenario: Price field has no spinner arrows
- **WHEN** пользователь открывает форму создания или редактирования товара
- **THEN** поля цены закупки и цены продажи являются текстовыми полями без стрелок увеличения и уменьшения значения

#### Scenario: Non-digit characters are filtered out
- **WHEN** пользователь вводит или вставляет в числовое поле строку с буквами и символами
- **THEN** в поле остаются только цифры

#### Scenario: Cart price input filters digits
- **WHEN** пользователь редактирует цену товара в корзине продаж или закупок
- **THEN** поле принимает только цифры, а цена пересчитывается по введённому числу

#### Scenario: Archive numeric fields use text input
- **WHEN** пользователь заполняет выручку за день или цены товара в разделе архива
- **THEN** эти поля не содержат браузерных стрелок и принимают только цифры
