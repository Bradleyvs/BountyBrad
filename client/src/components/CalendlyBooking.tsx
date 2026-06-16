import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Calendar, Video, Users, Clock, CheckCircle, ExternalLink } from "lucide-react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";

interface CalendlyBookingProps {
  lead: any;
}

export default function CalendlyBooking({ lead }: CalendlyBookingProps) {
  const [meetingBooked, setMeetingBooked] = useState(!!lead.meeting_link);
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const bookMeetingMutation = useMutation({
    mutationFn: async (leadId: number) => {
      // Mock Calendly integration - in production this would integrate with actual Calendly API
      const mockMeetingLink = `https://calendly.com/splizr-team/deal-discussion-${leadId}`;
      const response = await apiRequest("PATCH", `/api/leads/${leadId}`, {
        meeting_link: mockMeetingLink,
        status: "Meeting Booked"
      });
      return response.json();
    },
    onSuccess: (updatedLead) => {
      setMeetingBooked(true);
      toast({
        title: "Meeting Scheduled Successfully",
        description: `Meeting link has been sent to ${lead.contact_email}`,
      });
      queryClient.invalidateQueries({ queryKey: ["/api/leads"] });
    },
    onError: (error) => {
      toast({
        title: "Booking Failed",
        description: "There was an error scheduling the meeting. Please try again.",
        variant: "destructive",
      });
    },
  });

  const handleOpenCalendly = () => {
    if (!meetingBooked) {
      bookMeetingMutation.mutate(lead.id);
    }
  };

  return (
    <section id="calendly-booking" className="py-16 bg-background">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2" data-testid="calendly-title">
              <Calendar className="h-6 w-6" />
              Schedule Client Meeting
            </CardTitle>
            <p className="text-muted-foreground" data-testid="calendly-description">
              Use the integrated calendar below to book a meeting between your client and our business development team.
            </p>
          </CardHeader>
          <CardContent>
            <div className="grid md:grid-cols-3 gap-8">
              <div className="md:col-span-1">
                <div className="space-y-6">
                  <div>
                    <h3 className="text-lg font-semibold mb-2" data-testid="meeting-details-title">Meeting Details</h3>
                    <div className="text-sm text-muted-foreground space-y-2">
                      <div className="flex items-center gap-2">
                        <Clock className="h-4 w-4" />
                        <span><strong>Duration:</strong> 30 minutes</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <Video className="h-4 w-4" />
                        <span><strong>Type:</strong> Video Conference</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <Users className="h-4 w-4" />
                        <span><strong>Attendees:</strong> Client + BD Team</span>
                      </div>
                    </div>
                  </div>
                  
                  <div>
                    <h3 className="text-lg font-semibold mb-2" data-testid="deal-info-title">Deal Information</h3>
                    <div className="text-sm space-y-2">
                      <div className="flex justify-between">
                        <span className="text-muted-foreground">Client:</span>
                        <span data-testid="text-client-company">{lead.company_name}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-muted-foreground">Contact:</span>
                        <span data-testid="text-contact-name">{lead.contact_name}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-muted-foreground">Value:</span>
                        <span data-testid="text-deal-value">R {lead.deal_value_gp?.toLocaleString()}</span>
                      </div>
                    </div>
                  </div>

                  <Card className="bg-muted/50">
                    <CardContent className="p-4">
                      <h4 className="font-medium mb-2" data-testid="prep-tips-title">Preparation Tips</h4>
                      <ul className="text-sm text-muted-foreground space-y-1">
                        <li>• Brief your client about Splizr.io</li>
                        <li>• Share meeting link in advance</li>
                        <li>• Confirm client availability</li>
                      </ul>
                    </CardContent>
                  </Card>
                </div>
              </div>
              
              <div className="md:col-span-2">
                <Card className="border border-border">
                  <CardContent className="p-6">
                    {!meetingBooked ? (
                      <div className="text-center py-12">
                        <Calendar className="h-16 w-16 text-primary mx-auto mb-4" />
                        <h3 className="text-lg font-semibold mb-2" data-testid="calendly-integration-title">Calendly Integration</h3>
                        <p className="text-muted-foreground mb-6" data-testid="calendly-integration-description">
                          Interactive calendar widget would be embedded here
                        </p>
                        <Button
                          onClick={handleOpenCalendly}
                          disabled={bookMeetingMutation.isPending}
                          data-testid="button-open-calendly"
                        >
                          <ExternalLink className="h-4 w-4 mr-2" />
                          {bookMeetingMutation.isPending ? "Scheduling..." : "Open Calendly"}
                        </Button>
                      </div>
                    ) : (
                      <div className="text-center py-12">
                        <CheckCircle className="h-16 w-16 text-green-600 mx-auto mb-4" />
                        <h3 className="text-lg font-semibold mb-2 text-green-800" data-testid="meeting-confirmed-title">
                          Meeting Successfully Scheduled
                        </h3>
                        <p className="text-green-700" data-testid="meeting-confirmed-description">
                          Meeting details have been sent to {lead.contact_email}
                        </p>
                        <div className="mt-4">
                          <Badge className="bg-green-100 text-green-800" data-testid="status-meeting-booked">
                            Meeting Booked
                          </Badge>
                        </div>
                      </div>
                    )}
                  </CardContent>
                </Card>
                
                {meetingBooked && (
                  <Card className="mt-4 bg-green-50 border-green-200">
                    <CardContent className="p-4">
                      <div className="flex items-start gap-2">
                        <CheckCircle className="h-5 w-5 text-green-600 mt-0.5" />
                        <div className="text-sm">
                          <p className="font-medium text-green-800" data-testid="meeting-success-title">
                            Meeting Successfully Scheduled
                          </p>
                          <p className="text-green-700 mt-1" data-testid="meeting-success-description">
                            Meeting link has been automatically sent to <span className="font-medium">{lead.contact_email}</span>
                          </p>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                )}
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </section>
  );
}
