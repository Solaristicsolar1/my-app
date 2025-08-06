# Facial Recognition Authentication App

A modern authentication application with facial recognition verification using Amazon Rekognition, built with Next.js 15 and TypeScript.

## ✨ Features

### 🔐 Authentication
- **Dual Mode**: Sign In / Sign Up with seamless switching
- **Social Login**: Google, Apple, Microsoft, GitHub integration
- **Email/Password**: Traditional authentication with validation
- **Dark/Light Theme**: Persistent theme switching

### 🎥 Facial Recognition
- **Liveness Detection**: Real-time camera-based verification for signup
- **AWS Rekognition**: Powered by Amazon's facial recognition service
- **Privacy First**: Local processing with secure AWS integration
- **Camera Permissions**: Guided permission flow with clear explanations

### 🎨 Modern UI/UX
- **Responsive Design**: Mobile-first approach with Tailwind CSS
- **Glass Morphism**: Modern backdrop blur effects
- **Smooth Animations**: Polished transitions and loading states
- **Accessibility**: WCAG compliant with proper ARIA labels

## 🚀 Quick Start

### Prerequisites
- Node.js 18+ 
- AWS Account with Rekognition access
- Vercel account (for deployment)

### Installation

1. **Clone the repository**
\`\`\`bash
git clone <your-repo-url>
cd facial-recognition-auth
\`\`\`

2. **Install dependencies**
\`\`\`bash
npm install
\`\`\`

3. **Set up environment variables**
\`\`\`bash
cp .env.example .env.local
\`\`\`

4. **Configure AWS (see AWS Setup section)**

5. **Run development server**
\`\`\`bash
npm run dev
\`\`\`

Visit `http://localhost:3000` to see the application.

## 🔧 Environment Variables

Create a `.env.local` file with the following variables:

\`\`\`env
# AWS Configuration
AWS_REGION=us-east-1
AWS_ROLE_ARN=arn:aws:iam::YOUR_ACCOUNT_ID:role/VercelRekognitionRole
S3_BUCKET_NAME=your-facial-verification-bucket

# Vercel automatically provides these via OIDC:
# AWS_ACCESS_KEY_ID (auto-generated)
# AWS_SECRET_ACCESS_KEY (auto-generated)
\`\`\`

## ☁️ AWS Setup

### 1. Create S3 Bucket
\`\`\`bash
aws s3 mb s3://your-facial-verification-bucket --region us-east-1
\`\`\`

### 2. Create IAM Role for Vercel OIDC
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
        }
      }
    }
  ]
}
\`\`\`

### 3. Attach Policies to Role
- `AmazonRekognitionReadOnlyAccess`
- `AmazonS3FullAccess` (or custom policy for your bucket)

### 4. Enable Rekognition
Ensure Amazon Rekognition is available in your chosen region.

## 🚀 Deployment

### Deploy to Vercel

1. **Connect to Vercel**
\`\`\`bash
npm i -g vercel
vercel login
\`\`\`

2. **Deploy**
\`\`\`bash
vercel --prod
\`\`\`

3. **Configure Environment Variables**
Add your environment variables in the Vercel dashboard.

4. **Set up AWS OIDC Integration**
Follow Vercel's AWS OIDC setup guide to enable secure AWS access.

## 📁 Project Structure

\`\`\`
├── app/
│   ├── api/
│   │   ├── upload/route.ts      # S3 file upload endpoint
│   │   └── verify/route.ts      # Rekognition face comparison
│   ├── globals.css              # Global styles
│   ├── layout.tsx               # Root layout
│   └── page.tsx                 # Main authentication page
├── components/
│   ├── ui/                      # Shadcn/ui components
│   └── theme-provider.tsx       # Theme context
├── lib/
│   └── utils.ts                 # Utility functions
└── public/                      # Static assets
\`\`\`

## 🛠️ Tech Stack

- **Framework**: Next.js 15 (App Router)
- **Language**: TypeScript
- **Styling**: Tailwind CSS
- **UI Components**: Shadcn/ui + Radix UI
- **Icons**: Lucide React
- **Cloud**: AWS (S3, Rekognition)
- **Deployment**: Vercel
- **Authentication**: Custom + Social OAuth

## 🔒 Security Features

- **OIDC Integration**: Secure AWS access without storing credentials
- **Camera Privacy**: Local processing, no video storage
- **Input Validation**: Comprehensive form validation
- **Error Handling**: Graceful error states with user guidance
- **HTTPS Only**: Secure communication in production

## 🎯 API Endpoints

### POST `/api/upload`
Upload images to S3 for facial recognition processing.

**Request**: FormData with `file` field
**Response**: `{ key: string }` - S3 object key

### POST `/api/verify`
Compare two faces using Amazon Rekognition.

**Request**: `{ referenceKey: string, targetKey: string }`
**Response**: 
\`\`\`json
{
  "similarity": number,
  "confidence": number,
  "isMatch": boolean,
  "faceMatches": number,
  "unmatchedFaces": number
}
\`\`\`

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/amazing-feature`)
3. Commit your changes (`git commit -m 'Add amazing feature'`)
4. Push to the branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

## 📄 License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

## 🆘 Support

- **Documentation**: Check this README and inline comments
- **Issues**: Open a GitHub issue for bugs or feature requests
- **AWS Support**: Consult AWS documentation for service-specific issues

## 🔮 Roadmap

- [ ] Email verification flow
- [ ] Password strength meter
- [ ] Remember me functionality
- [ ] Multi-factor authentication
- [ ] Admin dashboard
- [ ] Analytics integration

---

Built with ❤️ using Next.js and AWS
