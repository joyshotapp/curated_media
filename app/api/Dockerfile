# ── Curated Media API ──────────────────────────────────────────────────────────
# Node 22 LTS (alpine = 小體積)
FROM node:22-alpine AS base
WORKDIR /app

# 只先複製 package.json，讓 npm install 有快取
COPY package.json package-lock.json* ./
RUN npm ci --omit=dev

# 複製原始碼
COPY . .

# ── Production image ──────────────────────────────────────────────────────────
FROM node:22-alpine AS runner
WORKDIR /app

ENV NODE_ENV=production
ENV PORT=8787

# 從 build stage 複製已安裝的相依
COPY --from=base /app /app

# 以非 root 使用者執行，降低容器逃逸風險
RUN addgroup -S appgroup && adduser -S appuser -G appgroup \
    && mkdir -p /app/uploads/images \
    && chown -R appuser:appgroup /app/uploads
USER appuser

EXPOSE 8787

# Migrations 在部署前從 host 執行（node app/api/scripts/run-migrations.js）
CMD ["node", "src/server.js"]
