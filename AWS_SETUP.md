# AWS Setup Guide

Complete guide for setting up AWS services for the Facial Recognition Authentication App.

## 📋 Prerequisites

- AWS Account with billing enabled
- AWS CLI installed and configured
- Basic understanding of IAM roles and policies

## 🔧 Step-by-Step Setup

### 1. Enable Required AWS Services

**Amazon Rekognition**:
- Available in most regions (check [AWS Region Table](https://aws.amazon.com/about-aws/global-infrastructure/regional-product-services/))
- No additional setup required - pay per use

**Amazon S3**:
- Available globally
- We'll create a dedicated bucket for image storage

### 2. Create S3 Bucket

\`\`\`bash
# Set your preferred region
export AWS_REGION=us-east-1
export BUCKET_NAME=your-facial-verification-bucket

# Create the bucket
aws s3 mb s3://$BUCKET_NAME --region $AWS_REGION

# Enable versioning (optional but recommended)
aws s3api put-bucket-versioning \
  --bucket $BUCKET_NAME \
  --versioning-configuration Status=Enabled

# Set lifecycle policy to auto-delete old images (optional)
aws s3api put-bucket-lifecycle-configuration \
  --bucket $BUCKET_NAME \
  --lifecycle-configuration file://lifecycle.json
\`\`\`

**lifecycle.json** (optional - auto-delete images after 30 days):
\`\`\`json
{
  "Rules": [
    {
      "ID": "DeleteOldImages",
      "Status": "Enabled",
      "Filter": {
        "Prefix": "facial-verification/"
      },
      "Expiration": {
        "Days": 30
      }
    }
  ]
}
\`\`\`

### 3. Configure S3 Bucket Permissions

\`\`\`bash
# Create bucket policy for the application
aws s3api put-bucket-policy --bucket $BUCKET_NAME --policy file://bucket-policy.json
\`\`\`

**bucket-policy.json**:
\`\`\`json
{
  "Version": "2012-10-17",
  "Statement": [
    {
      "Sid": "AllowVercelRoleAccess",
      "Effect": "Allow",
      "Principal": {
        "AWS": "arn:aws:iam::YOUR_ACCOUNT_ID:role/VercelRekognitionRole"
      },
      "Action": [
        "s3:GetObject",
        "s3:PutObject",
        "s3:DeleteObject"
      ],
      "Resource": "arn:aws:s3:::your-facial-verification-bucket/*"
    },
    {
      "Sid": "AllowVercelRoleListBucket",
      "Effect": "Allow",
      "Principal": {
        "AWS": "arn:aws:iam::YOUR_ACCOUNT_ID:role/VercelRekognitionRole"
      },
      "Action": "s3:ListBucket",
      "Resource": "arn:aws:s3:::your-facial-verification-bucket"
    }
  ]
}
\`\`\`

### 4. Set Up OIDC Provider for Vercel

\`\`\`bash
# Create OIDC provider
aws iam create-open-id-connect-provider \
  --url https://oidc.vercel.com \
  --thumbprint-list 1c58a3a8518e8759bf075b76b750d4f2df264fcd \
  --client-id-list vercel
\`\`\`

### 5. Create IAM Role for Vercel

**trust-policy.json**:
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
          "oidc.vercel.com:aud": "vercel"
        },
        "StringLike": {
          "oidc.vercel.com:sub": "team_*:project_*:environment_*:*"
        }
      }
    }
  ]
}
\`\`\`

\`\`\`bash
# Create the role
aws iam create-role \
  --role-name VercelRekognitionRole \
  --assume-role-policy-document file://trust-policy.json \
  --description "Role for Vercel to access AWS services for facial recognition app"
\`\`\`

### 6. Create Custom IAM Policy

**rekognition-s3-policy.json**:
\`\`\`json
{
  "Version": "2012-10-17",
  "Statement": [
    {
      "Sid": "S3BucketAccess",
      "Effect": "Allow",
      "Action": [
        "s3:GetObject",
        "s3:PutObject",
        "s3:DeleteObject",
        "s3:ListBucket"
      ],
      "Resource": [
        "arn:aws:s3:::your-facial-verification-bucket",
        "arn:aws:s3:::your-facial-verification-bucket/*"
      ]
    },
    {
      "Sid": "RekognitionAccess",
      "Effect": "Allow",
      "Action": [
        "rekognition:CompareFaces",
        "rekognition:DetectFaces"
      ],
      "Resource": "*"
    }
  ]
}
\`\`\`

\`\`\`bash
# Create the policy
aws iam create-policy \
  --policy-name VercelRekognitionS3Policy \
  --policy-document file://rekognition-s3-policy.json \
  --description "Policy for Vercel facial recognition app"

# Attach policy to role
aws iam attach-role-policy \
  --role-name VercelRekognitionRole \
  --policy-arn arn:aws:iam::YOUR_ACCOUNT_ID:policy/VercelRekognitionS3Policy
\`\`\`

### 7. Test AWS Setup

\`\`\`bash
# Test S3 access
aws s3 ls s3://$BUCKET_NAME

# Test Rekognition (requires test images)
aws rekognition detect-faces \
  --image '{"S3Object":{"Bucket":"your-bucket","Name":"test-image.jpg"}}' \
  --attributes ALL
\`\`\`

## 🔒 Security Best Practices

### 1. Principle of Least Privilege
- Only grant necessary permissions
- Use resource-specific ARNs where possible
- Regularly review and audit permissions

### 2. Bucket Security
\`\`\`bash
# Block public access (recommended)
aws s3api put-public-access-block \
  --bucket $BUCKET_NAME \
  --public-access-block-configuration \
  "BlockPublicAcls=true,IgnorePublicAcls=true,BlockPublicPolicy=true,RestrictPublicBuckets=true"

# Enable server-side encryption
aws s3api put-bucket-encryption \
  --bucket $BUCKET_NAME \
  --server-side-encryption-configuration \
  '{"Rules":[{"ApplyServerSideEncryptionByDefault":{"SSEAlgorithm":"AES256"}}]}'
\`\`\`

### 3. Monitoring and Logging
\`\`\`bash
# Enable CloudTrail for API logging
aws cloudtrail create-trail \
  --name facial-recognition-trail \
  --s3-bucket-name your-cloudtrail-bucket

# Enable S3 access logging
aws s3api put-bucket-logging \
  --bucket $BUCKET_NAME \
  --bucket-logging-status file://logging.json
\`\`\`

## 💰 Cost Optimization

### Rekognition Pricing
- **Face comparison**: $0.001 per image
- **Face detection**: $0.001 per image
- **Free tier**: 5,000 images per month for first 12 months

### S3 Pricing
- **Storage**: ~$0.023 per GB per month (Standard)
- **Requests**: $0.0004 per 1,000 PUT requests
- **Data transfer**: Free within same region

### Cost Monitoring
\`\`\`bash
# Set up billing alert
aws budgets create-budget \
  --account-id YOUR_ACCOUNT_ID \
  --budget file://budget.json
\`\`\`

**budget.json**:
\`\`\`json
{
  "BudgetName": "FacialRecognitionAppBudget",
  "BudgetLimit": {
    "Amount": "10.0",
    "Unit": "USD"
  },
  "TimeUnit": "MONTHLY",
  "BudgetType": "COST"
}
\`\`\`

## 🔍 Troubleshooting

### Common Issues

**Permission Denied Errors**:
\`\`\`bash
# Check role trust policy
aws iam get-role --role-name VercelRekognitionRole

# List attached policies
aws iam list-attached-role-policies --role-name VercelRekognitionRole
\`\`\`

**S3 Access Issues**:
\`\`\`bash
# Test bucket access
aws s3api head-bucket --bucket $BUCKET_NAME

# Check bucket policy
aws s3api get-bucket-policy --bucket $BUCKET_NAME
\`\`\`

**Rekognition Errors**:
\`\`\`bash
# Check service availability in region
aws rekognition describe-collection --collection-id test 2>/dev/null || echo "Rekognition not available"
\`\`\`

### Debugging Commands

\`\`\`bash
# Get AWS account ID
aws sts get-caller-identity

# List all S3 buckets
aws s3 ls

# Check IAM role
aws iam get-role --role-name VercelRekognitionRole

# Test assume role (from Vercel context)
aws sts assume-role-with-web-identity \
  --role-arn arn:aws:iam::YOUR_ACCOUNT_ID:role/VercelRekognitionRole \
  --role-session-name test-session \
  --web-identity-token $VERCEL_OIDC_TOKEN
\`\`\`

## 📞 Support Resources

- **AWS Documentation**: [AWS Rekognition](https://docs.aws.amazon.com/rekognition/)
- **Vercel OIDC Guide**: [Vercel AWS Integration](https://vercel.com/docs/integrations/aws)
- **AWS Support**: Available through AWS Console
- **Community**: AWS Developer Forums

---

Your AWS infrastructure is now ready for the Facial Recognition Authentication App! 🎉
