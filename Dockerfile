# Multi-stage build for production optimization
FROM node:18-alpine AS base

# Install dependencies only when needed
FROM base AS deps
RUN apk add --no-cache libc6-compat
WORKDIR /app

# Install dependencies based on the preferred package manager
COPY package.json package-lock.json* ./
RUN npm ci --only=production

# Rebuild the source code only when needed
FROM base AS builder
WORKDIR /app
COPY --from=deps /app/node_modules ./node_modules
COPY . .

# Accept build arguments for Next.js public environment variables
ARG NEXT_PUBLIC_AWS_REGION
ARG NEXT_PUBLIC_AWS_USER_POOL_ID
ARG NEXT_PUBLIC_AWS_USER_POOL_WEB_CLIENT_ID
ARG NEXT_PUBLIC_AWS_IDENTITY_POOL_ID

# Set environment variables for the build process
ENV NEXT_PUBLIC_AWS_REGION=$NEXT_PUBLIC_AWS_REGION
ENV NEXT_PUBLIC_AWS_USER_POOL_ID=$NEXT_PUBLIC_AWS_USER_POOL_ID
ENV NEXT_PUBLIC_AWS_USER_POOL_WEB_CLIENT_ID=$NEXT_PUBLIC_AWS_USER_POOL_WEB_CLIENT_ID
ENV NEXT_PUBLIC_AWS_IDENTITY_POOL_ID=$NEXT_PUBLIC_AWS_IDENTITY_POOL_ID

# Build the application
RUN npm run build

# Production image, copy all the files and run next
FROM base AS runner
WORKDIR /app

ENV NODE_ENV production
ENV NEXT_TELEMETRY_DISABLED 1

RUN addgroup --system --gid 1001 nodejs
RUN adduser --system --uid 1001 nextjs

# Copy the built application
COPY --from=builder /app/out ./out
COPY --from=builder /app/public ./public

# Set the correct permission for prerender cache
RUN mkdir .next
RUN chown nextjs:nodejs .next

# Copy package.json for potential runtime dependencies
COPY --from=builder /app/package.json ./package.json

USER nextjs

EXPOSE 3000

ENV PORT 3000
ENV HOSTNAME "0.0.0.0"

# Serve the static files using a simple HTTP server
CMD ["npx", "serve", "out", "-s", "-l", "3000"]