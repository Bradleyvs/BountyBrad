import { useState } from "react";
import { useParams, useLocation } from "wouter";
import { useQuery, useMutation } from "@tanstack/react-query";
import { useAuth } from "@/hooks/use-auth";
import { apiRequest, queryClient } from "@/lib/queryClient";
import Navigation from "@/components/Navigation";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { useToast } from "@/hooks/use-toast";
import { CheckCircle2, Calendar, Building2, DollarSign, User, Mail, Phone, Clock } from "lucide-react";
import type { Lead } from "@shared/schema";

export default function Booking() {
  const { id } = useParams();
  const [, setLocation] = useLocation();
  const { user } = useAuth();
  const { toast } = useToast();
  const [selectedDate, setSelectedDate] = useState("");
  const [selectedTime, setSelectedTime] = useState("");

  const { data: lead, isLoading } = useQuery<Lead>({
    queryKey: ["/api/leads", id],
    enabled: !!id,
  });

  const scheduleMeetingMutation = useMutation({
    mutationFn: async () => {
      if (!selectedDate || !selectedTime) {
        throw new Error("Please select both date and time");
      }

      // Send date and time as separate values to let backend handle SAST timezone
      const res = await apiRequest("POST", "/api/calendar/schedule", {
        leadId: parseInt(id!),
        date: selectedDate,
        time: selectedTime,
        duration: 60,
      });

      if (!res.ok) {
        const error = await res.json();
        throw new Error(error.error || "Failed to schedule meeting");
      }
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/leads", id] });
      toast({
        title: "Meeting Scheduled!",
        description: "Calendar invite has been sent to all attendees via Gmail",
      });
    },
    onError: (error: Error) => {
      toast({
        title: "Scheduling Failed",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const formatCurrency = (amount: number) => {
    return `R ${amount?.toLocaleString() || 0}`;
  };

  const getMinDate = () => {
    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);
    return tomorrow.toISOString().split('T')[0];
  };

  const getBusinessHourTimeSlots = () => {
    const slots = [];
    for (let hour = 9; hour < 17; hour++) {
      slots.push(`${hour.toString().padStart(2, '0')}:00`);
      slots.push(`${hour.toString().padStart(2, '0')}:30`);
    }
    return slots;
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-background">
        <Navigation />
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
          <div className="text-center">Loading...</div>
        </div>
      </div>
    );
  }

  if (!lead) {
    return (
      <div className="min-h-screen bg-background">
        <Navigation />
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
          <div className="text-center">Deal not found</div>
        </div>
      </div>
    );
  }

  const isMeetingBooked = lead.status === "Meeting Booked" && lead.meeting_link;

  return (
    <div className="min-h-screen bg-background">
      <Navigation />
      
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
        <div className="mb-8">
          <div className="flex items-center gap-3 mb-4">
            <CheckCircle2 className="h-8 w-8 text-green-600" />
            <h2 className="text-3xl font-bold" data-testid="booking-title">Deal Submitted Successfully!</h2>
          </div>
          <p className="text-muted-foreground" data-testid="booking-description">
            {isMeetingBooked 
              ? "Your meeting has been scheduled. Check your Gmail for the calendar invite."
              : "Your deal has been submitted. Now schedule a meeting with our team to discuss the opportunity."}
          </p>
        </div>

        <div className="grid md:grid-cols-2 gap-8">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Building2 className="h-5 w-5" />
                Deal Summary
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <p className="text-sm text-muted-foreground">Company</p>
                <p className="font-semibold" data-testid="text-company">{lead.company_name}</p>
              </div>
              
              <div>
                <p className="text-sm text-muted-foreground">Deal Value (Gross Profit)</p>
                <p className="font-semibold text-lg" data-testid="text-deal-value">
                  {formatCurrency(lead.deal_value_gp)}
                </p>
              </div>

              <div>
                <p className="text-sm text-muted-foreground">Your Potential Commission (50%)</p>
                <p className="font-semibold text-2xl text-green-600" data-testid="text-commission">
                  {formatCurrency(lead.deal_value_gp * 0.5)}
                </p>
              </div>

              <div>
                <p className="text-sm text-muted-foreground mb-2">Status</p>
                <Badge data-testid="status-badge">{lead.status}</Badge>
              </div>

              <div className="pt-4 border-t">
                <p className="text-sm text-muted-foreground mb-2">Contact Information</p>
                <div className="space-y-2">
                  <div className="flex items-center gap-2 text-sm">
                    <User className="h-4 w-4 text-muted-foreground" />
                    <span data-testid="text-contact-name">{lead.contact_name}</span>
                  </div>
                  <div className="flex items-center gap-2 text-sm">
                    <Mail className="h-4 w-4 text-muted-foreground" />
                    <span data-testid="text-contact-email">{lead.contact_email}</span>
                  </div>
                  {lead.contact_phone && (
                    <div className="flex items-center gap-2 text-sm">
                      <Phone className="h-4 w-4 text-muted-foreground" />
                      <span data-testid="text-contact-phone">{lead.contact_phone}</span>
                    </div>
                  )}
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Calendar className="h-5 w-5" />
                Schedule Meeting
              </CardTitle>
            </CardHeader>
            <CardContent>
              {isMeetingBooked ? (
                <div className="space-y-4" data-testid="meeting-confirmed">
                  <div className="bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-800 rounded-lg p-4">
                    <div className="flex items-center gap-2 mb-2">
                      <CheckCircle2 className="h-5 w-5 text-green-600" />
                      <p className="font-semibold text-green-900 dark:text-green-100">Meeting Scheduled</p>
                    </div>
                    <p className="text-sm text-green-700 dark:text-green-300">
                      A calendar invite has been sent to your Gmail and to {lead.contact_email}
                    </p>
                  </div>
                  
                  <div className="space-y-2">
                    <Label>Calendar Event</Label>
                    <a 
                      href={lead.meeting_link || '#'} 
                      target="_blank" 
                      rel="noopener noreferrer"
                      className="block text-primary hover:underline text-sm"
                      data-testid="link-calendar-event"
                    >
                      View in Google Calendar →
                    </a>
                  </div>
                </div>
              ) : (
                <div className="space-y-4" data-testid="meeting-scheduler">
                  <div className="bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 rounded-lg p-4 mb-4">
                    <p className="text-sm text-blue-900 dark:text-blue-100 flex items-center gap-2">
                      <Clock className="h-4 w-4" />
                      Schedule a 1-hour meeting during business hours (9 AM - 5 PM SAST)
                    </p>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="meeting-date">Select Date</Label>
                    <Input
                      id="meeting-date"
                      type="date"
                      min={getMinDate()}
                      value={selectedDate}
                      onChange={(e) => setSelectedDate(e.target.value)}
                      data-testid="input-meeting-date"
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="meeting-time">Select Time (SAST)</Label>
                    <select
                      id="meeting-time"
                      value={selectedTime}
                      onChange={(e) => setSelectedTime(e.target.value)}
                      className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background file:border-0 file:bg-transparent file:text-sm file:font-medium placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
                      data-testid="select-meeting-time"
                    >
                      <option value="">Choose a time...</option>
                      {getBusinessHourTimeSlots().map((time) => (
                        <option key={time} value={time}>
                          {time}
                        </option>
                      ))}
                    </select>
                  </div>

                  <Button
                    className="w-full"
                    onClick={() => scheduleMeetingMutation.mutate()}
                    disabled={!selectedDate || !selectedTime || scheduleMeetingMutation.isPending}
                    data-testid="button-schedule-meeting"
                  >
                    {scheduleMeetingMutation.isPending ? (
                      "Scheduling..."
                    ) : (
                      "Schedule Meeting via Gmail Calendar"
                    )}
                  </Button>

                  <p className="text-xs text-muted-foreground text-center">
                    Meeting invites will be sent to your Gmail and the contact's email
                  </p>
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        <div className="mt-8 flex justify-center">
          <Button
            variant="outline"
            onClick={() => setLocation("/dashboard")}
            data-testid="button-back-dashboard"
          >
            Back to Dashboard
          </Button>
        </div>
      </div>
    </div>
  );
}
