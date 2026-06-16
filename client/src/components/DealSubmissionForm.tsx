import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import type { InsertLead, Participant, Lead } from "@shared/schema";

interface DealSubmissionFormProps {
  currentParticipant: Participant | null;
  onLeadCreated: (lead: Lead) => void;
}

export default function DealSubmissionForm({ currentParticipant, onLeadCreated }: DealSubmissionFormProps) {
  const [formData, setFormData] = useState<InsertLead>({
    participant_id: currentParticipant?.id || 0,
    company_name: "",
    contact_name: "",
    contact_email: "",
    contact_phone: "",
    deal_value_gp: 0,
    deal_description: "",
  });

  const { toast } = useToast();
  const queryClient = useQueryClient();

  const submitDealMutation = useMutation({
    mutationFn: async (data: InsertLead) => {
      const response = await apiRequest("POST", "/api/leads", data);
      return response.json();
    },
    onSuccess: (lead) => {
      toast({
        title: "Deal Submitted Successfully",
        description: "Your deal has been submitted. Please proceed to sign the required documents.",
      });
      queryClient.invalidateQueries({ queryKey: ["/api/leads"] });
      onLeadCreated(lead);
    },
    onError: (error) => {
      toast({
        title: "Submission Failed",
        description: "There was an error submitting your deal. Please try again.",
        variant: "destructive",
      });
    },
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    
    // Check if participant is available
    if (!currentParticipant) {
      toast({
        title: "Registration Required",
        description: "Please register as a participant before submitting a deal.",
        variant: "destructive",
      });
      return;
    }
    
    if (!formData.company_name || !formData.contact_name || !formData.contact_email || !formData.deal_description || formData.deal_value_gp <= 0) {
      toast({
        title: "Validation Error",
        description: "Please fill in all required fields with valid values.",
        variant: "destructive",
      });
      return;
    }

    // Ensure participant_id is set from currentParticipant
    const submissionData = { ...formData, participant_id: currentParticipant.id };
    submitDealMutation.mutate(submissionData);
  };

  return (
    <section id="submit-deal" className="py-16 bg-background">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
        <Card>
          <CardHeader>
            <CardTitle data-testid="deal-form-title">Submit a New Deal</CardTitle>
            <p className="text-muted-foreground" data-testid="deal-form-description">
              Provide details about the business opportunity you'd like to refer to our team.
            </p>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-6">
              <div className="grid md:grid-cols-2 gap-6">
                <div>
                  <Label htmlFor="company_name">Client Company Name *</Label>
                  <Input
                    id="company_name"
                    value={formData.company_name}
                    onChange={(e) => setFormData(prev => ({ ...prev, company_name: e.target.value }))}
                    placeholder="ABC Corporation"
                    required
                    data-testid="input-company-name"
                  />
                </div>
                <div>
                  <Label htmlFor="deal_value">Expected Deal Value (R) *</Label>
                  <Input
                    id="deal_value"
                    type="number"
                    value={formData.deal_value_gp}
                    onChange={(e) => setFormData(prev => ({ ...prev, deal_value_gp: parseFloat(e.target.value) || 0 }))}
                    placeholder="500000"
                    required
                    data-testid="input-deal-value"
                  />
                </div>
              </div>

              <div className="border-t border-border pt-6">
                <h3 className="text-lg font-semibold mb-4" data-testid="contact-info-heading">Primary Contact Information</h3>
                <div className="grid md:grid-cols-2 gap-6">
                  <div>
                    <Label htmlFor="contact_name">Contact Name *</Label>
                    <Input
                      id="contact_name"
                      value={formData.contact_name}
                      onChange={(e) => setFormData(prev => ({ ...prev, contact_name: e.target.value }))}
                      placeholder="Jane Smith"
                      required
                      data-testid="input-contact-name"
                    />
                  </div>
                  <div>
                    <Label htmlFor="contact_email">Contact Email *</Label>
                    <Input
                      id="contact_email"
                      type="email"
                      value={formData.contact_email}
                      onChange={(e) => setFormData(prev => ({ ...prev, contact_email: e.target.value }))}
                      placeholder="jane@company.com"
                      required
                      data-testid="input-contact-email"
                    />
                  </div>
                </div>
                <div className="mt-4">
                  <Label htmlFor="contact_phone">Contact Phone (Optional)</Label>
                  <Input
                    id="contact_phone"
                    type="tel"
                    value={formData.contact_phone || ""}
                    onChange={(e) => setFormData(prev => ({ ...prev, contact_phone: e.target.value }))}
                    placeholder="+27 XXX XXX XXXX"
                    data-testid="input-contact-phone"
                  />
                </div>
              </div>

              <div>
                <Label htmlFor="description">Deal Description *</Label>
                <Textarea
                  id="description"
                  value={formData.deal_description}
                  onChange={(e) => setFormData(prev => ({ ...prev, deal_description: e.target.value }))}
                  rows={4}
                  placeholder="Brief description of the opportunity, client needs, and timeline..."
                  required
                  data-testid="textarea-description"
                />
              </div>

              <div className="bg-muted/50 p-4 rounded-lg" data-testid="next-steps-info">
                <h4 className="font-medium mb-2">Next Steps After Submission</h4>
                <ul className="text-sm text-muted-foreground space-y-1">
                  <li>• You'll need to digitally sign an NDA and disclaimer</li>
                  <li>• We'll provide a Calendly link to schedule the client meeting</li>
                  <li>• You can track the deal progress in your dashboard</li>
                </ul>
              </div>

              <div className="flex gap-4">
                <Button
                  type="submit"
                  disabled={submitDealMutation.isPending}
                  data-testid="button-submit-deal"
                >
                  {submitDealMutation.isPending ? "Submitting..." : "Submit Deal"}
                </Button>
                <Button
                  type="button"
                  variant="secondary"
                  data-testid="button-save-draft"
                >
                  Save as Draft
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      </div>
    </section>
  );
}
