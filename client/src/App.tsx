import { Switch, Route } from "wouter";
import { queryClient } from "./lib/queryClient";
import { QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { AuthProvider } from "@/hooks/use-auth";
import { ProtectedRoute } from "@/lib/protected-route";
import NotFound from "@/pages/not-found";
import Landing from "@/pages/landing";
import Home from "@/pages/home";
import Dashboard from "@/pages/dashboard";
import Admin from "@/pages/admin";
import AdminPortal from "@/pages/admin-portal";
import AuthPage from "@/pages/auth-page";
import EmailVerificationPage from "@/pages/email-verification-page";
import ResendVerificationPage from "@/pages/resend-verification-page";
import Agreements from "@/pages/agreements";
import Booking from "@/pages/booking";
import Profile from "@/pages/profile";
import PriceCheck from "@/pages/price-check";
import PriceAdmin from "@/pages/price-admin";
import Marketplace from "@/pages/marketplace";
import Cart from "@/pages/cart";
import Orders from "@/pages/orders";

function Router() {
  return (
    <Switch>
      <Route path="/landing" component={Landing} />
      <Route path="/auth" component={AuthPage} />
      <Route path="/verify-email" component={EmailVerificationPage} />
      <Route path="/resend-verification" component={ResendVerificationPage} />
      <ProtectedRoute path="/agreements" component={Agreements} requireAgreements={false} />
      <ProtectedRoute path="/" component={Home} />
      {/* User-only routes (deal creation) */}
      <ProtectedRoute path="/dashboard" component={Dashboard} requireRole="user" />
      {/* Partner-only routes (marketplace) */}
      <ProtectedRoute path="/marketplace" component={Marketplace} requireRole="partner" />
      <ProtectedRoute path="/cart" component={Cart} requireRole="partner" />
      <ProtectedRoute path="/orders" component={Orders} requireRole="partner" />
      {/* Regular authenticated routes */}
      <ProtectedRoute path="/booking/:id" component={Booking} requireRole="user" />
      <ProtectedRoute path="/profile" component={Profile} />
      <ProtectedRoute path="/price-check" component={PriceCheck} />
      {/* Admin-only routes */}
      <ProtectedRoute path="/admin-portal" component={AdminPortal} requireRole="admin" />
      <Route path="/admin" component={Admin} />
      <Route path="/price-admin" component={PriceAdmin} />
      <Route component={NotFound} />
    </Switch>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <TooltipProvider>
          <Toaster />
          <Router />
        </TooltipProvider>
      </AuthProvider>
    </QueryClientProvider>
  );
}

export default App;
