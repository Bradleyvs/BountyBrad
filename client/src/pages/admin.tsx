import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { Link } from "wouter";
import Navigation from "@/components/Navigation";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { 
  Users, 
  PlusCircle, 
  CalendarCheck, 
  Trophy, 
  DollarSign,
  Eye,
  Edit,
  Calendar,
  CalendarPlus,
  TrendingUp,
  Target,
  PieChart,
  Wallet,
  Settings,
  DollarSignIcon
} from "lucide-react";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell } from "recharts";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import type { AdminStats, Lead, Commission, SafeParticipant } from "@shared/schema";

export default function Admin() {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [selectedLead, setSelectedLead] = useState<(Lead & { participant: any }) | null>(null);
  const [filterParticipant, setFilterParticipant] = useState<string>("all");
  const [filterStatus, setFilterStatus] = useState<string>("all");
  const [selectedLeadIds, setSelectedLeadIds] = useState<number[]>([]);
  const [bulkStatus, setBulkStatus] = useState<string>("");
  const [scheduleDialogOpen, setScheduleDialogOpen] = useState(false);
  const [leadToSchedule, setLeadToSchedule] = useState<(Lead & { participant: any }) | null>(null);
  const [meetingDate, setMeetingDate] = useState("");
  const [meetingTime, setMeetingTime] = useState("");
  const [meetingDuration, setMeetingDuration] = useState("60");
  const [additionalParticipants, setAdditionalParticipants] = useState<string[]>([""]);


  const { data: adminStats, isLoading: statsLoading } = useQuery<AdminStats>({
    queryKey: ["/api/stats/admin"],
  });

  const { data: allLeads, isLoading: leadsLoading } = useQuery<(Lead & { participant: any })[]>({
    queryKey: ["/api/leads"],
  });

  const { data: pendingCommissions, isLoading: commissionsLoading } = useQuery<Commission[]>({
    queryKey: ["/api/commissions/pending"],
  });

  const { data: allParticipants, isLoading: participantsLoading } = useQuery<SafeParticipant[]>({
    queryKey: ["/api/participants"],
  });

  // Filter leads based on selected filters
  const leads = allLeads?.filter(lead => {
    const participantMatch = filterParticipant === "all" || lead.participant_id?.toString() === filterParticipant;
    const statusMatch = filterStatus === "all" || lead.status === filterStatus;
    return participantMatch && statusMatch;
  }) || [];

  // Calculate funnel data for pipeline visualization (discrete counts per stage)
  const funnelData = allLeads ? [
    { 
      stage: "New", 
      count: allLeads.filter(l => l.status === "New").length,
      color: "#3b82f6"
    },
    { 
      stage: "Docs Signed", 
      count: allLeads.filter(l => l.status === "Docs Signed").length,
      color: "#10b981"
    },
    { 
      stage: "Meeting Booked", 
      count: allLeads.filter(l => l.status === "Meeting Booked").length,
      color: "#f59e0b"
    },
    { 
      stage: "Deal Won", 
      count: allLeads.filter(l => l.status === "Deal Won").length,
      color: "#8b5cf6"
    },
    { 
      stage: "Commission Paid", 
      count: allLeads.filter(l => l.status === "Commission Paid").length,
      color: "#ec4899"
    },
  ] : [];

  const updateLeadMutation = useMutation({
    mutationFn: async ({ leadId, status }: { leadId: number; status: string }) => {
      const response = await apiRequest("PATCH", `/api/leads/${leadId}`, { status });
      return response.json();
    },
    onSuccess: () => {
      toast({
        title: "Status Updated",
        description: "Lead status has been updated successfully.",
      });
      queryClient.invalidateQueries({ queryKey: ["/api/leads"] });
      queryClient.invalidateQueries({ queryKey: ["/api/stats/admin"] });
    },
    onError: () => {
      toast({
        title: "Update Failed",
        description: "Failed to update lead status. Please try again.",
        variant: "destructive",
      });
    },
  });

  const processCommissionMutation = useMutation({
    mutationFn: async (commissionId: number) => {
      const response = await apiRequest("PATCH", `/api/commissions/${commissionId}`, {
        payout_status: "Paid",
        payout_date: new Date(),
      });
      return response.json();
    },
    onSuccess: () => {
      toast({
        title: "Commission Processed",
        description: "Commission payment has been processed successfully.",
      });
      queryClient.invalidateQueries({ queryKey: ["/api/commissions"] });
      queryClient.invalidateQueries({ queryKey: ["/api/stats/admin"] });
    },
    onError: () => {
      toast({
        title: "Processing Failed",
        description: "Failed to process commission payment. Please try again.",
        variant: "destructive",
      });
    },
  });

  const bulkUpdateMutation = useMutation({
    mutationFn: async ({ leadIds, status }: { leadIds: number[]; status: string }) => {
      const results = await Promise.allSettled(
        leadIds.map(async leadId => {
          const response = await apiRequest("PATCH", `/api/leads/${leadId}`, { status });
          return { leadId, success: response.ok };
        })
      );
      
      const succeeded = results.filter(r => r.status === 'fulfilled' && r.value.success).length;
      const failed = results.length - succeeded;
      
      return { succeeded, failed, total: results.length };
    },
    onSuccess: (data) => {
      if (data.failed === 0) {
        toast({
          title: "Bulk Update Complete",
          description: `Successfully updated ${data.succeeded} lead(s).`,
        });
      } else {
        toast({
          title: "Bulk Update Partially Complete",
          description: `Updated ${data.succeeded} of ${data.total} lead(s). ${data.failed} failed.`,
          variant: data.succeeded > 0 ? "default" : "destructive",
        });
      }
      queryClient.invalidateQueries({ queryKey: ["/api/leads"] });
      queryClient.invalidateQueries({ queryKey: ["/api/stats/admin"] });
      setSelectedLeadIds([]);
      setBulkStatus("");
    },
    onError: () => {
      toast({
        title: "Bulk Update Failed",
        description: "Failed to update leads. Please try again.",
        variant: "destructive",
      });
    },
  });

  const scheduleMeetingMutation = useMutation({
    mutationFn: async ({ leadId, date, time, duration, additionalEmails }: { 
      leadId: number; 
      date: string; 
      time: string; 
      duration: number;
      additionalEmails: string[];
    }) => {
      const response = await apiRequest("POST", "/api/calendar/schedule-admin", { 
        leadId, 
        date, 
        time, 
        duration,
        additionalParticipants: additionalEmails.filter(email => email.trim() !== "")
      });
      return response.json();
    },
    onSuccess: () => {
      toast({
        title: "Meeting Scheduled",
        description: "Meeting has been scheduled and invites sent to all participants.",
      });
      queryClient.invalidateQueries({ queryKey: ["/api/leads"] });
      queryClient.invalidateQueries({ queryKey: ["/api/stats/admin"] });
      setScheduleDialogOpen(false);
      setLeadToSchedule(null);
      setMeetingDate("");
      setMeetingTime("");
      setMeetingDuration("60");
      setAdditionalParticipants([""]);
    },
    onError: () => {
      toast({
        title: "Scheduling Failed",
        description: "Failed to schedule meeting. Please try again.",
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
      default:
        return "bg-gray-100 text-gray-800";
    }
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

  const toggleSelectAll = () => {
    if (selectedLeadIds.length === leads.length) {
      setSelectedLeadIds([]);
    } else {
      setSelectedLeadIds(leads.map(l => l.id));
    }
  };

  const toggleSelectLead = (leadId: number) => {
    if (selectedLeadIds.includes(leadId)) {
      setSelectedLeadIds(selectedLeadIds.filter(id => id !== leadId));
    } else {
      setSelectedLeadIds([...selectedLeadIds, leadId]);
    }
  };

  const handleBulkUpdate = () => {
    if (selectedLeadIds.length > 0 && bulkStatus) {
      bulkUpdateMutation.mutate({ leadIds: selectedLeadIds, status: bulkStatus });
    }
  };

  const handleScheduleMeeting = () => {
    if (leadToSchedule && meetingDate && meetingTime) {
      scheduleMeetingMutation.mutate({
        leadId: leadToSchedule.id,
        date: meetingDate,
        time: meetingTime,
        duration: parseInt(meetingDuration),
        additionalEmails: additionalParticipants
      });
    }
  };

  const openScheduleDialog = (lead: Lead & { participant: any }) => {
    setLeadToSchedule(lead);
    setScheduleDialogOpen(true);
  };

  const addParticipantField = () => {
    setAdditionalParticipants([...additionalParticipants, ""]);
  };

  const removeParticipantField = (index: number) => {
    setAdditionalParticipants(additionalParticipants.filter((_, i) => i !== index));
  };

  const updateParticipantEmail = (index: number, value: string) => {
    const updated = [...additionalParticipants];
    updated[index] = value;
    setAdditionalParticipants(updated);
  };

  if (statsLoading || leadsLoading || commissionsLoading || participantsLoading) {
    return (
      <div className="min-h-screen bg-background">
        <Navigation />
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
          <div className="text-center">Loading admin dashboard...</div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      <Navigation />
      
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
        <div className="mb-8">
          <h2 className="text-3xl font-bold mb-2" data-testid="admin-title">Admin Dashboard</h2>
          <p className="text-muted-foreground" data-testid="admin-description">
            Manage all participant submissions, deal pipeline, and commission payouts
          </p>
        </div>

        {/* Admin Stats */}
        <div className="grid grid-cols-1 md:grid-cols-5 gap-6 mb-8">
          <Card>
            <CardContent className="p-6">
              <div className="text-center">
                <div className="w-12 h-12 bg-blue-100 rounded-full flex items-center justify-center mx-auto mb-2">
                  <Users className="h-6 w-6 text-blue-600" />
                </div>
                <p className="text-sm text-muted-foreground">Active Participants</p>
                <p className="text-2xl font-bold" data-testid="stat-active-participants">
                  {adminStats?.activeParticipants || 0}
                </p>
              </div>
            </CardContent>
          </Card>
          
          <Card>
            <CardContent className="p-6">
              <div className="text-center">
                <div className="w-12 h-12 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-2">
                  <PlusCircle className="h-6 w-6 text-green-600" />
                </div>
                <p className="text-sm text-muted-foreground">New Submissions</p>
                <p className="text-2xl font-bold" data-testid="stat-new-submissions">
                  {adminStats?.newSubmissions || 0}
                </p>
              </div>
            </CardContent>
          </Card>
          
          <Card>
            <CardContent className="p-6">
              <div className="text-center">
                <div className="w-12 h-12 bg-orange-100 rounded-full flex items-center justify-center mx-auto mb-2">
                  <CalendarCheck className="h-6 w-6 text-orange-600" />
                </div>
                <p className="text-sm text-muted-foreground">Meetings Booked</p>
                <p className="text-2xl font-bold" data-testid="stat-meetings-booked">
                  {adminStats?.meetingsBooked || 0}
                </p>
              </div>
            </CardContent>
          </Card>
          
          <Card>
            <CardContent className="p-6">
              <div className="text-center">
                <div className="w-12 h-12 bg-purple-100 rounded-full flex items-center justify-center mx-auto mb-2">
                  <Trophy className="h-6 w-6 text-purple-600" />
                </div>
                <p className="text-sm text-muted-foreground">Deals Closed</p>
                <p className="text-2xl font-bold" data-testid="stat-deals-closed">
                  {adminStats?.dealsClosed || 0}
                </p>
              </div>
            </CardContent>
          </Card>
          
          <Card>
            <CardContent className="p-6">
              <div className="text-center">
                <div className="w-12 h-12 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-2">
                  <DollarSign className="h-6 w-6 text-red-600" />
                </div>
                <p className="text-sm text-muted-foreground">Pending Payouts</p>
                <p className="text-2xl font-bold" data-testid="stat-pending-payouts">
                  {formatCurrency(adminStats?.pendingPayouts || 0)}
                </p>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Analytics Cards */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
          <Card>
            <CardContent className="p-6">
              <div className="text-center">
                <div className="w-12 h-12 bg-cyan-100 rounded-full flex items-center justify-center mx-auto mb-2">
                  <TrendingUp className="h-6 w-6 text-cyan-600" />
                </div>
                <p className="text-sm text-muted-foreground">Submission → Meeting</p>
                <p className="text-2xl font-bold" data-testid="stat-conversion-meeting">
                  {adminStats?.conversionToMeeting || 0}%
                </p>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-6">
              <div className="text-center">
                <div className="w-12 h-12 bg-teal-100 rounded-full flex items-center justify-center mx-auto mb-2">
                  <Target className="h-6 w-6 text-teal-600" />
                </div>
                <p className="text-sm text-muted-foreground">Meeting → Deal</p>
                <p className="text-2xl font-bold" data-testid="stat-conversion-deal">
                  {adminStats?.conversionToDeal || 0}%
                </p>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-6">
              <div className="text-center">
                <div className="w-12 h-12 bg-indigo-100 rounded-full flex items-center justify-center mx-auto mb-2">
                  <PieChart className="h-6 w-6 text-indigo-600" />
                </div>
                <p className="text-sm text-muted-foreground">Pipeline Value</p>
                <p className="text-2xl font-bold" data-testid="stat-pipeline-value">
                  {formatCurrency(adminStats?.pipelineValue || 0)}
                </p>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-6">
              <div className="text-center">
                <div className="w-12 h-12 bg-pink-100 rounded-full flex items-center justify-center mx-auto mb-2">
                  <Wallet className="h-6 w-6 text-pink-600" />
                </div>
                <p className="text-sm text-muted-foreground">Avg. Deal Size</p>
                <p className="text-2xl font-bold" data-testid="stat-avg-deal-size">
                  {formatCurrency(adminStats?.averageDealSize || 0)}
                </p>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Quick Links */}
        <Card className="mb-8">
          <CardHeader>
            <CardTitle data-testid="quick-links-title">Admin Quick Links</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <Link href="/price-admin">
                <Button variant="outline" className="w-full h-20 justify-start" data-testid="link-price-admin">
                  <Settings className="h-5 w-5 mr-3" />
                  <div className="text-left">
                    <p className="font-semibold">Price Administration</p>
                    <p className="text-sm text-muted-foreground">Manage products and fire sales</p>
                  </div>
                </Button>
              </Link>
            </div>
          </CardContent>
        </Card>

        {/* All Participants */}
        <Card className="mb-8">
          <CardHeader>
            <CardTitle data-testid="participants-title">All Participants ({allParticipants?.length || 0})</CardTitle>
            <p className="text-sm text-muted-foreground">
              View all registered participants and their details
            </p>
          </CardHeader>
          <CardContent>
            {allParticipants && allParticipants.length > 0 ? (
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead className="bg-muted/50">
                    <tr>
                      <th className="px-6 py-3 text-left text-xs font-medium text-muted-foreground uppercase tracking-wider">
                        Name
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-muted-foreground uppercase tracking-wider">
                        Email
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-muted-foreground uppercase tracking-wider">
                        Phone
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-muted-foreground uppercase tracking-wider">
                        Agreements
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-muted-foreground uppercase tracking-wider">
                        Date Joined
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border">
                    {allParticipants.map((participant: SafeParticipant, index: number) => (
                      <tr key={participant.id} data-testid={`row-participant-${index}`}>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <div className="text-sm font-medium text-foreground" data-testid={`text-participant-name-${index}`}>
                            {participant.full_name}
                          </div>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <div className="text-sm text-muted-foreground" data-testid={`text-participant-email-${index}`}>
                            {participant.email}
                          </div>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <div className="text-sm text-muted-foreground" data-testid={`text-participant-phone-${index}`}>
                            {participant.phone || "—"}
                          </div>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <div className="flex gap-1">
                            <Badge 
                              className={participant.nda_signed ? "bg-green-100 text-green-800" : "bg-gray-100 text-gray-800"}
                              data-testid={`participant-nda-${index}`}
                            >
                              NDA {participant.nda_signed ? "✓" : "✗"}
                            </Badge>
                            <Badge 
                              className={participant.disclaimer_signed ? "bg-green-100 text-green-800" : "bg-gray-100 text-gray-800"}
                              data-testid={`participant-disclaimer-${index}`}
                            >
                              Disc {participant.disclaimer_signed ? "✓" : "✗"}
                            </Badge>
                          </div>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-muted-foreground" data-testid={`text-participant-joined-${index}`}>
                          {participant.date_joined ? formatDate(participant.date_joined.toString()) : "—"}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <p className="text-sm text-muted-foreground text-center py-8">No participants found</p>
            )}
          </CardContent>
        </Card>

        {/* Sales Pipeline Funnel */}
        <Card className="mb-8">
          <CardHeader>
            <CardTitle data-testid="funnel-title">Sales Pipeline Funnel</CardTitle>
            <p className="text-sm text-muted-foreground">
              Visual representation of deals progressing through each stage
            </p>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={300}>
              <BarChart 
                data={funnelData} 
                layout="vertical"
                margin={{ top: 5, right: 30, left: 100, bottom: 5 }}
              >
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis type="number" />
                <YAxis dataKey="stage" type="category" />
                <Tooltip 
                  formatter={(value: number) => [`${value} deals`, 'Count']}
                  contentStyle={{ backgroundColor: 'hsl(var(--card))', border: '1px solid hsl(var(--border))' }}
                />
                <Bar dataKey="count" radius={[0, 8, 8, 0]}>
                  {funnelData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.color} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
            <div className="mt-6 grid grid-cols-5 gap-4">
              {funnelData.map((stage, index) => {
                const prevCount = index > 0 ? funnelData[index - 1].count : 0;
                const conversionRate = prevCount > 0 ? Math.round((stage.count / prevCount) * 100) : null;
                return (
                  <div key={stage.stage} className="text-center">
                    <div 
                      className="w-4 h-4 rounded-full mx-auto mb-2" 
                      style={{ backgroundColor: stage.color }}
                    />
                    <p className="text-sm font-medium">{stage.stage}</p>
                    <p className="text-2xl font-bold" data-testid={`funnel-count-${index}`}>{stage.count}</p>
                    {index > 0 && (
                      <p className="text-xs text-muted-foreground" data-testid={`funnel-conversion-${index}`}>
                        {conversionRate !== null ? `${conversionRate}% conversion` : '—'}
                      </p>
                    )}
                  </div>
                );
              })}
            </div>
          </CardContent>
        </Card>

        {/* Pipeline Management */}
        <Card className="mb-8">
          <CardHeader>
            <div className="flex justify-between items-center">
              <CardTitle data-testid="pipeline-title">Deal Pipeline Management</CardTitle>
              <div className="flex gap-2">
                <Select value={filterParticipant} onValueChange={setFilterParticipant}>
                  <SelectTrigger className="w-52" data-testid="filter-participants">
                    <SelectValue placeholder="All Participants" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Participants</SelectItem>
                    {allLeads && Array.from(new Set(allLeads.map(l => l.participant_id))).map(pid => {
                      const participant = allLeads.find(l => l.participant_id === pid)?.participant;
                      return participant ? (
                        <SelectItem key={pid} value={pid?.toString() || ""}>{participant.full_name}</SelectItem>
                      ) : null;
                    })}
                  </SelectContent>
                </Select>
                <Select value={filterStatus} onValueChange={setFilterStatus}>
                  <SelectTrigger className="w-52" data-testid="filter-status">
                    <SelectValue placeholder="All Statuses" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Statuses</SelectItem>
                    <SelectItem value="New">New</SelectItem>
                    <SelectItem value="Docs Signed">Docs Signed</SelectItem>
                    <SelectItem value="Meeting Booked">Meeting Booked</SelectItem>
                    <SelectItem value="Deal Won">Deal Won</SelectItem>
                    <SelectItem value="Commission Paid">Commission Paid</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
          </CardHeader>
          <CardContent>
            {selectedLeadIds.length > 0 && (
              <div className="mb-4 p-4 bg-muted/50 rounded-lg flex items-center gap-4">
                <span className="text-sm font-medium">{selectedLeadIds.length} lead(s) selected</span>
                <Select value={bulkStatus} onValueChange={setBulkStatus}>
                  <SelectTrigger className="w-52" data-testid="bulk-status-select">
                    <SelectValue placeholder="Select status to apply" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="New">New</SelectItem>
                    <SelectItem value="Docs Signed">Docs Signed</SelectItem>
                    <SelectItem value="Meeting Booked">Meeting Booked</SelectItem>
                    <SelectItem value="Deal Won">Deal Won</SelectItem>
                    <SelectItem value="Commission Paid">Commission Paid</SelectItem>
                  </SelectContent>
                </Select>
                <Button 
                  onClick={handleBulkUpdate}
                  disabled={!bulkStatus || bulkUpdateMutation.isPending}
                  data-testid="button-bulk-update"
                >
                  {bulkUpdateMutation.isPending ? "Updating..." : "Apply to Selected"}
                </Button>
                <Button 
                  variant="outline" 
                  onClick={() => setSelectedLeadIds([])}
                  data-testid="button-clear-selection"
                >
                  Clear Selection
                </Button>
              </div>
            )}
            {leads && leads.length > 0 ? (
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead className="bg-muted/50">
                    <tr>
                      <th className="px-6 py-3 text-left">
                        <Checkbox
                          checked={selectedLeadIds.length === leads.length && leads.length > 0}
                          onCheckedChange={toggleSelectAll}
                          data-testid="checkbox-select-all"
                        />
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-muted-foreground uppercase tracking-wider">
                        Participant
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-muted-foreground uppercase tracking-wider">
                        Client Company
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-muted-foreground uppercase tracking-wider">
                        Deal Value
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-muted-foreground uppercase tracking-wider">
                        Status
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-muted-foreground uppercase tracking-wider">
                        Documents
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-muted-foreground uppercase tracking-wider">
                        Meeting
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-muted-foreground uppercase tracking-wider">
                        Actions
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border">
                    {leads.map((lead: any, index: number) => (
                      <tr key={lead.id} data-testid={`row-lead-${index}`}>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <Checkbox
                            checked={selectedLeadIds.includes(lead.id)}
                            onCheckedChange={() => toggleSelectLead(lead.id)}
                            data-testid={`checkbox-lead-${index}`}
                          />
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <div>
                            <div className="text-sm font-medium text-foreground" data-testid={`text-participant-${index}`}>
                              {lead.participant?.full_name || "Unknown"}
                            </div>
                            <div className="text-sm text-muted-foreground">
                              {lead.participant?.email || "No email"}
                            </div>
                          </div>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <div>
                            <div className="text-sm font-medium text-foreground" data-testid={`text-company-${index}`}>
                              {lead.company_name}
                            </div>
                            <div className="text-sm text-muted-foreground">
                              {lead.contact_name}
                            </div>
                          </div>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-foreground" data-testid={`text-value-${index}`}>
                          {formatCurrency(lead.deal_value_gp)}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <Select
                            value={lead.status}
                            onValueChange={(value) => updateLeadMutation.mutate({ leadId: lead.id, status: value })}
                            data-testid={`select-status-${index}`}
                          >
                            <SelectTrigger className="w-40">
                              <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="New">New</SelectItem>
                              <SelectItem value="Docs Signed">Docs Signed</SelectItem>
                              <SelectItem value="Meeting Booked">Meeting Booked</SelectItem>
                              <SelectItem value="Deal Won">Deal Won</SelectItem>
                              <SelectItem value="Commission Paid">Commission Paid</SelectItem>
                            </SelectContent>
                          </Select>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <div className="flex gap-1">
                            <Badge 
                              className={lead.nda_pdf_url ? "bg-green-100 text-green-800" : "bg-gray-100 text-gray-800"}
                              data-testid={`nda-status-${index}`}
                            >
                              NDA {lead.nda_pdf_url ? "✓" : "⏳"}
                            </Badge>
                            <Badge 
                              className={lead.disclaimer_pdf_url ? "bg-green-100 text-green-800" : "bg-gray-100 text-gray-800"}
                              data-testid={`disclaimer-status-${index}`}
                            >
                              Disc {lead.disclaimer_pdf_url ? "✓" : "⏳"}
                            </Badge>
                          </div>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm">
                          {lead.meeting_link ? (
                            <Button variant="link" size="sm" data-testid={`meeting-scheduled-${index}`}>
                              <Calendar className="h-4 w-4 mr-1" />
                              Scheduled
                            </Button>
                          ) : (
                            <Button 
                              variant="link" 
                              size="sm" 
                              onClick={() => openScheduleDialog(lead)}
                              data-testid={`schedule-meeting-${index}`}
                            >
                              <CalendarPlus className="h-4 w-4 mr-1" />
                              Schedule
                            </Button>
                          )}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <div className="flex gap-2">
                            <Button 
                              variant="ghost" 
                              size="sm" 
                              onClick={() => setSelectedLead(lead)}
                              data-testid={`button-view-${index}`}
                            >
                              <Eye className="h-4 w-4" />
                            </Button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <div className="text-center py-8" data-testid="no-leads-message">
                <p className="text-muted-foreground">No leads found.</p>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Commission Processing */}
        <Card>
          <CardHeader>
            <CardTitle data-testid="commission-title">Commission Processing</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid md:grid-cols-2 gap-8">
              <div>
                <h4 className="font-medium mb-4" data-testid="pending-commissions-title">Pending Commission Calculations</h4>
                <div className="space-y-4">
                  {pendingCommissions && pendingCommissions.length > 0 ? (
                    pendingCommissions.map((commission: any, index: number) => (
                      <Card key={commission.id} className="border border-border" data-testid={`commission-card-${index}`}>
                        <CardContent className="p-4">
                          <div className="flex justify-between items-start mb-2">
                            <div>
                              <div className="font-medium" data-testid={`commission-title-${index}`}>
                                Commission #{commission.id}
                              </div>
                              <div className="text-sm text-muted-foreground">
                                Lead ID: {commission.lead_id}
                              </div>
                            </div>
                            <Badge className="bg-yellow-100 text-yellow-800">Pending</Badge>
                          </div>
                          <div className="grid grid-cols-2 gap-4 text-sm">
                            <div>
                              <span className="text-muted-foreground">Total GP:</span>
                              <span className="font-medium ml-2" data-testid={`total-gp-${index}`}>
                                {formatCurrency(commission.total_gp)}
                              </span>
                            </div>
                            <div>
                              <span className="text-muted-foreground">Commission (50%):</span>
                              <span className="font-medium ml-2" data-testid={`commission-amount-${index}`}>
                                {formatCurrency(commission.participant_share)}
                              </span>
                            </div>
                          </div>
                          <div className="flex gap-2 mt-3">
                            <Button
                              size="sm"
                              onClick={() => processCommissionMutation.mutate(commission.id)}
                              disabled={processCommissionMutation.isPending}
                              data-testid={`button-process-${index}`}
                            >
                              {processCommissionMutation.isPending ? "Processing..." : "Process Payment"}
                            </Button>
                            <Button variant="secondary" size="sm" data-testid={`button-review-${index}`}>
                              Review Details
                            </Button>
                          </div>
                        </CardContent>
                      </Card>
                    ))
                  ) : (
                    <div className="text-center py-8" data-testid="no-pending-commissions">
                      <p className="text-muted-foreground">No pending commissions found.</p>
                    </div>
                  )}
                </div>
              </div>
              
              <div>
                <h4 className="font-medium mb-4" data-testid="recent-payments-title">Recent Commission Payments</h4>
                <div className="space-y-3">
                  <div className="text-center py-8" data-testid="no-recent-payments">
                    <p className="text-muted-foreground">No recent payments to display.</p>
                  </div>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Lead Details Dialog */}
      <Dialog open={!!selectedLead} onOpenChange={(open) => !open && setSelectedLead(null)}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>Lead Details</DialogTitle>
          </DialogHeader>
          {selectedLead && (
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <p className="text-sm text-muted-foreground">Company Name</p>
                  <p className="font-semibold" data-testid="dialog-company-name">{selectedLead.company_name}</p>
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">Status</p>
                  <Badge className={getStatusBadgeClass(selectedLead.status || "New")} data-testid="dialog-status">
                    {selectedLead.status || "New"}
                  </Badge>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <p className="text-sm text-muted-foreground">Deal Value (Gross Profit)</p>
                  <p className="font-semibold text-lg" data-testid="dialog-deal-value">
                    {formatCurrency(selectedLead.deal_value_gp)}
                  </p>
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">Commission (50%)</p>
                  <p className="font-semibold text-lg text-green-600" data-testid="dialog-commission">
                    {formatCurrency(selectedLead.deal_value_gp * 0.5)}
                  </p>
                </div>
              </div>

              <div>
                <p className="text-sm text-muted-foreground">Participant</p>
                <p className="font-medium" data-testid="dialog-participant">
                  {selectedLead.participant?.full_name || "Unknown"} ({selectedLead.participant?.email || "N/A"})
                </p>
              </div>

              <div>
                <p className="text-sm text-muted-foreground">Date Submitted</p>
                <p className="font-medium" data-testid="dialog-date-submitted">
                  {selectedLead.date_submitted ? formatDate(selectedLead.date_submitted.toString()) : "N/A"}
                </p>
              </div>

              <div className="border rounded-lg p-4">
                <div className="space-y-2">
                  <div>
                    <p className="text-sm text-muted-foreground">Contact Person</p>
                    <p className="font-medium" data-testid="dialog-contact-name">{selectedLead.contact_name}</p>
                  </div>
                  <div>
                    <p className="text-sm text-muted-foreground">Email</p>
                    <p className="font-medium" data-testid="dialog-contact-email">{selectedLead.contact_email}</p>
                  </div>
                  {selectedLead.contact_phone && (
                    <div>
                      <p className="text-sm text-muted-foreground">Phone</p>
                      <p className="font-medium" data-testid="dialog-contact-phone">{selectedLead.contact_phone}</p>
                    </div>
                  )}
                </div>
              </div>

              {selectedLead.deal_description && (
                <div className="border-t pt-4">
                  <p className="text-sm text-muted-foreground mb-2">Deal Description</p>
                  <p className="text-sm" data-testid="dialog-description">{selectedLead.deal_description}</p>
                </div>
              )}

              {selectedLead.meeting_link && (
                <div className="border-t pt-4">
                  <p className="text-sm text-muted-foreground mb-3">Meeting</p>
                  <a 
                    href={selectedLead.meeting_link} 
                    target="_blank" 
                    rel="noopener noreferrer"
                    className="text-primary hover:underline text-sm"
                    data-testid="dialog-meeting-link"
                  >
                    View Meeting Details
                  </a>
                </div>
              )}

              <div className="border-t pt-4">
                <p className="text-sm text-muted-foreground mb-3">Documents</p>
                <div className="flex gap-2">
                  <Badge 
                    className={selectedLead.nda_pdf_url ? "bg-green-100 text-green-800" : "bg-gray-100 text-gray-800"}
                    data-testid="dialog-nda-status"
                  >
                    NDA {selectedLead.nda_pdf_url ? "✓" : "⏳"}
                  </Badge>
                  <Badge 
                    className={selectedLead.disclaimer_pdf_url ? "bg-green-100 text-green-800" : "bg-gray-100 text-gray-800"}
                    data-testid="dialog-disclaimer-status"
                  >
                    Disclaimer {selectedLead.disclaimer_pdf_url ? "✓" : "⏳"}
                  </Badge>
                </div>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* Schedule Meeting Dialog */}
      <Dialog open={scheduleDialogOpen} onOpenChange={setScheduleDialogOpen}>
        <DialogContent className="sm:max-w-[500px]" data-testid="schedule-meeting-dialog">
          <DialogHeader>
            <DialogTitle>Schedule Meeting for {leadToSchedule?.company_name}</DialogTitle>
            <DialogDescription>
              Schedule a meeting on behalf of the client and invite additional participants.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label htmlFor="meeting-date">Date</Label>
              <Input
                id="meeting-date"
                type="date"
                value={meetingDate}
                onChange={(e) => setMeetingDate(e.target.value)}
                data-testid="input-meeting-date"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="meeting-time">Time</Label>
              <Input
                id="meeting-time"
                type="time"
                value={meetingTime}
                onChange={(e) => setMeetingTime(e.target.value)}
                data-testid="input-meeting-time"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="meeting-duration">Duration (minutes)</Label>
              <Select value={meetingDuration} onValueChange={setMeetingDuration}>
                <SelectTrigger id="meeting-duration" data-testid="select-meeting-duration">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="30">30 minutes</SelectItem>
                  <SelectItem value="60">60 minutes</SelectItem>
                  <SelectItem value="90">90 minutes</SelectItem>
                  <SelectItem value="120">120 minutes</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label>Additional Participants (optional)</Label>
              <p className="text-xs text-muted-foreground mb-2">
                Meeting invites will be sent to: {leadToSchedule?.contact_email}, {leadToSchedule?.participant?.email}, and any additional participants below.
              </p>
              {additionalParticipants.map((email, index) => (
                <div key={index} className="flex gap-2">
                  <Input
                    type="email"
                    placeholder="participant@example.com"
                    value={email}
                    onChange={(e) => updateParticipantEmail(index, e.target.value)}
                    data-testid={`input-participant-${index}`}
                  />
                  {additionalParticipants.length > 1 && (
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => removeParticipantField(index)}
                      data-testid={`button-remove-participant-${index}`}
                    >
                      Remove
                    </Button>
                  )}
                </div>
              ))}
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={addParticipantField}
                data-testid="button-add-participant"
              >
                <PlusCircle className="h-4 w-4 mr-2" />
                Add Participant
              </Button>
            </div>

            <div className="flex justify-end gap-2 pt-4">
              <Button
                type="button"
                variant="outline"
                onClick={() => setScheduleDialogOpen(false)}
                data-testid="button-cancel-schedule"
              >
                Cancel
              </Button>
              <Button
                type="button"
                onClick={handleScheduleMeeting}
                disabled={!meetingDate || !meetingTime || scheduleMeetingMutation.isPending}
                data-testid="button-confirm-schedule"
              >
                {scheduleMeetingMutation.isPending ? "Scheduling..." : "Schedule Meeting"}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
