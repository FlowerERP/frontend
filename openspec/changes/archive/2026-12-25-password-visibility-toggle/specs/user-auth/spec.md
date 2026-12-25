## ADDED Requirements

### Requirement: Password visibility toggle on auth forms
На формах входа и регистрации (`/login`, `/register`, `/invite/<token>`) поле пароля SHALL быть скрыто по умолчанию и SHALL иметь кнопку-глазик. Нажатие на кнопку SHALL показывать введённый пароль текстом, повторное нажатие SHALL снова скрывать его.

#### Scenario: Password is hidden by default
- **WHEN** пользователь открывает `/login` или `/register`
- **THEN** поле пароля имеет тип `password`, введённые символы скрыты, а рядом отображается кнопка-глазик

#### Scenario: Show and hide password
- **WHEN** пользователь нажимает на глазик в поле пароля
- **THEN** пароль отображается открытым текстом, а повторное нажатие снова скрывает его

#### Scenario: Invite registration password toggle
- **WHEN** пользователь открывает форму регистрации сотрудника `/invite/<token>`
- **THEN** поле пароля также скрыто по умолчанию и имеет кнопку-глазик
