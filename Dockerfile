FROM node:24-alpine AS build_stage

RUN mkdir -p /usr/src/app
WORKDIR /usr/src/app
COPY package.json package-lock.json .npmrc prisma/schema.prisma ./
# install without generating a package-lock.json (similar to npm ci) and without printing install log
RUN npm install --frozen-lockfile --silent

COPY . .
RUN npm run build

# Production image, copy all the files and run next
FROM $AWS_ACCOUNT_ID.dkr.ecr.eu-central-1.amazonaws.com/node:24-alpine AS runner
RUN mkdir -p /usr/src/app
WORKDIR /usr/src/app

ENV NODE_ENV production
# Uncomment the following line in case you want to disable telemetry during runtime.
# ENV NEXT_TELEMETRY_DISABLED 1

RUN addgroup --system --gid 1001 nodejs
RUN adduser --system --uid 1001 nextjs

# You only need to copy next.config.js if you are NOT using the default configuration
COPY --from=build_stage /usr/src/app/next.config.ts ./
COPY --from=build_stage /usr/src/app/public ./public
COPY --from=build_stage /usr/src/app/package.json ./package.json
# COPY --from=build_stage /usr/src/app/prisma/schema.prisma ./schema.prisma
# Automatically leverage output traces to reduce image size
# https://nextjs.org/docs/advanced-features/output-file-tracing
COPY --from=build_stage --chown=nextjs:nodejs /usr/src/app/.next/standalone ./
COPY --from=build_stage --chown=nextjs:nodejs /usr/src/app/.next/static ./.next/static

USER nextjs
EXPOSE 3000
ENV PORT 3000
CMD ["node", "server.js"]
