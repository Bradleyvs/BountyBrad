import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { FileText, Eye, PenTool, Clock, CheckCircle, Info } from "lucide-react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import type { Lead } from "@shared/schema";

interface DocumentSigningProps {
  lead: Lead;
  onDocumentsSigned: (lead: Lead) => void;
}

export default function DocumentSigning({ lead, onDocumentsSigned }: DocumentSigningProps) {
  const [signingStatus, setSigningStatus] = useState({
    nda: lead.nda_pdf_url ? "signed" : "pending",
    disclaimer: lead.disclaimer_pdf_url ? "signed" : "pending",
  });

  const { toast } = useToast();
  const queryClient = useQueryClient();

  const signDocumentMutation = useMutation({
    mutationFn: async ({ leadId, documentType }: { leadId: number; documentType: string }) => {
      // Mock document signing - in production this would integrate with DocuSign or similar
      const mockPdfUrl = `/api/documents/signed-${documentType}-${leadId}.pdf`;
      
      // Prepare update data
      let updateData: Partial<Lead> = {};
      if (documentType === "nda") {
        updateData.nda_pdf_url = mockPdfUrl;
        // Only update status if disclaimer is already signed
        if (lead.disclaimer_pdf_url) {
          updateData.status = "Docs Signed";
        }
      } else if (documentType === "disclaimer") {
        updateData.disclaimer_pdf_url = mockPdfUrl;
        // Only update status if NDA is already signed
        if (lead.nda_pdf_url) {
          updateData.status = "Docs Signed";
        }
      }
      
      const response = await apiRequest("PATCH", `/api/leads/${leadId}`, updateData);
      return response.json();
    },
    onSuccess: (updatedLead, variables) => {
      const { documentType } = variables;
      setSigningStatus(prev => ({ ...prev, [documentType]: "signed" }));
      
      toast({
        title: "Document Signed Successfully",
        description: `Your ${documentType.toUpperCase()} has been signed and stored securely.`,
      });
      
      queryClient.invalidateQueries({ queryKey: ["/api/leads"] });
      onDocumentsSigned(updatedLead);
    },
    onError: (error) => {
      toast({
        title: "Signing Failed", 
        description: "There was an error signing the document. Please try again.",
        variant: "destructive",
      });
    },
  });

  const handleSign = (documentType: "nda" | "disclaimer") => {
    signDocumentMutation.mutate({ leadId: lead.id, documentType });
  };

  return (
    <section id="document-signing" className="py-16 bg-secondary/30">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2" data-testid="document-signing-title">
              <FileText className="h-6 w-6" />
              Document Signing Required
            </CardTitle>
            <p className="text-muted-foreground" data-testid="document-signing-description">
              Please review and sign the required legal documents to proceed with your deal submission.
            </p>
          </CardHeader>
          <CardContent className="space-y-6">
            {/* NDA Document */}
            <Card className="border border-border">
              <CardContent className="p-6">
                <div className="flex items-center justify-between mb-4">
                  <div>
                    <h3 className="text-lg font-semibold" data-testid="nda-title">Non-Disclosure Agreement (NDA)</h3>
                    <p className="text-sm text-muted-foreground">Protects confidential business information</p>
                  </div>
                  <Badge
                    variant={signingStatus.nda === "signed" ? "default" : "secondary"}
                    className={signingStatus.nda === "signed" ? "bg-green-100 text-green-800" : "bg-yellow-100 text-yellow-800"}
                    data-testid="nda-status"
                  >
                    {signingStatus.nda === "signed" ? (
                      <>
                        <CheckCircle className="h-3 w-3 mr-1" />
                        Signed
                      </>
                    ) : (
                      <>
                        <Clock className="h-3 w-3 mr-1" />
                        Pending Signature
                      </>
                    )}
                  </Badge>
                </div>
                
                <div className="bg-muted/30 p-4 rounded-md mb-4">
                  <div className="text-sm space-y-2">
                    <p><strong>Document Summary:</strong></p>
                    <p>This NDA ensures that all client information and deal details shared through the Bounty Portal remain confidential and are used solely for the purpose of business development.</p>
                  </div>
                </div>
                
                <div className="flex gap-4">
                  <Button
                    variant="outline"
                    data-testid="button-review-nda"
                  >
                    <Eye className="h-4 w-4 mr-2" />
                    Review Full Document
                  </Button>
                  {signingStatus.nda === "pending" && (
                    <Button
                      onClick={() => handleSign("nda")}
                      disabled={signDocumentMutation.isPending}
                      className="bg-green-600 hover:bg-green-700"
                      data-testid="button-sign-nda"
                    >
                      <PenTool className="h-4 w-4 mr-2" />
                      {signDocumentMutation.isPending ? "Signing..." : "Sign Electronically"}
                    </Button>
                  )}
                </div>
              </CardContent>
            </Card>

            {/* Disclaimer Document */}
            <Card className="border border-border">
              <CardContent className="p-6">
                <div className="flex items-center justify-between mb-4">
                  <div>
                    <h3 className="text-lg font-semibold" data-testid="disclaimer-title">Commission Disclaimer</h3>
                    <p className="text-sm text-muted-foreground">Terms and conditions for commission payments</p>
                  </div>
                  <Badge
                    variant={signingStatus.disclaimer === "signed" ? "default" : "secondary"}
                    className={signingStatus.disclaimer === "signed" ? "bg-green-100 text-green-800" : "bg-yellow-100 text-yellow-800"}
                    data-testid="disclaimer-status"
                  >
                    {signingStatus.disclaimer === "signed" ? (
                      <>
                        <CheckCircle className="h-3 w-3 mr-1" />
                        Signed
                      </>
                    ) : (
                      <>
                        <Clock className="h-3 w-3 mr-1" />
                        Pending Signature
                      </>
                    )}
                  </Badge>
                </div>
                
                <div className="bg-muted/30 p-4 rounded-md mb-4">
                  <div className="text-sm space-y-2">
                    <p><strong>Key Terms:</strong></p>
                    <ul className="list-disc list-inside space-y-1">
                      <li>50% commission split on gross profit from successful deals</li>
                      <li>Payment processed within 30 days of deal closure</li>
                      <li>Commission calculated after all project costs deducted</li>
                    </ul>
                  </div>
                </div>
                
                <div className="flex gap-4">
                  <Button
                    variant="outline"
                    data-testid="button-review-disclaimer"
                  >
                    <Eye className="h-4 w-4 mr-2" />
                    Review Full Document
                  </Button>
                  {signingStatus.disclaimer === "pending" && (
                    <Button
                      onClick={() => handleSign("disclaimer")}
                      disabled={signDocumentMutation.isPending}
                      className="bg-green-600 hover:bg-green-700"
                      data-testid="button-sign-disclaimer"
                    >
                      <PenTool className="h-4 w-4 mr-2" />
                      {signDocumentMutation.isPending ? "Signing..." : "Sign Electronically"}
                    </Button>
                  )}
                </div>
              </CardContent>
            </Card>

            {/* Information Panel */}
            <Card className="bg-blue-50 border-blue-200">
              <CardContent className="p-4">
                <div className="flex items-start gap-2">
                  <Info className="h-5 w-5 text-blue-600 mt-0.5" />
                  <div className="text-sm">
                    <p className="font-medium text-blue-800" data-testid="signature-info-title">About Electronic Signatures</p>
                    <p className="text-blue-700 mt-1" data-testid="signature-info-description">
                      Your electronic signature is legally binding and equivalent to a handwritten signature. All signed documents are securely stored and accessible in your dashboard.
                    </p>
                  </div>
                </div>
              </CardContent>
            </Card>
          </CardContent>
        </Card>
      </div>
    </section>
  );
}
