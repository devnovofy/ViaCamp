import React, { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { useRegistration } from './RegistrationContext';
import { Mail, Lock, User, ArrowRight, Loader2, CheckCircle } from 'lucide-react';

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

  const handleContinue = () => {
    updateData({
      parentEmail: email,
      parentFirstName: firstName,
      parentLastName: lastName,
      isNewFamily: mode === 'new'
    });
    nextStep();
  };

  const isValid = mode === 'new' 
    ? email && firstName && lastName && otpVerified
    : email && password;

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
              <TabsTrigger value="returning" className="text-sm">Returning Family</TabsTrigger>
              <TabsTrigger value="new" className="text-sm">New Family</TabsTrigger>
            </TabsList>

            <TabsContent value="returning" className="space-y-4">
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
                    className="pl-10"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    disabled={otpVerified}
                  />
                  {otpVerified && (
                    <CheckCircle className="absolute right-3 top-1/2 -translate-y-1/2 w-5 h-5 text-emerald-500" />
                  )}
                </div>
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
                      <Input
                        placeholder="Enter 6-digit code"
                        className="text-center text-lg tracking-widest"
                        maxLength={6}
                        value={otp}
                        onChange={(e) => setOtp(e.target.value.replace(/\D/g, ''))}
                      />
                      <Button
                        variant="outline"
                        className="w-full"
                        onClick={handleVerifyOtp}
                        disabled={otp.length !== 6 || loading}
                      >
                        {loading ? (
                          <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                        ) : null}
                        Verify Code
                      </Button>
                    </div>
                  )}
                </>
              )}

              {otpVerified && (
                <div className="space-y-2">
                  <Label htmlFor="newPassword" className="text-sm font-medium">Create Password</Label>
                  <div className="relative">
                    <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                    <Input
                      id="newPassword"
                      type="password"
                      placeholder="At least 8 characters"
                      className="pl-10"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                    />
                  </div>
                </div>
              )}
            </TabsContent>
          </Tabs>

          <Button
            className="w-full mt-6 bg-orange-500 hover:bg-orange-600 text-white h-12 text-base font-medium"
            onClick={handleContinue}
            disabled={!isValid}
          >
            Continue
            <ArrowRight className="w-4 h-4 ml-2" />
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}