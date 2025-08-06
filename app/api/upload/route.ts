import { NextRequest, NextResponse } from 'next/server'
import * as S3 from '@aws-sdk/client-s3'
import { awsCredentialsProvider } from '@vercel/functions/oidc'

const AWS_REGION = process.env.AWS_REGION || 'us-east-1'
const AWS_ROLE_ARN = process.env.AWS_ROLE_ARN!
const S3_BUCKET_NAME = process.env.S3_BUCKET_NAME!

// Initialize the S3 Client
const s3client = new S3.S3Client({
  region: AWS_REGION,
  credentials: awsCredentialsProvider({
    roleArn: AWS_ROLE_ARN,
  }),
})

export async function POST(request: NextRequest) {
  try {
    const formData = await request.formData()
    const file = formData.get('file') as File
    
    if (!file) {
      return NextResponse.json({ error: 'No file provided' }, { status: 400 })
    }

    // Generate unique key for the file
    const timestamp = Date.now()
    const randomString = Math.random().toString(36).substring(2, 15)
    const fileExtension = file.name.split('.').pop()
    const key = `facial-verification/${timestamp}-${randomString}.${fileExtension}`

    // Convert file to buffer
    const bytes = await file.arrayBuffer()
    const buffer = Buffer.from(bytes)

    // Upload to S3
    const uploadCommand = new S3.PutObjectCommand({
      Bucket: S3_BUCKET_NAME,
      Key: key,
      Body: buffer,
      ContentType: file.type,
    })

    await s3client.send(uploadCommand)

    return NextResponse.json({ key })
  } catch (error) {
    console.error('Upload error:', error)
    return NextResponse.json(
      { error: 'Failed to upload file' },
      { status: 500 }
    )
  }
}
