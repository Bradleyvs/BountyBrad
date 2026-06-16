import React, { useEffect, useState } from "react";
import { useLocation } from "wouter";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { CheckCircle, XCircle, Loader2, Mail } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

export default function EmailVerificationPage() {
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const [status, setStatus] = useState<'loading' | 'success' | 'error'>('loading');
  const [message, setMessage] = useState('');

  useEffect(() => {
    const verifyEmail = async () => {
      const urlParams = new URLSearchParams(window.location.search);
      const token = urlParams.get('token');

      if (!token) {
        setStatus('error');
        setMessage('Invalid verification link. No token provided.');
        return;
      }

      try {
        const response = await fetch(`/api/verify-email?token=${token}`, {
          method: 'GET',
          credentials: 'include',
        });

        const data = await response.json();

        if (response.ok) {
          setStatus('success');
          setMessage(data.message || 'Email verified successfully!');
          
          toast({
            title: "Email Verified!",
            description: "Your email has been successfully verified. Welcome to Bounty Portal!",
          });

          // Redirect after 3 seconds based on user role
          setTimeout(() => {
            if (data.user) {
              // User is logged in
              if (!data.user.nda_signed || !data.user.disclaimer_signed) {
                setLocation("/agreements");
              } else {
                // Redirect based on user role
                if (data.user.user_role === "partner") {
                  setLocation("/marketplace");
                } else {
                  setLocation("/dashboard");
                }
              }
            } else {
              // User needs to log in
              setLocation("/auth");
            }
          }, 3000);
        } else {
          setStatus('error');
          setMessage(data.error || 'Failed to verify email');
          
          toast({
            title: "Verification Failed",
            description: data.error || "Failed to verify email",
            variant: "destructive",
          });
        }
      } catch (error) {
        console.error('Verification error:', error);
        setStatus('error');
        setMessage('An error occurred while verifying your email');
        
        toast({
          title: "Verification Error",
          description: "An error occurred while verifying your email",
          variant: "destructive",
        });
      }
    };

    verifyEmail();
  }, [setLocation, toast]);

  const getStatusIcon = () => {
    switch (status) {
      case 'loading':
        return <Loader2 className="h-16 w-16 animate-spin text-blue-500" />;
      case 'success':
        return <CheckCircle className="h-16 w-16 text-green-500" />;
      case 'error':
        return <XCircle className="h-16 w-16 text-red-500" />;
    }
  };

  const getStatusColor = () => {
    switch (status) {
      case 'loading':
        return 'text-blue-600';
      case 'success':
        return 'text-green-600';
      case 'error':
        return 'text-red-600';
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 dark:from-gray-900 dark:to-gray-800 flex items-center justify-center p-4">
      <div className="w-full max-w-md">
        <Card>
          <CardHeader className="text-center">
            <div className="flex justify-center mb-4">
              {getStatusIcon()}
            </div>
            <CardTitle className={getStatusColor()}>
              {status === 'loading' && 'Verifying Email...'}
              {status === 'success' && 'Email Verified!'}
              {status === 'error' && 'Verification Failed'}
            </CardTitle>
            <CardDescription>
              {status === 'loading' && 'Please wait while we verify your email address.'}
              {status === 'success' && 'Your email has been successfully verified.'}
              {status === 'error' && 'There was a problem verifying your email.'}
            </CardDescription>
          </CardHeader>
          
          <CardContent className="text-center space-y-4">
            <p className="text-sm text-gray-600 dark:text-gray-400">
              {message}
            </p>
            
            {status === 'success' && (
              <div className="space-y-4">
                <div className="bg-green-50 dark:bg-green-900/20 p-4 rounded-lg">
                  <p className="text-sm text-green-700 dark:text-green-300">
                    🎉 Welcome to Bounty Portal! You'll be redirected to your dashboard shortly.
                  </p>
                </div>
                <Button 
                  onClick={() => setLocation("/dashboard")}
                  className="w-full"
                >
                  Go to Dashboard
                </Button>
              </div>
            )}
            
            {status === 'error' && (
              <div className="space-y-4">
                <div className="bg-red-50 dark:bg-red-900/20 p-4 rounded-lg">
                  <div className="flex items-center space-x-2 text-red-700 dark:text-red-300">
                    <Mail className="h-4 w-4" />
                    <p className="text-sm">
                      Need help? Contact our support team or try requesting a new verification email.
                    </p>
                  </div>
                </div>
                <div className="flex space-x-2">
                  <Button 
                    variant="outline"
                    onClick={() => setLocation("/auth")}
                    className="flex-1"
                  >
                    Back to Login
                  </Button>
                  <Button 
                    onClick={() => setLocation("/resend-verification")}
                    className="flex-1"
                  >
                    Resend Email
                  </Button>
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}