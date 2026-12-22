# Design

## Context

`Sidebar` рендерит пункты через `SidebarMenuButton` (`components/ui/sidebar.tsx`), который выставляет `data-active` и стилизует его через `data-[active=true]:bg-sidebar-accent`. В светлой теме это почти белый цвет на почти белом фоне сайдбара.

## Decision

Заменить стили активного состояния в `sidebarMenuButtonVariants` на `data-[active=true]:bg-primary data-[active=true]:text-primary-foreground data-[active=true]:font-semibold data-[active=true]:shadow-sm`, а для наведения — `hover:data-[active=true]:bg-primary/90 hover:data-[active=true]:text-primary-foreground`. Токены `--primary` и `--primary-foreground` уже инвертируются в тёмной теме, поэтому контраст сохраняется в обеих темах.
