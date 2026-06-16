import { useAuth } from "@/hooks/use-auth";
import { Loader2, ShieldAlert } from "lucide-react";
import { Redirect, Route } from "wouter";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";

export function ProtectedRoute({
  path,
  component: Component,
  requireAgreements = true,
  requireRole,
}: {
  path: string;
  component: () => React.JSX.Element | null;
  requireAgreements?: boolean;
  requireRole?: "user" | "partner" | "admin";
}) {
  const { user, isLoading } = useAuth();

  if (isLoading) {
    return (
      <Route path={path}>
        <div className="flex items-center justify-center min-h-screen bg-background">
          <div className="text-center">
            <Loader2 className="h-8 w-8 animate-spin text-border mx-auto mb-4" />
            <p className="text-muted-foreground">Loading...</p>
          </div>
        </div>
      </Route>
    );
  }

  if (!user) {
    return (
      <Route path={path}>
        <Redirect to="/auth" />
      </Route>
    );
  }

  if (requireAgreements && (!user.nda_signed || !user.disclaimer_signed)) {
    return (
      <Route path={path}>
        <Redirect to="/agreements" />
      </Route>
    );
  }

  // Role-based access control
  if (requireRole) {
    const userRole: string = user.user_role || "user";
    const isAdmin = userRole === "admin" || user.is_admin;
    
    // Admin can access everything
    if (!isAdmin) {
      // Check for user role requirement (for deal creation features)
      if (requireRole === "user" && userRole !== "user") {
        return (
          <Route path={path}>
            <div className="flex items-center justify-center min-h-screen bg-gradient-to-br from-gray-50 via-white to-blue-50 dark:from-gray-900 dark:via-gray-800 dark:to-gray-900 p-4">
              <Card className="max-w-md w-full border-2 shadow-xl">
                <CardHeader className="text-center">
                  <div className="mx-auto mb-4 bg-gradient-to-br from-blue-100 to-blue-200 dark:from-blue-900 dark:to-blue-800 w-16 h-16 rounded-full flex items-center justify-center">
                    <ShieldAlert className="h-8 w-8 text-blue-600 dark:text-blue-300" />
                  </div>
                  <CardTitle className="text-2xl">User Access Required</CardTitle>
                  <CardDescription className="text-base mt-2">
                    This feature is only available to standard User accounts. Partner accounts can access the marketplace to purchase deals.
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="bg-gradient-to-r from-purple-50 to-pink-50 dark:from-purple-900/20 dark:to-pink-900/20 p-4 rounded-lg border">
                    <h3 className="font-semibold mb-2">As a Partner, you can:</h3>
                    <ul className="space-y-1 text-sm">
                      <li>✓ Browse marketplace deals</li>
                      <li>✓ Purchase opportunities</li>
                      <li>✓ Manage your cart</li>
                      <li>✓ Track your orders</li>
                    </ul>
                  </div>
                  <div className="flex gap-2">
                    <Button 
                      variant="outline" 
                      className="flex-1"
                      onClick={() => window.location.href = "/"}
                    >
                      Go Home
                    </Button>
                    <Button 
                      className="flex-1 bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-700 hover:to-pink-700"
                      onClick={() => window.location.href = "/marketplace"}
                    >
                      Browse Marketplace
                    </Button>
                  </div>
                </CardContent>
              </Card>
            </div>
          </Route>
        );
      }
      
      // Check for partner role requirement
      if (requireRole === "partner" && userRole !== "partner") {
        return (
          <Route path={path}>
            <div className="flex items-center justify-center min-h-screen bg-gradient-to-br from-gray-50 via-white to-orange-50 dark:from-gray-900 dark:via-gray-800 dark:to-gray-900 p-4">
              <Card className="max-w-md w-full border-2 shadow-xl">
                <CardHeader className="text-center">
                  <div className="mx-auto mb-4 bg-gradient-to-br from-orange-100 to-orange-200 dark:from-orange-900 dark:to-orange-800 w-16 h-16 rounded-full flex items-center justify-center">
                    <ShieldAlert className="h-8 w-8 text-orange-600 dark:text-orange-300" />
                  </div>
                  <CardTitle className="text-2xl">Partner Access Required</CardTitle>
                  <CardDescription className="text-base mt-2">
                    This feature is only available to Partner accounts. Upgrade your account to access the marketplace and place orders.
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="bg-gradient-to-r from-blue-50 to-purple-50 dark:from-blue-900/20 dark:to-purple-900/20 p-4 rounded-lg border">
                    <h3 className="font-semibold mb-2">Partner Benefits:</h3>
                    <ul className="space-y-1 text-sm">
                      <li>✓ Access marketplace deals</li>
                      <li>✓ Purchase opportunities from partners</li>
                      <li>✓ Manage shopping cart</li>
                      <li>✓ Place and track orders</li>
                    </ul>
                  </div>
                  <div className="flex gap-2">
                    <Button 
                      variant="outline" 
                      className="flex-1"
                      onClick={() => window.location.href = "/dashboard"}
                    >
                      Go to Dashboard
                    </Button>
                    <Button 
                      className="flex-1 bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700"
                      onClick={() => window.location.href = "/profile"}
                    >
                      Contact Admin
                    </Button>
                  </div>
                </CardContent>
              </Card>
            </div>
          </Route>
        );
      }
      
      // Check for admin role requirement
      if (requireRole === "admin" && userRole !== "admin") {
        return (
          <Route path={path}>
            <Redirect to="/" />
          </Route>
        );
      }
    }
  }

  return (
    <Route path={path}>
      <Component />
    </Route>
  );
}