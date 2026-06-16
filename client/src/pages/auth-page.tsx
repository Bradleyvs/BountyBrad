import React, { useState, useEffect } from "react";
import { useAuth } from "@/hooks/use-auth";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { useLocation } from "wouter";
import { Loader2, DollarSign, Handshake, Trophy, Mail, User, Briefcase, Play } from "lucide-react";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";

const loginSchema = z.object({
  email: z.string().min(1, "Username or email is required"),
  password: z.string().min(6, "Password must be at least 6 characters"),
});

const registerSchema = z.object({
  full_name: z.string().min(2, "Full name must be at least 2 characters"),
  email: z.string().email("Please enter a valid email address"),
  phone: z.string().optional(),
  password: z.string().min(6, "Password must be at least 6 characters"),
  confirmPassword: z.string(),
  user_role: z.enum(["user", "partner"]).default("user"),
}).refine((data) => data.password === data.confirmPassword, {
  message: "Passwords don't match",
  path: ["confirmPassword"],
});

type LoginFormData = z.infer<typeof loginSchema>;
type RegisterFormData = z.infer<typeof registerSchema>;

export default function AuthPage() {
  const { user, loginMutation, registerMutation } = useAuth();
  const [, setLocation] = useLocation();
  const [activeTab, setActiveTab] = useState("login");
  const [showResendVerification, setShowResendVerification] = useState(false);
  const [unverifiedEmail, setUnverifiedEmail] = useState("");

  // Redirect if already authenticated (use useEffect to avoid setState during render)
  React.useEffect(() => {
    if (user) {
      if (!user.nda_signed || !user.disclaimer_signed) {
        setLocation("/agreements");
      } else {
        // Redirect based on user role
        if (user.user_role === "partner") {
          setLocation("/marketplace");
        } else {
          setLocation("/dashboard");
        }
      }
    }
  }, [user, setLocation]);

  const loginForm = useForm<LoginFormData>({
    resolver: zodResolver(loginSchema),
    defaultValues: {
      email: "",
      password: "",
    },
  });

  const registerForm = useForm<RegisterFormData>({
    resolver: zodResolver(registerSchema),
    defaultValues: {
      full_name: "",
      email: "",
      phone: "",
      password: "",
      confirmPassword: "",
      user_role: "user",
    },
  });

  const onLoginSubmit = async (data: LoginFormData) => {
    try {
      const user = await loginMutation.mutateAsync({
        email: data.email,
        password: data.password,
      });
      setShowResendVerification(false);
      if (!user.nda_signed || !user.disclaimer_signed) {
        setLocation("/agreements");
      } else {
        // Redirect based on user role
        if (user.user_role === "partner") {
          setLocation("/marketplace");
        } else {
          setLocation("/dashboard");
        }
      }
    } catch (error: any) {
      // Check if error is about email verification
      if (error.message && error.message.includes("verify your email")) {
        setUnverifiedEmail(data.email);
        setShowResendVerification(true);
      }
      // Error is already handled in the mutation
    }
  };

  const onRegisterSubmit = async (data: RegisterFormData) => {
    try {
      const result = await registerMutation.mutateAsync({
        full_name: data.full_name,
        email: data.email,
        phone: data.phone,
        password: data.password,
        user_role: data.user_role,
      });
      
      if ('requiresVerification' in result && result.requiresVerification) {
        // Show email verification message and switch to login tab
        setActiveTab("login");
      } else if ('id' in result) {
        // Legacy path - user is logged in immediately
        if (!result.nda_signed || !result.disclaimer_signed) {
          setLocation("/agreements");
        } else {
          // Redirect based on user role
          if (result.user_role === "partner") {
            setLocation("/marketplace");
          } else {
            setLocation("/dashboard");
          }
        }
      }
    } catch (error) {
      // Error is already handled in the mutation
    }
  };

  return (
    <div 
      className="min-h-screen relative flex items-center justify-center p-4"
      style={{
        backgroundImage: 'url(https://i.ibb.co/s9QsxnhY/cowboy-going-old-western-town.jpg)',
        backgroundSize: 'cover',
        backgroundPosition: 'center',
        backgroundRepeat: 'no-repeat'
      }}
    >
      {/* Dark overlay */}
      <div className="absolute inset-0 bg-black/75 backdrop-blur-sm"></div>
      
      {/* Content */}
      <div className="relative z-10 w-full max-w-lg" data-testid="auth-container">
        {/* Logo */}
        <div className="flex justify-center mb-8">
          <img 
            src="https://i.ibb.co/RG09BJWC/icon-transparent-237853e.png" 
            alt="Bounty Portal" 
            className="h-28 w-auto drop-shadow-2xl animate-pulse"
          />
        </div>

        {/* Authentication Forms */}
        <Card className="bg-gray-900/95 backdrop-blur-md border-2 border-amber-600/50 shadow-2xl" data-testid="auth-card">
          <CardHeader className="text-center space-y-4 pb-6">
            <CardTitle className="text-3xl font-bold bg-gradient-to-r from-amber-400 to-orange-500 bg-clip-text text-transparent">
              Bounty Hunter Portal
            </CardTitle>
            <CardDescription className="text-gray-300 text-base">
              Track down opportunities. Earn up to 80% commission.
            </CardDescription>
          </CardHeader>
            <CardContent>
              <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
                <TabsList className="grid w-full grid-cols-2 bg-gray-800/80 border border-amber-600/30" data-testid="auth-tabs">
                  <TabsTrigger 
                    value="login" 
                    data-testid="tab-login"
                    className="data-[state=active]:bg-amber-600 data-[state=active]:text-white"
                  >
                    Login
                  </TabsTrigger>
                  <TabsTrigger 
                    value="register" 
                    data-testid="tab-register"
                    className="data-[state=active]:bg-amber-600 data-[state=active]:text-white"
                  >
                    Get Started
                  </TabsTrigger>
                </TabsList>

                <TabsContent value="login" className="space-y-4 mt-6">
                  {showResendVerification && (
                    <div className="bg-amber-900/30 border border-amber-600/50 rounded-lg p-4">
                      <div className="flex items-center space-x-2">
                        <Mail className="h-4 w-4 text-amber-400" />
                        <div className="flex-1">
                          <p className="text-sm text-amber-200 font-medium">
                            Email Verification Required
                          </p>
                          <p className="text-xs text-amber-300 mt-1">
                            Please verify your email address before logging in.
                          </p>
                        </div>
                      </div>
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        className="mt-3 w-full border-amber-600/50 text-amber-400 hover:bg-amber-900/30"
                        onClick={() => setLocation("/resend-verification")}
                      >
                        Resend Verification Email
                      </Button>
                    </div>
                  )}
                  
                  <Form {...loginForm}>
                    <form onSubmit={loginForm.handleSubmit(onLoginSubmit)} className="space-y-4">
                      <FormField
                        control={loginForm.control}
                        name="email"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel className="text-gray-300">Username or Email</FormLabel>
                            <FormControl>
                              <Input 
                                type="text" 
                                placeholder="Enter your username or email"
                                className="bg-gray-800/50 border-amber-600/30 text-white placeholder:text-gray-500 focus:border-amber-500"
                                data-testid="input-login-email"
                                {...field} 
                              />
                            </FormControl>
                            <FormMessage className="text-red-400" />
                          </FormItem>
                        )}
                      />

                      <FormField
                        control={loginForm.control}
                        name="password"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel className="text-gray-300">Password</FormLabel>
                            <FormControl>
                              <Input 
                                type="password" 
                                placeholder="Enter your password"
                                className="bg-gray-800/50 border-amber-600/30 text-white placeholder:text-gray-500 focus:border-amber-500"
                                data-testid="input-login-password"
                                {...field} 
                              />
                            </FormControl>
                            <FormMessage className="text-red-400" />
                          </FormItem>
                        )}
                      />

                      <Button 
                        type="submit" 
                        className="w-full bg-gradient-to-r from-amber-600 to-orange-600 hover:from-amber-700 hover:to-orange-700 text-white font-semibold text-base py-6 shadow-lg" 
                        disabled={loginMutation.isPending}
                        data-testid="button-login"
                      >
                        {loginMutation.isPending ? (
                          <>
                            <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                            Entering Portal...
                          </>
                        ) : (
                          "Enter Portal"
                        )}
                      </Button>
                    </form>
                  </Form>
                </TabsContent>

                <TabsContent value="register" className="space-y-4 mt-6">
                  <Form {...registerForm}>
                    <form onSubmit={registerForm.handleSubmit(onRegisterSubmit)} className="space-y-4">
                      <FormField
                        control={registerForm.control}
                        name="full_name"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel className="text-gray-300">Full Name</FormLabel>
                            <FormControl>
                              <Input 
                                placeholder="Enter your full name"
                                className="bg-gray-800/50 border-amber-600/30 text-white placeholder:text-gray-500 focus:border-amber-500"
                                data-testid="input-register-name"
                                {...field} 
                              />
                            </FormControl>
                            <FormMessage className="text-red-400" />
                          </FormItem>
                        )}
                      />

                      <FormField
                        control={registerForm.control}
                        name="email"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel className="text-gray-300">Email</FormLabel>
                            <FormControl>
                              <Input 
                                type="email" 
                                placeholder="Enter your email"
                                className="bg-gray-800/50 border-amber-600/30 text-white placeholder:text-gray-500 focus:border-amber-500"
                                data-testid="input-register-email"
                                {...field} 
                              />
                            </FormControl>
                            <FormMessage className="text-red-400" />
                          </FormItem>
                        )}
                      />

                      <FormField
                        control={registerForm.control}
                        name="phone"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel className="text-gray-300">Phone (Optional)</FormLabel>
                            <FormControl>
                              <Input 
                                type="tel" 
                                placeholder="Enter your phone number"
                                className="bg-gray-800/50 border-amber-600/30 text-white placeholder:text-gray-500 focus:border-amber-500"
                                data-testid="input-register-phone"
                                {...field} 
                              />
                            </FormControl>
                            <FormMessage className="text-red-400" />
                          </FormItem>
                        )}
                      />

                      <FormField
                        control={registerForm.control}
                        name="user_role"
                        render={({ field }) => (
                          <FormItem className="space-y-3">
                            <FormLabel className="text-gray-300">Account Type</FormLabel>
                            <FormControl>
                              <RadioGroup
                                onValueChange={field.onChange}
                                defaultValue={field.value}
                                className="grid grid-cols-1 gap-3"
                              >
                                <div className="flex items-center space-x-3 border-2 border-amber-600/30 bg-gray-800/30 rounded-lg p-4 cursor-pointer hover:border-amber-500 transition-colors">
                                  <RadioGroupItem value="user" id="user" className="border-amber-600" />
                                  <label
                                    htmlFor="user"
                                    className="flex items-center gap-3 flex-1 cursor-pointer"
                                  >
                                    <div className="bg-amber-900/30 p-2 rounded-lg">
                                      <User className="h-5 w-5 text-amber-400" />
                                    </div>
                                    <div className="flex-1">
                                      <div className="font-semibold text-white">Bounty Hunter</div>
                                      <div className="text-xs text-gray-400">
                                        Create and manage your own deals
                                      </div>
                                    </div>
                                  </label>
                                </div>
                                <div className="flex items-center space-x-3 border-2 border-amber-600/30 bg-gray-800/30 rounded-lg p-4 cursor-pointer hover:border-amber-500 transition-colors">
                                  <RadioGroupItem value="partner" id="partner" className="border-amber-600" />
                                  <label
                                    htmlFor="partner"
                                    className="flex items-center gap-3 flex-1 cursor-pointer"
                                  >
                                    <div className="bg-orange-900/30 p-2 rounded-lg">
                                      <Briefcase className="h-5 w-5 text-orange-400" />
                                    </div>
                                    <div className="flex-1">
                                      <div className="font-semibold text-white">Partner Account</div>
                                      <div className="text-xs text-gray-400">
                                        Access marketplace & place orders
                                      </div>
                                    </div>
                                  </label>
                                </div>
                              </RadioGroup>
                            </FormControl>
                            <FormMessage className="text-red-400" />
                          </FormItem>
                        )}
                      />

                      <FormField
                        control={registerForm.control}
                        name="password"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel className="text-gray-300">Password</FormLabel>
                            <FormControl>
                              <Input 
                                type="password" 
                                placeholder="Create a password"
                                className="bg-gray-800/50 border-amber-600/30 text-white placeholder:text-gray-500 focus:border-amber-500"
                                data-testid="input-register-password"
                                {...field} 
                              />
                            </FormControl>
                            <FormMessage className="text-red-400" />
                          </FormItem>
                        )}
                      />

                      <FormField
                        control={registerForm.control}
                        name="confirmPassword"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel className="text-gray-300">Confirm Password</FormLabel>
                            <FormControl>
                              <Input 
                                type="password" 
                                placeholder="Confirm your password"
                                className="bg-gray-800/50 border-amber-600/30 text-white placeholder:text-gray-500 focus:border-amber-500"
                                data-testid="input-register-confirm-password"
                                {...field} 
                              />
                            </FormControl>
                            <FormMessage className="text-red-400" />
                          </FormItem>
                        )}
                      />

                      <Button 
                        type="submit" 
                        className="w-full bg-gradient-to-r from-amber-600 to-orange-600 hover:from-amber-700 hover:to-orange-700 text-white font-semibold text-base py-6 shadow-lg" 
                        disabled={registerMutation.isPending}
                        data-testid="button-register"
                      >
                        {registerMutation.isPending ? (
                          <>
                            <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                            Joining the Hunt...
                          </>
                        ) : (
                          "Join the Hunt"
                        )}
                      </Button>
                    </form>
                  </Form>
                </TabsContent>
              </Tabs>
            </CardContent>
          </Card>
          
          <div className="mt-8 text-center">
            <Button
              variant="ghost"
              size="lg"
              className="text-amber-400 hover:text-amber-300 hover:bg-gray-900/50 border border-amber-600/30 group"
              onClick={() => window.open('https://www.youtube.com/watch?v=dQw4w9WgXcQ', '_blank')}
            >
              <Play className="h-5 w-5 mr-2 group-hover:scale-110 transition-transform" />
              What is a Bounty Hunter?
            </Button>
          </div>
        </div>
    </div>
  );
}