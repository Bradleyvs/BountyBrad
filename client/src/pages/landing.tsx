import { useState } from "react";
import { useLocation } from "wouter";
import type { Participant, Lead } from "@shared/schema";
import { useAuth } from "@/hooks/use-auth";
import Navigation from "@/components/Navigation";
import ParticipantRegistration from "@/components/ParticipantRegistration";
import DealSubmissionForm from "@/components/DealSubmissionForm";
import DocumentSigning from "@/components/DocumentSigning";
import CalendlyBooking from "@/components/CalendlyBooking";

export default function Landing() {
  const [, setLocation] = useLocation();
  const [showRegistrationModal, setShowRegistrationModal] = useState(false);
  const [currentParticipant, setCurrentParticipant] = useState<Participant | null>(null);
  const [currentLead, setCurrentLead] = useState<Lead | null>(null);

  const scrollToSection = (sectionId: string) => {
    const element = document.getElementById(sectionId);
    if (element) {
      element.scrollIntoView({ behavior: 'smooth' });
    }
  };

  // Redirect authenticated users to home
  const { user } = useAuth();
  if (user && user.nda_signed && user.disclaimer_signed) {
    setLocation("/");
    return null;
  }

  return (
    <div className="min-h-screen bg-background text-foreground antialiased">
      <Navigation />

      {/* Landing Hero */}
      <section id="landing" className="gradient-bg text-white py-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center">
            <div className="flex justify-center mb-8">
              <img 
                src="https://i.ibb.co/B2YqG7Y0/logo-horizontal-transparent.png" 
                alt="Bounty Portal" 
                className="h-32 w-auto"
              />
            </div>
            <h1 className="text-5xl font-bold mb-6" data-testid="hero-title">
              Turn Your Network Into Revenue
            </h1>
            <p className="text-xl mb-8 max-w-3xl mx-auto opacity-90" data-testid="hero-description">
              Join our exclusive Bounty Portal and earn substantial commissions by referring high-value business opportunities. 
              50/50 profit sharing on every successful deal you bring.
            </p>
            <div className="flex flex-col sm:flex-row gap-4 justify-center">
              <button 
                onClick={() => setLocation('/auth')}
                className="bg-white text-primary px-8 py-3 rounded-lg font-semibold hover:bg-gray-100 transition-colors"
                data-testid="button-get-started"
              >
                Get Started - Register Now
              </button>
              <button 
                onClick={() => scrollToSection('how-it-works')}
                className="border border-white/30 text-white px-8 py-3 rounded-lg font-semibold hover:bg-white/10 transition-colors"
                data-testid="button-learn-more"
              >
                Learn How It Works
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Value Proposition */}
      <section id="how-it-works" className="py-16 bg-secondary/50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-16">
            <h2 className="text-3xl font-bold text-foreground mb-4" data-testid="how-it-works-title">
              How the Bounty Portal Works
            </h2>
            <p className="text-lg text-muted-foreground max-w-2xl mx-auto" data-testid="how-it-works-description">
              A simple 4-step process to earn substantial commissions from your business network
            </p>
          </div>
          <div className="grid md:grid-cols-4 gap-8">
            {[
              {
                step: "1",
                title: "Register & Sign NDAs",
                description: "Complete your registration and digitally sign required legal documents"
              },
              {
                step: "2", 
                title: "Submit Deal Details",
                description: "Provide client information and expected deal value through our secure form"
              },
              {
                step: "3",
                title: "Schedule Meeting", 
                description: "Use integrated Calendly booking to connect your client with our team"
              },
              {
                step: "4",
                title: "Earn 50% Commission",
                description: "Receive half of all gross profit from successful deals you refer"
              }
            ].map((item) => (
              <div key={item.step} className="text-center" data-testid={`step-${item.step}`}>
                <div className="bg-primary text-primary-foreground w-12 h-12 rounded-full flex items-center justify-center mx-auto mb-4 text-xl font-bold">
                  {item.step}
                </div>
                <h3 className="text-lg font-semibold mb-2">{item.title}</h3>
                <p className="text-muted-foreground">{item.description}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Deal Submission Form */}
      <DealSubmissionForm 
        currentParticipant={currentParticipant}
        onLeadCreated={setCurrentLead}
      />

      {/* Document Signing */}
      {currentLead && (
        <DocumentSigning 
          lead={currentLead}
          onDocumentsSigned={(lead) => {
            setCurrentLead(lead);
          }}
        />
      )}

      {/* Calendly Booking */}
      {currentLead && currentLead.nda_pdf_url && currentLead.disclaimer_pdf_url && (
        <CalendlyBooking lead={currentLead} />
      )}

      {/* Registration Modal */}
      {showRegistrationModal && (
        <ParticipantRegistration 
          onClose={() => setShowRegistrationModal(false)}
          onRegistered={(participant) => {
            setCurrentParticipant(participant);
            setShowRegistrationModal(false);
          }}
        />
      )}

      {/* Footer */}
      <footer className="bg-muted py-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center">
            <h3 className="text-2xl font-bold text-primary mb-4" data-testid="footer-logo">Bounty Portal</h3>
            <p className="text-muted-foreground mb-4" data-testid="footer-description">
              Empowering business growth through strategic partnerships and deal referrals
            </p>
            <div className="flex justify-center space-x-6 text-sm text-muted-foreground">
              <a href="#" className="hover:text-primary" data-testid="link-privacy">Privacy Policy</a>
              <a href="#" className="hover:text-primary" data-testid="link-terms">Terms of Service</a>
              <a href="#" className="hover:text-primary" data-testid="link-support">Contact Support</a>
            </div>
            <p className="text-xs text-muted-foreground mt-4" data-testid="footer-copyright">
              © 2024 Bounty Portal. All rights reserved.
            </p>
          </div>
        </div>
      </footer>
    </div>
  );
}