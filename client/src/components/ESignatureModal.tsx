import React, { useRef, useState, useEffect } from "react";
import SignatureCanvas from "react-signature-canvas";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Pen, RotateCcw, Check, X, FileText, Calendar, User } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

interface ESignatureProps {
  documentTitle: string;
  documentContent: React.ReactNode;
  isOpen: boolean;
  onOpenChange: (open: boolean) => void;
  onSignatureComplete: (signatureData: string, signerInfo: SignerInfo) => void;
  participantName: string;
  participantEmail: string;
}

interface SignerInfo {
  fullName: string;
  email: string;
  date: string;
  ipAddress?: string;
}

export default function ESignatureModal({
  documentTitle,
  documentContent,
  isOpen,
  onOpenChange,
  onSignatureComplete,
  participantName,
  participantEmail,
}: ESignatureProps) {
  const sigCanvasRef = useRef<SignatureCanvas>(null);
  const { toast } = useToast();
  const [step, setStep] = useState<'review' | 'sign' | 'complete'>('review');
  const [signatureExists, setSignatureExists] = useState(false);
  const [signerInfo, setSignerInfo] = useState<SignerInfo>({
    fullName: participantName,
    email: participantEmail,
    date: new Date().toLocaleDateString(),
  });

  useEffect(() => {
    setSignerInfo({
      fullName: participantName,
      email: participantEmail,
      date: new Date().toLocaleDateString(),
    });
  }, [participantName, participantEmail]);

  const handleSignatureEnd = () => {
    if (sigCanvasRef.current) {
      const isEmpty = sigCanvasRef.current.isEmpty();
      setSignatureExists(!isEmpty);
    }
  };

  const clearSignature = () => {
    if (sigCanvasRef.current) {
      sigCanvasRef.current.clear();
      setSignatureExists(false);
    }
  };

  const handleComplete = () => {
    if (!signatureExists) {
      toast({
        title: "Signature Required",
        description: "Please provide your signature before completing the document.",
        variant: "destructive",
      });
      return;
    }

    if (!signerInfo.fullName.trim()) {
      toast({
        title: "Name Required",
        description: "Please enter your full name.",
        variant: "destructive",
      });
      return;
    }

    if (sigCanvasRef.current) {
      const signatureData = sigCanvasRef.current.toDataURL();
      const finalSignerInfo = {
        ...signerInfo,
        date: new Date().toISOString(),
      };

      onSignatureComplete(signatureData, finalSignerInfo);
      setStep('complete');
      
      toast({
        title: "Document Signed Successfully",
        description: `${documentTitle} has been electronically signed.`,
        className: "border-green-200 bg-green-50 text-green-800",
      });

      // Close modal after 2 seconds
      setTimeout(() => {
        onOpenChange(false);
        setStep('review');
        clearSignature();
      }, 2000);
    }
  };

  const resetModal = () => {
    setStep('review');
    clearSignature();
  };

  useEffect(() => {
    if (!isOpen) {
      resetModal();
    }
  }, [isOpen]);

  return (
    <Dialog open={isOpen} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-white">
            <FileText className="h-5 w-5" />
            Electronic Signature - {documentTitle}
          </DialogTitle>
          <DialogDescription className="text-gray-400">
            Please review the document and provide your electronic signature
          </DialogDescription>
        </DialogHeader>

        {step === 'review' && (
          <div className="space-y-6">
            <Card className="bg-gray-800/50 border-amber-600/30">
              <CardHeader>
                <CardTitle className="text-lg text-white">{documentTitle}</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="max-h-96 overflow-y-auto border border-amber-600/20 rounded-md p-4 bg-gray-900">
                  {documentContent}
                </div>
              </CardContent>
            </Card>

            <div className="flex justify-between items-center">
              <div className="flex items-center gap-2 text-sm text-gray-400">
                <Calendar className="h-4 w-4" />
                Date: {new Date().toLocaleDateString()}
              </div>
              <Button onClick={() => setStep('sign')} size="lg" className="bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white">
                <Pen className="h-4 w-4 mr-2" />
                Proceed to Sign
              </Button>
            </div>
          </div>
        )}

        {step === 'sign' && (
          <div className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="signerName" className="text-gray-300">Full Name *</Label>
                <Input
                  id="signerName"
                  value={signerInfo.fullName}
                  onChange={(e) => setSignerInfo(prev => ({ ...prev, fullName: e.target.value }))}
                  placeholder="Enter your full legal name"
                  className="bg-gray-900 border-amber-600/30 text-white placeholder:text-gray-500"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="signerEmail" className="text-gray-300">Email Address</Label>
                <Input
                  id="signerEmail"
                  value={signerInfo.email}
                  readOnly
                  className="bg-gray-800/50 border-amber-600/30 text-gray-400"
                />
              </div>
            </div>

            <Card className="bg-gray-800/50 border-amber-600/30">
              <CardHeader>
                <CardTitle className="text-lg flex items-center justify-between text-white">
                  Electronic Signature Pad
                  <div className="flex gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={clearSignature}
                      disabled={!signatureExists}
                      className="border-amber-600/50 text-gray-300 hover:bg-amber-600/10"
                    >
                      <RotateCcw className="h-4 w-4 mr-1" />
                      Clear
                    </Button>
                  </div>
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="border-2 border-dashed border-amber-600/30 rounded-lg p-4 bg-gray-900">
                  <SignatureCanvas
                    ref={sigCanvasRef}
                    canvasProps={{
                      width: 600,
                      height: 200,
                      className: 'signature-canvas w-full h-full',
                      style: { border: '1px solid #d97706', borderRadius: '0.5rem', backgroundColor: '#ffffff' }
                    }}
                    onEnd={handleSignatureEnd}
                  />
                  <p className="text-sm text-gray-400 mt-2 text-center">
                    Sign above using your mouse, trackpad, or touch screen
                  </p>
                </div>
              </CardContent>
            </Card>

            <div className="bg-blue-900/20 p-4 rounded-lg border border-blue-600/30">
              <h4 className="font-semibold text-blue-100 mb-2">
                Legal Declaration
              </h4>
              <p className="text-sm text-blue-200">
                By clicking "Complete Signature" below, I acknowledge that:
              </p>
              <ul className="text-sm text-blue-200 mt-2 space-y-1">
                <li>• I have read and understood the {documentTitle}</li>
                <li>• I agree to be bound by its terms and conditions</li>
                <li>• This electronic signature is legally binding</li>
                <li>• This signature was made by me personally</li>
              </ul>
            </div>

            <div className="flex justify-between">
              <Button variant="outline" onClick={() => setStep('review')} className="border-amber-600/50 text-gray-300 hover:bg-amber-600/10">
                Back to Review
              </Button>
              <Button 
                onClick={handleComplete}
                disabled={!signatureExists || !signerInfo.fullName.trim()}
                size="lg"
                className="bg-gradient-to-r from-green-600 to-emerald-600 hover:from-green-700 hover:to-emerald-700 text-white"
              >
                <Check className="h-4 w-4 mr-2" />
                Complete Signature
              </Button>
            </div>
          </div>
        )}

        {step === 'complete' && (
          <div className="text-center space-y-6">
            <div className="mx-auto w-16 h-16 bg-green-900/50 rounded-full flex items-center justify-center border-2 border-green-500">
              <Check className="h-8 w-8 text-green-400" />
            </div>
            
            <div>
              <h3 className="text-2xl font-bold text-green-400 mb-2">
                Document Signed Successfully!
              </h3>
              <p className="text-gray-400">
                Your electronic signature for "{documentTitle}" has been recorded.
              </p>
            </div>

            <Card className="text-left bg-gray-800/50 border-green-600/30">
              <CardHeader>
                <CardTitle className="text-lg text-white">Signature Details</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                <div className="flex items-center gap-2">
                  <User className="h-4 w-4 text-gray-400" />
                  <span className="font-medium text-gray-300">{signerInfo.fullName}</span>
                </div>
                <div className="flex items-center gap-2">
                  <Calendar className="h-4 w-4 text-gray-400" />
                  <span className="text-gray-300">{new Date().toLocaleString()}</span>
                </div>
                <Badge variant="outline" className="bg-green-900/30 text-green-300 border-green-600/50">
                  Electronically Signed
                </Badge>
              </CardContent>
            </Card>

            <p className="text-xs text-gray-500">
              This window will close automatically...
            </p>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}