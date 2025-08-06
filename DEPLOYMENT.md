# Deployment Guide

This guide walks you through deploying the Facial Recognition Authentication App to production.

## 🚀 Vercel Deployment (Recommended)

### Step 1: Prepare Your Repository

1. **Push your code to GitHub**
\`\`\`bash
git add .
git commit -m "Initial commit"
git push origin main
\`\`\`

### Step 2: Connect to Vercel

1. **Visit [vercel.com](https://vercel.com)** and sign in
2. **Click "New Project"**
3. **Import your GitHub repository**
4. **Configure project settings**:
   - Framework Preset: Next.js
   - Root Directory: `./` (default)
   - Build Command: `npm run build` (default)
   - Output Directory: `.next` (default)

### Step 3: Configure Environment Variables

In your Vercel project dashboard:

1. **Go to Settings → Environment Variables**
2. **Add the following variables**:
   \`\`\`
   AWS_REGION=us-east-1
   AWS_ROLE_ARN=arn:aws:iam::YOUR_ACCOUNT_ID:role/VercelRekognitionRole
   S3_BUCKET_NAME=your-facial-verification-bucket
   \`\`\`

### Step 4: Set Up AWS OIDC Integration

1. **In Vercel Dashboard**:
   - Go to Settings → Integrations
   - Find "AWS" and click "Add"
   - Follow the setup wizard

2. **Configure AWS IAM**:
   - Create OIDC provider for `oidc.vercel.com`
   - Create IAM role with trust policy for Vercel
   - Attach necessary policies (S3, Rekognition)

### Step 5: Deploy

1. **Click "Deploy"** in Vercel
2. **Wait for build to complete**
3. **Test your deployment**

## ☁️ AWS Infrastructure Setup

### Create S3 Bucket

\`\`\`bash
# Create bucket
aws s3 mb s3://your-facial-verification-bucket --region us-east-1

# Configure CORS (if needed)
aws s3api put-bucket-cors --bucket your-facial-verification-bucket --cors-configuration file://cors.json
\`\`\`

**cors.json**:
\`\`\`json
{
  "CORSRules": [
    {
      "AllowedHeaders": ["*"],
      "AllowedMethods": ["GET", "PUT", "POST", "DELETE"],
      "AllowedOrigins": ["https://your-domain.vercel.app"],
      "ExposeHeaders": []
    }
  ]
}
\`\`\`

### Create IAM Role

1. **Create trust policy** (`trust-policy.json`):
\`\`\`json
{
  "Version": "2012-10-17",
  "Statement": [
    {
      "Effect": "Allow",
      "Principal": {
        "Federated": "arn:aws:iam::YOUR_ACCOUNT_ID:oidc-provider/oidc.vercel.com"
      },
      "Action": "sts:AssumeRoleWithWebIdentity",
      "Condition": {
        "StringEquals": {
          "oidc.vercel.com:aud": "vercel",
          "oidc.vercel.com:sub": "YOUR_VERCEL_PROJECT_ID"
        }
      }
    }
  ]
}
\`\`\`

2. **Create the role**:
\`\`\`bash
aws iam create-role --role-name VercelRekognitionRole --assume-role-policy-document file://trust-policy.json
\`\`\`

3. **Attach policies**:
\`\`\`bash
# S3 access
aws iam attach-role-policy --role-name VercelRekognitionRole --policy-arn arn:aws:iam::aws:policy/AmazonS3FullAccess

# Rekognition access
aws iam attach-role-policy --role-name VercelRekognitionRole --policy-arn arn:aws:iam::aws:policy/AmazonRekognitionReadOnlyAccess
\`\`\`

## 🔧 Alternative Deployment Options

### Docker Deployment

1. **Create Dockerfile**:
\`\`\`dockerfile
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

CMD ["node", "server.js"]
\`\`\`

2. **Build and run**:
\`\`\`bash
docker build -t facial-recognition-app .
docker run -p 3000:3000 facial-recognition-app
\`\`\`

### Manual Server Deployment

1. **Build the application**:
\`\`\`bash
npm run build
\`\`\`

2. **Start the production server**:
\`\`\`bash
npm start
\`\`\`

3. **Use PM2 for process management**:
\`\`\`bash
npm install -g pm2
pm2 start npm --name "facial-app" -- start
pm2 save
pm2 startup
\`\`\`

## 🔍 Post-Deployment Checklist

- [ ] **Test authentication flows** (sign in/up)
- [ ] **Verify social login** for each provider
- [ ] **Test liveness detection** with camera
- [ ] **Check AWS integration** (upload/verify endpoints)
- [ ] **Validate environment variables**
- [ ] **Test responsive design** on mobile
- [ ] **Verify HTTPS** is working
- [ ] **Check error handling** and logging
- [ ] **Test theme switching**
- [ ] **Validate accessibility** features

## 🚨 Troubleshooting

### Common Issues

**Build Failures**:
- Check Node.js version (18+)
- Verify all dependencies are installed
- Check TypeScript errors

**AWS Connection Issues**:
- Verify IAM role ARN is correct
- Check OIDC provider configuration
- Ensure policies are attached to role

**Camera Not Working**:
- Verify HTTPS is enabled (required for camera access)
- Check browser permissions
- Test on different devices/browsers

**Social Login Issues**:
- Configure OAuth apps in respective platforms
- Set correct redirect URLs
- Verify client IDs and secrets

### Monitoring

Set up monitoring for:
- **Application errors** (Vercel Analytics)
- **AWS costs** (CloudWatch billing alerts)
- **Performance metrics** (Core Web Vitals)
- **User analytics** (optional)

## 📞 Support

If you encounter issues:

1. **Check the logs** in Vercel dashboard
2. **Review AWS CloudWatch** for API errors
3. **Test locally** to isolate issues
4. **Open a GitHub issue** with detailed information

---

Happy deploying! 🚀
