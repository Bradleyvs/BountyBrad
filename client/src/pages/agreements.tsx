import { useState, useEffect } from "react";
import { useAuth } from "@/hooks/use-auth";
import { useLocation } from "wouter";
import { useMutation } from "@tanstack/react-query";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import { FileText, Shield, CheckCircle, Pen, Calendar } from "lucide-react";
import ESignatureModal from "@/components/ESignatureModal";

interface SignerInfo {
  fullName: string;
  email: string;
  date: string;
  ipAddress?: string;
}

export default function Agreements() {
  const { user } = useAuth();
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const [ndaModalOpen, setNdaModalOpen] = useState(false);
  const [disclaimerModalOpen, setDisclaimerModalOpen] = useState(false);
  const [ndaSigned, setNdaSigned] = useState(false);
  const [disclaimerSigned, setDisclaimerSigned] = useState(false);
  const [ndaSignatureData, setNdaSignatureData] = useState<string>("");
  const [disclaimerSignatureData, setDisclaimerSignatureData] = useState<string>("");

  useEffect(() => {
    if (user && user.nda_signed && user.disclaimer_signed) {
      setLocation("/");
    }
  }, [user, setLocation]);

  const signAgreementsMutation = useMutation({
    mutationFn: async (agreementData: {
      nda_signed: boolean;
      nda_signature_data?: string;
      disclaimer_signed: boolean;
      disclaimer_signature_data?: string;
    }) => {
      const res = await apiRequest("PATCH", `/api/participants/${user?.id}/agreements`, agreementData);
      if (!res.ok) {
        throw new Error("Failed to sign agreements");
      }
      return res.json();
    },
    onSuccess: (updatedUser) => {
      queryClient.setQueryData(["/api/user"], updatedUser);
      toast({
        title: "Agreements Signed Successfully",
        description: "Welcome to the Deal Bounty Portal!",
        className: "border-green-200 bg-green-50 text-green-800",
      });
      setLocation("/");
    },
    onError: () => {
      toast({
        title: "Signature Failed",
        description: "Failed to sign agreements. Please try again.",
        variant: "destructive",
      });
    },
  });

  const handleNdaSignature = (signatureData: string, signerInfo: SignerInfo) => {
    setNdaSignatureData(signatureData);
    setNdaSigned(true);
    toast({
      title: "NDA Signed Successfully",
      description: "Non-Disclosure Agreement has been electronically signed.",
      className: "border-green-200 bg-green-50 text-green-800",
    });
  };

  const handleDisclaimerSignature = (signatureData: string, signerInfo: SignerInfo) => {
    setDisclaimerSignatureData(signatureData);
    setDisclaimerSigned(true);
    toast({
      title: "Disclaimer Signed Successfully", 
      description: "Terms and Conditions have been electronically signed.",
      className: "border-green-200 bg-green-50 text-green-800",
    });
  };

  const handleSubmit = () => {
    if (!ndaSigned || !disclaimerSigned) {
      toast({
        title: "Electronic Signatures Required",
        description: "Please sign both documents electronically to continue.",
        variant: "destructive",
      });
      return;
    }

    signAgreementsMutation.mutate({
      nda_signed: true,
      nda_signature_data: ndaSignatureData,
      disclaimer_signed: true,
      disclaimer_signature_data: disclaimerSignatureData,
    });
  };

  return (
    <div className="min-h-screen bg-background flex items-center justify-center p-4">
      <div className="max-w-4xl w-full space-y-6">
        <div className="text-center mb-8">
          <h1 className="text-3xl font-bold mb-2" data-testid="agreements-title">
            Before You Continue
          </h1>
          <p className="text-muted-foreground" data-testid="agreements-description">
            Please review and accept the following agreements to access the Deal Bounty Portal
          </p>
        </div>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Shield className="h-5 w-5" />
                Non-Disclosure Agreement (NDA)
              </div>
              {ndaSigned && (
                <Badge variant="outline" className="bg-green-50 text-green-700 border-green-200">
                  <CheckCircle className="h-3 w-3 mr-1" />
                  Signed
                </Badge>
              )}
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="bg-muted p-4 rounded-md h-32 overflow-y-auto text-sm">
              <p className="mb-3">
                <strong>Confidentiality Agreement:</strong> This Non-Disclosure Agreement protects confidential information shared during your participation in the Deal Bounty Portal.
              </p>
              <p>
                By signing, you agree to maintain strict confidentiality of all business information, client data, and trade secrets...
              </p>
            </div>
            
            {!ndaSigned ? (
              <Button 
                onClick={() => setNdaModalOpen(true)}
                className="w-full"
                variant="outline"
                data-testid="button-sign-nda"
              >
                <Pen className="h-4 w-4 mr-2" />
                Sign NDA Electronically
              </Button>
            ) : (
              <div className="flex items-center gap-2 text-green-600 p-3 bg-green-50 rounded-md">
                <CheckCircle className="h-5 w-5" />
                <div>
                  <p className="font-medium">Electronically Signed</p>
                  <p className="text-sm text-green-700">
                    <Calendar className="h-3 w-3 inline mr-1" />
                    {new Date().toLocaleDateString()}
                  </p>
                </div>
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <FileText className="h-5 w-5" />
                Terms & Conditions
              </div>
              {disclaimerSigned && (
                <Badge variant="outline" className="bg-green-50 text-green-700 border-green-200">
                  <CheckCircle className="h-3 w-3 mr-1" />
                  Signed
                </Badge>
              )}
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="bg-muted p-4 rounded-md h-32 overflow-y-auto text-sm">
              <p className="mb-3">
                <strong>Commission & Legal Terms:</strong> Outlines the 50/50 profit sharing structure, deal ownership, and legal obligations.
              </p>
              <p>
                By signing, you agree to the commission structure, compliance requirements, and liability terms...
              </p>
            </div>
            
            {!disclaimerSigned ? (
              <Button 
                onClick={() => setDisclaimerModalOpen(true)}
                className="w-full"
                variant="outline"
                data-testid="button-sign-disclaimer"
              >
                <Pen className="h-4 w-4 mr-2" />
                Sign Terms & Conditions Electronically
              </Button>
            ) : (
              <div className="flex items-center gap-2 text-green-600 p-3 bg-green-50 rounded-md">
                <CheckCircle className="h-5 w-5" />
                <div>
                  <p className="font-medium">Electronically Signed</p>
                  <p className="text-sm text-green-700">
                    <Calendar className="h-3 w-3 inline mr-1" />
                    {new Date().toLocaleDateString()}
                  </p>
                </div>
              </div>
            )}
          </CardContent>
        </Card>

        <div className="flex justify-center">
          <Button
            size="lg"
            onClick={handleSubmit}
            disabled={!ndaSigned || !disclaimerSigned || signAgreementsMutation.isPending}
            data-testid="button-continue"
            className={ndaSigned && disclaimerSigned ? "bg-green-600 hover:bg-green-700" : ""}
          >
            {signAgreementsMutation.isPending ? "Processing..." : 
             ndaSigned && disclaimerSigned ? "Continue to Portal" : "Complete All Signatures to Continue"}
          </Button>
        </div>

        {/* E-Signature Modals */}
        <ESignatureModal
          documentTitle="Non-Disclosure Agreement (NDA)"
          documentContent={
            <div className="space-y-4 text-sm">
              <h3 className="font-semibold text-base">Confidentiality Agreement</h3>
              <p>
                This Non-Disclosure Agreement ("Agreement") is entered into by and between Splizr.io and you (the "Participant").
              </p>
              <div>
                <p className="font-medium mb-2">1. Confidential Information:</p>
                <p className="ml-4">
                  The Participant acknowledges that during their participation in the Deal Bounty Portal, they may be exposed to confidential and proprietary information including but not limited to business strategies, client information, financial data, and trade secrets.
                </p>
              </div>
              <div>
                <p className="font-medium mb-2">2. Obligations:</p>
                <div className="ml-4 space-y-1">
                  <p>• Keep all confidential information strictly confidential</p>
                  <p>• Not disclose any information to third parties without prior written consent</p>
                  <p>• Use the information solely for the purpose of performing their duties under this agreement</p>
                </div>
              </div>
              <div>
                <p className="font-medium mb-2">3. Term:</p>
                <p className="ml-4">
                  This agreement shall remain in effect indefinitely, even after the termination of the Participant's involvement with the Deal Bounty Portal.
                </p>
              </div>
            </div>
          }
          isOpen={ndaModalOpen}
          onOpenChange={setNdaModalOpen}
          onSignatureComplete={handleNdaSignature}
          participantName={user?.full_name || ""}
          participantEmail={user?.email || ""}
        />

        <ESignatureModal
          documentTitle="Terms & Conditions"
          documentContent={
            <div className="space-y-4 text-sm">
              <h3 className="font-semibold text-base">Deal Bounty Portal Terms</h3>
              <div>
                <p className="font-medium mb-2">1. Commission Structure:</p>
                <p className="ml-4">
                  Participants will receive 50% of the gross profit from successfully closed deals. Commission payments are subject to deal completion and payment receipt by Splizr.io.
                </p>
              </div>
              <div>
                <p className="font-medium mb-2">2. Deal Ownership:</p>
                <p className="ml-4">
                  All deals submitted through this portal become the property of Splizr.io. Participants may not pursue these opportunities independently or through other channels.
                </p>
              </div>
              <div>
                <p className="font-medium mb-2">3. No Guarantee:</p>
                <p className="ml-4">
                  Submission of a deal does not guarantee commission payment. Payment is contingent upon successful deal closure and receipt of payment from the client.
                </p>
              </div>
              <div>
                <p className="font-medium mb-2">4. Compliance:</p>
                <p className="ml-4">
                  Participants must comply with all applicable laws and regulations. Splizr.io reserves the right to reject any deal or terminate participation at its sole discretion.
                </p>
              </div>
              <div>
                <p className="font-medium mb-2">5. Liability:</p>
                <p className="ml-4">
                  Splizr.io is not liable for any losses, damages, or expenses incurred by participants in connection with their participation in this program.
                </p>
              </div>
            </div>
          }
          isOpen={disclaimerModalOpen}
          onOpenChange={setDisclaimerModalOpen}
          onSignatureComplete={handleDisclaimerSignature}
          participantName={user?.full_name || ""}
          participantEmail={user?.email || ""}
        />
      </div>
    </div>
  );
}
