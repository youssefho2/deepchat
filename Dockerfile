# Install dependencies only when needed
FROM node:20-alpine AS deps
# Check https://github.com/nodejs/docker-node/tree/b4117f9333da4138b03a546ec926ef50a31506c3#nodealpine to understand why libc6-compat might be needed.
# Added python3, make, g++ for node-pty and other native modules
RUN apk add --no-cache libc6-compat python3 make g++

WORKDIR /app

# Install dependencies based on the preferred package manager
COPY package.json package-lock.json* ./
RUN npm ci

# Rebuild the source code only when needed
FROM node:20-alpine AS builder
WORKDIR /app
COPY --from=deps /app/node_modules ./node_modules
COPY . .

# Next.js telemetry disable
ENV NEXT_TELEMETRY_DISABLED 1

RUN npm run build

# Production image, copy all the files and run next
FROM node:20-alpine AS runner
WORKDIR /app
# Added python3/make/g++ for node-pty runtime needs if mostly rebuilds, 
# but mostly just runtime libs for python scripts if user wants to run python
RUN apk add --no-cache python3 make g++

ENV NODE_ENV production
ENV NEXT_TELEMETRY_DISABLED 1

# Create a non-root user
RUN addgroup --system --gid 1001 nodejs
RUN adduser --system --uid 1001 nextjs

COPY --from=builder /app/public ./public

# Automatically leverage output traces to reduce image size
# https://nextjs.org/docs/advanced-features/output-file-tracing
# Note: Since we are using a custom server, we might need to copy specific folders
# instead of relying solely on standalone output in some cases, but let's try standard copy first.
# Actually, for custom server we often copy .next and node_modules or use standalone with a wrapper.
# Simpler approach for this specific unified server:
# Copy everything needed for the custom server.

COPY --from=builder --chown=nextjs:nodejs /app/.next ./.next
COPY --from=builder --chown=nextjs:nodejs /app/node_modules ./node_modules
COPY --from=builder --chown=nextjs:nodejs /app/package.json ./package.json
COPY --from=builder --chown=nextjs:nodejs /app/server ./server
COPY --from=builder --chown=nextjs:nodejs /app/src ./src 

# Create workspace dir with permissions
RUN mkdir -p /app/workspace && chown nextjs:nodejs /app/workspace

USER nextjs

EXPOSE 3000

ENV PORT 3000
# Enable hostname 0.0.0.0 for docker
ENV HOSTNAME "0.0.0.0"

CMD ["npm", "start"]
