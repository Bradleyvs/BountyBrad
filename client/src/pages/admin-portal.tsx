import { useQuery, useMutation } from "@tanstack/react-query";
import { useState } from "react";
import Navigation from "@/components/Navigation";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { 
  CheckCircle, 
  XCircle, 
  Eye, 
  Trash2, 
  UserPlus, 
  ShieldCheck,
  AlertTriangle,
  Package,
  TrendingUp,
  Users as UsersIcon,
  ClipboardList,
  Building2,
  Mail,
  Phone,
  Calendar,
  FileText,
  Sparkles,
  Trophy,
  Search,
  MessageSquare
} from "lucide-react";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { themeClasses } from "@/lib/theme";
import type { Lead, SafeParticipant } from "@shared/schema";

export default function AdminPortal() {
  const { toast } = useToast();
  const [activeTab, setActiveTab] = useState("pipeline");
  const [searchQuery, setSearchQuery] = useState("");
  
  // Deal Pipeline State
  const [selectedDeal, setSelectedDeal] = useState<Lead & { participant: any } | null>(null);
  const [approveDialogOpen, setApproveDialogOpen] = useState(false);
  const [rejectDialogOpen, setRejectDialogOpen] = useState(false);
  const [viewDealDialogOpen, setViewDealDialogOpen] = useState(false);
  const [editDealDialogOpen, setEditDealDialogOpen] = useState(false);
  const [approvalNotes, setApprovalNotes] = useState("");
  const [marketplacePrice, setMarketplacePrice] = useState("");
  const [rejectionReason, setRejectionReason] = useState("");
  
  // Participant Management State
  const [createPartnerDialogOpen, setCreatePartnerDialogOpen] = useState(false);
  const [deleteUserDialogOpen, setDeleteUserDialogOpen] = useState(false);
  const [selectedUser, setSelectedUser] = useState<SafeParticipant | null>(null);
  const [partnerForm, setPartnerForm] = useState({
    full_name: "",
    email: "",
    phone: "",
    password: ""
  });
  
  // Bounty Management State
  const [selectedOrder, setSelectedOrder] = useState<any>(null);
  const [orderStatusDialogOpen, setOrderStatusDialogOpen] = useState(false);
  const [newOrderStatus, setNewOrderStatus] = useState("");
  const [orderAdminNotes, setOrderAdminNotes] = useState("");
  
  // Notes Dialog State
  const [viewNotesDialogOpen, setViewNotesDialogOpen] = useState(false);
  const [selectedDealForNotes, setSelectedDealForNotes] = useState<any>(null);

  // Fetch pending deals for approval
  const { data: pendingDeals, isLoading: pendingLoading } = useQuery<(Lead & { participant: any })[]>({
    queryKey: ["/api/admin/leads/pending"],
  });

  // Fetch all leads to calculate approved/rejected stats
  const { data: allLeads, isLoading: allLeadsLoading } = useQuery<(Lead & { participant: any })[]>({
    queryKey: ["/api/leads"],
  });

  // Calculate approval stats
  const approvedCount = allLeads?.filter((lead: any) => lead.approval_status === "approved").length || 0;
  const rejectedCount = allLeads?.filter((lead: any) => lead.approval_status === "rejected").length || 0;

  // Fetch all participants
  const { data: participants, isLoading: participantsLoading } = useQuery<SafeParticipant[]>({
    queryKey: ["/api/participants"],
  });

  // Fetch all bounties
  const { data: orders, isLoading: ordersLoading } = useQuery<any[]>({
    queryKey: ["/api/admin/orders"],
  });

  // Fetch all approved leads for editing
  const { data: approvedLeads, isLoading: approvedLeadsLoading } = useQuery<(Lead & { participant: any })[]>({
    queryKey: ["/api/leads"],
    select: (data) => data.filter((lead: any) => lead.approval_status === "approved"),
  });

  // Fetch notes for selected deal
  const { data: dealNotes } = useQuery({
    queryKey: ["/api/leads", selectedDealForNotes?.id, "notes"],
    queryFn: async () => {
      if (!selectedDealForNotes) return [];
      const res = await apiRequest("GET", `/api/leads/${selectedDealForNotes.id}/notes`);
      if (!res.ok) return [];
      return res.json();
    },
    enabled: !!selectedDealForNotes,
  });

  // Filter bounties by search query
  const filteredOrders = orders?.filter((order: any) => {
    if (!searchQuery) return true;
    const searchLower = searchQuery.toLowerCase();
    return order.id?.toString().includes(searchLower) || 
           `#${order.id}`.includes(searchLower) ||
           `bounty #${order.id}`.toLowerCase().includes(searchLower);
  });

  // Separate processed and active bounties
  const activeOrders = filteredOrders?.filter((order: any) => !order.is_processed) || [];
  const processedOrders = filteredOrders?.filter((order: any) => order.is_processed) || [];

  // Approve deal mutation
  const approveDealMutation = useMutation({
    mutationFn: async ({ leadId, admin_notes, marketplace_price }: { leadId: number; admin_notes?: string; marketplace_price?: number }) => {
      const response = await apiRequest("POST", `/api/admin/leads/${leadId}/approve`, {
        admin_notes,
        marketplace_price,
      });
      if (!response.ok) throw new Error("Failed to approve deal");
      return response.json();
    },
    onSuccess: () => {
      toast({
        title: "Deal Approved",
        description: "The deal has been approved and is now visible in the marketplace.",
      });
      queryClient.invalidateQueries({ queryKey: ["/api/admin/leads/pending"] });
      setApproveDialogOpen(false);
      setSelectedDeal(null);
      setApprovalNotes("");
      setMarketplacePrice("");
    },
    onError: () => {
      toast({
        title: "Approval Failed",
        description: "Failed to approve the deal. Please try again.",
        variant: "destructive",
      });
    },
  });

  // Reject deal mutation
  const rejectDealMutation = useMutation({
    mutationFn: async ({ leadId, rejection_reason, admin_notes }: { leadId: number; rejection_reason: string; admin_notes?: string }) => {
      const response = await apiRequest("POST", `/api/admin/leads/${leadId}/reject`, {
        rejection_reason,
        admin_notes,
      });
      if (!response.ok) throw new Error("Failed to reject deal");
      return response.json();
    },
    onSuccess: () => {
      toast({
        title: "Deal Rejected",
        description: "The deal has been rejected and the user has been notified.",
      });
      queryClient.invalidateQueries({ queryKey: ["/api/admin/leads/pending"] });
      setRejectDialogOpen(false);
      setSelectedDeal(null);
      setRejectionReason("");
      setApprovalNotes("");
    },
    onError: () => {
      toast({
        title: "Rejection Failed",
        description: "Failed to reject the deal. Please try again.",
        variant: "destructive",
      });
    },
  });

  // Delete participant mutation
  const deleteParticipantMutation = useMutation({
    mutationFn: async (participantId: number) => {
      const response = await apiRequest("DELETE", `/api/admin/participants/${participantId}`);
      if (!response.ok) throw new Error("Failed to delete participant");
      return response.json();
    },
    onSuccess: () => {
      toast({
        title: "User Deleted",
        description: "The user has been successfully deleted.",
      });
      queryClient.invalidateQueries({ queryKey: ["/api/participants"] });
      setDeleteUserDialogOpen(false);
      setSelectedUser(null);
    },
    onError: () => {
      toast({
        title: "Deletion Failed",
        description: "Failed to delete the user. Please try again.",
        variant: "destructive",
      });
    },
  });

  // Create partner mutation
  const createPartnerMutation = useMutation({
    mutationFn: async (data: typeof partnerForm) => {
      const response = await apiRequest("POST", "/api/admin/participants/create-partner", data);
      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error || "Failed to create partner");
      }
      return response.json();
    },
    onSuccess: () => {
      toast({
        title: "Partner Created",
        description: "The partner account has been successfully created.",
      });
      queryClient.invalidateQueries({ queryKey: ["/api/participants"] });
      setCreatePartnerDialogOpen(false);
      setPartnerForm({ full_name: "", email: "", phone: "", password: "" });
    },
    onError: (error: Error) => {
      toast({
        title: "Creation Failed",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  // Change user role mutation
  const changeRoleMutation = useMutation({
    mutationFn: async ({ participantId, user_role }: { participantId: number; user_role: string }) => {
      const response = await apiRequest("PATCH", `/api/admin/participants/${participantId}/role`, {
        user_role,
      });
      if (!response.ok) throw new Error("Failed to change user role");
      return response.json();
    },
    onSuccess: () => {
      toast({
        title: "Role Updated",
        description: "The user's role has been successfully updated.",
      });
      queryClient.invalidateQueries({ queryKey: ["/api/participants"] });
    },
    onError: () => {
      toast({
        title: "Update Failed",
        description: "Failed to update the user's role. Please try again.",
        variant: "destructive",
      });
    },
  });

  // Update order status mutation
  const updateOrderStatusMutation = useMutation({
    mutationFn: async ({ orderId, order_status, admin_notes, is_processed }: { orderId: number; order_status: string; admin_notes?: string; is_processed?: boolean }) => {
      const response = await apiRequest("PATCH", `/api/admin/orders/${orderId}/status`, {
        order_status,
        admin_notes,
        is_processed,
      });
      if (!response.ok) throw new Error("Failed to update order status");
      return response.json();
    },
    onSuccess: () => {
      toast({
        title: "Order Updated",
        description: "The order status has been successfully updated.",
      });
      queryClient.invalidateQueries({ queryKey: ["/api/admin/orders"] });
      setOrderStatusDialogOpen(false);
      setSelectedOrder(null);
      setNewOrderStatus("");
      setOrderAdminNotes("");
    },
    onError: () => {
      toast({
        title: "Update Failed",
        description: "Failed to update the order status. Please try again.",
        variant: "destructive",
      });
    },
  });

  // Edit approved deal mutation
  const editDealMutation = useMutation({
    mutationFn: async ({ leadId, updates, salesAgreementFile }: { leadId: number; updates: any; salesAgreementFile?: File }) => {
      let sales_agreement_pdf_url = updates.sales_agreement_pdf_url;
      
      // Upload sales agreement if provided
      if (salesAgreementFile) {
        const formData = new FormData();
        formData.append("file", salesAgreementFile);
        const uploadResponse = await fetch("/api/upload/document", {
          method: "POST",
          body: formData,
          credentials: "include",
        });
        if (uploadResponse.ok) {
          const uploadData = await uploadResponse.json();
          sales_agreement_pdf_url = uploadData.url;
        }
      }

      const response = await apiRequest("PATCH", `/api/admin/leads/${leadId}`, {
        ...updates,
        sales_agreement_pdf_url,
      });
      if (!response.ok) throw new Error("Failed to update deal");
      return response.json();
    },
    onSuccess: () => {
      toast({
        title: "Deal Updated",
        description: "The deal has been successfully updated.",
      });
      queryClient.invalidateQueries({ queryKey: ["/api/leads"] });
      setEditDealDialogOpen(false);
      setSelectedDeal(null);
    },
    onError: () => {
      toast({
        title: "Update Failed",
        description: "Failed to update the deal. Please try again.",
        variant: "destructive",
      });
    },
  });

  const formatCurrency = (amount: number) => {
    return `R ${amount?.toLocaleString() || 0}`;
  };

  const formatDate = (dateString: string | Date) => {
    return new Date(dateString).toLocaleDateString("en-ZA", {
      year: "numeric",
      month: "short",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit"
    });
  };

  const getApprovalStatusBadge = (status: string) => {
    switch (status) {
      case "pending":
        return <Badge className="bg-yellow-900/40 text-yellow-300 border-yellow-600/30">Pending Review</Badge>;
      case "approved":
        return <Badge className="bg-green-900/40 text-green-300 border-green-600/30">Approved</Badge>;
      case "rejected":
        return <Badge className="bg-red-900/40 text-red-300 border-red-600/30">Rejected</Badge>;
      default:
        return <Badge className="bg-gray-800 text-gray-300">Unknown</Badge>;
    }
  };

  const getRoleBadge = (role: string) => {
    switch (role) {
      case "admin":
        return <Badge className="bg-purple-900/40 text-purple-300 border-purple-600/30">Admin</Badge>;
      case "partner":
        return <Badge className="bg-blue-900/40 text-blue-300 border-blue-600/30">Partner</Badge>;
      case "user":
        return <Badge className="bg-gray-800 text-gray-300 border-amber-600/30">User</Badge>;
      default:
        return <Badge className="bg-gray-800 text-gray-300">Unknown</Badge>;
    }
  };

  const getOrderStatusBadge = (status: string) => {
    const statusColors: Record<string, string> = {
      "Pending": "bg-yellow-900/40 text-yellow-300 border-yellow-600/30",
      "Sales Agreement": "bg-blue-900/40 text-blue-300 border-blue-600/30",
      "Deal Close": "bg-indigo-900/40 text-indigo-300 border-indigo-600/30",
      "End Client Payment": "bg-purple-900/40 text-purple-300 border-purple-600/30",
      "Bounty Payment": "bg-green-900/40 text-green-300 border-green-600/30",
      "Completed": "bg-emerald-900/40 text-emerald-300 border-emerald-600/30",
      "Cancelled": "bg-red-900/40 text-red-300 border-red-600/30",
    };
    return <Badge className={statusColors[status] || "bg-gray-800 text-gray-300 border-amber-600/30"}>{status}</Badge>;
  };

  if (pendingLoading || participantsLoading || ordersLoading) {
    return (
      <div className="min-h-screen bg-background">
        <Navigation />
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
          <div className="text-center">Loading admin portal...</div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-900">
      <Navigation />
      
      {/* Hero Header */}
      <div className="bg-gradient-to-br from-gray-800 via-amber-900 to-orange-900 border-b border-amber-700/30 py-12 mb-8 shadow-2xl">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between">
            <div>
              <div className="flex items-center gap-3 mb-3">
                <div className="bg-gradient-to-br from-amber-400 to-orange-500 p-3 rounded-xl shadow-2xl ring-2 ring-white/20">
                  <ShieldCheck className="h-8 w-8 text-white" />
                </div>
                <h1 className="text-4xl font-bold text-white drop-shadow-lg">
                  Admin Portal
                </h1>
              </div>
              <p className="text-amber-100 text-lg font-medium">
                Manage deal approvals, users, and orders
              </p>
            </div>
            <div className="hidden md:flex gap-3">
              <div className="bg-white/10 backdrop-blur-md px-6 py-3 rounded-xl border border-amber-400/20 shadow-xl hover:bg-white/15 transition-all">
                <p className="text-sm text-amber-200 mb-1 font-medium">Total Deals</p>
                <p className="text-2xl font-bold text-white">{(orders?.filter((order: any) => order.is_processed).length || 0)}</p>
              </div>
              <div className="bg-white/10 backdrop-blur-md px-6 py-3 rounded-xl border border-amber-400/20 shadow-xl hover:bg-white/15 transition-all">
                <p className="text-sm text-amber-200 mb-1 font-medium">Active Users</p>
                <p className="text-2xl font-bold text-white">{(participants?.length || 0)}</p>
              </div>
            </div>
          </div>
        </div>
      </div>
      
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-8">

        {/* Summary Cards */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
          <Card className="border-2 border-amber-600/50 shadow-lg bg-gray-900/95 backdrop-blur-md hover:shadow-xl hover:border-amber-500 transition-all duration-300 hover:-translate-y-1">
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-amber-300 mb-1">Pending Deals</p>
                  <p className="text-3xl font-bold text-amber-400">{pendingDeals?.length || 0}</p>
                  <p className="text-xs text-gray-400 mt-1">Awaiting review</p>
                </div>
                <div className="bg-gradient-to-br from-amber-600 to-orange-600 p-4 rounded-2xl shadow-lg">
                  <AlertTriangle className="h-7 w-7 text-white" />
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="border-2 border-amber-600/50 shadow-lg bg-gray-900/95 backdrop-blur-md hover:shadow-xl hover:border-amber-500 transition-all duration-300 hover:-translate-y-1">
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-amber-300 mb-1">Bounties Won</p>
                  <p className="text-3xl font-bold text-amber-400">{allLeads?.filter((lead: any) => lead.status === "Deal Won").length || 0}</p>
                  <p className="text-xs text-gray-400 mt-1">Successfully closed</p>
                </div>
                <div className="bg-gradient-to-br from-amber-600 to-orange-600 p-4 rounded-2xl shadow-lg">
                  <Trophy className="h-7 w-7 text-white" />
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="border-2 border-green-600/50 shadow-lg bg-gray-900/95 backdrop-blur-md hover:shadow-xl hover:border-green-500 transition-all duration-300 hover:-translate-y-1">
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-green-300 mb-1">Approved Deals</p>
                  <p className="text-3xl font-bold text-green-400">{approvedCount}</p>
                  <p className="text-xs text-gray-400 mt-1">In marketplace</p>
                </div>
                <div className="bg-gradient-to-br from-green-600 to-emerald-600 p-4 rounded-2xl shadow-lg">
                  <CheckCircle className="h-7 w-7 text-white" />
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="border-2 border-red-600/50 shadow-lg bg-gray-900/95 backdrop-blur-md hover:shadow-xl hover:border-red-500 transition-all duration-300 hover:-translate-y-1">
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-red-300 mb-1">Rejected Deals</p>
                  <p className="text-3xl font-bold text-red-400">{rejectedCount}</p>
                  <p className="text-xs text-gray-400 mt-1">Need revision</p>
                </div>
                <div className="bg-gradient-to-br from-red-600 to-rose-600 p-4 rounded-2xl shadow-lg">
                  <XCircle className="h-7 w-7 text-white" />
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Search Bar */}
        <div className="mb-6">
          <div className="relative max-w-xl">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-5 w-5 text-amber-400" />
            <Input
              type="text"
              placeholder="Search by order number..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-10 bg-gray-800 border-amber-600/30 text-white placeholder:text-gray-400 focus:border-amber-500 focus:ring-amber-500"
            />
          </div>
        </div>

        {/* Tabs */}
        <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
          <TabsList className="grid w-full grid-cols-4 mb-8 bg-gray-800 border border-amber-600/30 p-1 h-auto">
            <TabsTrigger 
              value="pipeline" 
              className="text-base data-[state=active]:bg-gradient-to-r data-[state=active]:from-amber-600 data-[state=active]:to-orange-600 data-[state=active]:text-white data-[state=active]:shadow-md py-4 transition-all"
            >
              <ClipboardList className="h-5 w-5 mr-2" />
              Deal Pipeline
              {pendingDeals && pendingDeals.length > 0 && (
                <Badge className="ml-2 bg-amber-500 text-white border-0">{pendingDeals.length}</Badge>
              )}
            </TabsTrigger>
            <TabsTrigger 
              value="orders" 
              className="text-base data-[state=active]:bg-gradient-to-r data-[state=active]:from-amber-600 data-[state=active]:to-orange-600 data-[state=active]:text-white data-[state=active]:shadow-md py-4 transition-all"
            >
              <Package className="h-5 w-5 mr-2" />
              Bounty Management
            </TabsTrigger>
            <TabsTrigger 
              value="processed" 
              className="text-base data-[state=active]:bg-gradient-to-r data-[state=active]:from-amber-600 data-[state=active]:to-orange-600 data-[state=active]:text-white data-[state=active]:shadow-md py-4 transition-all"
            >
              <Trophy className="h-5 w-5 mr-2" />
              Processed Bounties
            </TabsTrigger>
            <TabsTrigger 
              value="users" 
              className="text-base data-[state=active]:bg-gradient-to-r data-[state=active]:from-amber-600 data-[state=active]:to-orange-600 data-[state=active]:text-white data-[state=active]:shadow-md py-4 transition-all"
            >
              <UsersIcon className="h-5 w-5 mr-2" />
              User Management
            </TabsTrigger>
          </TabsList>

          {/* Deal Pipeline Tab */}
          <TabsContent value="pipeline" className="space-y-6">
            <Card className={themeClasses.card.base}>
              <CardHeader className="border-b border-amber-600/30 bg-gradient-to-r from-gray-800/50 to-gray-900/50">
                <div className="flex items-center gap-3">
                  <div className="bg-gradient-to-br from-amber-600 to-orange-600 p-2 rounded-lg">
                    <ClipboardList className="h-5 w-5 text-white" />
                  </div>
                  <div>
                    <CardTitle className="text-2xl text-amber-100">Pending Deal Approvals</CardTitle>
                    <CardDescription className="text-base mt-1 text-gray-300">
                      Review and approve or reject deals submitted by users. Approved deals will appear in the marketplace.
                    </CardDescription>
                  </div>
                </div>
              </CardHeader>
              <CardContent className="pt-6">
                {pendingDeals && pendingDeals.length > 0 ? (
                  <div className="space-y-4">
                    {pendingDeals.map((deal: any) => (
                      <Card key={deal.id} className="border-l-4 border-l-amber-500 shadow-md hover:shadow-xl transition-all duration-300 bg-gray-900 border border-amber-600/20">
                        <CardContent className="p-6 bg-gray-900">
                          <div className="flex items-start justify-between">
                            <div className="flex-1">
                              <div className="flex items-center gap-3 mb-3">
                                <div className="bg-gradient-to-br from-amber-600 to-orange-600 p-2 rounded-lg">
                                  <Building2 className="h-5 w-5 text-white" />
                                </div>
                                <h3 className="text-xl font-bold">{deal.company_name}</h3>
                                {getApprovalStatusBadge(deal.approval_status)}
                              </div>
                              
                              <div className="grid grid-cols-2 gap-4 mb-4">
                                <div className="bg-amber-900/20 p-3 rounded-lg border border-amber-600/30">
                                  <div className="flex items-center gap-2 mb-1">
                                    <UsersIcon className="h-4 w-4 text-amber-400" />
                                    <p className="text-sm font-medium text-amber-300">Submitted By</p>
                                  </div>
                                  <p className="font-semibold">{deal.participant?.full_name || "Unknown"}</p>
                                  <p className="text-sm text-muted-foreground">{deal.participant?.email}</p>
                                </div>
                                <div className="bg-orange-900/20 p-3 rounded-lg border border-orange-600/30">
                                  <div className="flex items-center gap-2 mb-1">
                                    <TrendingUp className="h-4 w-4 text-orange-400" />
                                    <p className="text-sm font-medium text-orange-300">Expected Value</p>
                                  </div>
                                  <p className="text-2xl font-bold text-orange-400">
                                    {formatCurrency(deal.expected_deal_value || deal.deal_value_gp)}
                                  </p>
                                </div>
                                <div className="bg-amber-900/20 p-3 rounded-lg border border-amber-600/30">
                                  <div className="flex items-center gap-2 mb-1">
                                    <Mail className="h-4 w-4 text-amber-400" />
                                    <p className="text-sm font-medium text-amber-300">Contact</p>
                                  </div>
                                  <p className="font-semibold">{deal.contact_name}</p>
                                  <p className="text-sm text-muted-foreground">{deal.contact_email}</p>
                                </div>
                                <div className="bg-orange-900/20 p-3 rounded-lg border border-orange-600/30">
                                  <div className="flex items-center gap-2 mb-1">
                                    <Calendar className="h-4 w-4 text-orange-400" />
                                    <p className="text-sm font-medium text-orange-300">Submitted</p>
                                  </div>
                                  <p className="font-semibold">{formatDate(deal.date_submitted)}</p>
                                </div>
                              </div>

                              {deal.deal_description && (
                                <div className="mb-4 bg-gray-800/50 p-4 rounded-lg border border-amber-600/30">
                                  <div className="flex items-center gap-2 mb-2">
                                    <FileText className="h-4 w-4 text-amber-400" />
                                    <p className="text-sm font-medium text-amber-300">Description</p>
                                  </div>
                                  <p className="text-sm line-clamp-2">{deal.deal_description}</p>
                                </div>
                              )}
                            </div>
                          </div>

                          <div className="flex gap-3 mt-4 pt-4 border-t border-amber-600/30">
                            <Button
                              size="sm"
                              variant="outline"
                              className="flex-1 border-amber-600/30 hover:bg-amber-900/20 hover:text-amber-400 hover:border-amber-500 transition-colors"
                              onClick={() => {
                                setSelectedDeal(deal);
                                setViewDealDialogOpen(true);
                              }}
                            >
                              <Eye className="h-4 w-4 mr-2" />
                              View Details
                            </Button>
                            <Button
                              size="sm"
                              className="flex-1 bg-gradient-to-r from-green-600 to-emerald-600 hover:from-green-700 hover:to-emerald-700 text-white shadow-md hover:shadow-lg transition-all"
                              onClick={() => {
                                setSelectedDeal(deal);
                                setMarketplacePrice(String(Math.round((deal.expected_deal_value || deal.deal_value_gp) * 0.1)));
                                setApproveDialogOpen(true);
                              }}
                            >
                              <CheckCircle className="h-4 w-4 mr-2" />
                              Approve Deal
                            </Button>
                            <Button
                              size="sm"
                              className="flex-1 bg-gradient-to-r from-red-600 to-rose-600 hover:from-red-700 hover:to-rose-700 text-white shadow-md hover:shadow-lg transition-all"
                              onClick={() => {
                                setSelectedDeal(deal);
                                setRejectDialogOpen(true);
                              }}
                            >
                              <XCircle className="h-4 w-4 mr-2" />
                              Reject Deal
                            </Button>
                          </div>
                        </CardContent>
                      </Card>
                    ))}
                  </div>
                ) : (
                  <div className="text-center py-16 bg-gradient-to-br from-gray-800 to-gray-900 rounded-2xl border border-amber-600/20">
                    <div className="bg-gradient-to-br from-amber-600 to-orange-600 w-20 h-20 rounded-full flex items-center justify-center mx-auto mb-4 shadow-lg">
                      <CheckCircle className="h-10 w-10 text-white" />
                    </div>
                    <h3 className="text-2xl font-bold mb-2">All Caught Up!</h3>
                    <p className="text-muted-foreground text-lg">No pending deals to review at the moment.</p>
                    <p className="text-sm text-muted-foreground mt-2">New submissions will appear here automatically.</p>
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Approved Deals Section */}
            <Card className={themeClasses.card.base}>
              <CardHeader className="border-b border-emerald-600/30 bg-gradient-to-r from-gray-800/50 to-gray-900/50">
                <div className="flex items-center gap-3">
                  <div className="bg-gradient-to-br from-emerald-600 to-green-600 p-2 rounded-lg">
                    <CheckCircle className="h-5 w-5 text-white" />
                  </div>
                  <div>
                    <CardTitle className="text-2xl text-amber-100">Approved Deals</CardTitle>
                    <CardDescription className="text-base mt-1 text-gray-300">
                      Edit and manage approved deals. Update status and handle Sales Agreement workflow.
                    </CardDescription>
                  </div>
                </div>
              </CardHeader>
              <CardContent className="pt-6">
                {approvedLeads && approvedLeads.length > 0 ? (
                  <div className="space-y-4">
                    {approvedLeads.slice(0, 5).map((deal: any) => (
                      <Card key={deal.id} className="border-l-4 border-l-emerald-500 shadow-md hover:shadow-xl transition-all duration-300 bg-gray-900 border border-emerald-600/20">
                        <CardContent className="p-6 bg-gray-900">
                          <div className="flex items-start justify-between">
                            <div>
                              <div className="flex items-center gap-3 mb-2">
                                <Building2 className="h-5 w-5 text-emerald-400" />
                                <h3 className="text-xl font-bold">{deal.company_name}</h3>
                                {deal.order_reference && (
                                  <Badge className="bg-amber-900/40 text-amber-300 border-amber-600/30">
                                    {deal.order_reference}
                                  </Badge>
                                )}
                              </div>
                              <div className="flex items-center gap-4 text-sm text-muted-foreground">
                                <span className="flex items-center gap-1">
                                  <Mail className="h-4 w-4" />
                                  {deal.contact_email}
                                </span>
                                <span className="flex items-center gap-1">
                                  <Calendar className="h-4 w-4" />
                                  {formatDate(deal.approved_at)}
                                </span>
                              </div>
                              {deal.sales_agreement_pdf_url && (
                                <Badge className="mt-2 bg-blue-900/40 text-blue-300 border-blue-600/30">
                                  <FileText className="h-3 w-3 mr-1" />
                                  Sales Agreement {deal.sales_agreement_signed ? "Signed" : "Pending"}
                                </Badge>
                              )}
                            </div>
                            <div className="flex gap-2">
                              <Button
                                size="sm"
                                variant="outline"
                                className="border-blue-600/50 text-blue-400 hover:bg-blue-600/10"
                                onClick={() => {
                                  setSelectedDealForNotes(deal);
                                  setViewNotesDialogOpen(true);
                                }}
                              >
                                <MessageSquare className="h-4 w-4 mr-2" />
                                View Notes
                              </Button>
                              <Button
                                size="sm"
                                className="bg-emerald-600 hover:bg-emerald-700 text-white"
                                onClick={() => {
                                  setSelectedDeal(deal);
                                  setEditDealDialogOpen(true);
                                }}
                              >
                                <Sparkles className="h-4 w-4 mr-2" />
                                Edit Deal
                              </Button>
                            </div>
                          </div>
                        </CardContent>
                      </Card>
                    ))}
                  </div>
                ) : (
                  <div className="text-center py-16 bg-gradient-to-br from-gray-800 to-gray-900 rounded-2xl border border-emerald-600/20">
                    <div className="bg-gradient-to-br from-emerald-600 to-green-600 w-20 h-20 rounded-full flex items-center justify-center mx-auto mb-4 shadow-lg">
                      <CheckCircle className="h-10 w-10 text-white" />
                    </div>
                    <h3 className="text-2xl font-bold mb-2 text-amber-100">No Approved Deals Yet</h3>
                    <p className="text-muted-foreground text-lg">Approved deals will appear here for editing.</p>
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          {/* User Management Tab */}
          <TabsContent value="users" className="space-y-6">
            <Card className={themeClasses.card.base}>
              <CardHeader className="border-b border-amber-600/30 bg-gradient-to-r from-gray-800/50 to-gray-900/50">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="bg-gradient-to-br from-amber-600 to-orange-600 p-2 rounded-lg">
                      <UsersIcon className="h-5 w-5 text-white" />
                    </div>
                    <div>
                      <CardTitle className="text-2xl text-amber-100">User Management</CardTitle>
                      <CardDescription className="text-base mt-1 text-gray-300">
                        Manage all users, create partner accounts, and change user roles.
                      </CardDescription>
                    </div>
                  </div>
                  <Button
                    onClick={() => setCreatePartnerDialogOpen(true)}
                    className={themeClasses.button.primary}
                  >
                    <UserPlus className="h-4 w-4 mr-2" />
                    Create Partner
                  </Button>
                </div>
              </CardHeader>
              <CardContent className="pt-6">
                {participants && participants.length > 0 ? (
                  <div className="overflow-x-auto rounded-lg border border-amber-600/20">
                    <table className="w-full">
                      <thead className="bg-gradient-to-r from-gray-800/50 to-gray-900/50 border-b border-amber-600/30">
                        <tr>
                          <th className="px-6 py-4 text-left text-xs font-semibold text-amber-300 uppercase tracking-wider">
                            User
                          </th>
                          <th className="px-6 py-4 text-left text-xs font-semibold text-amber-300 uppercase tracking-wider">
                            Role
                          </th>
                          <th className="px-6 py-4 text-left text-xs font-semibold text-amber-300 uppercase tracking-wider">
                            Email Verified
                          </th>
                          <th className="px-6 py-4 text-left text-xs font-semibold text-amber-300 uppercase tracking-wider">
                            Joined
                          </th>
                          <th className="px-6 py-4 text-left text-xs font-semibold text-amber-300 uppercase tracking-wider">
                            Actions
                          </th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-amber-600/20 bg-gray-900">
                        {participants.map((user) => (
                          <tr key={user.id} className="hover:bg-amber-900/10 transition-colors">
                            <td className="px-6 py-4">
                              <div className="flex items-center gap-3">
                                <div className="bg-gradient-to-br from-amber-600 to-orange-600 w-10 h-10 rounded-full flex items-center justify-center text-white font-semibold shadow-md">
                                  {user.full_name?.charAt(0).toUpperCase()}
                                </div>
                                <div>
                                  <p className="font-semibold text-gray-100">{user.full_name}</p>
                                  <p className="text-sm text-muted-foreground flex items-center gap-1">
                                    <Mail className="h-3 w-3" />
                                    {user.email}
                                  </p>
                                </div>
                              </div>
                            </td>
                            <td className="px-6 py-4">
                              <Select
                                value={user.user_role || "user"}
                                onValueChange={(role) => {
                                  if (confirm(`Change ${user.full_name}'s role to ${role}?`)) {
                                    changeRoleMutation.mutate({
                                      participantId: user.id,
                                      user_role: role,
                                    });
                                  }
                                }}
                              >
                                <SelectTrigger className="w-32 bg-gray-800 border-amber-600/30">
                                  <SelectValue />
                                </SelectTrigger>
                                <SelectContent>
                                  <SelectItem value="user">User</SelectItem>
                                  <SelectItem value="partner">Partner</SelectItem>
                                  <SelectItem value="admin">Admin</SelectItem>
                                </SelectContent>
                              </Select>
                            </td>
                            <td className="px-6 py-4">
                              {user.email_verified ? (
                                <Badge className="bg-gradient-to-r from-green-100 to-emerald-100 text-green-800 dark:from-green-900/40 dark:to-emerald-900/40 dark:text-green-300 border-green-200 dark:border-green-800">
                                  <CheckCircle className="h-3 w-3 mr-1" />
                                  Verified
                                </Badge>
                              ) : (
                                <Badge className="bg-gradient-to-r from-yellow-100 to-orange-100 text-yellow-800 dark:from-yellow-900/40 dark:to-orange-900/40 dark:text-yellow-300 border-yellow-200 dark:border-yellow-800">
                                  <AlertTriangle className="h-3 w-3 mr-1" />
                                  Pending
                                </Badge>
                              )}
                            </td>
                            <td className="px-6 py-4">
                              <div className="flex items-center gap-1 text-sm text-muted-foreground">
                                <Calendar className="h-3 w-3" />
                                {user.date_joined ? formatDate(user.date_joined) : "N/A"}
                              </div>
                            </td>
                            <td className="px-6 py-4">
                              <Button
                                size="sm"
                                className="bg-gradient-to-r from-red-600 to-rose-600 hover:from-red-700 hover:to-rose-700 text-white shadow-sm hover:shadow-md transition-all"
                                onClick={() => {
                                  setSelectedUser(user);
                                  setDeleteUserDialogOpen(true);
                                }}
                              >
                                <Trash2 className="h-4 w-4 mr-1" />
                                Delete
                              </Button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                ) : (
                  <div className="text-center py-16 bg-gradient-to-br from-gray-800 to-gray-900 rounded-2xl border border-amber-600/20">
                    <div className="bg-gradient-to-br from-amber-600 to-orange-600 w-20 h-20 rounded-full flex items-center justify-center mx-auto mb-4 shadow-lg">
                      <UsersIcon className="h-10 w-10 text-white" />
                    </div>
                    <h3 className="text-2xl font-bold mb-2">No Users Found</h3>
                    <p className="text-muted-foreground text-lg">Start by creating a partner account.</p>
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          {/* Bounty Management Tab */}
          <TabsContent value="orders" className="space-y-6">
            <Card className={themeClasses.card.base}>
              <CardHeader className="border-b border-amber-600/30 bg-gradient-to-r from-gray-800/50 to-gray-900/50">
                <div className="flex items-center gap-3">
                  <div className="bg-gradient-to-br from-amber-600 to-orange-600 p-2 rounded-lg">
                    <Package className="h-5 w-5 text-white" />
                  </div>
                  <div>
                    <CardTitle className="text-2xl text-amber-100">Bounty Management</CardTitle>
                    <CardDescription className="text-base mt-1 text-gray-300">
                      View and manage all bounties placed by partners through the marketplace.
                    </CardDescription>
                  </div>
                </div>
              </CardHeader>
              <CardContent className="pt-6">
                {activeOrders && activeOrders.length > 0 ? (
                  <div className="space-y-4">
                    {activeOrders.map((order: any) => (
                      <Card key={order.id} className="border-l-4 border-l-amber-500 shadow-md hover:shadow-xl transition-all duration-300 bg-gray-900 border border-amber-600/20">
                        <CardContent className="p-6 bg-gray-900">
                          <div className="flex items-start justify-between mb-4">
                            <div className="flex-1">
                              <div className="flex items-center gap-3 mb-3">
                                <div className="bg-gradient-to-br from-amber-600 to-orange-600 p-2 rounded-lg">
                                  <Package className="h-5 w-5 text-white" />
                                </div>
                                <h3 className="text-xl font-bold">Bounty #{order.id}</h3>
                                {getOrderStatusBadge(order.order_status)}
                              </div>
                              <div className="flex items-center gap-2 text-sm text-muted-foreground">
                                <Calendar className="h-4 w-4" />
                                <span>Placed on {formatDate(order.order_date)}</span>
                              </div>
                            </div>
                            <div className="text-right bg-orange-900/20 p-4 rounded-lg border border-orange-600/30">
                              <p className="text-sm font-medium text-orange-300 mb-1">Total Amount</p>
                              <p className="text-3xl font-bold text-orange-400">
                                {formatCurrency(order.total_amount)}
                              </p>
                            </div>
                          </div>

                          {order.admin_notes && (
                            <div className="mb-4 p-4 bg-gradient-to-r from-amber-900/20 to-orange-900/20 rounded-lg border border-amber-600/30">
                              <div className="flex items-center gap-2 mb-2">
                                <FileText className="h-4 w-4 text-amber-400" />
                                <p className="text-sm font-semibold text-amber-300">Admin Notes</p>
                              </div>
                              <p className="text-sm">{order.admin_notes}</p>
                            </div>
                          )}

                          <div className="flex gap-2">
                            <Button
                              size="sm"
                              className={themeClasses.button.primary}
                              onClick={() => {
                                setSelectedOrder(order);
                                setNewOrderStatus(order.order_status);
                                setOrderStatusDialogOpen(true);
                              }}
                            >
                              <TrendingUp className="h-4 w-4 mr-2" />
                              Update Status
                            </Button>
                            <Button
                              size="sm"
                              className="bg-emerald-600 hover:bg-emerald-700 text-white"
                              onClick={() => {
                                updateOrderStatusMutation.mutate({ 
                                  orderId: order.id, 
                                  order_status: "Completed",
                                  is_processed: true 
                                });
                              }}
                            >
                              <CheckCircle className="h-4 w-4 mr-2" />
                              Mark as Processed
                            </Button>
                          </div>
                        </CardContent>
                      </Card>
                    ))}
                  </div>
                ) : (
                  <div className="text-center py-16 bg-gradient-to-br from-gray-800 to-gray-900 rounded-2xl border border-amber-600/20">
                    <div className="bg-gradient-to-br from-amber-600 to-orange-600 w-20 h-20 rounded-full flex items-center justify-center mx-auto mb-4 shadow-lg">
                      <Package className="h-10 w-10 text-white" />
                    </div>
                    <h3 className="text-2xl font-bold mb-2">No Bounties Yet</h3>
                    <p className="text-muted-foreground text-lg">Bounties will appear here once partners start purchasing.</p>
                    <p className="text-sm text-muted-foreground mt-2">Check back soon!</p>
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          {/* Processed Bounties Tab */}
          <TabsContent value="processed" className="space-y-6">
            <Card className={themeClasses.card.base}>
              <CardHeader className="border-b border-amber-600/30 bg-gradient-to-r from-gray-800/50 to-gray-900/50">
                <div className="flex items-center gap-3">
                  <div className="bg-gradient-to-br from-emerald-600 to-green-600 p-2 rounded-lg">
                    <Trophy className="h-5 w-5 text-white" />
                  </div>
                  <div>
                    <CardTitle className="text-2xl text-amber-100">Processed Bounties</CardTitle>
                    <CardDescription className="text-base mt-1 text-gray-300">
                      View all completed and processed bounty entries.
                    </CardDescription>
                  </div>
                </div>
              </CardHeader>
              <CardContent className="pt-6">
                {processedOrders && processedOrders.length > 0 ? (
                  <div className="space-y-4">
                    {processedOrders.map((order: any) => (
                      <Card key={order.id} className="border-l-4 border-l-emerald-500 shadow-md hover:shadow-xl transition-all duration-300 bg-gray-900 border border-emerald-600/20">
                        <CardContent className="p-6 bg-gray-900">
                          <div className="flex items-start justify-between mb-4">
                            <div className="flex-1">
                              <div className="flex items-center gap-3 mb-3">
                                <div className="bg-gradient-to-br from-emerald-600 to-green-600 p-2 rounded-lg">
                                  <Trophy className="h-5 w-5 text-white" />
                                </div>
                                <h3 className="text-xl font-bold">Bounty #{order.id}</h3>
                                <Badge className="bg-emerald-900/40 text-emerald-300 border-emerald-600/30">Processed</Badge>
                              </div>
                              <div className="flex items-center gap-2 text-sm text-muted-foreground">
                                <Calendar className="h-4 w-4" />
                                <span>Completed on {formatDate(order.processed_at || order.updated_at)}</span>
                              </div>
                            </div>
                            <div className="text-right bg-emerald-900/20 p-4 rounded-lg border border-emerald-600/30">
                              <p className="text-sm font-medium text-emerald-300 mb-1">Total Amount</p>
                              <p className="text-3xl font-bold text-emerald-400">
                                {formatCurrency(order.total_amount)}
                              </p>
                            </div>
                          </div>

                          {order.admin_notes && (
                            <div className="mb-4 p-4 bg-gradient-to-r from-emerald-900/20 to-green-900/20 rounded-lg border border-emerald-600/30">
                              <div className="flex items-center gap-2 mb-2">
                                <FileText className="h-4 w-4 text-emerald-400" />
                                <p className="text-sm font-semibold text-emerald-300">Admin Notes</p>
                              </div>
                              <p className="text-sm">{order.admin_notes}</p>
                            </div>
                          )}
                        </CardContent>
                      </Card>
                    ))}
                  </div>
                ) : (
                  <div className="text-center py-16 bg-gradient-to-br from-gray-800 to-gray-900 rounded-2xl border border-emerald-600/20">
                    <div className="bg-gradient-to-br from-emerald-600 to-green-600 w-20 h-20 rounded-full flex items-center justify-center mx-auto mb-4 shadow-lg">
                      <Trophy className="h-10 w-10 text-white" />
                    </div>
                    <h3 className="text-2xl font-bold mb-2 text-amber-100">No Processed Bounties Yet</h3>
                    <p className="text-muted-foreground text-lg">Processed bounties will appear here.</p>
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>

      {/* Approve Deal Dialog */}
      <Dialog open={approveDialogOpen} onOpenChange={setApproveDialogOpen}>
        <DialogContent className={`sm:max-w-lg ${themeClasses.dialog.content}`}>
          <DialogHeader className="space-y-3">
            <div className="flex items-center gap-3">
              <div className="bg-gradient-to-br from-green-500 to-emerald-500 p-3 rounded-xl">
                <CheckCircle className="h-6 w-6 text-white" />
              </div>
              <div>
                <DialogTitle className={themeClasses.dialog.title}>Approve Deal</DialogTitle>
                <DialogDescription className={themeClasses.dialog.description}>
                  Approve this deal and set the marketplace price for partners to purchase.
                </DialogDescription>
              </div>
            </div>
          </DialogHeader>
          {selectedDeal && (
            <div className="space-y-4">
              <div className="p-4 bg-gradient-to-r from-amber-900/20 to-orange-900/20 rounded-lg border border-amber-600/30">
                <div className="flex items-center gap-2 mb-2">
                  <Building2 className="h-5 w-5 text-amber-400" />
                  <p className="font-bold text-lg text-amber-100">{selectedDeal.company_name}</p>
                </div>
                <div className="flex items-center gap-2 text-sm">
                  <TrendingUp className="h-4 w-4 text-orange-400" />
                  <span className="text-muted-foreground">Expected Value:</span>
                  <span className="font-semibold text-orange-400">
                    {formatCurrency(selectedDeal.expected_deal_value || selectedDeal.deal_value_gp)}
                  </span>
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="marketplace-price" className="text-base font-semibold">Marketplace Price *</Label>
                <Input
                  id="marketplace-price"
                  type="number"
                  placeholder="Enter marketplace price (e.g., 10000)"
                  value={marketplacePrice}
                  onChange={(e) => setMarketplacePrice(e.target.value)}
                  className="h-12 text-lg bg-gray-800 border-amber-600/30 focus:border-amber-500"
                />
                
              </div>

              <div className="space-y-2">
                <Label htmlFor="approval-notes" className="text-base font-semibold">Admin Notes (Optional)</Label>
                <Textarea
                  id="approval-notes"
                  placeholder="Add any notes about this approval..."
                  value={approvalNotes}
                  onChange={(e) => setApprovalNotes(e.target.value)}
                  rows={3}
                  className="resize-none bg-gray-800 border-amber-600/30 focus:border-amber-500"
                />
              </div>
            </div>
          )}
          <DialogFooter className="gap-2">
            <Button variant="outline" onClick={() => setApproveDialogOpen(false)} className="flex-1">
              Cancel
            </Button>
            <Button
              className="flex-1 bg-gradient-to-r from-green-600 to-emerald-600 hover:from-green-700 hover:to-emerald-700 text-white shadow-md hover:shadow-lg transition-all"
              onClick={() => {
                if (selectedDeal && marketplacePrice) {
                  approveDealMutation.mutate({
                    leadId: selectedDeal.id,
                    admin_notes: approvalNotes || undefined,
                    marketplace_price: parseFloat(marketplacePrice),
                  });
                }
              }}
              disabled={!marketplacePrice || approveDealMutation.isPending}
            >
              {approveDealMutation.isPending ? (
                <>
                  <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                  Approving...
                </>
              ) : (
                <>
                  <CheckCircle className="h-4 w-4 mr-2" />
                  Approve Deal
                </>
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Reject Deal Dialog */}
      <Dialog open={rejectDialogOpen} onOpenChange={setRejectDialogOpen}>
        <DialogContent className={`sm:max-w-lg ${themeClasses.dialog.content}`}>
          <DialogHeader className="space-y-3">
            <div className="flex items-center gap-3">
              <div className="bg-gradient-to-br from-red-500 to-rose-500 p-3 rounded-xl">
                <XCircle className="h-6 w-6 text-white" />
              </div>
              <div>
                <DialogTitle className={themeClasses.dialog.title}>Reject Deal</DialogTitle>
                <DialogDescription className={themeClasses.dialog.description}>
                  Provide a reason for rejecting this deal. The user will be notified.
                </DialogDescription>
              </div>
            </div>
          </DialogHeader>
          {selectedDeal && (
            <div className="space-y-4">
              <div className="p-4 bg-gray-800 rounded-lg border border-amber-600/30">
                <p className="font-semibold">{selectedDeal.company_name}</p>
                <p className="text-sm text-muted-foreground">by {selectedDeal.participant?.full_name}</p>
              </div>

              <div className="space-y-2">
                <Label htmlFor="rejection-reason">Rejection Reason *</Label>
                <Textarea
                  id="rejection-reason"
                  placeholder="Explain why this deal is being rejected..."
                  value={rejectionReason}
                  onChange={(e) => setRejectionReason(e.target.value)}
                  rows={4}
                  required
                  className="bg-gray-800 border-amber-600/30 focus:border-amber-500"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="rejection-notes">Additional Notes (Optional)</Label>
                <Textarea
                  id="rejection-notes"
                  placeholder="Add any internal notes..."
                  value={approvalNotes}
                  onChange={(e) => setApprovalNotes(e.target.value)}
                  rows={2}
                  className="bg-gray-800 border-amber-600/30 focus:border-amber-500"
                />
              </div>
            </div>
          )}
          <DialogFooter>
            <Button variant="outline" onClick={() => setRejectDialogOpen(false)}>
              Cancel
            </Button>
            <Button
              variant="destructive"
              onClick={() => {
                if (selectedDeal && rejectionReason.trim()) {
                  rejectDealMutation.mutate({
                    leadId: selectedDeal.id,
                    rejection_reason: rejectionReason,
                    admin_notes: approvalNotes || undefined,
                  });
                }
              }}
              disabled={!rejectionReason.trim() || rejectDealMutation.isPending}
            >
              {rejectDealMutation.isPending ? "Rejecting..." : "Reject Deal"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* View Deal Details Dialog */}
      <Dialog open={viewDealDialogOpen} onOpenChange={setViewDealDialogOpen}>
        <DialogContent className={`max-w-2xl ${themeClasses.dialog.content}`}>
          <DialogHeader>
            <DialogTitle className={themeClasses.dialog.title}>Deal Details</DialogTitle>
          </DialogHeader>
          {selectedDeal && (
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <p className="text-sm text-muted-foreground">Company</p>
                  <p className="font-semibold">{selectedDeal.company_name}</p>
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">Expected Value</p>
                  <p className="font-semibold text-orange-400">
                    {formatCurrency(selectedDeal.expected_deal_value || selectedDeal.deal_value_gp)}
                  </p>
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">Contact</p>
                  <p className="font-semibold">{selectedDeal.contact_name}</p>
                  <p className="text-sm text-muted-foreground">{selectedDeal.contact_email}</p>
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">Submitted By</p>
                  <p className="font-semibold">{selectedDeal.participant?.full_name}</p>
                  <p className="text-sm text-muted-foreground">{selectedDeal.participant?.email}</p>
                </div>
              </div>

              {selectedDeal.deal_description && (
                <div>
                  <p className="text-sm text-muted-foreground mb-2">Description</p>
                  <p className="text-sm p-3 bg-gray-800 rounded-lg border border-amber-600/30">{selectedDeal.deal_description}</p>
                </div>
              )}

              {selectedDeal.document_url && (
                <div>
                  <p className="text-sm text-muted-foreground mb-2">Supporting Document</p>
                  <Button variant="outline" size="sm" asChild className="border-amber-600/30 hover:bg-amber-900/20">
                    <a href={selectedDeal.document_url} target="_blank" rel="noopener noreferrer">
                      View Document
                    </a>
                  </Button>
                </div>
              )}
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* Create Partner Dialog */}
      <Dialog open={createPartnerDialogOpen} onOpenChange={setCreatePartnerDialogOpen}>
        <DialogContent className={themeClasses.dialog.content}>
          <DialogHeader>
            <DialogTitle className={themeClasses.dialog.title}>Create Partner Account</DialogTitle>
            <DialogDescription className={themeClasses.dialog.description}>
              Create a new partner user who can access the marketplace and place orders.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="partner-name">Full Name *</Label>
              <Input
                id="partner-name"
                placeholder="Enter full name"
                value={partnerForm.full_name}
                onChange={(e) => setPartnerForm({ ...partnerForm, full_name: e.target.value })}
                className="bg-gray-800 border-amber-600/30 focus:border-amber-500"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="partner-email">Email *</Label>
              <Input
                id="partner-email"
                type="email"
                placeholder="partner@example.com"
                value={partnerForm.email}
                onChange={(e) => setPartnerForm({ ...partnerForm, email: e.target.value })}
                className="bg-gray-800 border-amber-600/30 focus:border-amber-500"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="partner-phone">Phone (Optional)</Label>
              <Input
                id="partner-phone"
                type="tel"
                placeholder="+27 XXX XXX XXXX"
                value={partnerForm.phone}
                onChange={(e) => setPartnerForm({ ...partnerForm, phone: e.target.value })}
                className="bg-gray-800 border-amber-600/30 focus:border-amber-500"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="partner-password">Password *</Label>
              <Input
                id="partner-password"
                type="password"
                placeholder="Enter password"
                value={partnerForm.password}
                onChange={(e) => setPartnerForm({ ...partnerForm, password: e.target.value })}
                className="bg-gray-800 border-amber-600/30 focus:border-amber-500"
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setCreatePartnerDialogOpen(false)} className="border-amber-600/30">
              Cancel
            </Button>
            <Button
              onClick={() => {
                if (partnerForm.full_name && partnerForm.email && partnerForm.password) {
                  createPartnerMutation.mutate(partnerForm);
                }
              }}
              disabled={!partnerForm.full_name || !partnerForm.email || !partnerForm.password || createPartnerMutation.isPending}
              className={themeClasses.button.primary}
            >
              {createPartnerMutation.isPending ? "Creating..." : "Create Partner"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Delete User Dialog */}
      <Dialog open={deleteUserDialogOpen} onOpenChange={setDeleteUserDialogOpen}>
        <DialogContent className={themeClasses.dialog.content}>
          <DialogHeader>
            <DialogTitle className={themeClasses.dialog.title}>Delete User</DialogTitle>
            <DialogDescription className={themeClasses.dialog.description}>
              Are you sure you want to delete this user? This action cannot be undone.
            </DialogDescription>
          </DialogHeader>
          {selectedUser && (
            <div className="p-4 bg-gray-800 rounded-lg border border-amber-600/30">
              <p className="font-semibold">{selectedUser.full_name}</p>
              <p className="text-sm text-muted-foreground">{selectedUser.email}</p>
              <p className="text-sm text-muted-foreground mt-2">
                Role: {selectedUser.user_role || "user"}
              </p>
            </div>
          )}
          <DialogFooter>
            <Button variant="outline" onClick={() => setDeleteUserDialogOpen(false)} className="border-amber-600/30">
              Cancel
            </Button>
            <Button
              variant="destructive"
              onClick={() => {
                if (selectedUser) {
                  deleteParticipantMutation.mutate(selectedUser.id);
                }
              }}
              disabled={deleteParticipantMutation.isPending}
            >
              {deleteParticipantMutation.isPending ? "Deleting..." : "Delete User"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Update Bounty Status Dialog */}
      <Dialog open={orderStatusDialogOpen} onOpenChange={setOrderStatusDialogOpen}>
        <DialogContent className={themeClasses.dialog.content}>
          <DialogHeader>
            <DialogTitle className={themeClasses.dialog.title}>Update Bounty Status</DialogTitle>
            <DialogDescription className={themeClasses.dialog.description}>
              Change the bounty status and add notes about the update.
            </DialogDescription>
          </DialogHeader>
          {selectedOrder && (
            <div className="space-y-4">
              <div className="p-4 bg-gray-800 rounded-lg border border-amber-600/30">
                <p className="font-semibold">Bounty #{selectedOrder.id}</p>
                <p className="text-sm text-muted-foreground">
                  Current Status: {selectedOrder.order_status}
                </p>
                <p className="text-sm text-muted-foreground">
                  Amount: {formatCurrency(selectedOrder.total_amount)}
                </p>
              </div>

              <div className="space-y-2">
                <Label htmlFor="order-status">New Status *</Label>
                <Select value={newOrderStatus} onValueChange={setNewOrderStatus}>
                  <SelectTrigger className="bg-gray-800 border-amber-600/30">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="Pending">Pending</SelectItem>
                    <SelectItem value="Sales Agreement">Sales Agreement</SelectItem>
                    <SelectItem value="Deal Close">Deal Close</SelectItem>
                    <SelectItem value="End Client Payment">End Client Payment</SelectItem>
                    <SelectItem value="Bounty Payment">Bounty Payment</SelectItem>
                    <SelectItem value="Completed">Completed</SelectItem>
                    <SelectItem value="Cancelled">Cancelled</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label htmlFor="order-admin-notes">Admin Notes (Optional)</Label>
                <Textarea
                  id="order-admin-notes"
                  placeholder="Add notes about this status update..."
                  value={orderAdminNotes}
                  onChange={(e) => setOrderAdminNotes(e.target.value)}
                  rows={3}
                  className="bg-gray-800 border-amber-600/30 focus:border-amber-500"
                />
              </div>
            </div>
          )}
          <DialogFooter>
            <Button variant="outline" onClick={() => setOrderStatusDialogOpen(false)} className="border-amber-600/30">
              Cancel
            </Button>
            <Button
              onClick={() => {
                if (selectedOrder && newOrderStatus) {
                  updateOrderStatusMutation.mutate({
                    orderId: selectedOrder.id,
                    order_status: newOrderStatus,
                    admin_notes: orderAdminNotes || undefined,
                  });
                }
              }}
              disabled={!newOrderStatus || updateOrderStatusMutation.isPending}
              className={themeClasses.button.primary}
            >
              {updateOrderStatusMutation.isPending ? "Updating..." : "Update Status"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Edit Approved Deal Dialog */}
      <Dialog open={editDealDialogOpen} onOpenChange={setEditDealDialogOpen}>
        <DialogContent className={`sm:max-w-2xl ${themeClasses.dialog.content}`}>
          <DialogHeader>
            <DialogTitle className={themeClasses.dialog.title}>Edit Approved Deal</DialogTitle>
            <DialogDescription className={themeClasses.dialog.description}>
              Update deal information and manage Sales Agreement workflow.
            </DialogDescription>
          </DialogHeader>
          {selectedDeal && (
            <div className="space-y-4">
              <div className="p-4 bg-gray-800 rounded-lg border border-amber-600/30">
                <p className="font-semibold text-lg">{selectedDeal.company_name}</p>
                <p className="text-sm text-muted-foreground">
                  Order: {selectedDeal.order_reference || "N/A"}
                </p>
              </div>

              <div className="space-y-2">
                <Label htmlFor="edit-status">Deal Status</Label>
                <Select 
                  value={selectedDeal.status || "New"} 
                  onValueChange={(value) => setSelectedDeal({...selectedDeal, status: value as any})}
                >
                  <SelectTrigger className="bg-gray-800 border-amber-600/30">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="New">New</SelectItem>
                    <SelectItem value="Docs Signed">Docs Signed</SelectItem>
                    <SelectItem value="Meeting Booked">Meeting Booked</SelectItem>
                    <SelectItem value="Deal Won">Deal Won</SelectItem>
                    <SelectItem value="Deal Lost">Deal Lost</SelectItem>
                    <SelectItem value="Commission Paid">Commission Paid</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              {selectedDeal.status === "Docs Signed" && (
                <div className="space-y-4 p-4 bg-blue-900/20 rounded-lg border border-blue-600/30">
                  <h4 className="font-semibold text-blue-300">Sales Agreement Workflow</h4>
                  
                  <div className="space-y-2">
                    <Label htmlFor="sales-agreement-upload">Upload Sales Agreement PDF</Label>
                    <Input
                      id="sales-agreement-upload"
                      type="file"
                      accept=".pdf"
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (file) {
                          // Store the file temporarily for upload
                          (selectedDeal as any).salesAgreementFile = file;
                        }
                      }}
                      className="bg-gray-800 border-amber-600/30"
                    />
                    <p className="text-xs text-muted-foreground">
                      Upload PDF for end user digital signature
                    </p>
                  </div>

                  {selectedDeal.sales_agreement_pdf_url && (
                    <div className="p-3 bg-gray-800 rounded border border-amber-600/30">
                      <p className="text-sm">
                        <FileText className="inline h-4 w-4 mr-1" />
                        Sales Agreement uploaded
                      </p>
                      {selectedDeal.sales_agreement_signed && selectedDeal.sales_agreement_signed_at && (
                        <Badge className="mt-2 bg-green-900/40 text-green-300">
                          <CheckCircle className="h-3 w-3 mr-1" />
                          Signed on {formatDate(selectedDeal.sales_agreement_signed_at)}
                        </Badge>
                      )}
                    </div>
                  )}
                </div>
              )}

              <div className="space-y-2">
                <Label htmlFor="edit-admin-notes">Admin Notes</Label>
                <Textarea
                  id="edit-admin-notes"
                  value={selectedDeal.admin_notes || ""}
                  onChange={(e) => setSelectedDeal({...selectedDeal, admin_notes: e.target.value})}
                  rows={3}
                  className="bg-gray-800 border-amber-600/30 focus:border-amber-500"
                />
              </div>
            </div>
          )}
          <DialogFooter>
            <Button variant="outline" onClick={() => setEditDealDialogOpen(false)} className="border-amber-600/30">
              Cancel
            </Button>
            <Button
              onClick={() => {
                if (selectedDeal) {
                  const salesAgreementFile = (selectedDeal as any).salesAgreementFile;
                  editDealMutation.mutate({
                    leadId: selectedDeal.id,
                    updates: {
                      status: selectedDeal.status,
                      admin_notes: selectedDeal.admin_notes,
                    },
                    salesAgreementFile,
                  });
                }
              }}
              disabled={editDealMutation.isPending}
              className={themeClasses.button.primary}
            >
              {editDealMutation.isPending ? "Saving..." : "Save Changes"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* View Partner Notes Dialog */}
      <Dialog open={viewNotesDialogOpen} onOpenChange={setViewNotesDialogOpen}>
        <DialogContent className={`${themeClasses.dialog.content} max-w-2xl`}>
          <DialogHeader>
            <div className="flex items-center gap-3">
              <div className="bg-gradient-to-br from-blue-600 to-indigo-600 p-3 rounded-xl">
                <MessageSquare className="h-6 w-6 text-white" />
              </div>
              <div>
                <DialogTitle className={themeClasses.dialog.title}>Partner Internal Notes</DialogTitle>
                <DialogDescription className={themeClasses.dialog.description}>
                  Notes added by partners for this deal
                </DialogDescription>
              </div>
            </div>
          </DialogHeader>
          {selectedDealForNotes && (
            <div className="space-y-4">
              <div className="p-4 bg-gray-800 rounded-lg border border-amber-600/30">
                <p className="font-semibold text-lg">{selectedDealForNotes.company_name}</p>
                <p className="text-sm text-muted-foreground">
                  Order: {selectedDealForNotes.order_reference || "N/A"}
                </p>
              </div>

              {dealNotes && dealNotes.length > 0 ? (
                <div className="space-y-3 max-h-96 overflow-y-auto">
                  {dealNotes.map((note: any) => (
                    <div key={note.id} className="p-4 bg-gradient-to-r from-blue-900/20 to-indigo-900/20 rounded-lg border border-blue-600/30">
                      <div className="flex items-start justify-between mb-2">
                        <div className="flex items-center gap-2">
                          <div className="w-8 h-8 bg-gradient-to-br from-blue-600 to-indigo-600 rounded-full flex items-center justify-center text-white text-sm font-bold">
                            {note.participant?.full_name?.charAt(0) || "P"}
                          </div>
                          <div>
                            <p className="font-semibold text-sm text-blue-300">
                              {note.participant?.full_name || "Partner"}
                            </p>
                            <p className="text-xs text-gray-400">
                              {new Date(note.created_at).toLocaleString()}
                            </p>
                          </div>
                        </div>
                        <Badge className="bg-blue-900/40 text-blue-300 border-blue-600/30">
                          {note.participant?.user_role || "Partner"}
                        </Badge>
                      </div>
                      <p className="text-sm text-gray-300 pl-10">{note.note}</p>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-center py-12 bg-gradient-to-br from-gray-800 to-gray-900 rounded-lg border border-blue-600/20">
                  <MessageSquare className="h-12 w-12 text-blue-500 mx-auto mb-3" />
                  <p className="text-gray-300 font-medium">No notes yet</p>
                  <p className="text-sm text-gray-400 mt-1">Partners haven't added any internal notes for this deal.</p>
                </div>
              )}
            </div>
          )}
          <DialogFooter>
            <Button 
              onClick={() => setViewNotesDialogOpen(false)}
              className={themeClasses.button.primary}
            >
              Close
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
