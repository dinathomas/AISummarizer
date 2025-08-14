# Deployment Guide

This guide covers deploying the AI Text Summarizer to various platforms.

## Vercel (Recommended)

Vercel is the easiest way to deploy Next.js applications.

### 1. Prepare for Deployment

```bash
# Ensure your code is committed
git add .
git commit -m "Initial commit"
git push origin main
```

### 2. Deploy to Vercel

**Option A: Vercel CLI**
```bash
# Install Vercel CLI
npm i -g vercel

# Deploy
vercel

# Follow the prompts:
# - Link to existing project? No
# - Project name: ai-summarizer
# - Directory: ./
# - Override settings? No
```

**Option B: Vercel Dashboard**
1. Go to [vercel.com](https://vercel.com)
2. Click "New Project"
3. Import your Git repository
4. Configure project settings
5. Deploy

### 3. Configure Environment Variables

In Vercel Dashboard:
1. Go to Project Settings → Environment Variables
2. Add the following variables:

```
OPENAI_API_KEY=sk-your_openai_api_key_here
OPENAI_MODEL=gpt-4
MAX_SUMMARY_TOKENS=150
```

### 4. Redeploy

After adding environment variables, trigger a new deployment:
- Push a new commit, or
- Use "Redeploy" in Vercel dashboard

## Netlify

### 1. Build Configuration

Create `netlify.toml`:

```toml
[build]
  command = "npm run build"
  publish = ".next"

[[redirects]]
  from = "/api/*"
  to = "/.netlify/functions/:splat"
  status = 200
```

### 2. Deploy

1. Connect your Git repository to Netlify
2. Set build command: `npm run build`
3. Set publish directory: `.next`
4. Add environment variables in Netlify dashboard

## Railway

### 1. Create railway.json

```json
{
  "$schema": "https://railway.app/railway.schema.json",
  "build": {
    "builder": "NIXPACKS"
  },
  "deploy": {
    "startCommand": "npm start",
    "restartPolicyType": "ON_FAILURE",
    "restartPolicyMaxRetries": 10
  }
}
```

### 2. Deploy

1. Connect your repository to Railway
2. Add environment variables
3. Deploy automatically

## Docker Deployment

### 1. Create Dockerfile

```dockerfile
FROM node:18-alpine AS base

# Install dependencies only when needed
FROM base AS deps
RUN apk add --no-cache libc6-compat
WORKDIR /app

COPY package.json package-lock.json* ./
RUN npm ci

# Rebuild the source code only when needed
FROM base AS builder
WORKDIR /app
COPY --from=deps /app/node_modules ./node_modules
COPY . .

RUN npm run build

# Production image, copy all the files and run next
FROM base AS runner
WORKDIR /app

ENV NODE_ENV production

RUN addgroup --system --gid 1001 nodejs
RUN adduser --system --uid 1001 nextjs

COPY --from=builder /app/public ./public

# Set the correct permission for prerender cache
RUN mkdir .next
RUN chown nextjs:nodejs .next

COPY --from=builder --chown=nextjs:nodejs /app/.next/standalone ./
COPY --from=builder --chown=nextjs:nodejs /app/.next/static ./.next/static

USER nextjs

EXPOSE 3000

ENV PORT 3000
ENV HOSTNAME "0.0.0.0"

CMD ["node", "server.js"]
```

### 2. Build and Run

```bash
# Build image
docker build -t ai-summarizer .

# Run container
docker run -p 3000:3000 \
  -e OPENAI_API_KEY=your_key_here \
  -e OPENAI_MODEL=gpt-4 \
  ai-summarizer
```

## AWS (EC2 + PM2)

### 1. Server Setup

```bash
# Update system
sudo apt update && sudo apt upgrade -y

# Install Node.js
curl -fsSL https://deb.nodesource.com/setup_18.x | sudo -E bash -
sudo apt-get install -y nodejs

# Install PM2
sudo npm install -g pm2

# Clone and setup project
git clone your-repo-url
cd ai-summarizer
npm install
npm run build
```

### 2. PM2 Configuration

Create `ecosystem.config.js`:

```javascript
module.exports = {
  apps: [{
    name: 'ai-summarizer',
    script: 'npm',
    args: 'start',
    env: {
      NODE_ENV: 'production',
      PORT: 3000,
      OPENAI_API_KEY: 'your_key_here',
      OPENAI_MODEL: 'gpt-4'
    }
  }]
}
```

### 3. Start Application

```bash
# Start with PM2
pm2 start ecosystem.config.js

# Save PM2 configuration
pm2 save

# Setup PM2 to start on boot
pm2 startup
```

## Environment Variables

All deployments require these environment variables:

| Variable | Required | Description |
|----------|----------|-------------|
| `OPENAI_API_KEY` | ✅ | Your OpenAI API key |
| `OPENAI_MODEL` | ❌ | Model to use (default: gpt-4) |
| `MAX_SUMMARY_TOKENS` | ❌ | Max tokens for summary (default: 150) |

## Post-Deployment Checklist

- [ ] Environment variables are set correctly
- [ ] Application starts without errors
- [ ] API endpoint `/api/summary` responds correctly
- [ ] Frontend loads and functions properly
- [ ] Error handling works as expected
- [ ] HTTPS is configured (for production)
- [ ] Domain is configured (if applicable)

## Monitoring

### Health Check Endpoint

Consider adding a health check endpoint:

```typescript
// src/app/api/health/route.ts
export async function GET() {
  return Response.json({ 
    status: 'ok', 
    timestamp: new Date().toISOString() 
  });
}
```

### Logging

For production, consider adding structured logging:

```bash
npm install winston
```

### Error Tracking

Consider integrating error tracking services:
- Sentry
- LogRocket
- Bugsnag

## Scaling Considerations

- **Rate Limiting**: Implement rate limiting for API endpoints
- **Caching**: Add Redis for caching frequent requests
- **Load Balancing**: Use multiple instances behind a load balancer
- **Database**: Consider storing summaries for analytics
- **CDN**: Use CDN for static assets

## Security

- Always use HTTPS in production
- Keep dependencies updated
- Implement proper CORS policies
- Use environment variables for secrets
- Consider implementing authentication for production use
