import { NextRequest, NextResponse } from 'next/server'
import * as Rekognition from '@aws-sdk/client-rekognition'
import { awsCredentialsProvider } from '@vercel/functions/oidc'

const AWS_REGION = process.env.AWS_REGION || 'us-east-1'
const AWS_ROLE_ARN = process.env.AWS_ROLE_ARN!
const S3_BUCKET_NAME = process.env.S3_BUCKET_NAME!

// Initialize the Rekognition Client
const rekognitionClient = new Rekognition.RekognitionClient({
  region: AWS_REGION,
  credentials: awsCredentialsProvider({
    roleArn: AWS_ROLE_ARN,
  }),
})

export async function POST(request: NextRequest) {
  try {
    const { referenceKey, targetKey } = await request.json()

    if (!referenceKey || !targetKey) {
      return NextResponse.json(
        { error: 'Both reference and target image keys are required' },
        { status: 400 }
      )
    }

    // Compare faces using Amazon Rekognition
    const compareFacesCommand = new Rekognition.CompareFacesCommand({
      SourceImage: {
        S3Object: {
          Bucket: S3_BUCKET_NAME,
          Name: referenceKey,
        },
      },
      TargetImage: {
        S3Object: {
          Bucket: S3_BUCKET_NAME,
          Name: targetKey,
        },
      },
      SimilarityThreshold: 70, // Minimum similarity threshold
    })

    const result = await rekognitionClient.send(compareFacesCommand)

    // Process the results
    if (result.FaceMatches && result.FaceMatches.length > 0) {
      const match = result.FaceMatches[0]
      const similarity = match.Similarity || 0
      const confidence = match.Face?.Confidence || 0
      
      return NextResponse.json({
        similarity,
        confidence,
        isMatch: similarity >= 80, // Consider it a match if similarity is 80% or higher
        faceMatches: result.FaceMatches.length,
        unmatchedFaces: result.UnmatchedFaces?.length || 0,
      })
    } else {
      return NextResponse.json({
        similarity: 0,
        confidence: 0,
        isMatch: false,
        faceMatches: 0,
        unmatchedFaces: result.UnmatchedFaces?.length || 0,
      })
    }
  } catch (error) {
    console.error('Verification error:', error)
    
    // Handle specific Rekognition errors
    if (error instanceof Error) {
      if (error.name === 'InvalidImageFormatException') {
        return NextResponse.json(
          { error: 'Invalid image format. Please use JPEG or PNG.' },
          { status: 400 }
        )
      }
      if (error.name === 'ImageTooLargeException') {
        return NextResponse.json(
          { error: 'Image is too large. Please use a smaller image.' },
          { status: 400 }
        )
      }
      if (error.name === 'InvalidS3ObjectException') {
        return NextResponse.json(
          { error: 'Could not access the image in S3.' },
          { status: 400 }
        )
      }
    }

    return NextResponse.json(
      { error: 'Failed to verify faces' },
      { status: 500 }
    )
  }
}
