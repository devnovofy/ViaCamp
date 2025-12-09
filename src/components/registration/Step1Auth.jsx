import React, { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { useRegistration } from './RegistrationContext';
import { Mail, Lock, User, ArrowRight, Loader2, CheckCircle, Check, X, Edit2 } from 'lucide-react';

const GoogleIcon = () => (
  <svg className="w-5 h-5" viewBox="0 0 24 24">
    <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/>
    <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/>
    <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"/>
    <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"/>
  </svg>
);

export default function Step1Auth() {
  const { registrationData, updateData, nextStep } = useRegistration();
  const [mode, setMode] = useState(registrationData.isNewFamily ? 'new' : 'returning');
  const [email, setEmail] = useState(registrationData.parentEmail);
  const [password, setPassword] = useState('');
  const [firstName, setFirstName] = useState(registrationData.parentFirstName);
  const [lastName, setLastName] = useState(registrationData.parentLastName);
  const [otpSent, setOtpSent] = useState(false);
  const [otp, setOtp] = useState('');
  const [otpVerified, setOtpVerified] = useState(registrationData.emailVerified);
  const [loading, setLoading] = useState(false);
  const [googleAuth, setGoogleAuth] = useState(false);

  const handleSendOtp = async () => {
    if (!email) return;
    setLoading(true);
    // Simulate OTP send
    await new Promise(r => setTimeout(r, 1000));
    setOtpSent(true);
    setLoading(false);
  };

  const handleVerifyOtp = async () => {
    setLoading(true);
    // Simulate OTP verification
    await new Promise(r => setTimeout(r, 800));
    if (otp.length === 6) {
      setOtpVerified(true);
      updateData({ emailVerified: true });
    }
    setLoading(false);
  };

  const handleEditEmail = () => {
    setOtpSent(false);
    setOtp('');
    setOtpVerified(false);
  };

  const handleResendOtp = async () => {
    setLoading(true);
    await new Promise(r => setTimeout(r, 1000));
    setLoading(false);
  };

  const handleGoogleSignIn = async () => {
    setLoading(true);
    // Simulate Google OAuth
    await new Promise(r => setTimeout(r, 1500));
    
    // Simulate Google profile data
    const googleProfile = {
      email: 'parent@gmail.com',
      firstName: 'John',
      lastName: 'Smith'
    };
    
    setEmail(googleProfile.email);
    setFirstName(googleProfile.firstName);
    setLastName(googleProfile.lastName);
    setOtpVerified(true);
    setGoogleAuth(true);
    updateData({ emailVerified: true });
    setLoading(false);
  };

  // Password validation
  const validatePassword = (pass) => {
    return {
      length: pass.length >= 8,
      uppercase: /[A-Z]/.test(pass),
      lowercase: /[a-z]/.test(pass),
      number: /[0-9]/.test(pass)
    };
  };

  const passwordChecks = validatePassword(password);
  const isPasswordValid = Object.values(passwordChecks).every(Boolean);

  const handleContinue = () => {
    // Only update fields that are actually part of this step
    const updates = {
      parentEmail: email,
      isNewFamily: mode === 'new'
    };
    
    // Only add firstName/lastName if in 'new' mode to prevent overwriting
    if (mode === 'new') {
      updates.parentFirstName = firstName;
      updates.parentLastName = lastName;
    }
    
    updateData(updates);
    nextStep();
  };

  const isValid = mode === 'new' 
    ? email && firstName && lastName && otpVerified && (googleAuth || (password && isPasswordValid))
    : email && (googleAuth || password);

  return (
    <div className="max-w-md mx-auto">
      <div className="text-center mb-8">
        <h1 className="text-3xl font-bold text-gray-900 mb-2">Welcome to Camp</h1>
        <p className="text-gray-500">Let's get your family registered for an amazing summer</p>
      </div>

      <Card className="border-0 shadow-xl">
        <CardContent className="p-6">
          <Tabs value={mode} onValueChange={setMode} className="w-full">
            <TabsList className="grid w-full grid-cols-2 mb-6">
              <TabsTrigger value="new" className="text-sm">Create Account</TabsTrigger>
              <TabsTrigger value="returning" className="text-sm">Sign In</TabsTrigger>
            </TabsList>

            <TabsContent value="returning" className="space-y-4">
              <Button
                variant="outline"
                className="w-full h-12 border-2"
                onClick={handleGoogleSignIn}
                disabled={loading}
              >
                {loading ? (
                  <Loader2 className="w-5 h-5 mr-2 animate-spin" />
                ) : (
                  <GoogleIcon />
                )}
                <span className="ml-2 font-medium">Continue with Google</span>
              </Button>

              <div className="relative">
                <div className="absolute inset-0 flex items-center">
                  <span className="w-full border-t" />
                </div>
                <div className="relative flex justify-center text-xs uppercase">
                  <span className="bg-white px-2 text-gray-500">Or continue with email</span>
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="email" className="text-sm font-medium">Email</Label>
                <div className="relative">
                  <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                  <Input
                    id="email"
                    type="email"
                    placeholder="parent@email.com"
                    className="pl-10"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                  />
                </div>
              </div>
              <div className="space-y-2">
                <Label htmlFor="password" className="text-sm font-medium">Password</Label>
                <div className="relative">
                  <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                  <Input
                    id="password"
                    type="password"
                    placeholder="••••••••"
                    className="pl-10"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                  />
                </div>
              </div>
              <Button
                variant="link"
                className="px-0 text-sm text-orange-600 hover:text-orange-700"
              >
                Forgot password?
              </Button>
            </TabsContent>

            <TabsContent value="new" className="space-y-4">
              <Button
                variant="outline"
                className="w-full h-12 border-2"
                onClick={handleGoogleSignIn}
                disabled={loading || otpVerified}
              >
                {loading ? (
                  <Loader2 className="w-5 h-5 mr-2 animate-spin" />
                ) : (
                  <GoogleIcon />
                )}
                <span className="ml-2 font-medium">Continue with Google</span>
              </Button>

              <div className="relative">
                <div className="absolute inset-0 flex items-center">
                  <span className="w-full border-t" />
                </div>
                <div className="relative flex justify-center text-xs uppercase">
                  <span className="bg-white px-2 text-gray-500">Or continue with email</span>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="firstName" className="text-sm font-medium">First Name</Label>
                  <div className="relative">
                    <User className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                    <Input
                      id="firstName"
                      placeholder="First"
                      className="pl-10"
                      value={firstName}
                      onChange={(e) => setFirstName(e.target.value)}
                    />
                  </div>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="lastName" className="text-sm font-medium">Last Name</Label>
                  <Input
                    id="lastName"
                    placeholder="Last"
                    value={lastName}
                    onChange={(e) => setLastName(e.target.value)}
                  />
                </div>
              </div>
              
              <div className="space-y-2">
                <Label htmlFor="newEmail" className="text-sm font-medium">Email</Label>
                <div className="relative">
                  <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                  <Input
                    id="newEmail"
                    type="email"
                    placeholder="parent@email.com"
                    className="pl-10 pr-10"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    disabled={otpSent && !otpVerified}
                  />
                  {otpVerified ? (
                    <CheckCircle className="absolute right-3 top-1/2 -translate-y-1/2 w-5 h-5 text-emerald-500" />
                  ) : otpSent ? (
                    <Button
                      variant="ghost"
                      size="sm"
                      className="absolute right-1 top-1/2 -translate-y-1/2 h-8 px-2"
                      onClick={handleEditEmail}
                    >
                      <Edit2 className="w-4 h-4 text-blue-600" />
                    </Button>
                  ) : null}
                </div>
                {otpSent && !otpVerified && (
                  <p className="text-xs text-gray-500">
                    Wrong email? Click the edit icon to change it
                  </p>
                )}
              </div>

              {!otpVerified && (
                <>
                  {!otpSent ? (
                    <Button
                      variant="outline"
                      className="w-full"
                      onClick={handleSendOtp}
                      disabled={!email || loading}
                    >
                      {loading ? (
                        <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                      ) : (
                        <Mail className="w-4 h-4 mr-2" />
                      )}
                      Verify Email
                    </Button>
                  ) : (
                    <div className="space-y-3">
                      <p className="text-sm text-gray-500 text-center">
                        We sent a 6-digit code to {email}
                      </p>
                      {/* 6 separate boxes for OTP */}
                      <div className="flex gap-2 justify-center">
                        {[0, 1, 2, 3, 4, 5].map((idx) => (
                          <Input
                            key={idx}
                            id={`otp-${idx}`}
                            type="text"
                            maxLength={1}
                            className="w-12 h-12 text-center text-lg font-bold"
                            value={otp[idx] || ''}
                            onChange={(e) => {
                              const value = e.target.value.replace(/\D/g, '');
                              if (value) {
                                const newOtp = otp.split('');
                                newOtp[idx] = value;
                                setOtp(newOtp.join(''));
                                // Auto-advance to next box
                                if (idx < 5) {
                                  document.getElementById(`otp-${idx + 1}`)?.focus();
                                }
                              }
                            }}
                            onKeyDown={(e) => {
                              if (e.key === 'Backspace' && !otp[idx] && idx > 0) {
                                document.getElementById(`otp-${idx - 1}`)?.focus();
                              }
                            }}
                            onPaste={(e) => {
                              e.preventDefault();
                              const pastedData = e.clipboardData.getData('text').replace(/\D/g, '').slice(0, 6);
                              setOtp(pastedData);
                              if (pastedData.length === 6) {
                                document.getElementById(`otp-5`)?.focus();
                              }
                            }}
                          />
                        ))}
                      </div>
                      <div className="flex gap-2">
                        <Button
                          variant="outline"
                          className="flex-1"
                          onClick={handleVerifyOtp}
                          disabled={otp.length !== 6 || loading}
                        >
                          {loading ? (
                            <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                          ) : null}
                          Verify Code
                        </Button>
                        <Button
                          variant="ghost"
                          onClick={handleResendOtp}
                          disabled={loading}
                        >
                          Resend
                        </Button>
                      </div>
                    </div>
                  )}
                </>
              )}

              {otpVerified && (
                <>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => {
                      setOtpVerified(false);
                      setOtpSent(false);
                      setOtp('');
                      setGoogleAuth(false);
                    }}
                    className="text-blue-600 hover:text-blue-700 text-sm"
                  >
                    ← Change email address
                  </Button>
                  {!googleAuth && (
                  <div className="space-y-3">
                    <div className="space-y-2">
                      <Label htmlFor="newPassword" className="text-sm font-medium">Create Password</Label>
                      <div className="relative">
                        <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                        <Input
                          id="newPassword"
                          type="password"
                          placeholder="Create a secure password"
                          className="pl-10"
                          value={password}
                          onChange={(e) => setPassword(e.target.value)}
                        />
                      </div>
                    </div>
                  
                  {/* Password strength indicators */}
                  <div className="space-y-2 p-3 bg-gray-50 rounded-lg">
                    <p className="text-xs font-medium text-gray-700">Password must contain:</p>
                    <div className="space-y-1">
                      <div className="flex items-center gap-2 text-xs">
                        {passwordChecks.length ? (
                          <Check className="w-4 h-4 text-green-600" />
                        ) : (
                          <X className="w-4 h-4 text-gray-400" />
                        )}
                        <span className={passwordChecks.length ? 'text-green-700' : 'text-gray-500'}>
                          At least 8 characters
                        </span>
                      </div>
                      <div className="flex items-center gap-2 text-xs">
                        {passwordChecks.uppercase ? (
                          <Check className="w-4 h-4 text-green-600" />
                        ) : (
                          <X className="w-4 h-4 text-gray-400" />
                        )}
                        <span className={passwordChecks.uppercase ? 'text-green-700' : 'text-gray-500'}>
                          One uppercase letter
                        </span>
                      </div>
                      <div className="flex items-center gap-2 text-xs">
                        {passwordChecks.lowercase ? (
                          <Check className="w-4 h-4 text-green-600" />
                        ) : (
                          <X className="w-4 h-4 text-gray-400" />
                        )}
                        <span className={passwordChecks.lowercase ? 'text-green-700' : 'text-gray-500'}>
                          One lowercase letter
                        </span>
                      </div>
                      <div className="flex items-center gap-2 text-xs">
                        {passwordChecks.number ? (
                          <Check className="w-4 h-4 text-green-600" />
                        ) : (
                          <X className="w-4 h-4 text-gray-400" />
                        )}
                        <span className={passwordChecks.number ? 'text-green-700' : 'text-gray-500'}>
                          One number
                        </span>
                      </div>
                    </div>
                  </div>
                  </div>
                  )}
                </>
              )}
            </TabsContent>
          </Tabs>

          <Button
            className="w-full mt-6 bg-green-600 hover:bg-green-700 text-white h-12 text-base font-medium"
            onClick={handleContinue}
            disabled={!isValid}
          >
            {mode === 'new' ? 'Next: Add Campers' : 'Continue to Registration'}
            <ArrowRight className="w-4 h-4 ml-2" />
          </Button>
          
          {mode === 'returning' && (
            <p className="text-center text-sm text-gray-500 mt-4">
              <button
                onClick={() => setMode('new')}
                className="text-green-600 hover:text-green-700 font-medium"
              >
                Don't have an account? Create one now
              </button>
            </p>
          )}
        </CardContent>
      </Card>
    </div>
  );
}