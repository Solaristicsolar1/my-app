'use client'

import { useState, useRef, useEffect } from 'react'
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Separator } from "@/components/ui/separator"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Eye, EyeOff, Mail, Lock, Camera, CheckCircle, XCircle, Play, Square, Sun, Moon, User, Shield, AlertTriangle, RefreshCw } from 'lucide-react'

type LivenessStatus = 'idle' | 'requesting-permission' | 'detecting' | 'success' | 'failed'
type AuthMode = 'signin' | 'signup'
type CameraError = 'permission-denied' | 'not-found' | 'not-readable' | 'overconstrained' | 'unknown'

export default function ModernLoginPage() {
  const [authMode, setAuthMode] = useState<AuthMode>('signin')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [fullName, setFullName] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [showConfirmPassword, setShowConfirmPassword] = useState(false)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [livenessStatus, setLivenessStatus] = useState<LivenessStatus>('idle')
  const [isVideoActive, setIsVideoActive] = useState(false)
  const [isDarkMode, setIsDarkMode] = useState(false)
  const [showPermissionDialog, setShowPermissionDialog] = useState(false)
  const [cameraError, setCameraError] = useState<CameraError | null>(null)
  const [socialLoading, setSocialLoading] = useState<string | null>(null)
  const videoRef = useRef<HTMLVideoElement>(null)
  const streamRef = useRef<MediaStream | null>(null)

  // Theme management
  useEffect(() => {
    // Check for saved theme preference or default to light mode
    const savedTheme = localStorage.getItem('theme')
    const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches
    
    if (savedTheme === 'dark' || (!savedTheme && prefersDark)) {
      setIsDarkMode(true)
      document.documentElement.classList.add('dark')
    } else {
      setIsDarkMode(false)
      document.documentElement.classList.remove('dark')
    }
  }, [])

  const toggleTheme = () => {
    const newTheme = !isDarkMode
    setIsDarkMode(newTheme)
    
    if (newTheme) {
      document.documentElement.classList.add('dark')
      localStorage.setItem('theme', 'dark')
    } else {
      document.documentElement.classList.remove('dark')
      localStorage.setItem('theme', 'light')
    }
  }

  const switchAuthMode = (mode: AuthMode) => {
    setAuthMode(mode)
    // Reset form and liveness state when switching modes
    setEmail('')
    setPassword('')
    setConfirmPassword('')
    setFullName('')
    setLivenessStatus('idle')
    setCameraError(null)
    setSocialLoading(null)
    stopVideo()
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    
    if (authMode === 'signup' && livenessStatus !== 'success') {
      alert('Please complete the liveness check before signing up.')
      return
    }
    
    setIsSubmitting(true)
    
    // Simulate API call
    await new Promise(resolve => setTimeout(resolve, 2000))
    
    setIsSubmitting(false)
    
    if (authMode === 'signin') {
      // Handle sign in logic here
      console.log('Signing in:', { email, password })
    } else {
      // Handle sign up logic here
      console.log('Signing up:', { fullName, email, password, livenessVerified: true })
    }
  }

  const handleSocialLogin = async (provider: string) => {
    setSocialLoading(provider)
    
    try {
      // Simulate social login API call
      await new Promise(resolve => setTimeout(resolve, 2000))
      
      console.log(`${authMode === 'signin' ? 'Signing in' : 'Signing up'} with ${provider}`)
      
      // For social sign up, we might still need liveness check
      if (authMode === 'signup' && provider !== 'apple') {
        // Apple has built-in biometric verification, so we might skip liveness check
        // For other providers, we might still require it
        alert(`${provider} ${authMode} successful! ${authMode === 'signup' ? 'Please complete liveness verification.' : ''}`)
      } else {
        alert(`${provider} ${authMode} successful!`)
      }
    } catch (error) {
      console.error(`${provider} ${authMode} error:`, error)
      alert(`${provider} ${authMode} failed. Please try again.`)
    } finally {
      setSocialLoading(null)
    }
  }

  const requestLivenessPermission = () => {
    setCameraError(null)
    setShowPermissionDialog(true)
  }

  const handlePermissionGranted = async () => {
    setShowPermissionDialog(false)
    setCameraError(null)
    setLivenessStatus('requesting-permission')
    
    try {
      console.log('Requesting camera access...')
      
      // Check if getUserMedia is supported
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        throw new Error('Camera not supported by this browser')
      }

      // Request camera access with specific constraints
      const stream = await navigator.mediaDevices.getUserMedia({
        video: {
          width: { ideal: 640, min: 320 },
          height: { ideal: 480, min: 240 },
          facingMode: 'user'
        },
        audio: false
      })

      console.log('Camera access granted, stream:', stream)
      
      // Store the stream
      streamRef.current = stream
      setIsVideoActive(true)
      setLivenessStatus('detecting')

      // Set up the video element
      if (videoRef.current) {
        videoRef.current.srcObject = stream
        videoRef.current.onloadedmetadata = () => {
          console.log('Video metadata loaded')
          if (videoRef.current) {
            videoRef.current.play().catch(console.error)
          }
        }
      }

      // Simulate liveness detection process
      setTimeout(() => {
        console.log('Starting liveness detection simulation...')
        // Higher success rate for demo
        const success = Math.random() > 0.2
        setLivenessStatus(success ? 'success' : 'failed')
        
        // Stop video after detection
        setTimeout(() => {
          if (success) {
            stopVideo()
          }
        }, 2000)
      }, 5000)

    } catch (error) {
      console.error('Camera access error:', error)
      setIsVideoActive(false)
      setLivenessStatus('failed')
      
      // Handle specific error types
      if (error instanceof Error) {
        if (error.name === 'NotAllowedError' || error.name === 'PermissionDeniedError') {
          setCameraError('permission-denied')
        } else if (error.name === 'NotFoundError' || error.name === 'DevicesNotFoundError') {
          setCameraError('not-found')
        } else if (error.name === 'NotReadableError' || error.name === 'TrackStartError') {
          setCameraError('not-readable')
        } else if (error.name === 'OverconstrainedError' || error.name === 'ConstraintNotSatisfiedError') {
          setCameraError('overconstrained')
        } else {
          setCameraError('unknown')
        }
      } else {
        setCameraError('unknown')
      }
    }
  }

  const handlePermissionDenied = () => {
    setShowPermissionDialog(false)
    setCameraError('permission-denied')
    setLivenessStatus('failed')
  }

  const stopVideo = () => {
    console.log('Stopping video stream...')
    if (streamRef.current) {
      streamRef.current.getTracks().forEach(track => {
        track.stop()
        console.log('Stopped track:', track.kind)
      })
      streamRef.current = null
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null
    }
    setIsVideoActive(false)
  }

  const resetLivenessDetection = () => {
    stopVideo()
    setLivenessStatus('idle')
    setCameraError(null)
  }

  const retryCamera = () => {
    setCameraError(null)
    setLivenessStatus('idle')
    requestLivenessPermission()
  }

  useEffect(() => {
    return () => {
      stopVideo()
    }
  }, [])

  const getCameraErrorMessage = (error: CameraError) => {
    switch (error) {
      case 'permission-denied':
        return 'Camera access was denied. Please allow camera permission in your browser settings and try again.'
      case 'not-found':
        return 'No camera found. Please make sure your camera is connected and try again.'
      case 'not-readable':
        return 'Camera is being used by another application. Please close other apps using the camera and try again.'
      case 'overconstrained':
        return 'Camera settings are not supported. Please try with a different camera or update your browser.'
      default:
        return 'An unknown error occurred while accessing the camera. Please try again.'
    }
  }

  const getResultMessage = () => {
    if (cameraError) {
      return {
        icon: <AlertTriangle className="w-5 h-5 text-red-600 dark:text-red-400" />,
        message: getCameraErrorMessage(cameraError),
        className: "border-red-200 dark:border-red-800 bg-red-50 dark:bg-red-950/50 text-red-800 dark:text-red-200"
      }
    }

    switch (livenessStatus) {
      case 'requesting-permission':
        return {
          icon: <Camera className="w-5 h-5 text-blue-600 dark:text-blue-400" />,
          message: "Requesting camera access... Please allow camera permission when prompted.",
          className: "border-blue-200 dark:border-blue-800 bg-blue-50 dark:bg-blue-950/50 text-blue-800 dark:text-blue-200"
        }
      case 'detecting':
        return {
          icon: <Camera className="w-5 h-5 text-blue-600 dark:text-blue-400" />,
          message: "Camera is active. Please look directly at the camera and stay still...",
          className: "border-blue-200 dark:border-blue-800 bg-blue-50 dark:bg-blue-950/50 text-blue-800 dark:text-blue-200"
        }
      case 'success':
        return {
          icon: <CheckCircle className="w-5 h-5 text-green-600 dark:text-green-400" />,
          message: "Liveness verified successfully! You can now complete your registration.",
          className: "border-green-200 dark:border-green-800 bg-green-50 dark:bg-green-950/50 text-green-800 dark:text-green-200"
        }
      case 'failed':
        return {
          icon: <XCircle className="w-5 h-5 text-red-600 dark:text-red-400" />,
          message: cameraError ? getCameraErrorMessage(cameraError) : "Liveness verification failed. Please try again.",
          className: "border-red-200 dark:border-red-800 bg-red-50 dark:bg-red-950/50 text-red-800 dark:text-red-200"
        }
      default:
        return null
    }
  }

  const resultMessage = getResultMessage()

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100 dark:from-slate-900 dark:to-slate-800 flex items-center justify-center p-4 transition-colors duration-300">
      <div className="w-full max-w-md space-y-6">
        {/* Theme Toggle */}
        <div className="flex justify-end">
          <Button
            onClick={toggleTheme}
            variant="outline"
            size="sm"
            className="bg-white/80 dark:bg-slate-800/80 backdrop-blur-sm border-gray-200 dark:border-gray-700 hover:bg-white dark:hover:bg-slate-800 transition-all duration-200"
          >
            {isDarkMode ? (
              <Sun className="h-4 w-4 text-yellow-500" />
            ) : (
              <Moon className="h-4 w-4 text-slate-600" />
            )}
          </Button>
        </div>

        {/* Auth Mode Toggle */}
        <div className="flex bg-white/80 dark:bg-slate-800/80 backdrop-blur-sm rounded-lg p-1 border border-gray-200 dark:border-gray-700">
          <button
            onClick={() => switchAuthMode('signin')}
            className={`flex-1 py-2 px-4 rounded-md text-sm font-medium transition-all duration-200 ${
              authMode === 'signin'
                ? 'bg-blue-600 text-white shadow-sm'
                : 'text-gray-600 dark:text-gray-300 hover:text-gray-900 dark:hover:text-white'
            }`}
          >
            Sign In
          </button>
          <button
            onClick={() => switchAuthMode('signup')}
            className={`flex-1 py-2 px-4 rounded-md text-sm font-medium transition-all duration-200 ${
              authMode === 'signup'
                ? 'bg-blue-600 text-white shadow-sm'
                : 'text-gray-600 dark:text-gray-300 hover:text-gray-900 dark:hover:text-white'
            }`}
          >
            Sign Up
          </button>
        </div>

        {/* Main Auth Card */}
        <Card className="shadow-xl border-0 bg-white/80 dark:bg-slate-800/80 backdrop-blur-sm transition-colors duration-300">
          <CardHeader className="space-y-1 text-center pb-4">
            <CardTitle className="text-2xl font-bold text-gray-900 dark:text-white">
              {authMode === 'signin' ? 'Welcome Back' : 'Create Account'}
            </CardTitle>
            <CardDescription className="text-gray-600 dark:text-gray-300">
              {authMode === 'signin' 
                ? 'Sign in to your account to continue'
                : 'Create a new account with identity verification'
              }
            </CardDescription>
          </CardHeader>
          
          <CardContent className="space-y-6">
            {/* Social Login Options */}
            <div className="space-y-3">
              {/* Google */}
              <Button
                onClick={() => handleSocialLogin('Google')}
                variant="outline"
                className="w-full h-12 bg-white dark:bg-slate-700 border-gray-200 dark:border-gray-600 hover:bg-gray-50 dark:hover:bg-slate-600 text-gray-900 dark:text-white font-medium"
                disabled={socialLoading !== null}
              >
                {socialLoading === 'Google' ? (
                  <RefreshCw className="w-5 h-5 mr-3 animate-spin" />
                ) : (
                  <svg className="w-5 h-5 mr-3" viewBox="0 0 24 24">
                    <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/>
                    <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/>
                    <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"/>
                    <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"/>
                  </svg>
                )}
                Continue with Google
              </Button>

              {/* Apple */}
              <Button
                onClick={() => handleSocialLogin('Apple')}
                variant="outline"
                className="w-full h-12 bg-black dark:bg-white text-white dark:text-black border-black dark:border-white hover:bg-gray-800 dark:hover:bg-gray-100 font-medium"
                disabled={socialLoading !== null}
              >
                {socialLoading === 'Apple' ? (
                  <RefreshCw className="w-5 h-5 mr-3 animate-spin" />
                ) : (
                  <svg className="w-5 h-5 mr-3" fill="currentColor" viewBox="0 0 24 24">
                    <path d="M18.71 19.5c-.83 1.24-1.71 2.45-3.05 2.47-1.34.03-1.77-.79-3.29-.79-1.53 0-2 .77-3.27.82-1.31.05-2.3-1.32-3.14-2.53C4.25 17 2.94 12.45 4.7 9.39c.87-1.52 2.43-2.48 4.12-2.51 1.28-.02 2.5.87 3.29.87.78 0 2.26-1.07 3.81-.91.65.03 2.47.26 3.64 1.98-.09.06-2.17 1.28-2.15 3.81.03 3.02 2.65 4.03 2.68 4.04-.03.07-.42 1.44-1.38 2.83M13 3.5c.73-.83 1.94-1.46 2.94-1.5.13 1.17-.34 2.35-1.04 3.19-.69.85-1.83 1.51-2.95 1.42-.15-1.15.41-2.35 1.05-3.11z"/>
                  </svg>
                )}
                Continue with Apple
              </Button>

              {/* Microsoft */}
              <Button
                onClick={() => handleSocialLogin('Microsoft')}
                variant="outline"
                className="w-full h-12 bg-white dark:bg-slate-700 border-gray-200 dark:border-gray-600 hover:bg-gray-50 dark:hover:bg-slate-600 text-gray-900 dark:text-white font-medium"
                disabled={socialLoading !== null}
              >
                {socialLoading === 'Microsoft' ? (
                  <RefreshCw className="w-5 h-5 mr-3 animate-spin" />
                ) : (
                  <svg className="w-5 h-5 mr-3" viewBox="0 0 24 24">
                    <path fill="#F25022" d="M1 1h10v10H1z"/>
                    <path fill="#00A4EF" d="M13 1h10v10H13z"/>
                    <path fill="#7FBA00" d="M1 13h10v10H1z"/>
                    <path fill="#FFB900" d="M13 13h10v10H13z"/>
                  </svg>
                )}
                Continue with Microsoft
              </Button>

              {/* GitHub */}
              <Button
                onClick={() => handleSocialLogin('GitHub')}
                variant="outline"
                className="w-full h-12 bg-gray-900 dark:bg-gray-100 text-white dark:text-gray-900 border-gray-900 dark:border-gray-100 hover:bg-gray-800 dark:hover:bg-gray-200 font-medium"
                disabled={socialLoading !== null}
              >
                {socialLoading === 'GitHub' ? (
                  <RefreshCw className="w-5 h-5 mr-3 animate-spin" />
                ) : (
                  <svg className="w-5 h-5 mr-3" fill="currentColor" viewBox="0 0 24 24">
                    <path d="M12 0c-6.626 0-12 5.373-12 12 0 5.302 3.438 9.8 8.207 11.387.599.111.793-.261.793-.577v-2.234c-3.338.726-4.033-1.416-4.033-1.416-.546-1.387-1.333-1.756-1.333-1.756-1.089-.745.083-.729.083-.729 1.205.084 1.839 1.237 1.839 1.237 1.07 1.834 2.807 1.304 3.492.997.107-.775.418-1.305.762-1.604-2.665-.305-5.467-1.334-5.467-5.931 0-1.311.469-2.381 1.236-3.221-.124-.303-.535-1.524.117-3.176 0 0 1.008-.322 3.301 1.23.957-.266 1.983-.399 3.003-.404 1.02.005 2.047.138 3.006.404 2.291-1.552 3.297-1.23 3.297-1.23.653 1.653.242 2.874.118 3.176.77.84 1.235 1.911 1.235 3.221 0 4.609-2.807 5.624-5.479 5.921.43.372.823 1.102.823 2.222v3.293c0 .319.192.694.801.576 4.765-1.589 8.199-6.086 8.199-11.386 0-6.627-5.373-12-12-12z"/>
                  </svg>
                )}
                Continue with GitHub
              </Button>
            </div>

            {/* Divider */}
            <div className="relative">
              <Separator className="bg-gray-200 dark:bg-gray-600" />
              <div className="absolute inset-0 flex justify-center">
                <span className="bg-white dark:bg-slate-800 px-4 text-sm text-gray-500 dark:text-gray-400 font-medium">
                  Or continue with email
                </span>
              </div>
            </div>

            {/* Auth Form */}
            <form onSubmit={handleSubmit} className="space-y-4">
              {/* Full Name - Only for Sign Up */}
              {authMode === 'signup' && (
                <div className="space-y-2">
                  <Label htmlFor="fullName" className="text-sm font-medium text-gray-700 dark:text-gray-200">
                    Full Name
                  </Label>
                  <div className="relative">
                    <User className="absolute left-3 top-3 h-4 w-4 text-gray-400 dark:text-gray-500" />
                    <Input
                      id="fullName"
                      type="text"
                      placeholder="Enter your full name"
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      className="pl-10 h-12 border-gray-200 dark:border-gray-600 focus:border-blue-500 dark:focus:border-blue-400 focus:ring-blue-500 dark:focus:ring-blue-400 bg-white dark:bg-slate-700 text-gray-900 dark:text-white placeholder:text-gray-500 dark:placeholder:text-gray-400"
                      required
                    />
                  </div>
                </div>
              )}

              {/* Email */}
              <div className="space-y-2">
                <Label htmlFor="email" className="text-sm font-medium text-gray-700 dark:text-gray-200">
                  Email
                </Label>
                <div className="relative">
                  <Mail className="absolute left-3 top-3 h-4 w-4 text-gray-400 dark:text-gray-500" />
                  <Input
                    id="email"
                    type="email"
                    placeholder="Enter your email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="pl-10 h-12 border-gray-200 dark:border-gray-600 focus:border-blue-500 dark:focus:border-blue-400 focus:ring-blue-500 dark:focus:ring-blue-400 bg-white dark:bg-slate-700 text-gray-900 dark:text-white placeholder:text-gray-500 dark:placeholder:text-gray-400"
                    required
                  />
                </div>
              </div>
              
              {/* Password */}
              <div className="space-y-2">
                <Label htmlFor="password" className="text-sm font-medium text-gray-700 dark:text-gray-200">
                  Password
                </Label>
                <div className="relative">
                  <Lock className="absolute left-3 top-3 h-4 w-4 text-gray-400 dark:text-gray-500" />
                  <Input
                    id="password"
                    type={showPassword ? "text" : "password"}
                    placeholder="Enter your password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="pl-10 pr-10 h-12 border-gray-200 dark:border-gray-600 focus:border-blue-500 dark:focus:border-blue-400 focus:ring-blue-500 dark:focus:ring-blue-400 bg-white dark:bg-slate-700 text-gray-900 dark:text-white placeholder:text-gray-500 dark:placeholder:text-gray-400"
                    required
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3 top-3 text-gray-400 dark:text-gray-500 hover:text-gray-600 dark:hover:text-gray-300"
                  >
                    {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </div>

              {/* Confirm Password - Only for Sign Up */}
              {authMode === 'signup' && (
                <div className="space-y-2">
                  <Label htmlFor="confirmPassword" className="text-sm font-medium text-gray-700 dark:text-gray-200">
                    Confirm Password
                  </Label>
                  <div className="relative">
                    <Lock className="absolute left-3 top-3 h-4 w-4 text-gray-400 dark:text-gray-500" />
                    <Input
                      id="confirmPassword"
                      type={showConfirmPassword ? "text" : "password"}
                      placeholder="Confirm your password"
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      className="pl-10 pr-10 h-12 border-gray-200 dark:border-gray-600 focus:border-blue-500 dark:focus:border-blue-400 focus:ring-blue-500 dark:focus:ring-blue-400 bg-white dark:bg-slate-700 text-gray-900 dark:text-white placeholder:text-gray-500 dark:placeholder:text-gray-400"
                      required
                    />
                    <button
                      type="button"
                      onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                      className="absolute right-3 top-3 text-gray-400 dark:text-gray-500 hover:text-gray-600 dark:hover:text-gray-300"
                    >
                      {showConfirmPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </button>
                  </div>
                </div>
              )}
              
              <Button
                type="submit"
                className="w-full h-12 bg-blue-600 hover:bg-blue-700 text-white font-medium"
                disabled={isSubmitting || (authMode === 'signup' && livenessStatus !== 'success') || socialLoading !== null}
              >
                {isSubmitting ? (authMode === 'signin' ? 'Signing In...' : 'Creating Account...') : (authMode === 'signin' ? 'Sign In' : 'Create Account')}
              </Button>
            </form>

            {/* Liveness Detection Section - Only for Sign Up */}
            {authMode === 'signup' && (
              <>
                <div className="relative">
                  <Separator className="bg-gray-200 dark:bg-gray-600" />
                  <div className="absolute inset-0 flex justify-center">
                    <span className="bg-white dark:bg-slate-800 px-4 text-sm text-gray-500 dark:text-gray-400 font-medium">
                      Identity Verification Required
                    </span>
                  </div>
                </div>

                <div className="space-y-4">
                  <div className="text-center space-y-2">
                    <h3 className="text-lg font-semibold text-gray-900 dark:text-white">Liveness Check</h3>
                    <p className="text-sm text-gray-600 dark:text-gray-300">
                      We need to verify that you're a real person to create your account
                    </p>
                  </div>

                  <div className="flex gap-2">
                    <Button
                      onClick={livenessStatus === 'idle' || livenessStatus === 'failed' ? requestLivenessPermission : resetLivenessDetection}
                      className="flex-1 h-14 bg-gradient-to-r from-purple-600 to-blue-600 hover:from-purple-700 hover:to-blue-700 text-white font-medium text-lg rounded-xl shadow-lg"
                      disabled={livenessStatus === 'detecting' || livenessStatus === 'requesting-permission' || socialLoading !== null}
                      type="button"
                    >
                      {livenessStatus === 'requesting-permission' ? (
                        <>
                          <RefreshCw className="w-5 h-5 mr-2 animate-spin" />
                          Requesting Access...
                        </>
                      ) : livenessStatus === 'detecting' ? (
                        <>
                          <Square className="w-5 h-5 mr-2" />
                          Detecting...
                        </>
                      ) : livenessStatus === 'success' ? (
                        <>
                          <CheckCircle className="w-5 h-5 mr-2" />
                          Verification Complete
                        </>
                      ) : (
                        <>
                          <Play className="w-5 h-5 mr-2" />
                          Start Liveness Detection
                        </>
                      )}
                    </Button>
                    
                    {(livenessStatus === 'failed' || cameraError) && (
                      <Button
                        onClick={retryCamera}
                        variant="outline"
                        className="h-14 px-4"
                        type="button"
                        disabled={socialLoading !== null}
                      >
                        <RefreshCw className="w-5 h-5" />
                      </Button>
                    )}
                  </div>

                  {/* Video Preview */}
                  {(isVideoActive || livenessStatus !== 'idle') && (
                    <div className="relative">
                      <div className="aspect-video bg-gray-900 dark:bg-gray-950 rounded-lg overflow-hidden border-2 border-gray-200 dark:border-gray-600">
                        {isVideoActive ? (
                          <video
                            ref={videoRef}
                            autoPlay
                            playsInline
                            muted
                            className="w-full h-full object-cover scale-x-[-1]"
                          />
                        ) : (
                          <div className="w-full h-full flex items-center justify-center">
                            <div className="text-center space-y-2">
                              <Camera className="w-12 h-12 text-gray-400 dark:text-gray-500 mx-auto" />
                              <p className="text-gray-400 dark:text-gray-500 text-sm">
                                {livenessStatus === 'requesting-permission' ? 'Requesting camera access...' : 'Camera Preview'}
                              </p>
                            </div>
                          </div>
                        )}
                      </div>
                      
                      {livenessStatus === 'detecting' && isVideoActive && (
                        <div className="absolute inset-0 flex items-center justify-center bg-black/20 dark:bg-black/40 rounded-lg">
                          <div className="bg-white/90 dark:bg-slate-800/90 backdrop-blur-sm rounded-lg p-4 text-center">
                            <div className="animate-pulse">
                              <Camera className="w-8 h-8 text-blue-600 dark:text-blue-400 mx-auto mb-2" />
                              <p className="text-sm font-medium text-gray-900 dark:text-white">Analyzing your face...</p>
                            </div>
                          </div>
                        </div>
                      )}
                    </div>
                  )}

                  {/* Result Message */}
                  {resultMessage && (
                    <Alert className={resultMessage.className}>
                      <div className="flex items-center gap-2">
                        {resultMessage.icon}
                        <AlertDescription className="font-medium">
                          {resultMessage.message}
                        </AlertDescription>
                      </div>
                    </Alert>
                  )}
                </div>
              </>
            )}
          </CardContent>
        </Card>

        {/* Footer */}
        <div className="text-center space-y-4">
          <div className="flex items-center justify-center space-x-6 text-sm">
            <button className="text-blue-600 dark:text-blue-400 hover:text-blue-700 dark:hover:text-blue-300 font-medium transition-colors">
              Need help?
            </button>
            <span className="text-gray-300 dark:text-gray-600">•</span>
            <button className="text-blue-600 dark:text-blue-400 hover:text-blue-700 dark:hover:text-blue-300 font-medium transition-colors">
              Forgot Password?
            </button>
          </div>
          
          <p className="text-xs text-gray-500 dark:text-gray-400">
            By continuing, you agree to our Terms of Service and Privacy Policy
          </p>
        </div>
      </div>

      {/* Permission Dialog */}
      <Dialog open={showPermissionDialog} onOpenChange={setShowPermissionDialog}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Shield className="w-5 h-5 text-blue-600" />
              Camera Permission Required
            </DialogTitle>
            <DialogDescription className="space-y-3 pt-2">
              <div>
                To verify your identity, we need access to your camera to perform a liveness check. This helps us ensure you're a real person creating this account.
              </div>
              <div className="bg-blue-50 dark:bg-blue-950/50 p-3 rounded-lg">
                <div className="font-medium text-blue-900 dark:text-blue-100 mb-1">What happens next:</div>
                <div className="text-sm text-blue-800 dark:text-blue-200 space-y-1">
                  <div>• Your browser will ask for camera permission</div>
                  <div>• Click "Allow" when prompted</div>
                  <div>• Your camera will turn on and show a preview</div>
                  <div>• Look directly at the camera for verification</div>
                  <div>• The camera will turn off automatically when done</div>
                </div>
              </div>
              <div className="text-sm text-gray-600 dark:text-gray-400">
                <strong>Privacy note:</strong> We don't store or share your camera data. The verification happens locally on your device.
              </div>
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="flex-col sm:flex-row gap-2">
            <Button
              variant="outline"
              onClick={handlePermissionDenied}
              className="w-full sm:w-auto"
            >
              Cancel
            </Button>
            <Button
              onClick={handlePermissionGranted}
              className="w-full sm:w-auto bg-blue-600 hover:bg-blue-700"
            >
              <Camera className="w-4 w-4 mr-2" />
              Allow Camera Access
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
