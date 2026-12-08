# ==========================================
# Этап 1: Установка зависимостей
# ==========================================
FROM node:20-alpine AS deps
# Проверяем наличие libc6-compat (часто нужно для Next.js на Alpine)
RUN apk add --no-cache libc6-compat
WORKDIR /app

# Копируем только файлы с зависимостями
COPY package.json package-lock.json ./
# Устанавливаем зависимости (ci — чистая установка по lock-файлу)
RUN npm ci

# ==========================================
# Этап 2: Сборка приложения
# ==========================================
FROM node:20-alpine AS builder
WORKDIR /app
COPY --from=deps /app/node_modules ./node_modules
COPY . .

# Отключаем телеметрию Next.js при сборке
ENV NEXT_TELEMETRY_DISABLED=1

RUN npm run build

# ==========================================
# Этап 3: Запуск (Production)
# ==========================================
FROM node:20-alpine AS runner
WORKDIR /app

ENV NODE_ENV=production
ENV NEXT_TELEMETRY_DISABLED=1

# Создаем пользователя без прав root (для безопасности)
RUN addgroup --system --gid 1001 nodejs
RUN adduser --system --uid 1001 nextjs

# Копируем статические файлы и standalone сборку
COPY --from=builder /app/public ./public
COPY --from=builder --chown=nextjs:nodejs /app/.next/standalone ./
COPY --from=builder --chown=nextjs:nodejs /app/.next/static ./.next/static

USER nextjs

# Открываем порт 3000
EXPOSE 3000

ENV PORT=3000
ENV HOSTNAME="0.0.0.0"

# Запускаем сервер
CMD ["node", "server.js"]