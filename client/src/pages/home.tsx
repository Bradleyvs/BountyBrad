import { useAuth } from "@/hooks/use-auth";
import { useQuery } from "@tanstack/react-query";
import Navigation from "@/components/Navigation";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { useLocation } from "wouter";
import { 
  TrendingUp, 
  Handshake, 
  FileText, 
  Calendar,
  DollarSign,
  Users,
  Target,
  Award,
  ArrowRight,
  CheckCircle2,
  Sparkles,
  TrendingDown,
  BarChart3
} from "lucide-react";
import type { Lead } from "@shared/schema";
import { themeClasses } from "@/lib/theme";

export default function Home() {
  const { user } = useAuth();
  const [, setLocation] = useLocation();

  const { data: closedDeals, isLoading } = useQuery<Lead[]>({
    queryKey: ["/api/leads/closed"],
  });

  return (
    <div className="min-h-screen bg-gray-900">
      <Navigation />
      
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 md:py-12">
        {/* Hero Section */}
        <div className="text-center mb-16 relative">
          {/* Decorative elements */}
          <div className="absolute inset-0 -z-10 overflow-hidden">
            <div className="absolute top-0 left-1/4 w-72 h-72 bg-amber-400/10 rounded-full blur-3xl"></div>
            <div className="absolute top-20 right-1/4 w-96 h-96 bg-orange-400/10 rounded-full blur-3xl"></div>
          </div>

          <Badge className="mb-6 px-4 py-2 text-sm font-medium bg-gradient-to-r from-amber-600 to-orange-600 border-0">
            <Sparkles className="h-3 w-3 mr-1 inline" />
            Earn up to 80% Commission on Every Deal
          </Badge>
          
          <h1 className="text-5xl md:text-6xl lg:text-7xl font-bold mb-6 bg-gradient-to-r from-amber-400 to-orange-500 bg-clip-text text-transparent leading-tight" data-testid="home-title">
            Welcome to the<br />Bounty Hunter Portal
          </h1>
          
          <p className="text-xl md:text-2xl text-gray-300 max-w-3xl mx-auto mb-8 leading-relaxed" data-testid="home-subtitle">
            Transform your professional network into substantial revenue by referring high-value business opportunities
          </p>

          <div className="flex flex-col sm:flex-row gap-4 justify-center items-center mb-12">
            <Button 
              size="lg"
              onClick={() => setLocation("/dashboard")}
              className={`${themeClasses.button.primary} px-8 py-6 text-lg rounded-xl`}
              data-testid="button-get-started"
            >
              Get Started Now
              <ArrowRight className="ml-2 h-5 w-5" />
            </Button>
            <Button 
              size="lg"
              variant="outline"
              onClick={() => document.getElementById('how-it-works')?.scrollIntoView({ behavior: 'smooth' })}
              className="border-amber-600/50 text-amber-400 hover:bg-amber-900/30 px-8 py-6 text-lg rounded-xl"
            >
              Learn How It Works
            </Button>
          </div>

          {/* Stats Bar */}
          <div className="grid grid-cols-3 gap-4 max-w-3xl mx-auto">
            <Card className={themeClasses.card.base}>
              <CardContent className="p-6 text-center">
                <div className="text-3xl font-bold text-amber-400 mb-1">80%</div>
                <div className="text-sm text-gray-400">Commission</div>
              </CardContent>
            </Card>
            <Card className={themeClasses.card.base}>
              <CardContent className="p-6 text-center">
                <div className="text-3xl font-bold text-orange-400 mb-1">24/7</div>
                <div className="text-sm text-gray-400">Support</div>
              </CardContent>
            </Card>
            <Card className={themeClasses.card.base}>
              <CardContent className="p-6 text-center">
                <div className="text-3xl font-bold text-amber-400 mb-1">Fast</div>
                <div className="text-sm text-gray-400">Payouts</div>
              </CardContent>
            </Card>
          </div>
        </div>

        {/* How It Works Section */}
        <div className="mb-20" id="how-it-works">
          <div className="text-center mb-12">
            <Badge variant="outline" className="mb-4 px-4 py-2 border-amber-600/50 text-amber-400">
              <BarChart3 className="h-3 w-3 mr-1 inline" />
              Simple Process
            </Badge>
            <h2 className="text-4xl md:text-5xl font-bold mb-4 bg-gradient-to-r from-amber-400 to-orange-500 bg-clip-text text-transparent" data-testid="how-it-works-title">
              How It Works
            </h2>
            <p className="text-lg text-gray-300 max-w-2xl mx-auto">
              Four simple steps to start earning commissions from your network
            </p>
          </div>
          
          <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6">
            <Card className={`group hover:shadow-2xl transition-all duration-300 ${themeClasses.card.base} ${themeClasses.card.hover} relative overflow-hidden`} data-testid="card-step-1">
              <div className="absolute top-0 right-0 w-32 h-32 bg-gradient-to-br from-amber-500/10 to-transparent rounded-bl-full"></div>
              <CardHeader>
                <div className="flex items-center justify-between mb-4">
                  <div className="bg-gradient-to-br from-amber-600 to-orange-600 p-4 rounded-2xl shadow-lg group-hover:scale-110 transition-transform">
                    <Handshake className="h-8 w-8 text-white" />
                  </div>
                  <Badge className="bg-amber-900/30 text-amber-400 border border-amber-600/50">Step 1</Badge>
                </div>
                <CardTitle className="text-xl text-white">Submit a Deal</CardTitle>
                <CardDescription className="text-gray-400">Find and submit opportunities</CardDescription>
              </CardHeader>
              <CardContent>
                <p className="text-gray-300 leading-relaxed">
                  Identify a high-value business opportunity in your network and submit the lead through our intuitive portal.
                </p>
                <Separator className="my-4 bg-amber-600/30" />
                <div className="flex items-center text-sm text-amber-400 font-medium">
                  <CheckCircle2 className="h-4 w-4 mr-2" />
                  Quick & Easy Submission
                </div>
              </CardContent>
            </Card>

            <Card className={`group hover:shadow-2xl transition-all duration-300 ${themeClasses.card.base} ${themeClasses.card.hover} relative overflow-hidden`} data-testid="card-step-2">
              <div className="absolute top-0 right-0 w-32 h-32 bg-gradient-to-br from-orange-500/10 to-transparent rounded-bl-full"></div>
              <CardHeader>
                <div className="flex items-center justify-between mb-4">
                  <div className="bg-gradient-to-br from-amber-600 to-orange-600 p-4 rounded-2xl shadow-lg group-hover:scale-110 transition-transform">
                    <FileText className="h-8 w-8 text-white" />
                  </div>
                  <Badge className="bg-amber-900/30 text-amber-400 border border-amber-600/50">Step 2</Badge>
                </div>
                <CardTitle className="text-xl text-white">E-Sign Documents</CardTitle>
                <CardDescription className="text-gray-400">Secure electronic signatures</CardDescription>
              </CardHeader>
              <CardContent>
                <p className="text-gray-300 leading-relaxed">
                  Complete required documentation with our secure e-signature system to formalize the opportunity.
                </p>
                <Separator className="my-4 bg-amber-600/30" />
                <div className="flex items-center text-sm text-amber-400 font-medium">
                  <CheckCircle2 className="h-4 w-4 mr-2" />
                  Legally Binding
                </div>
              </CardContent>
            </Card>

            <Card className={`group hover:shadow-2xl transition-all duration-300 ${themeClasses.card.base} ${themeClasses.card.hover} relative overflow-hidden`} data-testid="card-step-3">
              <div className="absolute top-0 right-0 w-32 h-32 bg-gradient-to-br from-amber-500/10 to-transparent rounded-bl-full"></div>
              <CardHeader>
                <div className="flex items-center justify-between mb-4">
                  <div className="bg-gradient-to-br from-amber-600 to-orange-600 p-4 rounded-2xl shadow-lg group-hover:scale-110 transition-transform">
                    <Calendar className="h-8 w-8 text-white" />
                  </div>
                  <Badge className="bg-amber-900/30 text-amber-400 border border-amber-600/50">Step 3</Badge>
                </div>
                <CardTitle className="text-xl text-white">Book Meeting</CardTitle>
                <CardDescription className="text-gray-400">Connect with our team</CardDescription>
              </CardHeader>
              <CardContent>
                <p className="text-gray-300 leading-relaxed">
                  Schedule a strategic meeting with our experts to discuss the opportunity and align on next steps.
                </p>
                <Separator className="my-4 bg-amber-600/30" />
                <div className="flex items-center text-sm text-amber-400 font-medium">
                  <CheckCircle2 className="h-4 w-4 mr-2" />
                  Calendar Integration
                </div>
              </CardContent>
            </Card>

            <Card className={`group hover:shadow-2xl transition-all duration-300 ${themeClasses.card.base} ${themeClasses.card.hover} relative overflow-hidden`} data-testid="card-step-4">
              <div className="absolute top-0 right-0 w-32 h-32 bg-gradient-to-br from-orange-500/10 to-transparent rounded-bl-full"></div>
              <CardHeader>
                <div className="flex items-center justify-between mb-4">
                  <div className="bg-gradient-to-br from-amber-600 to-orange-600 p-4 rounded-2xl shadow-lg group-hover:scale-110 transition-transform">
                    <Award className="h-8 w-8 text-white" />
                  </div>
                  <Badge className="bg-amber-900/30 text-amber-400 border border-amber-600/50">Step 4</Badge>
                </div>
                <CardTitle className="text-xl text-white">Earn Commission</CardTitle>
                <CardDescription className="text-gray-400">Receive your commission</CardDescription>
              </CardHeader>
              <CardContent>
                <p className="text-gray-300 leading-relaxed">
                  When the deal closes successfully, receive up to 80% commission directly to your account.
                </p>
                <Separator className="my-4 bg-amber-600/30" />
                <div className="flex items-center text-sm text-amber-400 font-medium">
                  <CheckCircle2 className="h-4 w-4 mr-2" />
                  Fast Payment Processing
                </div>
              </CardContent>
            </Card>
          </div>
        </div>

        {/* Value Proposition */}
        <div className="mb-20">
          <div className="text-center mb-12">
            <Badge variant="outline" className="mb-4 px-4 py-2 border-amber-600/50 text-amber-400">
              <Target className="h-3 w-3 mr-1 inline" />
              Why Choose Us
            </Badge>
            <h2 className="text-4xl md:text-5xl font-bold mb-4 bg-gradient-to-r from-amber-400 to-orange-500 bg-clip-text text-transparent">
              Unmatched Value
            </h2>
            <p className="text-lg text-gray-300 max-w-2xl mx-auto">
              We provide everything you need to succeed in referring high-value deals
            </p>
          </div>

          <div className="grid md:grid-cols-3 gap-8">
            <Card className={`${themeClasses.card.base} ${themeClasses.card.hover} transition-all hover:shadow-xl group`} data-testid="card-commission">
              <CardHeader>
                <div className="bg-gradient-to-br from-amber-900/30 to-orange-900/30 w-16 h-16 rounded-2xl flex items-center justify-center mb-4 group-hover:scale-110 transition-transform border border-amber-600/30">
                  <DollarSign className="h-8 w-8 text-amber-400" />
                </div>
                <CardTitle className="text-2xl text-white">Up to 80% Commission</CardTitle>
                <CardDescription className="text-gray-400">Fair and transparent compensation</CardDescription>
              </CardHeader>
              <CardContent>
                <p className="text-gray-300 leading-relaxed mb-4">
                  Earn up to 80% commission on every deal you bring to us. The more valuable the deal, the higher your commission.
                </p>
                <div className="space-y-2">
                  <div className="flex items-center text-sm text-gray-300">
                    <CheckCircle2 className="h-4 w-4 mr-2 text-amber-400" />
                    No hidden fees
                  </div>
                  <div className="flex items-center text-sm text-gray-300">
                    <CheckCircle2 className="h-4 w-4 mr-2 text-amber-400" />
                    Transparent tracking
                  </div>
                  <div className="flex items-center text-sm text-gray-300">
                    <CheckCircle2 className="h-4 w-4 mr-2 text-amber-400" />
                    Fast payouts
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card className={`${themeClasses.card.base} ${themeClasses.card.hover} transition-all hover:shadow-xl group`} data-testid="card-network">
              <CardHeader>
                <div className="bg-gradient-to-br from-amber-900/30 to-orange-900/30 w-16 h-16 rounded-2xl flex items-center justify-center mb-4 group-hover:scale-110 transition-transform border border-amber-600/30">
                  <Users className="h-8 w-8 text-amber-400" />
                </div>
                <CardTitle className="text-2xl text-white">Leverage Your Network</CardTitle>
                <CardDescription className="text-gray-400">Turn connections into income</CardDescription>
              </CardHeader>
              <CardContent>
                <p className="text-gray-300 leading-relaxed mb-4">
                  Use your existing connections and relationships to identify opportunities. No cold calling or prospecting required.
                </p>
                <div className="space-y-2">
                  <div className="flex items-center text-sm text-gray-300">
                    <CheckCircle2 className="h-4 w-4 mr-2 text-amber-400" />
                    Work with trusted contacts
                  </div>
                  <div className="flex items-center text-sm text-gray-300">
                    <CheckCircle2 className="h-4 w-4 mr-2 text-amber-400" />
                    Flexible schedule
                  </div>
                  <div className="flex items-center text-sm text-gray-300">
                    <CheckCircle2 className="h-4 w-4 mr-2 text-amber-400" />
                    Work from anywhere
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card className={`${themeClasses.card.base} ${themeClasses.card.hover} transition-all hover:shadow-xl group`} data-testid="card-support">
              <CardHeader>
                <div className="bg-gradient-to-br from-amber-900/30 to-orange-900/30 w-16 h-16 rounded-2xl flex items-center justify-center mb-4 group-hover:scale-110 transition-transform border border-amber-600/30">
                  <Target className="h-8 w-8 text-amber-400" />
                </div>
                <CardTitle className="text-2xl text-white">Full Support</CardTitle>
                <CardDescription className="text-gray-400">We handle the heavy lifting</CardDescription>
              </CardHeader>
              <CardContent>
                <p className="text-gray-300 leading-relaxed mb-4">
                  We handle all the complex work - proposals, contracts, delivery, and client management. You just make the introduction.
                </p>
                <div className="space-y-2">
                  <div className="flex items-center text-sm text-gray-300">
                    <CheckCircle2 className="h-4 w-4 mr-2 text-amber-400" />
                    Expert deal closing
                  </div>
                  <div className="flex items-center text-sm text-gray-300">
                    <CheckCircle2 className="h-4 w-4 mr-2 text-amber-400" />
                    24/7 portal access
                  </div>
                  <div className="flex items-center text-sm text-gray-300">
                    <CheckCircle2 className="h-4 w-4 mr-2 text-amber-400" />
                    Dedicated support team
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>

        {/* CTA Section */}
        <div className="mb-20">
          <Card className="bg-gradient-to-br from-amber-600 via-orange-600 to-amber-700 text-white border-0 shadow-2xl overflow-hidden relative">
            <div className="absolute inset-0 bg-black/10"></div>
            <div className="absolute top-0 right-0 w-96 h-96 bg-white/5 rounded-full blur-3xl"></div>
            <div className="absolute bottom-0 left-0 w-96 h-96 bg-white/5 rounded-full blur-3xl"></div>
            <CardContent className="py-16 px-8 relative z-10">
              <div className="max-w-3xl mx-auto text-center">
                <Sparkles className="h-12 w-12 mx-auto mb-6 animate-pulse" />
                <h3 className="text-3xl md:text-4xl font-bold mb-4" data-testid="cta-title">
                  Ready to Start Earning?
                </h3>
                <p className="text-xl mb-8 opacity-95" data-testid="cta-description">
                  Join successful bounty hunters who are earning substantial commissions by leveraging their professional networks.
                </p>
                <div className="flex flex-col sm:flex-row gap-4 justify-center">
                  <Button 
                    size="lg"
                    variant="secondary"
                    onClick={() => setLocation("/dashboard")}
                    className="bg-white text-amber-600 hover:bg-gray-100 px-8 py-6 text-lg font-semibold rounded-xl shadow-lg"
                    data-testid="button-submit-deal-cta"
                  >
                    Submit Your First Deal
                    <ArrowRight className="ml-2 h-5 w-5" />
                  </Button>
                  <Button 
                    size="lg"
                    variant="outline"
                    onClick={() => setLocation("/dashboard")}
                    className="bg-white/10 text-white hover:bg-white/20 border-white/30 px-8 py-6 text-lg font-semibold rounded-xl shadow-lg"
                  >
                    View Dashboard
                  </Button>
                </div>
                <div className="mt-8 flex items-center justify-center gap-8 text-sm opacity-90">
                  <div className="flex items-center gap-2">
                    <CheckCircle2 className="h-5 w-5" />
                    <span>No upfront costs</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <CheckCircle2 className="h-5 w-5" />
                    <span>Quick setup</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <CheckCircle2 className="h-5 w-5" />
                    <span>Unlimited potential</span>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Watchlist Section */}
        <div>
          <div className="text-center mb-8">
            <Badge variant="outline" className="mb-4 px-4 py-2 border-amber-600/50 text-amber-400">
              <TrendingUp className="h-3 w-3 mr-1 inline" />
              Success Stories
            </Badge>
            <h2 className="text-4xl md:text-5xl font-bold mb-4 bg-gradient-to-r from-amber-400 to-orange-500 bg-clip-text text-transparent" data-testid="watchlist-title">
              Recent Wins
            </h2>
            <p className="text-lg text-gray-300 max-w-2xl mx-auto">
              See the latest deals closed by our bounty hunter network
            </p>
          </div>
          
          <Card className={themeClasses.card.base}>
            <CardContent className="pt-8">
              {isLoading ? (
                <div className="text-center py-20">
                  <div className="relative w-16 h-16 mx-auto mb-6">
                    <div className="absolute inset-0 border-4 border-amber-800 rounded-full"></div>
                    <div className="absolute inset-0 border-4 border-amber-400 rounded-full border-t-transparent animate-spin"></div>
                  </div>
                  <p className="text-gray-300 text-lg">Loading success stories...</p>
                </div>
              ) : !closedDeals || closedDeals.length === 0 ? (
                <div className="text-center py-20" data-testid="watchlist-empty">
                  <div className="bg-gradient-to-br from-amber-900/30 to-orange-900/30 w-24 h-24 rounded-full flex items-center justify-center mx-auto mb-6 border border-amber-600/30">
                    <TrendingUp className="h-12 w-12 text-amber-400" />
                  </div>
                  <h3 className="text-2xl font-bold mb-2 text-white">Be the First!</h3>
                  <p className="text-gray-300 text-lg mb-6">
                    No closed deals yet. Be the first to close a high-value deal and earn your commission!
                  </p>
                  <Button 
                    onClick={() => setLocation("/dashboard")}
                    className={themeClasses.button.primary}
                  >
                    Submit Your Deal
                    <ArrowRight className="ml-2 h-4 w-4" />
                  </Button>
                </div>
              ) : (
                <div>
                  <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-4 mb-8" data-testid="watchlist-grid">
                    {closedDeals.map((deal, index) => (
                      <div 
                        key={deal.id}
                        className="group relative"
                        data-testid={`watchlist-deal-${deal.id}`}
                        style={{ animationDelay: `${index * 100}ms` }}
                      >
                        <div className="absolute inset-0 bg-gradient-to-br from-amber-400/20 to-orange-400/20 rounded-2xl blur group-hover:blur-xl transition-all"></div>
                        <div className="relative bg-gray-800/50 backdrop-blur-sm rounded-2xl p-6 text-center border-2 border-amber-600/30 hover:border-amber-500 transition-all hover:shadow-xl hover:-translate-y-1">
                          <div className="bg-gradient-to-br from-amber-900/30 to-orange-900/30 w-12 h-12 rounded-full flex items-center justify-center mx-auto mb-3 border border-amber-600/30">
                            <DollarSign className="h-6 w-6 text-amber-400" />
                          </div>
                          <p className="text-2xl md:text-3xl font-bold bg-gradient-to-r from-amber-400 to-orange-500 bg-clip-text text-transparent" data-testid={`deal-value-${deal.id}`}>
                            R {deal.deal_value_gp.toLocaleString()}
                          </p>
                          <Badge variant="outline" className="mt-2 text-xs bg-green-900/30 text-green-400 border-green-600/50">
                            <CheckCircle2 className="h-3 w-3 mr-1" />
                            Deal Closed
                          </Badge>
                        </div>
                      </div>
                    ))}
                  </div>
                  
                  <div className="text-center pt-6 border-t border-amber-600/30">
                    <p className="text-sm text-gray-300 mb-4">
                      Join these successful bounty hunters and start earning commissions
                    </p>
                    <Button 
                      variant="outline"
                      onClick={() => setLocation("/dashboard")}
                      className="group border-amber-600/50 text-amber-400 hover:bg-amber-900/30"
                    >
                      View All Opportunities
                      <ArrowRight className="ml-2 h-4 w-4 group-hover:translate-x-1 transition-transform" />
                    </Button>
                  </div>
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
