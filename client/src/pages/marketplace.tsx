import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { useAuth } from "@/hooks/use-auth";
import { apiRequest, queryClient } from "@/lib/queryClient";
import Navigation from "@/components/Navigation";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { useToast } from "@/hooks/use-toast";
import { themeClasses } from "@/lib/theme";
import { 
  ShoppingCart, 
  Building2, 
  Search,
  Sparkles,
  TrendingUp,
  Users,
  Plus,
  Eye,
  Filter,
  Star,
  ArrowRight,
  Mail,
  Phone,
  FileText,
  Calendar as CalendarIcon,
  MessageSquare
} from "lucide-react";

interface MarketplaceLead {
  id: number;
  company_name: string;
  contact_name: string;
  contact_email: string;
  deal_description: string;
  marketplace_price: number;
  expected_deal_value: number;
  status: string;
  date_submitted: string;
  order_reference?: string;
  participant: {
    id: number;
    full_name: string;
    avatar_url?: string;
  };
}

export default function Marketplace() {
  const { user } = useAuth();
  const { toast } = useToast();
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("all");
  const [selectedDeal, setSelectedDeal] = useState<MarketplaceLead | null>(null);
  const [internalNote, setInternalNote] = useState("");
  
  const isPartner = user?.user_role === "partner";

  const { data: deals, isLoading } = useQuery<MarketplaceLead[]>({
    queryKey: ["/api/marketplace/deals"],
  });

  const addToCartMutation = useMutation({
    mutationFn: async ({ leadId, quantity = 1 }: { leadId: number; quantity?: number }) => {
      const res = await apiRequest("POST", "/api/cart/add", { leadId, quantity });
      if (!res.ok) {
        const error = await res.json();
        throw new Error(error.error || "Failed to add to cart");
      }
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/cart"] });
      toast({
        title: "Added to Cart",
        description: "Deal has been added to your cart successfully",
      });
    },
    onError: (error: Error) => {
      toast({
        title: "Error",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  // Fetch notes for selected deal
  const { data: leadNotes } = useQuery({
    queryKey: ["/api/leads", selectedDeal?.id, "notes"],
    queryFn: async () => {
      if (!selectedDeal) return [];
      const res = await apiRequest("GET", `/api/leads/${selectedDeal.id}/notes`);
      if (!res.ok) return [];
      return res.json();
    },
    enabled: !!selectedDeal && isPartner,
  });

  // Save internal note mutation
  const saveNoteMutation = useMutation({
    mutationFn: async ({ leadId, note }: { leadId: number; note: string }) => {
      const res = await apiRequest("POST", `/api/leads/${leadId}/notes`, { note });
      if (!res.ok) {
        const error = await res.json();
        throw new Error(error.error || "Failed to save note");
      }
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/leads", selectedDeal?.id, "notes"] });
      setInternalNote("");
      toast({
        title: "Note Saved",
        description: "Your internal note has been saved successfully",
      });
    },
    onError: (error: Error) => {
      toast({
        title: "Error",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const filteredDeals = deals?.filter(deal => {
    const matchesSearch = !searchQuery || 
      deal.company_name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      deal.contact_name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      deal.deal_description.toLowerCase().includes(searchQuery.toLowerCase());
    
    return matchesSearch;
  }) || [];

  const formatCurrency = (amount: number) => {
    return `R ${amount?.toLocaleString() || 0}`;
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString("en-ZA", {
      year: "numeric",
      month: "short",
      day: "numeric",
    });
  };

  const getStatusBadgeClass = (status: string) => {
    switch (status) {
      case "New":
        return "bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-100";
      case "Docs Signed":
        return "bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-100";
      case "Meeting Booked":
        return "bg-purple-100 text-purple-800 dark:bg-purple-900 dark:text-purple-100";
      case "Deal Won":
        return "bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-100";
      default:
        return "bg-gray-100 text-gray-800 dark:bg-gray-900 dark:text-gray-100";
    }
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-background">
        <Navigation />
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
          <div className="text-center">Loading marketplace...</div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-900">
      <Navigation />
      
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 md:py-12">
        {/* Hero Header */}
        <div className="mb-12 relative">
          {/* Decorative elements */}
          <div className="absolute inset-0 -z-10 overflow-hidden">
            <div className="absolute top-0 left-1/4 w-72 h-72 bg-amber-400/10 rounded-full blur-3xl"></div>
            <div className="absolute top-20 right-1/4 w-96 h-96 bg-orange-400/10 rounded-full blur-3xl"></div>
          </div>

          <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-6">
            <div>
              <div className="flex items-center gap-3 mb-3">
                <Badge className="px-4 py-2 text-sm font-medium bg-gradient-to-r from-amber-600 to-orange-600 border-0">
                  <Sparkles className="h-3 w-3 mr-1 inline" />
                  {isPartner ? "Deal Library" : "Deal Marketplace"}
                </Badge>
              </div>
              <h2 className="text-4xl md:text-5xl font-bold mb-3 bg-gradient-to-r from-amber-400 to-orange-500 bg-clip-text text-transparent">
                {isPartner ? "Browse Opportunities" : "Discover Opportunities"}
              </h2>
              <p className="text-lg text-gray-300">
                {isPartner 
                  ? "Browse high-quality business deals from bounty hunters"
                  : "Browse and purchase high-quality business deals from verified partners"}
              </p>
            </div>
            {!isPartner && (
              <Button 
                size="lg" 
                className={`${themeClasses.button.primary} px-8 py-6 text-lg font-semibold rounded-xl shadow-lg hover:shadow-xl transition-all`}
                onClick={() => window.location.href = '/cart'}
              >
                <ShoppingCart className="h-5 w-5 mr-2" />
                View Cart
              </Button>
            )}
          </div>
        </div>

        {/* Search and Filters */}
        <div className="mb-8 space-y-4 md:space-y-0 md:flex md:items-center md:gap-4">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4" />
            <Input
              placeholder="Search deals by company, contact, or description..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className={`${themeClasses.input.base} pl-10 h-12 text-base`}
            />
          </div>
          <div className="flex gap-2">
            <Button
              variant={selectedCategory === "all" ? "default" : "outline"}
              onClick={() => setSelectedCategory("all")}
              className={selectedCategory === "all" ? themeClasses.button.primary : "border-amber-600/50 text-gray-300 hover:bg-amber-600/10 hover:text-amber-400"}
            >
              <Filter className="h-4 w-4 mr-2" />
              All Deals
            </Button>
          </div>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-12">
          <Card className={themeClasses.card.base}>
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-gray-300 mb-1">Available Deals</p>
                  <p className="text-3xl font-bold bg-gradient-to-r from-amber-400 to-orange-500 bg-clip-text text-transparent">
                    {filteredDeals.length}
                  </p>
                </div>
                <div className="bg-gradient-to-br from-amber-600 to-orange-600 p-4 rounded-2xl">
                  <TrendingUp className="h-6 w-6 text-white" />
                </div>
              </div>
            </CardContent>
          </Card>
          
          <Card className={themeClasses.card.base}>
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-gray-300 mb-1">{isPartner ? "Active Bounty Hunters" : "Active Partners"}</p>
                  <p className="text-3xl font-bold bg-gradient-to-r from-amber-400 to-orange-500 bg-clip-text text-transparent">
                    {new Set(deals?.map(d => d.participant.id)).size || 0}
                  </p>
                </div>
                <div className="bg-gradient-to-br from-amber-600 to-orange-600 p-4 rounded-2xl">
                  <Users className="h-6 w-6 text-white" />
                </div>
              </div>
            </CardContent>
          </Card>
          
          <Card className={themeClasses.card.base}>
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-gray-300 mb-1">Total Value</p>
                  <p className="text-3xl font-bold bg-gradient-to-r from-green-400 to-emerald-500 bg-clip-text text-transparent">
                    {formatCurrency(deals?.reduce((sum, deal) => sum + deal.expected_deal_value, 0) || 0)}
                  </p>
                </div>
                <div className="bg-gradient-to-br from-green-600 to-emerald-600 p-4 rounded-2xl">
                  <Star className="h-6 w-6 text-white" />
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Deals Grid */}
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {filteredDeals.length > 0 ? (
            filteredDeals.map((deal) => (
              <Card key={deal.id} className={`${themeClasses.card.base} group hover:shadow-2xl transition-all duration-300 hover:border-amber-500/70 relative overflow-hidden`}>
                <div className="absolute top-0 right-0 w-32 h-32 bg-gradient-to-br from-amber-500/10 to-transparent rounded-bl-full"></div>
                
                <CardHeader className="relative">
                  <div className="flex items-start justify-between mb-3">
                    <div className="bg-gradient-to-br from-amber-600 to-orange-600 w-12 h-12 rounded-xl flex items-center justify-center">
                      <Building2 className="h-6 w-6 text-white" />
                    </div>
                    <Badge className={getStatusBadgeClass(deal.status)}>
                      {deal.status}
                    </Badge>
                  </div>
                  
                  <CardTitle className="text-xl mb-2 text-white group-hover:text-amber-400 transition-colors">
                    {deal.company_name}
                  </CardTitle>
                  
                  {deal.order_reference && (
                    <div className="text-sm text-amber-400 font-semibold mb-2">
                      {deal.order_reference}
                    </div>
                  )}
                  
                  <div className="flex items-center gap-2 text-sm text-gray-300">
                    <Users className="h-4 w-4" />
                    <span>{deal.contact_name}</span>
                  </div>
                </CardHeader>
                
                <CardContent className="space-y-4">
                  <p className="text-sm text-gray-300 line-clamp-3">
                    {deal.deal_description}
                  </p>
                  
                  <div className="space-y-2">
                    <div className="flex justify-between items-center">
                      <span className="text-sm text-gray-400">Deal Value:</span>
                      <span className="font-semibold text-green-400">
                        {formatCurrency(deal.expected_deal_value)}
                      </span>
                    </div>
                  </div>
                  
                  <div className="flex items-center gap-2 pt-2 border-t border-amber-600/20">
                    <div className="w-8 h-8 bg-gradient-to-br from-amber-600 to-orange-600 rounded-full flex items-center justify-center text-white text-sm font-bold">
                      {deal.participant.full_name.charAt(0)}
                    </div>
                    <div className="text-xs text-gray-400">
                      <p className="font-medium text-gray-300">{deal.participant.full_name}</p>
                      <p>Listed {formatDate(deal.date_submitted)}</p>
                    </div>
                  </div>
                  
                  <div className="flex gap-2 pt-4">
                    <Button 
                      variant="ghost" 
                      size="sm"
                      className={`${isPartner ? 'flex-1' : 'flex-1'} text-amber-400 hover:text-amber-300 hover:bg-amber-900/20 border border-amber-600/30`}
                      onClick={() => setSelectedDeal(deal)}
                    >
                      <Eye className="h-4 w-4 mr-2" />
                      Details
                    </Button>
                    
                    {!isPartner && (
                      <Button 
                        size="sm"
                        disabled={addToCartMutation.isPending}
                        onClick={() => addToCartMutation.mutate({ leadId: deal.id })}
                        className={`flex-1 ${themeClasses.button.primary}`}
                      >
                        {addToCartMutation.isPending ? (
                          "Adding..."
                        ) : (
                          <>
                            <Plus className="h-4 w-4 mr-2" />
                            Add to Cart
                          </>
                        )}
                      </Button>
                    )}
                  </div>
                </CardContent>
              </Card>
            ))
          ) : (
            <div className="col-span-full text-center py-20">
              <div className="bg-gradient-to-br from-amber-900/20 to-orange-900/20 w-24 h-24 rounded-full flex items-center justify-center mx-auto mb-6">
                <ShoppingCart className="h-12 w-12 text-amber-500" />
              </div>
              <h3 className="text-2xl font-bold mb-2 text-white">
                {searchQuery ? "No deals found" : "No deals available"}
              </h3>
              <p className="text-gray-300 text-lg mb-6">
                {searchQuery 
                  ? "Try adjusting your search terms or filters"
                  : "Check back later for new opportunities from our partners!"
                }
              </p>
              {searchQuery && (
                <Button 
                  onClick={() => setSearchQuery("")}
                  variant="outline"
                  className="border-amber-600/50 text-amber-400 hover:bg-amber-600/10 hover:text-amber-300"
                >
                  Clear Search
                </Button>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Deal Details Dialog with Internal Notes */}
      <Dialog open={!!selectedDeal} onOpenChange={(open) => !open && setSelectedDeal(null)}>
        <DialogContent className={`${themeClasses.dialog.content} max-w-3xl max-h-[90vh] overflow-y-auto`}>
          <DialogHeader>
            <div className="flex items-center gap-3 mb-2">
              <div className="bg-gradient-to-br from-amber-600 to-orange-600 p-3 rounded-xl">
                <Building2 className="h-6 w-6 text-white" />
              </div>
              <div>
                <DialogTitle className={`${themeClasses.dialog.title} text-2xl`}>Deal Details</DialogTitle>
                <p className={`${themeClasses.dialog.description} text-sm`}>Complete information about this opportunity</p>
              </div>
            </div>
          </DialogHeader>
          {selectedDeal && (
            <div className="space-y-6">
              {/* Header Info */}
              <div className="grid grid-cols-2 gap-4 p-4 bg-gradient-to-r from-amber-900/20 to-orange-900/20 rounded-xl border-2 border-amber-600/30">
                <div>
                  <p className="text-xs text-gray-400 mb-1 uppercase tracking-wide">Company Name</p>
                  <p className="font-bold text-lg text-white">{selectedDeal.company_name}</p>
                </div>
                <div className="text-right">
                  <p className="text-xs text-gray-400 mb-1 uppercase tracking-wide">Status</p>
                  <Badge className={getStatusBadgeClass(selectedDeal.status)}>
                    {selectedDeal.status}
                  </Badge>
                </div>
              </div>

              {/* Financial Info */}
              <div className="grid grid-cols-1 gap-4">
                <Card className={themeClasses.card.base}>
                  <CardContent className="p-4">
                    <p className="text-xs text-gray-400 mb-1 uppercase tracking-wide">Expected Deal Value</p>
                    <p className="font-bold text-2xl text-amber-400">
                      {formatCurrency(selectedDeal.expected_deal_value)}
                    </p>
                  </CardContent>
                </Card>
              </div>

              <div className="p-4 bg-gray-800/50 rounded-xl border border-amber-600/20">
                <div className="flex items-center gap-2 text-sm text-gray-300">
                  <CalendarIcon className="h-4 w-4 text-amber-500" />
                  <span className="font-medium">Submitted:</span>
                  <span>{formatDate(selectedDeal.date_submitted)}</span>
                </div>
              </div>

              {/* Contact Information */}
              <div className="border-t border-amber-600/20 pt-4">
                <h4 className="font-bold text-lg mb-4 flex items-center gap-2 text-white">
                  <div className="bg-gradient-to-br from-amber-600 to-orange-600 p-2 rounded-lg">
                    <Users className="h-4 w-4 text-white" />
                  </div>
                  Contact Information
                </h4>
                <div className="grid gap-3">
                  <div className="flex items-center gap-3 p-3 bg-gray-800/50 rounded-lg border border-amber-600/20">
                    <Users className="h-5 w-5 text-amber-500" />
                    <div>
                      <p className="text-xs text-gray-400">Contact Person</p>
                      <p className="font-semibold text-white">{selectedDeal.contact_name}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-3 p-3 bg-gray-800/50 rounded-lg border border-amber-600/20">
                    <Mail className="h-5 w-5 text-amber-500" />
                    <div>
                      <p className="text-xs text-gray-400">Email</p>
                      <p className="font-semibold text-white">{selectedDeal.contact_email}</p>
                    </div>
                  </div>
                </div>
              </div>

              {/* Deal Description */}
              {selectedDeal.deal_description && (
                <div className="border-t border-amber-600/20 pt-4">
                  <h4 className="font-bold text-lg mb-3 flex items-center gap-2 text-white">
                    <div className="bg-gradient-to-br from-amber-600 to-orange-600 p-2 rounded-lg">
                      <FileText className="h-4 w-4 text-white" />
                    </div>
                    Deal Description
                  </h4>
                  <div className="p-4 bg-gray-800/50 rounded-lg border border-amber-600/20">
                    <p className="text-sm text-gray-300 leading-relaxed">{selectedDeal.deal_description}</p>
                  </div>
                </div>
              )}

              {/* Internal Notes Section - Only for partners */}
              {isPartner && (
                <div className="border-t border-amber-600/20 pt-4">
                  <h4 className="font-bold text-lg mb-3 flex items-center gap-2 text-white">
                    <div className="bg-gradient-to-br from-amber-600 to-orange-600 p-2 rounded-lg">
                      <MessageSquare className="h-4 w-4 text-white" />
                    </div>
                    Internal Notes
                  </h4>
                  
                  {/* Display existing notes */}
                  {leadNotes && leadNotes.length > 0 && (
                    <div className="space-y-2 mb-4">
                      <p className="text-sm font-medium text-gray-300">Your Previous Notes:</p>
                      {leadNotes.map((note: any) => (
                        <div key={note.id} className="p-3 bg-gray-800/50 rounded-lg border border-amber-600/20">
                          <p className="text-sm text-gray-300">{note.note}</p>
                          <p className="text-xs text-gray-500 mt-1">
                            {new Date(note.created_at).toLocaleString()}
                          </p>
                        </div>
                      ))}
                    </div>
                  )}
                  
                  {/* Add new note */}
                  <div className="space-y-3">
                    <Textarea 
                      placeholder="Add your internal notes or comments about this deal..."
                      value={internalNote}
                      onChange={(e) => setInternalNote(e.target.value)}
                      className={`${themeClasses.input.base} min-h-[100px]`}
                    />
                    <div className="flex items-center justify-between">
                      <p className="text-xs text-gray-400">
                        <strong>Note:</strong> These notes are visible only to you and admins.
                      </p>
                      <Button
                        onClick={() => {
                          if (selectedDeal && internalNote.trim()) {
                            saveNoteMutation.mutate({
                              leadId: selectedDeal.id,
                              note: internalNote.trim(),
                            });
                          }
                        }}
                        disabled={!internalNote.trim() || saveNoteMutation.isPending}
                        className={themeClasses.button.primary}
                      >
                        {saveNoteMutation.isPending ? "Saving..." : "Save Note"}
                      </Button>
                    </div>
                  </div>
                </div>
              )}

              {/* Bounty Hunter Info */}
              <div className="border-t border-amber-600/20 pt-4">
                <h4 className="font-bold text-lg mb-3 flex items-center gap-2 text-white">
                  <div className="bg-gradient-to-br from-amber-600 to-orange-600 p-2 rounded-lg">
                    <Users className="h-4 w-4 text-white" />
                  </div>
                  Submitted By
                </h4>
                <div className="flex items-center gap-3 p-3 bg-gray-800/50 rounded-lg border border-amber-600/20">
                  <div className="w-12 h-12 bg-gradient-to-br from-amber-600 to-orange-600 rounded-full flex items-center justify-center text-white text-lg font-bold">
                    {selectedDeal.participant.full_name.charAt(0)}
                  </div>
                  <div>
                    <p className="font-semibold text-white">{selectedDeal.participant.full_name}</p>
                    <p className="text-sm text-gray-400">Bounty Hunter</p>
                  </div>
                </div>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}