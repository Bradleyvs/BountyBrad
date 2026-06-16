import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { useAuth } from "@/hooks/use-auth";
import { useLocation } from "wouter";
import { apiRequest, queryClient } from "@/lib/queryClient";
import Navigation from "@/components/Navigation";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogDescription } from "@/components/ui/dialog";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { insertLeadSchema } from "@shared/schema";
import { useToast } from "@/hooks/use-toast";
import { z } from "zod";
import { 
  Handshake, 
  Trophy, 
  Coins, 
  Clock,
  Eye,
  Plus,
  XCircle,
  TrendingUp,
  Sparkles,
  ArrowRight,
  CheckCircle2,
  Calendar as CalendarIcon,
  Mail,
  Phone,
  Building2,
  FileText,
  Users,
  PenTool,
  AlertCircle
} from "lucide-react";
import type { ParticipantStats, Lead, InsertLead, LeadNote} from "@shared/schema";
import { themeClasses } from "@/lib/theme";
import ESignatureModal from "@/components/ESignatureModal";

const dealFormSchema = insertLeadSchema.extend({
  expected_deal_value: z.coerce.number().positive("Expected deal value must be greater than 0"),
});

type DealFormData = z.infer<typeof dealFormSchema>;

export default function Dashboard() {
  const { user } = useAuth();
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const participantId = user?.id || 1;
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [selectedLead, setSelectedLead] = useState<Lead | null>(null);
  const [newNote, setNewNote] = useState("");
  const [uploadedFile, setUploadedFile] = useState<File | null>(null);
  const [uploadedFileUrl, setUploadedFileUrl] = useState<string>("");
  const [editingLeadId, setEditingLeadId] = useState<number | null>(null);
  const [signatureDialogOpen, setSignatureDialogOpen] = useState(false);
  const [leadToSign, setLeadToSign] = useState<Lead | null>(null);

  const { data: stats, isLoading: statsLoading } = useQuery<ParticipantStats>({
    queryKey: ["/api/stats/participant", participantId],
  });

  // Fetch pending signatures
  const { data: pendingSignatures, isLoading: signaturesLoading } = useQuery<Lead[]>({
    queryKey: ["/api/signatures/pending"],
  });

  // Debug logging for pending signatures
  console.log("Pending Signatures:", pendingSignatures);
  console.log("Signatures Loading:", signaturesLoading);

  const { data: leads, isLoading: leadsLoading } = useQuery<Lead[]>({
    queryKey: ["/api/participants", participantId, "leads"],
  });

  const { data: notes, isLoading: notesLoading } = useQuery<LeadNote[]>({
    queryKey: ["/api/leads", selectedLead?.id, "notes"],
    enabled: !!selectedLead,
  });

  const dealForm = useForm<DealFormData>({
    resolver: zodResolver(dealFormSchema),
    defaultValues: {
      company_name: "",
      contact_name: "",
      contact_email: "",
      contact_phone: "",
      deal_value_gp: 0,
      expected_deal_value: 0,
      deal_description: "",
    },
  });

  const uploadDocumentMutation = useMutation({
    mutationFn: async (file: File) => {
      const formData = new FormData();
      formData.append("file", file);
      const res = await apiRequest("POST", "/api/upload/document", formData);
      if (!res.ok) {
        throw new Error("Failed to upload document");
      }
      return res.json();
    },
    onSuccess: (data) => {
      setUploadedFileUrl(data.url);
      toast({
        title: "Document Uploaded",
        description: "Your document has been uploaded successfully",
      });
    },
    onError: () => {
      toast({
        title: "Upload Failed",
        description: "Failed to upload document. Please try again.",
        variant: "destructive",
      });
    },
  });

  const createDealMutation = useMutation({
    mutationFn: async (data: DealFormData & { document_url?: string }) => {
      const res = await apiRequest("POST", "/api/leads", data);
      if (!res.ok) {
        throw new Error("Failed to create deal");
      }
      return res.json();
    },
    onSuccess: (lead) => {
      queryClient.invalidateQueries({ queryKey: ["/api/participants", participantId, "leads"] });
      queryClient.invalidateQueries({ queryKey: ["/api/stats/participant", participantId] });
      toast({
        title: "Deal Submitted",
        description: "Your deal has been successfully submitted",
      });
      setIsDialogOpen(false);
      dealForm.reset();
      setUploadedFile(null);
      setUploadedFileUrl("");
      setLocation(`/booking/${lead.id}`);
    },
    onError: () => {
      toast({
        title: "Error",
        description: "Failed to submit deal. Please try again.",
        variant: "destructive",
      });
    },
  });

  const updateDealMutation = useMutation({
    mutationFn: async ({ id, data }: { id: number; data: DealFormData & { document_url?: string; resubmit?: boolean } }) => {
      const res = await apiRequest("PATCH", `/api/leads/${id}`, data);
      if (!res.ok) {
        throw new Error("Failed to update deal");
      }
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/participants", participantId, "leads"] });
      queryClient.invalidateQueries({ queryKey: ["/api/stats/participant", participantId] });
      toast({
        title: "Deal Resubmitted",
        description: "Your deal has been resubmitted for admin review",
      });
      setIsDialogOpen(false);
      setEditingLeadId(null);
      dealForm.reset();
      setUploadedFile(null);
      setUploadedFileUrl("");
    },
    onError: () => {
      toast({
        title: "Error",
        description: "Failed to update deal. Please try again.",
        variant: "destructive",
      });
    },
  });

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      // Validate file size (5MB)
      if (file.size > 5 * 1024 * 1024) {
        toast({
          title: "File Too Large",
          description: "File size must be less than 5MB",
          variant: "destructive",
        });
        return;
      }
      
      // Validate file type
      const allowedTypes = [
        'application/pdf',
        'application/msword',
        'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
        'image/jpeg',
        'image/jpg',
        'image/png',
        'image/gif'
      ];
      
      if (!allowedTypes.includes(file.type)) {
        toast({
          title: "Invalid File Type",
          description: "Only PDF, Word documents, and images are allowed",
          variant: "destructive",
        });
        return;
      }
      
      setUploadedFile(file);
      uploadDocumentMutation.mutate(file);
    }
  };

  const signAgreementMutation = useMutation({
    mutationFn: async ({ leadId, signature_data }: { leadId: number; signature_data: string }) => {
      const res = await apiRequest("POST", `/api/leads/${leadId}/sign-agreement`, { signature_data });
      if (!res.ok) {
        const error = await res.json();
        throw new Error(error.error || "Failed to sign agreement");
      }
      return res.json();
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ["/api/participants", participantId, "leads"] });
      queryClient.invalidateQueries({ queryKey: ["/api/stats/participant", participantId] });
      queryClient.invalidateQueries({ queryKey: ["/api/signatures/pending"] });
      setSignatureDialogOpen(false);
      setLeadToSign(null);
      toast({
        title: "Agreement Signed Successfully",
        description: "Your sales agreement has been signed and a bounty entry has been created.",
      });
    },
    onError: (error: Error) => {
      toast({
        title: "Signature Failed",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const cancelMeetingMutation = useMutation({
    mutationFn: async (leadId: number) => {
      const res = await apiRequest("POST", "/api/calendar/cancel", { leadId });
      if (!res.ok) {
        const error = await res.json();
        throw new Error(error.error || "Failed to cancel meeting");
      }
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/participants", participantId, "leads"] });
      queryClient.invalidateQueries({ queryKey: ["/api/stats/participant", participantId] });
      setSelectedLead(null);
      toast({
        title: "Meeting Cancelled",
        description: "The meeting has been cancelled and invites have been sent to all attendees",
      });
    },
    onError: (error: Error) => {
      toast({
        title: "Cancellation Failed",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const addNoteMutation = useMutation({
    mutationFn: async ({ leadId, note }: { leadId: number; note: string }) => {
      const res = await apiRequest("POST", `/api/leads/${leadId}/notes`, { note });
      if (!res.ok) {
        throw new Error("Failed to add note");
      }
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/leads", selectedLead?.id, "notes"] });
      setNewNote("");
      toast({
        title: "Note Added",
        description: "Your note has been successfully added",
      });
    },
    onError: () => {
      toast({
        title: "Error",
        description: "Failed to add note. Please try again.",
        variant: "destructive",
      });
    },
  });

  const getStatusBadgeClass = (status: string) => {
    switch (status) {
      case "New":
        return "status-new";
      case "Docs Signed":
        return "status-docs-signed";
      case "Meeting Booked":
        return "status-meeting-booked";
      case "Deal Won":
        return "status-deal-won";
      case "Commission Paid":
        return "status-commission-paid";
      case "Awaiting for approval":
        return "bg-yellow-100 text-yellow-800 border border-yellow-300";
      case "Rejected":
        return "bg-red-100 text-red-800 border border-red-300";
      default:
        return "bg-gray-100 text-gray-800";
    }
  };

  // Helper function to get display status based on approval status
  const getDisplayStatus = (lead: any) => {
    if (lead.approval_status === "pending") {
      return "Awaiting for approval";
    } else if (lead.approval_status === "rejected") {
      return "Rejected";
    }
    return lead.status || "New";
  };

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

  const handleSignatureComplete = (signatureData: string, signerInfo: any) => {
    if (leadToSign) {
      signAgreementMutation.mutate({
        leadId: leadToSign.id,
        signature_data: signatureData,
      });
    }
  };

  const openSignatureDialog = (lead: Lead) => {
    setLeadToSign(lead);
    setSignatureDialogOpen(true);
  };

  if (statsLoading || leadsLoading) {
    return (
      <div className="min-h-screen bg-background">
        <Navigation />
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
          <div className="text-center">Loading dashboard...</div>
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
                  Sales Dashboard
                </Badge>
              </div>
              <h2 className="text-4xl md:text-5xl font-bold mb-3 bg-gradient-to-r from-amber-400 to-orange-500 bg-clip-text text-transparent" data-testid="dashboard-title">
                My Dashboard
              </h2>
              <p className="text-lg text-gray-300" data-testid="dashboard-description">
                Track your submitted deals, commission status, and overall performance
              </p>
            </div>
            <Dialog open={isDialogOpen} onOpenChange={(open) => {
              setIsDialogOpen(open);
              if (!open) {
                setEditingLeadId(null);
              }
            }}>
              <DialogTrigger asChild>
                <Button 
                  size="lg" 
                  className={`${themeClasses.button.primary} px-8 py-6 text-lg font-semibold rounded-xl shadow-lg hover:shadow-xl transition-all`}
                  data-testid="button-add-deal"
                >
                  <Plus className="h-5 w-5 mr-2" />
                  Add New Deal
                </Button>
              </DialogTrigger>
            <DialogContent className={`${themeClasses.dialog.content} max-w-2xl max-h-[90vh] overflow-y-auto`}>
              <DialogHeader>
                <DialogTitle className={themeClasses.dialog.title}>{editingLeadId ? "Edit & Resubmit Deal" : "Submit New Deal"}</DialogTitle>
                <DialogDescription className={themeClasses.dialog.description}>
                  {editingLeadId 
                    ? "Update the deal details and resubmit for admin review. The approval status will be reset to pending."
                    : "Fill out the form below to submit a new deal opportunity with your expected value and supporting documents."}
                </DialogDescription>
              </DialogHeader>
              <Form {...dealForm}>
                <form onSubmit={dealForm.handleSubmit((data) => {
                  console.log("Form submitted with data:", data);
                  // Use expected_deal_value as deal_value_gp
                  const submitData = {
                    ...data,
                    deal_value_gp: data.expected_deal_value,
                    document_url: uploadedFileUrl || undefined,
                  };
                  console.log("Submit data:", submitData);
                  
                  // Check if we're editing a rejected deal
                  if (editingLeadId) {
                    updateDealMutation.mutate({
                      id: editingLeadId,
                      data: { ...submitData, resubmit: true }
                    });
                  } else {
                    createDealMutation.mutate(submitData);
                  }
                })} className="space-y-4">
                  <FormField
                    control={dealForm.control}
                    name="company_name"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel className={themeClasses.label.base}>Company Name</FormLabel>
                        <FormControl>
                          <Input className={themeClasses.input.base} placeholder="Enter company name" {...field} data-testid="input-company-name" />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  
                  <FormField
                    control={dealForm.control}
                    name="contact_name"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel className={themeClasses.label.base}>Contact Person</FormLabel>
                        <FormControl>
                          <Input className={themeClasses.input.base} placeholder="Enter contact name" {...field} data-testid="input-contact-name" />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  
                  <FormField
                    control={dealForm.control}
                    name="contact_email"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel className={themeClasses.label.base}>Contact Email</FormLabel>
                        <FormControl>
                          <Input className={themeClasses.input.base} type="email" placeholder="contact@company.com" {...field} data-testid="input-contact-email" />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  
                  <FormField
                    control={dealForm.control}
                    name="contact_phone"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel className={themeClasses.label.base}>Contact Phone (Optional)</FormLabel>
                        <FormControl>
                          <Input className={themeClasses.input.base} placeholder="+27 XXX XXX XXXX" {...field} value={field.value || ""} data-testid="input-contact-phone" />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  
                  <FormField
                    control={dealForm.control}
                    name="expected_deal_value"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel className={themeClasses.label.base}>Expected Quote Value</FormLabel>
                        <FormControl>
                          <Input 
                            className={themeClasses.input.base}
                            type="number" 
                            placeholder="Enter expected quote value in ZAR" 
                            {...field}
                            value={field.value || ''}
                            onChange={(e) => field.onChange(Number(e.target.value))}
                            data-testid="input-expected-deal-value" 
                          />
                        </FormControl>
                        <p className="text-xs text-gray-400 mt-1">
                          Enter your estimated quote value for this opportunity
                        </p>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  
                  <FormField
                    control={dealForm.control}
                    name="deal_description"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel className={themeClasses.label.base}>Deal Description</FormLabel>
                        <FormControl>
                          <Textarea 
                            className={`${themeClasses.input.base} min-h-[100px]`}
                            placeholder="Describe the opportunity, key details, and why this is a good fit..." 
                            {...field}
                            data-testid="textarea-deal-description"
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  {/* Document Upload */}
                  <div className="space-y-2">
                    <label className={themeClasses.label.base}>Supporting Document (Optional)</label>
                    <div className="border-2 border-dashed border-amber-600/30 rounded-lg p-6 text-center hover:border-amber-500/50 transition-colors bg-gray-800/30">
                      <input
                        type="file"
                        id="document-upload"
                        accept=".pdf,.doc,.docx,.jpg,.jpeg,.png,.gif"
                        onChange={handleFileChange}
                        className="hidden"
                        data-testid="input-document-upload"
                      />
                      <label 
                        htmlFor="document-upload" 
                        className="cursor-pointer flex flex-col items-center gap-2"
                      >
                        {uploadedFile ? (
                          <>
                            <CheckCircle2 className="h-10 w-10 text-green-500" />
                            <p className="text-sm font-medium text-green-500">
                              {uploadedFile.name}
                            </p>
                            <p className="text-xs text-gray-400">
                              Click to replace
                            </p>
                          </>
                        ) : (
                          <>
                            <FileText className="h-10 w-10 text-amber-500" />
                            <p className="text-sm font-medium text-gray-300">
                              Click to upload or drag and drop
                            </p>
                            <p className="text-xs text-gray-400">
                              PDF, Word, or Image (max 5MB)
                            </p>
                          </>
                        )}
                      </label>
                      {uploadDocumentMutation.isPending && (
                        <div className="mt-2">
                          <div className="animate-pulse text-amber-500">Uploading...</div>
                        </div>
                      )}
                    </div>
                  </div>
                  
                  <div className="flex justify-end gap-4">
                    <Button
                      type="button"
                      variant="outline"
                      className="border-amber-600/50 text-gray-300 hover:bg-amber-600/10 hover:text-amber-400"
                      onClick={() => {
                        setIsDialogOpen(false);
                        setEditingLeadId(null);
                      }}
                      data-testid="button-cancel-deal"
                    >
                      Cancel
                    </Button>
                    <Button 
                      type="submit" 
                      className={themeClasses.button.primary}
                      disabled={createDealMutation.isPending || updateDealMutation.isPending}
                      data-testid="button-submit-deal"
                    >
                      {editingLeadId 
                        ? (updateDealMutation.isPending ? "Resubmitting..." : "Resubmit Deal")
                        : (createDealMutation.isPending ? "Submitting..." : "Submit Deal")}
                    </Button>
                  </div>
                </form>
              </Form>
            </DialogContent>
          </Dialog>
        </div>
        
        {/* Stats Overview */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-12">
          <Card className={`${themeClasses.card.base} group hover:shadow-2xl transition-all duration-300 hover:border-amber-500/70 relative overflow-hidden`}>
            <div className="absolute top-0 right-0 w-32 h-32 bg-gradient-to-br from-amber-500/10 to-transparent rounded-bl-full"></div>
            <CardContent className="p-6 relative">
              <div className="flex items-center justify-between mb-4">
                <div className="bg-gradient-to-br from-amber-600 to-orange-600 p-4 rounded-2xl shadow-lg group-hover:scale-110 transition-transform">
                  <Handshake className="h-6 w-6 text-white" />
                </div>
                <TrendingUp className="h-5 w-5 text-amber-500" />
              </div>
              <p className="text-sm text-gray-300 mb-1">Total Deal</p>
              <p className="text-3xl font-bold bg-gradient-to-r from-amber-400 to-orange-500 bg-clip-text text-transparent" data-testid="stat-total-deals">
                {stats?.totalDeals || 0}
              </p>
              <div className="mt-2 flex items-center text-xs text-amber-400">
                <CheckCircle2 className="h-3 w-3 mr-1" />
                All submissions
              </div>
            </CardContent>
          </Card>
          
          <Card className={`${themeClasses.card.base} group hover:shadow-2xl transition-all duration-300 hover:border-green-500/70 relative overflow-hidden`}>
            <div className="absolute top-0 right-0 w-32 h-32 bg-gradient-to-br from-green-500/10 to-transparent rounded-bl-full"></div>
            <CardContent className="p-6 relative">
              <div className="flex items-center justify-between mb-4">
                <div className="bg-gradient-to-br from-green-500 to-green-600 p-4 rounded-2xl shadow-lg group-hover:scale-110 transition-transform">
                  <Trophy className="h-6 w-6 text-white" />
                </div>
                <TrendingUp className="h-5 w-5 text-green-500" />
              </div>
              <p className="text-sm text-gray-300 mb-1">Deal Won</p>
              <p className="text-3xl font-bold bg-gradient-to-r from-green-400 to-emerald-500 bg-clip-text text-transparent" data-testid="stat-deals-won">
                {stats?.dealsWon || 0}
              </p>
              <div className="mt-2 flex items-center text-xs text-green-400">
                <CheckCircle2 className="h-3 w-3 mr-1" />
                Successfully closed
              </div>
            </CardContent>
          </Card>
          
          <Card className={`${themeClasses.card.base} group hover:shadow-2xl transition-all duration-300 hover:border-amber-500/70 relative overflow-hidden`}>
            <div className="absolute top-0 right-0 w-32 h-32 bg-gradient-to-br from-amber-500/10 to-transparent rounded-bl-full"></div>
            <CardContent className="p-6 relative">
              <div className="flex items-center justify-between mb-4">
                <div className="bg-gradient-to-br from-amber-600 to-orange-600 p-4 rounded-2xl shadow-lg group-hover:scale-110 transition-transform">
                  <Coins className="h-6 w-6 text-white" />
                </div>
                <TrendingUp className="h-5 w-5 text-amber-500" />
              </div>
              <p className="text-sm text-gray-300 mb-1">Total Earned</p>
              <p className="text-3xl font-bold bg-gradient-to-r from-amber-400 to-orange-500 bg-clip-text text-transparent" data-testid="stat-total-earned">
                {formatCurrency(stats?.totalEarned || 0)}
              </p>
              <div className="mt-2 flex items-center text-xs text-amber-400">
                <CheckCircle2 className="h-3 w-3 mr-1" />
                Paid commissions
              </div>
            </CardContent>
          </Card>
          
          <Card className={`${themeClasses.card.base} group hover:shadow-2xl transition-all duration-300 hover:border-red-500/70 relative overflow-hidden`}>
            <div className="absolute top-0 right-0 w-32 h-32 bg-gradient-to-br from-red-500/10 to-transparent rounded-bl-full"></div>
            <CardContent className="p-6 relative">
              <div className="flex items-center justify-between mb-4">
                <div className="bg-gradient-to-br from-red-500 to-red-600 p-4 rounded-2xl shadow-lg group-hover:scale-110 transition-transform">
                  <XCircle className="h-6 w-6 text-white" />
                </div>
                <TrendingUp className="h-5 w-5 text-red-500" />
              </div>
              <p className="text-sm text-gray-300 mb-1">Deals Lost</p>
              <p className="text-3xl font-bold bg-gradient-to-r from-red-400 to-rose-500 bg-clip-text text-transparent" data-testid="stat-deals-lost">
                {stats?.dealsLost || 0}
              </p>
              <div className="mt-2 flex items-center text-xs text-red-400">
                <XCircle className="h-3 w-3 mr-1" />
                Unsuccessful attempts
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Pending Signatures Alert */}
        {pendingSignatures && pendingSignatures.length > 0 && (
          <Card className="mb-8 border-2 border-blue-500/50 bg-gradient-to-r from-blue-900/20 to-indigo-900/20">
            <CardContent className="p-6">
              <div className="flex items-start gap-4">
                <div className="bg-gradient-to-br from-blue-500 to-indigo-600 p-3 rounded-xl flex-shrink-0">
                  <AlertCircle className="h-6 w-6 text-white" />
                </div>
                <div className="flex-1">
                  <h3 className="text-xl font-bold text-white mb-2">Signature Required</h3>
                  <p className="text-gray-300 mb-4">
                    You have {pendingSignatures.length} sales agreement{pendingSignatures.length > 1 ? 's' : ''} pending your signature.
                  </p>
                  <div className="space-y-3">
                    {pendingSignatures.map((lead: any) => (
                      <div key={lead.id} className="flex items-center justify-between bg-gray-800/50 p-4 rounded-lg border border-blue-500/30">
                        <div className="flex items-center gap-3">
                          <div className="bg-gradient-to-br from-blue-600 to-indigo-600 w-10 h-10 rounded-lg flex items-center justify-center flex-shrink-0">
                            <FileText className="h-5 w-5 text-white" />
                          </div>
                          <div>
                            <p className="font-semibold text-white">{lead.company_name}</p>
                            <p className="text-sm text-gray-400">Sales Agreement - {formatDate(lead.date_submitted)}</p>
                          </div>
                        </div>
                        <Button
                          onClick={() => openSignatureDialog(lead)}
                          className="bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white"
                        >
                          <PenTool className="h-4 w-4 mr-2" />
                          Sign Agreement
                        </Button>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        )}

        {/* Recent Deals Table */}
        <Card className={themeClasses.card.base}>
          <CardHeader className="border-b border-amber-600/30 bg-gradient-to-r from-gray-800/50 to-gray-900/50">
            <div className="flex items-center justify-between">
              <div>
                <CardTitle className="text-2xl text-white" data-testid="recent-deals-title">Recent Deal Submissions</CardTitle>
                <p className="text-sm text-gray-300 mt-1">Monitor and manage your deal pipeline</p>
              </div>
              <Badge variant="outline" className="px-3 py-1 border-amber-600/50 text-amber-400">
                <TrendingUp className="h-3 w-3 mr-1 inline" />
                {leads?.length || 0} Total
              </Badge>
            </div>
          </CardHeader>
          <CardContent className="p-0">
            {leads && leads.length > 0 ? (
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead className="bg-gradient-to-r from-gray-800 to-gray-900 border-b-2 border-amber-600/30">
                    <tr>
                      <th className="px-6 py-4 text-left text-xs font-semibold text-gray-300 uppercase tracking-wider">
                        Company
                      </th>
                      <th className="px-6 py-4 text-left text-xs font-semibold text-gray-300 uppercase tracking-wider">
                        Expected Value
                      </th>
                      <th className="px-6 py-4 text-left text-xs font-semibold text-gray-300 uppercase tracking-wider">
                        Status
                      </th>
                      <th className="px-6 py-4 text-left text-xs font-semibold text-gray-300 uppercase tracking-wider">
                        Date
                      </th>
                      <th className="px-6 py-4 text-left text-xs font-semibold text-gray-300 uppercase tracking-wider">
                        Actions
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-amber-600/20">
                    {leads.map((lead: any, index: number) => (
                      <tr 
                        key={lead.id} 
                        data-testid={`row-lead-${index}`}
                        className="hover:bg-gradient-to-r hover:from-amber-900/10 hover:to-orange-900/10 transition-all"
                      >
                        <td className="px-6 py-5 whitespace-nowrap">
                          <div className="flex items-center gap-3">
                            <div className="bg-gradient-to-br from-amber-600 to-orange-600 w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0">
                              <Building2 className="h-5 w-5 text-white" />
                            </div>
                            <div>
                              <div className="text-sm font-semibold text-white" data-testid={`text-company-${index}`}>
                                {lead.company_name}
                              </div>
                              <div className="text-xs text-gray-400" data-testid={`text-contact-${index}`}>
                                {lead.contact_name}
                              </div>
                            </div>
                          </div>
                        </td>
                        <td className="px-6 py-5 whitespace-nowrap">
                          <div className="text-sm font-bold text-amber-400" data-testid={`text-value-${index}`}>
                            {formatCurrency((lead as any).expected_deal_value || lead.deal_value_gp)}
                          </div>
                        </td>
                        <td className="px-6 py-5 whitespace-nowrap">
                          <Badge 
                            className={getStatusBadgeClass(getDisplayStatus(lead))}
                            data-testid={`status-${index}`}
                          >
                            {getDisplayStatus(lead)}
                          </Badge>
                        </td>
                        <td className="px-6 py-5 whitespace-nowrap text-sm text-gray-300" data-testid={`text-date-${index}`}>
                          {formatDate(lead.date_submitted)}
                        </td>
                        <td className="px-6 py-5 whitespace-nowrap text-sm">
                          <div className="flex gap-2">
                            <Button 
                              variant="ghost" 
                              size="sm"
                              onClick={() => setSelectedLead(lead)}
                              data-testid={`button-view-${index}`}
                              className="text-amber-400 hover:text-amber-300 hover:bg-amber-900/20"
                            >
                              <Eye className="h-4 w-4 mr-1" />
                              View Details
                            </Button>
                            {lead.approval_status === 'approved' && (
                              <Button 
                                variant="outline" 
                                size="sm"
                                onClick={() => setLocation(`/booking/${lead.id}`)}
                                data-testid={`button-booking-${index}`}
                                className="text-green-400 hover:text-green-300 hover:bg-green-900/20 border-green-600/50"
                              >
                                <CalendarIcon className="h-4 w-4 mr-1" />
                                Book Meeting
                              </Button>
                            )}
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <div className="text-center py-20" data-testid="no-deals-message">
                <div className="bg-gradient-to-br from-amber-900/20 to-orange-900/20 w-24 h-24 rounded-full flex items-center justify-center mx-auto mb-6">
                  <Handshake className="h-12 w-12 text-amber-500" />
                </div>
                <h3 className="text-2xl font-bold mb-2 text-white">No Deals Yet</h3>
                <p className="text-gray-300 text-lg mb-6">
                  Start by submitting your first deal and earn commissions!
                </p>
                <Button 
                  onClick={() => setIsDialogOpen(true)}
                  className={themeClasses.button.primary}
                >
                  Submit Your First Deal
                  <ArrowRight className="ml-2 h-4 w-4" />
                </Button>
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Deal Details Dialog */}
      <Dialog open={!!selectedLead} onOpenChange={(open) => !open && setSelectedLead(null)}>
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
          {selectedLead && (
            <div className="space-y-6">
              {/* Header Info */}
              <div className="grid grid-cols-2 gap-4 p-4 bg-gradient-to-r from-amber-900/20 to-orange-900/20 rounded-xl border-2 border-amber-600/30">
                <div>
                  <p className="text-xs text-gray-400 mb-1 uppercase tracking-wide">Company Name</p>
                  <p className="font-bold text-lg text-white" data-testid="detail-company-name">{selectedLead.company_name}</p>
                </div>
                <div className="text-right">
                  <p className="text-xs text-gray-400 mb-1 uppercase tracking-wide">Status</p>
                  <Badge className={getStatusBadgeClass(getDisplayStatus(selectedLead))} data-testid="detail-status">
                    {getDisplayStatus(selectedLead)}
                  </Badge>
                </div>
              </div>

              {/* Rejection Reason - Show only when deal is rejected */}
              {(selectedLead as any).approval_status === "rejected" && (selectedLead as any).rejection_reason && (
                <div className="p-4 bg-gradient-to-r from-red-900/20 to-rose-900/20 rounded-xl border-2 border-red-600/30">
                  <div className="flex items-start gap-3 mb-3">
                    <div className="bg-gradient-to-br from-red-500 to-rose-500 p-2 rounded-lg">
                      <XCircle className="h-5 w-5 text-white" />
                    </div>
                    <div className="flex-1">
                      <h4 className="font-bold text-lg text-red-400 mb-2">Deal Rejected</h4>
                      <p className="text-sm text-red-300 mb-3">
                        <span className="font-semibold">Reason: </span>
                        {(selectedLead as any).rejection_reason}
                      </p>
                      {(selectedLead as any).admin_notes && (
                        <p className="text-sm text-red-300 mb-3">
                          <span className="font-semibold">Admin Notes: </span>
                          {(selectedLead as any).admin_notes}
                        </p>
                      )}
                      <Button
                        onClick={() => {
                          setEditingLeadId(selectedLead.id);
                          setIsDialogOpen(true);
                          setUploadedFileUrl((selectedLead as any).document_url || "");
                          dealForm.reset({
                            company_name: selectedLead.company_name,
                            contact_name: selectedLead.contact_name,
                            contact_email: selectedLead.contact_email,
                            contact_phone: selectedLead.contact_phone || "",
                            deal_value_gp: selectedLead.deal_value_gp,
                            expected_deal_value: (selectedLead as any).expected_deal_value || 0,
                            deal_description: selectedLead.deal_description || "",
                          });
                          setSelectedLead(null);
                        }}
                        className={themeClasses.button.primary}
                      >
                        <FileText className="h-4 w-4 mr-2" />
                        Edit & Resubmit Deal
                      </Button>
                    </div>
                  </div>
                </div>
              )}

              {/* Financial Info */}
              <div className="grid grid-cols-1 gap-4">
                <Card className={themeClasses.card.base}>
                  <CardContent className="p-4">
                    <p className="text-xs text-gray-400 mb-1 uppercase tracking-wide">Expected Quote Value</p>
                    <p className="font-bold text-2xl text-amber-400" data-testid="detail-deal-value">
                      {formatCurrency((selectedLead as any).expected_deal_value || selectedLead.deal_value_gp)}
                    </p>
                  </CardContent>
                </Card>
              </div>

              <div className="p-4 bg-gray-800/50 rounded-xl border border-amber-600/20">
                <div className="flex items-center gap-2 text-sm text-gray-300">
                  <CalendarIcon className="h-4 w-4 text-amber-500" />
                  <span className="font-medium">Submitted:</span>
                  <span data-testid="detail-date-submitted">
                    {selectedLead.date_submitted ? formatDate(selectedLead.date_submitted.toString()) : "N/A"}
                  </span>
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
                      <p className="font-semibold text-white" data-testid="detail-contact-name">{selectedLead.contact_name}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-3 p-3 bg-gray-800/50 rounded-lg border border-amber-600/20">
                    <Mail className="h-5 w-5 text-amber-500" />
                    <div>
                      <p className="text-xs text-gray-400">Email</p>
                      <p className="font-semibold text-white" data-testid="detail-contact-email">{selectedLead.contact_email}</p>
                    </div>
                  </div>
                  {selectedLead.contact_phone && (
                    <div className="flex items-center gap-3 p-3 bg-gray-800/50 rounded-lg border border-amber-600/20">
                      <Phone className="h-5 w-5 text-amber-500" />
                      <div>
                        <p className="text-xs text-gray-400">Phone</p>
                        <p className="font-semibold text-white" data-testid="detail-contact-phone">{selectedLead.contact_phone}</p>
                      </div>
                    </div>
                  )}
                </div>
              </div>

              {/* Deal Description */}
              {selectedLead.deal_description && (
                <div className="border-t border-amber-600/20 pt-4">
                  <h4 className="font-bold text-lg mb-3 flex items-center gap-2 text-white">
                    <div className="bg-gradient-to-br from-amber-600 to-orange-600 p-2 rounded-lg">
                      <FileText className="h-4 w-4 text-white" />
                    </div>
                    Deal Description
                  </h4>
                  <div className="p-4 bg-gray-800/50 rounded-lg border border-amber-600/20">
                    <p className="text-sm text-gray-300 leading-relaxed" data-testid="detail-description">{selectedLead.deal_description}</p>
                  </div>
                </div>
              )}

              {/* Uploaded Document */}
              {(selectedLead as any).document_url && (
                <div className="border-t border-amber-600/20 pt-4">
                  <h4 className="font-bold text-lg mb-3 flex items-center gap-2 text-white">
                    <div className="bg-gradient-to-br from-amber-600 to-orange-600 p-2 rounded-lg">
                      <FileText className="h-4 w-4 text-white" />
                    </div>
                    Supporting Document
                  </h4>
                  <div className="p-4 bg-gradient-to-r from-amber-900/20 to-orange-900/20 rounded-lg border-2 border-amber-600/30">
                    <a 
                      href={(selectedLead as any).document_url} 
                      target="_blank" 
                      rel="noopener noreferrer"
                      className="text-amber-400 hover:text-amber-300 font-semibold flex items-center gap-2"
                      data-testid="detail-document-link"
                    >
                      <FileText className="h-5 w-5" />
                      View Document
                      <ArrowRight className="h-4 w-4" />
                    </a>
                  </div>
                </div>
              )}

              {/* Sales Agreement - Pending Signature */}
              {selectedLead.status === "Docs Signed" && !(selectedLead as any).sales_agreement_signed && (
                <div className="border-t border-amber-600/20 pt-4">
                  <h4 className="font-bold text-lg mb-3 flex items-center gap-2 text-white">
                    <div className="bg-gradient-to-br from-blue-600 to-indigo-600 p-2 rounded-lg">
                      <PenTool className="h-4 w-4 text-white" />
                    </div>
                    Sales Agreement - Signature Required
                  </h4>
                  <div className="p-4 bg-gradient-to-r from-blue-900/20 to-indigo-900/20 rounded-lg border-2 border-blue-600/30">
                    <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
                      <div className="flex items-center gap-2">
                        <AlertCircle className="h-5 w-5 text-blue-400" />
                        <p className="text-blue-300 font-medium">
                          Your signature is required to proceed with this deal
                        </p>
                      </div>
                      <Button
                        onClick={() => openSignatureDialog(selectedLead)}
                        className="bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white"
                      >
                        <PenTool className="h-4 w-4 mr-2" />
                        Sign Agreement
                      </Button>
                    </div>
                  </div>
                </div>
              )}

              {/* Sales Agreement - Already Signed */}
              {(selectedLead as any).sales_agreement_pdf_url && (selectedLead as any).sales_agreement_signed && (
                <div className="border-t border-amber-600/20 pt-4">
                  <h4 className="font-bold text-lg mb-3 flex items-center gap-2 text-white">
                    <div className="bg-gradient-to-br from-green-600 to-emerald-600 p-2 rounded-lg">
                      <CheckCircle2 className="h-4 w-4 text-white" />
                    </div>
                    Sales Agreement - Signed
                  </h4>
                  <div className="p-4 bg-gradient-to-r from-green-900/20 to-emerald-900/20 rounded-lg border-2 border-green-600/30">
                    <div className="flex items-center gap-2">
                      <CheckCircle2 className="h-5 w-5 text-green-400" />
                      <p className="text-green-300 font-medium">
                        Signed on {(selectedLead as any).sales_agreement_signed_at ? formatDate((selectedLead as any).sales_agreement_signed_at) : "N/A"}
                      </p>
                    </div>
                    <a 
                      href={(selectedLead as any).sales_agreement_pdf_url} 
                      target="_blank" 
                      rel="noopener noreferrer"
                      className="text-green-400 hover:text-green-300 font-semibold flex items-center gap-2 mt-3"
                    >
                      <FileText className="h-5 w-5" />
                      View Signed Agreement
                      <ArrowRight className="h-4 w-4" />
                    </a>
                  </div>
                </div>
              )}

              {/* Meeting Info */}
              {selectedLead.meeting_link && (
                <div className="border-t border-amber-600/20 pt-4">
                  <h4 className="font-bold text-lg mb-3 flex items-center gap-2 text-white">
                    <div className="bg-gradient-to-br from-green-600 to-emerald-600 p-2 rounded-lg">
                      <CalendarIcon className="h-4 w-4 text-white" />
                    </div>
                    Meeting Scheduled
                  </h4>
                  <div className="p-4 bg-gradient-to-r from-green-900/20 to-emerald-900/20 rounded-lg border-2 border-green-600/30">
                    <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
                      <a 
                        href={selectedLead.meeting_link} 
                        target="_blank" 
                        rel="noopener noreferrer"
                        className="text-green-400 hover:text-green-300 font-semibold flex items-center gap-2"
                        data-testid="detail-meeting-link"
                      >
                        View Calendar Event
                        <ArrowRight className="h-4 w-4" />
                      </a>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => {
                          if (confirm("Are you sure you want to cancel this meeting? This will send cancellation notices to all attendees.")) {
                            cancelMeetingMutation.mutate(selectedLead.id);
                          }
                        }}
                        disabled={cancelMeetingMutation.isPending}
                        data-testid="button-cancel-meeting"
                        className="text-red-400 hover:text-red-300 hover:bg-red-900/20 border-red-600/50"
                      >
                        <XCircle className="h-4 w-4 mr-1" />
                        {cancelMeetingMutation.isPending ? "Cancelling..." : "Cancel Meeting"}
                      </Button>
                    </div>
                  </div>
                </div>
              )}

              {/* Sales Notes */}
              <div className="border-t border-amber-600/20 pt-4">
                <h4 className="font-bold text-lg mb-3 flex items-center gap-2 text-white">
                  <div className="bg-gradient-to-br from-amber-600 to-orange-600 p-2 rounded-lg">
                    <FileText className="h-4 w-4 text-white" />
                  </div>
                  Sales Notes
                </h4>
                
                {notesLoading ? (
                  <div className="text-center py-4">
                    <p className="text-sm text-gray-400">Loading notes...</p>
                  </div>
                ) : notes && notes.length > 0 ? (
                  <div className="space-y-3 mb-4 max-h-60 overflow-y-auto">
                    {notes.map((note, index) => (
                      <div key={note.id} className="bg-gradient-to-r from-amber-900/20 to-orange-900/20 p-4 rounded-lg border border-amber-600/30" data-testid={`note-item-${index}`}>
                        <p className="text-sm text-gray-300">{note.note}</p>
                        <div className="flex items-center gap-2 mt-2">
                          <CalendarIcon className="h-3 w-3 text-amber-500" />
                          <p className="text-xs text-gray-400">
                            {note.created_at ? new Date(note.created_at.toString()).toLocaleString() : ""}
                          </p>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="text-center py-6 mb-4 bg-gray-800/50 rounded-lg border-2 border-dashed border-amber-600/30">
                    <FileText className="h-8 w-8 text-amber-500 mx-auto mb-2" />
                    <p className="text-sm text-gray-400">No notes yet. Add your first note below.</p>
                  </div>
                )}

                <div className="space-y-3 p-4 bg-gray-800/50 rounded-lg border border-amber-600/20">
                  <Textarea
                    placeholder="Add a note about this deal..."
                    value={newNote}
                    onChange={(e) => setNewNote(e.target.value)}
                    data-testid="input-new-note"
                    rows={3}
                    className="bg-gray-900 border-amber-600/30 text-white placeholder:text-gray-500 focus:border-amber-500"
                  />
                  <Button
                    onClick={() => {
                      if (newNote.trim()) {
                        addNoteMutation.mutate({ leadId: selectedLead.id, note: newNote });
                      }
                    }}
                    disabled={!newNote.trim() || addNoteMutation.isPending}
                    className={`w-full ${themeClasses.button.primary}`}
                    data-testid="button-add-note"
                  >
                    <Plus className="h-4 w-4 mr-2" />
                    {addNoteMutation.isPending ? "Adding..." : "Add Note"}
                  </Button>
                </div>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* Sales Agreement Signature Dialog */}
      {leadToSign && (
        <ESignatureModal
          documentTitle={`Sales Agreement - ${leadToSign.company_name}`}
          documentContent={
            <div className="space-y-4">
              <div className="bg-blue-900/20 p-4 rounded-lg border border-blue-600/30">
                <h4 className="font-semibold text-blue-100 mb-2">Agreement Details</h4>
                <div className="space-y-2 text-sm text-gray-300">
                  <p><span className="font-medium text-white">Company:</span> {leadToSign.company_name}</p>
                  <p><span className="font-medium text-white">Contact:</span> {leadToSign.contact_name}</p>
                  <p><span className="font-medium text-white">Deal Value:</span> {formatCurrency(leadToSign.expected_deal_value || leadToSign.deal_value_gp)}</p>
                  <p><span className="font-medium text-white">Order Reference:</span> {leadToSign.order_reference}</p>
                </div>
              </div>
              {leadToSign.sales_agreement_pdf_url ? (
                <div className="border-2 border-gray-700 rounded-lg overflow-hidden">
                  <iframe
                    src={leadToSign.sales_agreement_pdf_url}
                    className="w-full h-96"
                    title="Sales Agreement Document"
                  />
                </div>
              ) : (
                <div className="bg-gray-800/50 p-6 rounded-lg border border-amber-600/30 text-center">
                  <FileText className="h-12 w-12 text-amber-500 mx-auto mb-3" />
                  <p className="text-sm text-gray-300">
                    No document attached. Please review the agreement details above before signing.
                  </p>
                </div>
              )}
              <div className="bg-amber-900/20 p-4 rounded-lg border border-amber-600/30">
                <p className="text-sm text-amber-100">
                  <AlertCircle className="h-4 w-4 inline mr-2" />
                  By signing this agreement, you confirm your acceptance of the sales agreement terms and conditions. 
                  A bounty entry will be automatically created in the system.
                </p>
              </div>
            </div>
          }
          isOpen={signatureDialogOpen}
          onOpenChange={setSignatureDialogOpen}
          onSignatureComplete={handleSignatureComplete}
          participantName={user?.full_name || ""}
          participantEmail={user?.email || ""}
        />
      )}
      </div>
    </div>
  );
}
