import { Link, useLocation } from "wouter";
import { cn } from "@/lib/utils";
import { useAuth } from "@/hooks/use-auth";
import { Button } from "@/components/ui/button";
import { Loader2 } from "lucide-react";
import { themeClasses, themeImages } from "@/lib/theme";

export default function Navigation() {
  const { user, logoutMutation } = useAuth();
  const [location] = useLocation();

  // Helper functions to check user roles
  const isUser = user?.user_role === "user";
  const isPartner = user?.user_role === "partner";
  const isAdmin = user?.user_role === "admin" || user?.is_admin;

  // Build navigation items based on role
  const navItems = [
    // Partner only sees marketplace
    ...(isPartner ? [
      { href: "/marketplace", label: "Marketplace" },
    ] : isAdmin ? [
      // Admin sees: Home, Marketplace, Price Check, Admin Portal
      { href: "/", label: "Home" },
      { href: "/marketplace", label: "Marketplace" },
      { href: "/price-check", label: "Price Check" },
      { href: "/admin-portal", label: "Admin Portal" },
    ] : [
      // Regular users see full menu
      { href: "/", label: "Home" },
      { href: "/dashboard", label: "My Deals" },
      { href: "/price-check", label: "Price Check" },
      { href: "/profile", label: "Profile" },
    ]),
  ];

  return (
    <nav className={themeClasses.navigation.base}>
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between items-center h-16">
          <div className="flex items-center space-x-8">
            <div className="flex-shrink-0 flex items-center">
              <img 
                src={themeImages.logo.horizontal}
                alt="Bounty Portal" 
                className="h-14 w-auto brightness-125 drop-shadow-lg"
              />
            </div>
            <div className="hidden md:block">
              <div className="ml-10 flex items-baseline space-x-4">
                {navItems.map((item) => (
                  <Link
                    key={item.href}
                    href={item.href}
                    className={cn(
                      themeClasses.navigation.link,
                      location === item.href && themeClasses.navigation.linkActive
                    )}
                    data-testid={`nav-link-${item.label.toLowerCase()}`}
                  >
                    {item.label}
                  </Link>
                ))}
              </div>
            </div>
          </div>
          <div className="hidden md:block">
            <div className="ml-4 flex items-center md:ml-6 space-x-4">
              {user && (
                <>
                  <span className="text-sm text-gray-300 font-medium" data-testid="user-name">
                    {user.full_name}
                  </span>
                  <Button 
                    variant="ghost"
                    size="sm"
                    onClick={() => logoutMutation.mutate()}
                    disabled={logoutMutation.isPending}
                    data-testid="button-sign-out"
                    className="bg-gray-800/50 text-white hover:bg-red-600/90 hover:text-white border border-amber-600/30 hover:border-red-600 transition-all duration-200 shadow-sm"
                  >
                    {logoutMutation.isPending ? (
                      <>
                        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                        Signing out...
                      </>
                    ) : (
                      "Sign Out"
                    )}
                  </Button>
                </>
              )}
            </div>
          </div>
        </div>
      </div>
    </nav>
  );
}
