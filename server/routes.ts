import type { Express } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { 
  insertParticipantSchema, 
  insertLeadSchema, 
  insertCommissionSchema,
  insertAuditLogSchema,
  insertLeadNoteSchema,
  insertProductSchema,
  insertFireSaleSchema,
  insertFireSaleSchemaWithCoercion,
  sanitizeParticipant 
} from "@shared/schema";
import { ObjectStorageService } from "./objectStorage";
import { ensureAuthenticated, ensureParticipantOwnership, ensureAdmin, ensurePartner, ensureUser } from "./auth";
import { createCalendarEvent, cancelCalendarEvent } from "./googleCalendar";
import { readProductsFromSheet, readFireSalesFromSheet, extractSpreadsheetId } from "./googleSheets";
import multer from "multer";
import XLSX from "xlsx";

const upload = multer({ 
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 5 * 1024 * 1024, // 5MB max
  },
  fileFilter: (req, file, cb) => {
    const allowedMimes = [
      'image/jpeg', 
      'image/jpg', 
      'image/png', 
      'image/webp', 
      'image/gif',
      'application/pdf',
      'application/msword',
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
    ];
    if (allowedMimes.includes(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new Error('Invalid file type. Only images (JPEG, PNG, WebP, GIF), PDF, and Word documents are allowed'));
    }
  },
});

export async function registerRoutes(app: Express): Promise<Server> {
  // Participants endpoints
  // Get all participants (admin only)
  app.get("/api/participants", ensureAdmin, async (req, res) => {
    try {
      const participants = await storage.getAllParticipants();
      // Remove passwords from response
      const sanitizedParticipants = participants.map(p => sanitizeParticipant(p));
      res.json(sanitizedParticipants);
    } catch (error) {
      console.error("Error fetching all participants:", error);
      res.status(500).json({ error: "Failed to fetch participants" });
    }
  });

  // Update Bradley's username (one-time setup)
  app.post("/api/setup-bradley-username", ensureAdmin, async (req, res) => {
    try {
      const bradley = await storage.getParticipantByUsername("Bradley");
      if (bradley) {
        await storage.updateParticipant(bradley.id, {
          username: "bradley@test.co.za"
        });
        res.json({ message: "Bradley's username updated successfully" });
      } else {
        res.status(404).json({ error: "Bradley account not found" });
      }
    } catch (error) {
      console.error("Error updating Bradley's username:", error);
      res.status(500).json({ error: "Failed to update username" });
    }
  });

  app.get("/api/participants/:id", ensureParticipantOwnership, async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      const participant = await storage.getParticipant(id);
      if (!participant) {
        return res.status(404).json({ error: "Participant not found" });
      }
      res.json(sanitizeParticipant(participant));
    } catch (error) {
      console.error("Error fetching participant:", error);
      res.status(500).json({ error: "Failed to fetch participant" });
    }
  });

  app.post("/api/participants", ensureAdmin, async (req, res) => {
    try {
      const validatedData = insertParticipantSchema.parse(req.body);
      const participant = await storage.createParticipant(validatedData);

      // Create audit log
      await storage.createAuditLog({
        participant_id: participant.id,
        action: "Participant Registered",
        notes: `New participant registered: ${participant.full_name}`,
      });

      res.status(201).json(sanitizeParticipant(participant));
    } catch (error) {
      console.error("Error creating participant:", error);
      res.status(400).json({ error: "Invalid participant data" });
    }
  });

  app.patch("/api/participants/:id", ensureParticipantOwnership, async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      const participant = await storage.updateParticipant(id, req.body);
      res.json(sanitizeParticipant(participant));
    } catch (error) {
      console.error("Error updating participant:", error);
      res.status(500).json({ error: "Failed to update participant" });
    }
  });

  app.patch("/api/participants/:id/agreements", ensureParticipantOwnership, async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      const { 
        nda_signed, 
        nda_signature_data,
        disclaimer_signed, 
        disclaimer_signature_data 
      } = req.body;

      const updateData: any = {};
      
      if (nda_signed !== undefined) {
        updateData.nda_signed = nda_signed;
        if (nda_signed) {
          updateData.nda_signature_data = nda_signature_data;
          updateData.nda_signed_date = new Date();
        }
      }
      
      if (disclaimer_signed !== undefined) {
        updateData.disclaimer_signed = disclaimer_signed;
        if (disclaimer_signed) {
          updateData.disclaimer_signature_data = disclaimer_signature_data;
          updateData.disclaimer_signed_date = new Date();
        }
      }

      const participant = await storage.updateParticipant(id, updateData);

      // Create audit log for e-signature events
      if (nda_signed && nda_signature_data) {
        await storage.createAuditLog({
          participant_id: id,
          action: "NDA E-Signature",
          notes: "Non-Disclosure Agreement electronically signed",
        });
      }

      if (disclaimer_signed && disclaimer_signature_data) {
        await storage.createAuditLog({
          participant_id: id,
          action: "Terms E-Signature",
          notes: "Terms & Conditions electronically signed",
        });
      }

      res.json(sanitizeParticipant(participant));
    } catch (error) {
      console.error("Error updating agreements:", error);
      res.status(500).json({ error: "Failed to update agreements" });
    }
  });

  // Avatar upload endpoint
  app.post("/api/upload/avatar", ensureAuthenticated, (req, res, next) => {
    upload.single("file")(req, res, (err) => {
      if (err instanceof multer.MulterError) {
        if (err.code === "LIMIT_FILE_SIZE") {
          return res.status(400).json({ error: "File too large. Maximum size is 5MB" });
        }
        return res.status(400).json({ error: err.message });
      } else if (err) {
        return res.status(400).json({ error: err.message });
      }
      next();
    });
  }, async (req, res) => {
    try {
      if (!req.user) {
        return res.status(401).json({ error: "Authentication required" });
      }

      if (!req.file) {
        return res.status(400).json({ error: "No file uploaded" });
      }

      const objectStorage = new ObjectStorageService();
      const publicSearchPaths = objectStorage.getPublicObjectSearchPaths();
      const publicPath = publicSearchPaths[0]; // Get first public path

      // Parse the bucket and base path
      const pathParts = publicPath.split("/");
      const bucketName = pathParts[1];
      const basePath = pathParts.slice(2).join("/");

      // Sanitize filename
      const sanitizedFilename = req.file.originalname.replace(/[^a-zA-Z0-9.-]/g, '_');
      const filename = `avatars/${req.user.id}-${Date.now()}-${sanitizedFilename}`;
      const fullObjectName = basePath ? `${basePath}/${filename}` : filename;

      // Upload to object storage
      const bucket = (await import("./objectStorage")).objectStorageClient.bucket(bucketName);
      const file = bucket.file(fullObjectName);

      await file.save(req.file.buffer, {
        metadata: {
          contentType: req.file.mimetype,
          cacheControl: 'public, max-age=31536000',
        },
        public: true,
      });

      const url = `https://storage.googleapis.com/${bucketName}/${fullObjectName}`;
      res.json({ url });
    } catch (error) {
      console.error("Error uploading avatar:", error);
      res.status(500).json({ error: "Failed to upload avatar" });
    }
  });

  // Document upload endpoint for leads
  app.post("/api/upload/document", ensureAuthenticated, (req, res, next) => {
    upload.single("file")(req, res, (err) => {
      if (err instanceof multer.MulterError) {
        if (err.code === "LIMIT_FILE_SIZE") {
          return res.status(400).json({ error: "File too large. Maximum size is 5MB" });
        }
        return res.status(400).json({ error: err.message });
      } else if (err) {
        return res.status(400).json({ error: err.message });
      }
      next();
    });
  }, async (req, res) => {
    try {
      if (!req.user) {
        return res.status(401).json({ error: "Authentication required" });
      }
      console.log("File upload request received for user:", req.file);
      if (!req.file) {
        return res.status(400).json({ error: "No file uploaded" });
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

      console.log("Uploaded file type:", req.file.mimetype);
      if (!allowedTypes.includes(req.file.mimetype)) {
        return res.status(400).json({ error: "Invalid file type. Only PDF, Word documents, and images are allowed." });
      }

      const objectStorage = new ObjectStorageService();
      const publicSearchPaths = objectStorage.getPublicObjectSearchPaths();
      const publicPath = publicSearchPaths[0];

      const pathParts = publicPath.split("/");
      const bucketName = pathParts[1];
      const basePath = pathParts.slice(2).join("/");

      // Sanitize filename
      const sanitizedFilename = req.file.originalname.replace(/[^a-zA-Z0-9.-]/g, '_');
      const filename = `lead-documents/${req.user.id}-${Date.now()}-${sanitizedFilename}`;
      const fullObjectName = basePath ? `${basePath}/${filename}` : filename;

      // Upload to object storage
      const bucket = (await import("./objectStorage")).objectStorageClient.bucket(bucketName);
      const file = bucket.file(fullObjectName);

      await file.save(req.file.buffer, {
        metadata: {
          contentType: req.file.mimetype,
          cacheControl: 'public, max-age=31536000',
        },
        public: true,
      });

      const url = `https://storage.googleapis.com/${bucketName}/${fullObjectName}`;
      res.json({ url });
    } catch (error) {
      console.error("Error uploading document:", error);
      res.status(500).json({ error: "Failed to upload document" });
    }
  });

  // Leads endpoints
  app.get("/api/leads", ensureAdmin, async (req, res) => {
    try {
      const leads = await storage.getLeadsWithParticipants();
      res.json(leads);
    } catch (error) {
      console.error("Error fetching leads:", error);
      res.status(500).json({ error: "Failed to fetch leads" });
    }
  });

  app.get("/api/leads/closed", ensureAuthenticated, async (req, res) => {
    try {
      const closedLeads = await storage.getClosedLeads();
      res.json(closedLeads);
    } catch (error) {
      console.error("Error fetching closed leads:", error);
      res.status(500).json({ error: "Failed to fetch closed leads" });
    }
  });

  app.get("/api/leads/:id", ensureAuthenticated, async (req, res) => {
    try {
      if (!req.user) {
        return res.status(401).json({ error: "Authentication required" });
      }
      const id = parseInt(req.params.id);
      const lead = await storage.getLead(id);
      if (!lead) {
        return res.status(404).json({ error: "Lead not found" });
      }
      // Ensure participant can only access their own leads
      if (lead.participant_id !== req.user.id) {
        return res.status(403).json({ error: "Access denied: You can only access your own leads" });
      }
      res.json(lead);
    } catch (error) {
      console.error("Error fetching lead:", error);
      res.status(500).json({ error: "Failed to fetch lead" });
    }
  });

  app.get("/api/participants/:id/leads", ensureParticipantOwnership, async (req, res) => {
    try {
      const participantId = parseInt(req.params.id);
      const leads = await storage.getLeadsByParticipant(participantId);
      res.json(leads);
    } catch (error) {
      console.error("Error fetching participant leads:", error);
      res.status(500).json({ error: "Failed to fetch participant leads" });
    }
  });

  app.post("/api/leads", ensureUser, async (req, res) => {
    try {
      if (!req.user) {
        return res.status(401).json({ error: "Authentication required" });
      }
      const validatedData = insertLeadSchema.parse(req.body);
      // Automatically set participant_id to the authenticated user and set approval_status to pending
      const leadData = { 
        ...validatedData, 
        participant_id: req.user.id,
        approval_status: "pending", // All new deals require admin approval
        is_public: false, // Won't be public until approved
      };
      const lead = await storage.createLead(leadData);

      // Create audit log
      await storage.createAuditLog({
        lead_id: lead.id,
        participant_id: lead.participant_id!,
        action: "Lead Submitted",
        notes: `New lead submitted for approval: ${lead.company_name}`,
      });

      res.status(201).json(lead);
    } catch (error) {
      console.error("Error creating lead:", error);
      res.status(400).json({ error: "Invalid lead data" });
    }
  });

  app.patch("/api/leads/:id", ensureUser, async (req, res) => {
    try {
      if (!req.user) {
        return res.status(401).json({ error: "Authentication required" });
      }
      const id = parseInt(req.params.id);
      // Verify participant owns this lead before updating (admin can update any lead)
      const existingLead = await storage.getLead(id);
      if (!existingLead) {
        return res.status(404).json({ error: "Lead not found" });
      }
      // Allow admin (Bradley) to update any lead, others can only update their own
      const isAdmin = req.user.username === "Bradley";
      if (!isAdmin && existingLead.participant_id !== req.user.id) {
        return res.status(403).json({ error: "Access denied: You can only update your own leads" });
      }
      
      // If this is a resubmission of a rejected deal, reset approval fields
      const updateData = { ...req.body };
      if (existingLead.approval_status === "rejected" && req.body.resubmit === true) {
        updateData.approval_status = "pending";
        updateData.rejection_reason = null;
        updateData.admin_notes = null;
        delete updateData.resubmit; // Remove the flag before saving
      }
      
      const lead = await storage.updateLead(id, updateData);

      // Create audit log for status changes
      if (req.body.status) {
        await storage.createAuditLog({
          lead_id: lead.id,
          participant_id: lead.participant_id!,
          action: `Status Changed to ${req.body.status}`,
          notes: `Lead status updated to: ${req.body.status}`,
        });
      }

      res.json(lead);
    } catch (error) {
      console.error("Error updating lead:", error);
      res.status(500).json({ error: "Failed to update lead" });
    }
  });

  // Commissions endpoints
  app.get("/api/commissions", ensureAdmin, async (req, res) => {
    try {
      const commissions = await storage.getAllCommissions();
      res.json(commissions);
    } catch (error) {
      console.error("Error fetching commissions:", error);
      res.status(500).json({ error: "Failed to fetch commissions" });
    }
  });

  app.get("/api/commissions/pending", ensureAdmin, async (req, res) => {
    try {
      const commissions = await storage.getPendingCommissions();
      res.json(commissions);
    } catch (error) {
      console.error("Error fetching pending commissions:", error);
      res.status(500).json({ error: "Failed to fetch pending commissions" });
    }
  });

  app.get("/api/participants/:id/commissions", ensureParticipantOwnership, async (req, res) => {
    try {
      const participantId = parseInt(req.params.id);
      const commissions = await storage.getCommissionsByParticipant(participantId);
      res.json(commissions);
    } catch (error) {
      console.error("Error fetching participant commissions:", error);
      res.status(500).json({ error: "Failed to fetch participant commissions" });
    }
  });

  app.post("/api/commissions", ensureAdmin, async (req, res) => {
    try {
      const validatedData = insertCommissionSchema.parse(req.body);
      const commission = await storage.createCommission(validatedData);

      // Create audit log
      await storage.createAuditLog({
        lead_id: commission.lead_id!,
        participant_id: commission.participant_id!,
        action: "Commission Calculated",
        notes: `Commission created: R ${commission.participant_share}`,
      });

      res.status(201).json(commission);
    } catch (error) {
      console.error("Error creating commission:", error);
      res.status(400).json({ error: "Invalid commission data" });
    }
  });

  app.patch("/api/commissions/:id", ensureAdmin, async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      const commission = await storage.updateCommission(id, req.body);

      // Create audit log for payout status changes
      if (req.body.payout_status === "Paid") {
        await storage.createAuditLog({
          lead_id: commission.lead_id!,
          participant_id: commission.participant_id!,
          action: "Commission Paid",
          notes: `Commission payment processed: R ${commission.participant_share}`,
        });
      }

      res.json(commission);
    } catch (error) {
      console.error("Error updating commission:", error);
      res.status(500).json({ error: "Failed to update commission" });
    }
  });

  // Lead notes endpoints
  app.get("/api/leads/:id/notes", ensureAuthenticated, async (req, res) => {
    try {
      if (!req.user) {
        return res.status(401).json({ error: "Authentication required" });
      }

      const leadId = parseInt(req.params.id);

      // Verify lead exists
      const lead = await storage.getLead(leadId);
      if (!lead) {
        return res.status(404).json({ error: "Lead not found" });
      }

      // Access control:
      // - Admins can view all notes
      // - Lead owners can view notes on their own leads
      // - Partners who added notes can view their own notes
      const isLeadOwner = lead.participant_id === req.user.id;
      const isApprovedLead = lead.approval_status === "approved" && lead.is_public;
      
      if (!req.user.is_admin && !isLeadOwner && !isApprovedLead) {
        return res.status(403).json({ error: "Access denied" });
      }

      const notes = await storage.getLeadNotes(leadId);
      
      // Partners can only see their own notes unless they're admin
      let filteredNotes = notes;
      if (!req.user.is_admin && !isLeadOwner) {
        filteredNotes = notes.filter((note: any) => note.participant_id === req.user!.id);
      }
      
      res.json(filteredNotes);
    } catch (error) {
      console.error("Error fetching lead notes:", error);
      res.status(500).json({ error: "Failed to fetch lead notes" });
    }
  });

  app.post("/api/leads/:id/notes", ensureAuthenticated, async (req, res) => {
    try {
      if (!req.user) {
        return res.status(401).json({ error: "Authentication required" });
      }

      const leadId = parseInt(req.params.id);

      // Verify lead exists
      const lead = await storage.getLead(leadId);
      if (!lead) {
        return res.status(404).json({ error: "Lead not found" });
      }

      // Access control:
      // - Admins can add notes to all leads
      // - Lead owners can add notes to their own leads
      // - Partners can add notes to approved/marketplace leads (not their own)
      const isLeadOwner = lead.participant_id === req.user.id;
      const isPartner = req.user.user_role === "partner";
      const isApprovedLead = lead.approval_status === "approved" && lead.is_public;
      
      if (!req.user.is_admin && !isLeadOwner && !(isPartner && isApprovedLead)) {
        return res.status(403).json({ error: "Access denied" });
      }

      const validatedData = insertLeadNoteSchema.parse({
        lead_id: leadId,
        participant_id: req.user.id,
        note: req.body.note,
      });

      const note = await storage.createLeadNote(validatedData);
      res.status(201).json(note);
    } catch (error) {
      console.error("Error creating lead note:", error);
      res.status(400).json({ error: "Invalid note data" });
    }
  });

  // Document management endpoints
  app.post("/api/documents/upload", ensureAuthenticated, async (req, res) => {
    try {
      const objectStorageService = new ObjectStorageService();
      const uploadURL = await objectStorageService.getObjectEntityUploadURL();
      res.json({ uploadURL });
    } catch (error) {
      console.error("Error getting upload URL:", error);
      res.status(500).json({ error: "Failed to get upload URL" });
    }
  });

  app.get("/api/documents/:documentPath(*)", ensureAuthenticated, async (req, res) => {
    try {
      const objectStorageService = new ObjectStorageService();
      const objectFile = await objectStorageService.getObjectEntityFile(req.path);
      objectStorageService.downloadObject(objectFile, res);
    } catch (error) {
      console.error("Error downloading document:", error);
      res.status(404).json({ error: "Document not found" });
    }
  });

  // Dashboard statistics
  app.get("/api/stats/participant/:id", ensureParticipantOwnership, async (req, res) => {
    try {
      const participantId = parseInt(req.params.id);
      const leads = await storage.getLeadsByParticipant(participantId);
      const commissions = await storage.getCommissionsByParticipant(participantId);

      const stats = {
        totalDeals: leads.length,
        dealsWon: leads.filter(lead => lead.status === "Deal Won").length,
        dealsLost: leads.filter(lead => lead.status === "Deal Lost").length,
        totalEarned: commissions
          .filter(c => c.payout_status === "Paid")
          .reduce((sum, c) => sum + c.participant_share, 0),
        pendingPayout: commissions
          .filter(c => c.payout_status === "Pending")
          .reduce((sum, c) => sum + c.participant_share, 0),
      };

      res.json(stats);
    } catch (error) {
      console.error("Error fetching participant stats:", error);
      res.status(500).json({ error: "Failed to fetch participant stats" });
    }
  });

  app.get("/api/stats/admin", ensureAdmin, async (req, res) => {
    try {
      const participants = await storage.getAllParticipants();
      const leads = await storage.getAllLeads();
      const commissions = await storage.getAllCommissions();

      const totalSubmissions = leads.length;
      const meetingsBooked = leads.filter(lead => 
        lead.status === "Meeting Booked" || lead.status === "Deal Won" || lead.status === "Commission Paid"
      ).length;
      const dealsClosed = leads.filter(lead => 
        lead.status === "Deal Won" || lead.status === "Commission Paid"
      ).length;

      // Calculate conversion rates (as percentages)
      const conversionToMeeting = totalSubmissions > 0 
        ? (meetingsBooked / totalSubmissions) * 100 
        : 0;
      const conversionToDeal = meetingsBooked > 0 
        ? (dealsClosed / meetingsBooked) * 100 
        : 0;

      // Calculate pipeline value (deals not yet closed - only New, Docs Signed, Meeting Booked)
      const pipelineValue = leads
        .filter(lead => 
          lead.status === "New" || 
          lead.status === "Docs Signed" || 
          lead.status === "Meeting Booked"
        )
        .reduce((sum, lead) => sum + lead.deal_value_gp, 0);

      // Calculate average deal size
      const averageDealSize = totalSubmissions > 0 
        ? leads.reduce((sum, lead) => sum + lead.deal_value_gp, 0) / totalSubmissions 
        : 0;

      const stats = {
        activeParticipants: participants.length,
        newSubmissions: leads.filter(lead => lead.status === "New").length,
        meetingsBooked: leads.filter(lead => lead.status === "Meeting Booked").length,
        dealsClosed: leads.filter(lead => lead.status === "Deal Won").length,
        pendingPayouts: commissions
          .filter(c => c.payout_status === "Pending")
          .reduce((sum, c) => sum + c.participant_share, 0),
        conversionToMeeting: Math.round(conversionToMeeting),
        conversionToDeal: Math.round(conversionToDeal),
        pipelineValue,
        averageDealSize,
      };

      res.json(stats);
    } catch (error) {
      console.error("Error fetching admin stats:", error);
      res.status(500).json({ error: "Failed to fetch admin stats" });
    }
  });

  // Google Calendar endpoints
  app.post("/api/calendar/schedule", ensureUser, async (req, res) => {
    try {
      if (!req.user) {
        return res.status(401).json({ error: "Authentication required" });
      }

      const { leadId, date, time, duration = 60 } = req.body;

      if (!leadId || !date || !time) {
        return res.status(400).json({ error: "Missing required fields: leadId, date, and time" });
      }

      const lead = await storage.getLead(parseInt(leadId));
      if (!lead) {
        return res.status(404).json({ error: "Lead not found" });
      }

      if (lead.participant_id !== req.user.id) {
        return res.status(403).json({ error: "Access denied: You can only schedule meetings for your own leads" });
      }

      // Construct datetime in SAST timezone (UTC+2)
      // Format: YYYY-MM-DDTHH:mm:ss+02:00
      const sastDateTimeString = `${date}T${time}:00+02:00`;
      const startDateTime = new Date(sastDateTimeString);
      const endDateTime = new Date(startDateTime.getTime() + duration * 60000);

      const event = await createCalendarEvent({
        summary: `Deal Discussion - ${lead.company_name}`,
        description: `Meeting to discuss the business opportunity with ${lead.company_name}.\n\nDeal Value: R ${lead.deal_value_gp.toLocaleString()}\n\nContact: ${lead.contact_name}\nEmail: ${lead.contact_email}\nPhone: ${lead.contact_phone || 'N/A'}`,
        startDateTime: startDateTime.toISOString(),
        endDateTime: endDateTime.toISOString(),
        attendees: [lead.contact_email, req.user.email],
      });

      // Update lead with meeting link
      const meetingLink = event.htmlLink || `https://calendar.google.com/calendar/event?eid=${event.id}`;
      await storage.updateLead(lead.id, {
        meeting_link: meetingLink,
        status: "Meeting Booked",
      });

      // Create audit log
      await storage.createAuditLog({
        lead_id: lead.id,
        participant_id: lead.participant_id!,
        action: "Meeting Scheduled",
        notes: `Meeting scheduled for ${startDateTime.toLocaleString()}`,
      });

      res.json({ event, meetingLink });
    } catch (error) {
      console.error("Error scheduling meeting:", error);
      res.status(500).json({ error: "Failed to schedule meeting. Please check your Google Calendar connection." });
    }
  });

  app.post("/api/calendar/cancel", ensureUser, async (req, res) => {
    try {
      if (!req.user) {
        return res.status(401).json({ error: "Authentication required" });
      }

      const { leadId } = req.body;

      if (!leadId) {
        return res.status(400).json({ error: "Missing required field: leadId" });
      }

      const lead = await storage.getLead(parseInt(leadId));
      if (!lead) {
        return res.status(404).json({ error: "Lead not found" });
      }

      if (lead.participant_id !== req.user.id) {
        return res.status(403).json({ error: "Access denied: You can only cancel meetings for your own leads" });
      }

      if (!lead.meeting_link) {
        return res.status(400).json({ error: "No meeting scheduled for this lead" });
      }

      // Extract event ID from meeting link
      // Format: https://calendar.google.com/calendar/event?eid=...
      const eventIdMatch = lead.meeting_link.match(/eid=([^&]+)/);
      if (eventIdMatch) {
        const eventId = eventIdMatch[1];
        await cancelCalendarEvent(eventId);
      }

      // Update lead to remove meeting link and update status
      await storage.updateLead(lead.id, {
        meeting_link: null,
        status: "Docs Signed",
      });

      // Create audit log
      await storage.createAuditLog({
        lead_id: lead.id,
        participant_id: lead.participant_id!,
        action: "Meeting Cancelled",
        notes: "Meeting cancelled by participant",
      });

      res.json({ success: true, message: "Meeting cancelled successfully" });
    } catch (error) {
      console.error("Error cancelling meeting:", error);
      res.status(500).json({ error: "Failed to cancel meeting. Please try again." });
    }
  });

  // Admin schedule meeting for client
  app.post("/api/calendar/schedule-admin", ensureAdmin, async (req, res) => {
    try {
      if (!req.user) {
        return res.status(401).json({ error: "Authentication required" });
      }

      const { leadId, date, time, duration = 60, additionalParticipants = [] } = req.body;

      if (!leadId || !date || !time) {
        return res.status(400).json({ error: "Missing required fields: leadId, date, and time" });
      }

      const lead = await storage.getLead(parseInt(leadId));
      if (!lead) {
        return res.status(404).json({ error: "Lead not found" });
      }

      // Get participant email
      const participant = await storage.getParticipant(lead.participant_id!);
      if (!participant) {
        return res.status(404).json({ error: "Participant not found" });
      }

      // Construct datetime in SAST timezone (UTC+2)
      const sastDateTimeString = `${date}T${time}:00+02:00`;
      const startDateTime = new Date(sastDateTimeString);
      const endDateTime = new Date(startDateTime.getTime() + duration * 60000);

      // Build attendee list: contact email, participant email, admin email, and additional participants
      const attendees = [
        lead.contact_email,
        participant.email,
        req.user.email,
        ...additionalParticipants.filter((email: string) => email && email.trim() !== "")
      ];

      const event = await createCalendarEvent({
        summary: `Deal Discussion - ${lead.company_name}`,
        description: `Meeting to discuss the business opportunity with ${lead.company_name}.\n\nDeal Value: R ${lead.deal_value_gp.toLocaleString()}\n\nContact: ${lead.contact_name}\nEmail: ${lead.contact_email}\nPhone: ${lead.contact_phone || 'N/A'}\n\nScheduled by: ${req.user.full_name} (Admin)`,
        startDateTime: startDateTime.toISOString(),
        endDateTime: endDateTime.toISOString(),
        attendees: attendees,
      });

      // Update lead with meeting link
      const meetingLink = event.htmlLink || `https://calendar.google.com/calendar/event?eid=${event.id}`;
      await storage.updateLead(lead.id, {
        meeting_link: meetingLink,
        status: "Meeting Booked",
      });

      // Create audit log
      await storage.createAuditLog({
        lead_id: lead.id,
        participant_id: lead.participant_id!,
        action: "Meeting Scheduled by Admin",
        notes: `Meeting scheduled by admin for ${startDateTime.toLocaleString()}. Attendees: ${attendees.join(", ")}`,
      });

      res.json({ event, meetingLink });
    } catch (error) {
      console.error("Error scheduling meeting:", error);
      res.status(500).json({ error: "Failed to schedule meeting. Please check your Google Calendar connection." });
    }
  });

  // Products endpoints
  app.get("/api/products", ensureAuthenticated, async (req, res) => {
    try {
      const { search } = req.query;
      const products = search 
        ? await storage.searchProducts(search as string)
        : await storage.getAllProducts();
      res.json(products);
    } catch (error) {
      console.error("Error fetching products:", error);
      res.status(500).json({ error: "Failed to fetch products" });
    }
  });

  app.get("/api/products/:id", ensureAuthenticated, async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      const product = await storage.getProduct(id);
      if (!product) {
        return res.status(404).json({ error: "Product not found" });
      }
      res.json(product);
    } catch (error) {
      console.error("Error fetching product:", error);
      res.status(500).json({ error: "Failed to fetch product" });
    }
  });

  app.post("/api/products", ensureAdmin, async (req, res) => {
    try {
      const validatedData = insertProductSchema.parse(req.body);
      const product = await storage.createProduct(validatedData);
      res.status(201).json(product);
    } catch (error) {
      console.error("Error creating product:", error);
      res.status(400).json({ error: "Invalid product data" });
    }
  });

  app.patch("/api/products/:id", ensureAdmin, async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      const validatedData = insertProductSchema.partial().parse(req.body);
      const product = await storage.updateProduct(id, validatedData);
      res.json(product);
    } catch (error) {
      console.error("Error updating product:", error);
      res.status(500).json({ error: "Failed to update product" });
    }
  });

  app.delete("/api/products/:id", ensureAdmin, async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      await storage.deleteProduct(id);
      res.json({ success: true });
    } catch (error) {
      console.error("Error deleting product:", error);
      res.status(500).json({ error: "Failed to delete product" });
    }
  });

  // Fire Sales endpoints
  app.get("/api/fire-sales", ensureAuthenticated, async (req, res) => {
    try {
      const { active } = req.query;
      const fireSales = active === "true"
        ? await storage.getActiveFireSales()
        : await storage.getAllFireSales();
      res.json(fireSales);
    } catch (error) {
      console.error("Error fetching fire sales:", error);
      res.status(500).json({ error: "Failed to fetch fire sales" });
    }
  });

  app.get("/api/fire-sales/:id", ensureAuthenticated, async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      const fireSale = await storage.getFireSale(id);
      if (!fireSale) {
        return res.status(404).json({ error: "Fire sale not found" });
      }
      res.json(fireSale);
    } catch (error) {
      console.error("Error fetching fire sale:", error);
      res.status(500).json({ error: "Failed to fetch fire sale" });
    }
  });

  app.post("/api/fire-sales", ensureAdmin, async (req, res) => {
    try {
      const validatedData = insertFireSaleSchemaWithCoercion.parse(req.body);
      const fireSale = await storage.createFireSale(validatedData);
      res.status(201).json(fireSale);
    } catch (error) {
      console.error("Error creating fire sale:", error);
      res.status(400).json({ error: "Invalid fire sale data" });
    }
  });

  app.patch("/api/fire-sales/:id", ensureAdmin, async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      const validatedData = insertFireSaleSchemaWithCoercion.partial().parse(req.body);
      const fireSale = await storage.updateFireSale(id, validatedData);
      res.json(fireSale);
    } catch (error) {
      console.error("Error updating fire sale:", error);
      res.status(500).json({ error: "Failed to update fire sale" });
    }
  });

  app.delete("/api/fire-sales/:id", ensureAdmin, async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      await storage.deleteFireSale(id);
      res.json({ success: true });
    } catch (error) {
      console.error("Error deleting fire sale:", error);
      res.status(500).json({ error: "Failed to delete fire sale" });
    }
  });

  // Excel upload configuration
  const excelUpload = multer({
    storage: multer.memoryStorage(),
    limits: {
      fileSize: 10 * 1024 * 1024, // 10MB max
    },
    fileFilter: (req, file, cb) => {
      const allowedMimes = [
        'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', // .xlsx
        'application/vnd.ms-excel', // .xls
      ];
      if (allowedMimes.includes(file.mimetype)) {
        cb(null, true);
      } else {
        cb(new Error('Invalid file type. Only Excel files (.xlsx, .xls) are allowed'));
      }
    },
  });

  // Upload products from Excel
  app.post("/api/products/upload", ensureAdmin, excelUpload.single('file'), async (req, res) => {
    try {
      if (!req.file) {
        return res.status(400).json({ error: "No file uploaded" });
      }

      // Parse Excel file
      const workbook = XLSX.read(req.file.buffer, { type: 'buffer' });
      const sheetName = workbook.SheetNames[0];
      const worksheet = workbook.Sheets[sheetName];
      const data = XLSX.utils.sheet_to_json(worksheet);

      const results = { success: 0, failed: 0, errors: [] as string[] };

      // Process each row
      for (let i = 0; i < data.length; i++) {
        const row = data[i] as any;
        try {
          // Try multiple column name variations and convert to string to handle Excel numeric values
          const sku = String(row.SKU ?? row.sku ?? row.Sku ?? '');
          const name = String(row.Name ?? row.name ?? row['Product Name'] ?? row.product_name ?? '');
          const category = (row.Category ?? row.category) != null ? String(row.Category ?? row.category) : null;
          const supplier = String(row.Supplier ?? row.supplier ?? '');
          const costPrice = parseFloat(row['Cost Price'] || row.cost_price || row['Cost_Price'] || row.costPrice || 0);
          const sellingPrice = parseFloat(row['Selling Price'] || row.selling_price || row['Selling_Price'] || row.sellingPrice || 0);
          const stockQuantity = parseInt(row['Stock Quantity'] || row.stock_quantity || row['Stock_Quantity'] || row.stockQuantity || 0);
          const description = (row.Description ?? row.description) != null ? String(row.Description ?? row.description) : null;

          if (!sku || !name || !supplier) {
            results.failed++;
            results.errors.push(`Row ${i + 2}: Missing required fields (SKU, Name, or Supplier)`);
            continue;
          }

          if (isNaN(costPrice) || isNaN(sellingPrice)) {
            results.failed++;
            results.errors.push(`Row ${i + 2}: Invalid price values`);
            continue;
          }

          const productData = insertProductSchema.parse({
            sku,
            name,
            category,
            supplier,
            cost_price: costPrice,
            selling_price: sellingPrice,
            stock_quantity: stockQuantity,
            description,
          });

          // Check if product already exists
          const existing = await storage.getProductBySku(sku);
          if (existing) {
            results.failed++;
            results.errors.push(`Row ${i + 2}: Product with SKU ${sku} already exists`);
            continue;
          }

          await storage.createProduct(productData);
          results.success++;
        } catch (error: any) {
          results.failed++;
          const errorMsg = error.issues ? error.issues.map((e: any) => e.message).join(', ') : error.message;
          results.errors.push(`Row ${i + 2}: ${errorMsg}`);
        }
      }

      res.json(results);
    } catch (error) {
      console.error("Error uploading products:", error);
      res.status(500).json({ error: "Failed to upload products from Excel" });
    }
  });

  // Import products from Google Sheets
  app.post("/api/products/import-sheets", ensureAdmin, async (req, res) => {
    try {
      const { spreadsheetId, range } = req.body;
      
      if (!spreadsheetId) {
        return res.status(400).json({ error: "Spreadsheet ID is required" });
      }

      // Extract ID from URL if user pasted full Google Sheets URL
      const cleanSpreadsheetId = extractSpreadsheetId(spreadsheetId);
      const products = await readProductsFromSheet(cleanSpreadsheetId, range);
      const results = { success: 0, failed: 0, errors: [] as string[] };

      for (let i = 0; i < products.length; i++) {
        const productData = products[i];
        try {
          if (!productData.sku || !productData.name || !productData.supplier) {
            results.failed++;
            results.errors.push(`Row ${i + 2}: Missing required fields (SKU, Name, or Supplier)`);
            continue;
          }

          const validatedData = insertProductSchema.parse(productData);
          
          // Check if product already exists
          const existing = await storage.getProductBySku(validatedData.sku);
          if (existing) {
            results.failed++;
            results.errors.push(`Row ${i + 2}: Product with SKU ${validatedData.sku} already exists`);
            continue;
          }

          await storage.createProduct(validatedData);
          results.success++;
        } catch (error: any) {
          results.failed++;
          const errorMsg = error.issues ? error.issues.map((e: any) => e.message).join(', ') : error.message;
          results.errors.push(`Row ${i + 2}: ${errorMsg}`);
        }
      }

      res.json(results);
    } catch (error: any) {
      console.error("Error importing products from Google Sheets:", error);
      res.status(500).json({ error: error.message || "Failed to import products from Google Sheets" });
    }
  });

  // Import fire sales from Google Sheets
  app.post("/api/fire-sales/import-sheets", ensureAdmin, async (req, res) => {
    try {
      const { spreadsheetId, range } = req.body;
      
      if (!spreadsheetId) {
        return res.status(400).json({ error: "Spreadsheet ID is required" });
      }

      // Extract ID from URL if user pasted full Google Sheets URL
      const cleanSpreadsheetId = extractSpreadsheetId(spreadsheetId);
      const fireSales = await readFireSalesFromSheet(cleanSpreadsheetId, range);
      const results = { success: 0, failed: 0, errors: [] as string[] };

      for (let i = 0; i < fireSales.length; i++) {
        const fireSaleData = fireSales[i];
        try {
          // Find product by SKU
          const product = await storage.getProductBySku(fireSaleData.product_sku);
          if (!product) {
            results.failed++;
            results.errors.push(`Row ${i + 2}: Product with SKU ${fireSaleData.product_sku} not found`);
            continue;
          }

          const validatedData = insertFireSaleSchemaWithCoercion.parse({
            product_id: product.id,
            supplier: product.supplier,
            original_price: product.selling_price,
            sale_price: fireSaleData.sale_price,
            discount_percentage: fireSaleData.discount_percentage,
            stock_available: fireSaleData.stock_available,
            sale_start: fireSaleData.start_date,
            sale_end: fireSaleData.end_date,
            description: fireSaleData.description,
            is_active: true,
          });

          await storage.createFireSale(validatedData);
          results.success++;
        } catch (error: any) {
          results.failed++;
          const errorMsg = error.issues ? error.issues.map((e: any) => e.message).join(', ') : error.message;
          results.errors.push(`Row ${i + 2}: ${errorMsg}`);
        }
      }

      res.json(results);
    } catch (error: any) {
      console.error("Error importing fire sales from Google Sheets:", error);
      res.status(500).json({ error: error.message || "Failed to import fire sales from Google Sheets" });
    }
  });

  // Temporary endpoint to set marketplace prices for existing leads
  app.post("/api/leads/set-marketplace-prices", ensureAuthenticated, async (req, res) => {
    try {
      if (!req.user || !req.user.is_admin) {
        return res.status(403).json({ error: "Admin access required" });
      }

      // Get all leads without marketplace price
      const leads = await storage.getAllLeads();
      let updated = 0;

      for (const lead of leads) {
        if (!lead.expected_deal_value) {
          // Set marketplace price to 10% of expected deal value, minimum R1000
          const marketplacePrice = Math.max(1000, (lead.expected_deal_value || lead.deal_value_gp) * 0.1);
          
          await storage.updateLead(lead.id, {
            expected_deal_value: marketplacePrice,
            is_public: true,
          });
          updated++;
        }
      }

      res.json({ message: `Updated ${updated} leads with marketplace prices` });
    } catch (error) {
      console.error("Error setting marketplace prices:", error);
      res.status(500).json({ error: "Failed to set marketplace prices" });
    }
  });

  // ===== ADMIN: Deal Approval Pipeline Endpoints =====
  
  // Get all pending leads for approval
  app.get("/api/admin/leads/pending", ensureAdmin, async (req, res) => {
    try {
      const pendingLeads = await storage.getPendingLeads();
      res.json(pendingLeads);
    } catch (error) {
      console.error("Error fetching pending leads:", error);
      res.status(500).json({ error: "Failed to fetch pending leads" });
    }
  });

  // Approve a lead
  app.post("/api/admin/leads/:id/approve", ensureAdmin, async (req, res) => {
    try {
      const leadId = parseInt(req.params.id);
      const { admin_notes, marketplace_price } = req.body;

      // Generate order reference: Find the highest order reference number and increment
      const allLeads = await storage.getAllLeads();
      const approvedLeads = allLeads.filter(l => l.approval_status === "approved" && l.order_reference);
      let nextOrderNumber = 1;
      
      if (approvedLeads.length > 0) {
        const orderNumbers = approvedLeads
          .map(l => {
            const match = l.order_reference?.match(/Order #(\d+)/);
            return match ? parseInt(match[1]) : 0;
          })
          .filter(n => n > 0);
        
        if (orderNumbers.length > 0) {
          nextOrderNumber = Math.max(...orderNumbers) + 1;
        }
      }
      
      const orderReference = `Order #${String(nextOrderNumber).padStart(2, '0')}`;

      const lead = await storage.updateLead(leadId, {
        approval_status: "approved",
        approved_by: req.user!.id,
        approved_at: new Date(),
        admin_notes: admin_notes || null,
        is_public: true,
        marketplace_price: marketplace_price || null,
        order_reference: orderReference,
      });

      // Create audit log
      await storage.createAuditLog({
        lead_id: leadId,
        participant_id: req.user!.id,
        action: "Lead Approved",
        notes: `Lead approved by ${req.user!.full_name} with ${orderReference}${admin_notes ? `: ${admin_notes}` : ''}`,
      });

      res.json(lead);
    } catch (error) {
      console.error("Error approving lead:", error);
      res.status(500).json({ error: "Failed to approve lead" });
    }
  });

  // Reject a lead
  app.post("/api/admin/leads/:id/reject", ensureAdmin, async (req, res) => {
    try {
      const leadId = parseInt(req.params.id);
      const { rejection_reason, admin_notes } = req.body;

      if (!rejection_reason) {
        return res.status(400).json({ error: "Rejection reason is required" });
      }

      const lead = await storage.updateLead(leadId, {
        approval_status: "rejected",
        approved_by: req.user!.id,
        approved_at: new Date(),
        rejection_reason,
        admin_notes: admin_notes || null,
        is_public: false,
      });

      // Create audit log
      await storage.createAuditLog({
        lead_id: leadId,
        participant_id: req.user!.id,
        action: "Lead Rejected",
        notes: `Lead rejected by ${req.user!.full_name}: ${rejection_reason}`,
      });

      res.json(lead);
    } catch (error) {
      console.error("Error rejecting lead:", error);
      res.status(500).json({ error: "Failed to reject lead" });
    }
  });

  // Edit an approved lead
  app.patch("/api/admin/leads/:id", ensureAdmin, async (req, res) => {
    try {
      const leadId = parseInt(req.params.id);
      const updates = req.body;

      const lead = await storage.updateLead(leadId, updates);

      // Create audit log
      await storage.createAuditLog({
        lead_id: leadId,
        participant_id: req.user!.id,
        action: "Lead Updated",
        notes: `Lead updated by ${req.user!.full_name}`,
      });

      res.json(lead);
    } catch (error) {
      console.error("Error updating lead:", error);
      res.status(500).json({ error: "Failed to update lead" });
    }
  });

  // ===== ADMIN: Participant Management Endpoints =====
  
  // Delete a participant
  app.delete("/api/admin/participants/:id", ensureAdmin, async (req, res) => {
    try {
      const participantId = parseInt(req.params.id);
      
      // Prevent deleting self
      if (participantId === req.user!.id) {
        return res.status(400).json({ error: "Cannot delete your own account" });
      }

      await storage.deleteParticipant(participantId);

      // Create audit log
      await storage.createAuditLog({
        participant_id: req.user!.id,
        action: "Participant Deleted",
        notes: `Participant ID ${participantId} deleted by ${req.user!.full_name}`,
      });

      res.json({ message: "Participant deleted successfully" });
    } catch (error) {
      console.error("Error deleting participant:", error);
      res.status(500).json({ error: "Failed to delete participant" });
    }
  });

  // Create a new partner user
  app.post("/api/admin/participants/create-partner", ensureAdmin, async (req, res) => {
    try {
      const { full_name, email, phone, password } = req.body;

      if (!full_name || !email || !password) {
        return res.status(400).json({ error: "Full name, email, and password are required" });
      }

      // Check if participant already exists
      const existingParticipant = await storage.getParticipantByEmail(email);
      if (existingParticipant) {
        return res.status(400).json({ error: "A user with this email already exists" });
      }

      // Hash password
      const { hashPassword } = await import('./auth');
      const hashedPassword = await hashPassword(password);

      // Create participant with partner role
      const participant = await storage.createParticipant({
        full_name,
        email,
        phone,
        password: hashedPassword,
        user_role: "partner",
        email_verified: true, // Admin-created accounts are pre-verified
      });

      // Create audit log
      await storage.createAuditLog({
        participant_id: req.user!.id,
        action: "Partner Created",
        notes: `Partner user ${full_name} (${email}) created by ${req.user!.full_name}`,
      });

      res.status(201).json(sanitizeParticipant(participant));
    } catch (error) {
      console.error("Error creating partner:", error);
      res.status(500).json({ error: "Failed to create partner user" });
    }
  });

  // Update participant role
  app.patch("/api/admin/participants/:id/role", ensureAdmin, async (req, res) => {
    try {
      const participantId = parseInt(req.params.id);
      const { user_role } = req.body;

      if (!user_role || !["user", "partner", "admin"].includes(user_role)) {
        return res.status(400).json({ error: "Invalid user role" });
      }

      // Prevent changing own role
      if (participantId === req.user!.id) {
        return res.status(400).json({ error: "Cannot change your own role" });
      }

      const participant = await storage.updateParticipant(participantId, {
        user_role,
      });

      // Create audit log
      await storage.createAuditLog({
        participant_id: req.user!.id,
        action: "Role Changed",
        notes: `Participant ID ${participantId} role changed to ${user_role} by ${req.user!.full_name}`,
      });

      res.json(sanitizeParticipant(participant));
    } catch (error) {
      console.error("Error updating participant role:", error);
      res.status(500).json({ error: "Failed to update participant role" });
    }
  });

  // ===== ADMIN: Order Management Endpoints =====
  
  // Get all orders (admin view)
  app.get("/api/admin/orders", ensureAdmin, async (req, res) => {
    try {
      const orders = await storage.getAllOrders();
      res.json(orders);
    } catch (error) {
      console.error("Error fetching orders:", error);
      res.status(500).json({ error: "Failed to fetch orders" });
    }
  });

  // Update order status
  app.patch("/api/admin/orders/:id/status", ensureAdmin, async (req, res) => {
    try {
      const orderId = parseInt(req.params.id);
      const { order_status, admin_notes, is_processed } = req.body;

      const validStatuses = ["Pending", "Sales Agreement", "Deal Close", "End Client Payment", "Bounty Payment", "Completed", "Cancelled"];
      if (!order_status || !validStatuses.includes(order_status)) {
        return res.status(400).json({ error: "Invalid order status" });
      }

      const updateData: any = {
        order_status,
        admin_notes: admin_notes || null,
        updated_at: new Date(),
      };

      // If marking as processed, add processed timestamp
      if (is_processed) {
        updateData.is_processed = true;
        updateData.processed_at = new Date();
      }

      const order = await storage.updateOrder(orderId, updateData);

      // Create audit log
      await storage.createAuditLog({
        participant_id: req.user!.id,
        action: "Order Status Updated",
        notes: `Order #${orderId} status changed to ${order_status} by ${req.user!.full_name}`,
      });

      // TODO: Send notification to buyer about status change

      res.json(order);
    } catch (error) {
      console.error("Error updating order status:", error);
      res.status(500).json({ error: "Failed to update order status" });
    }
  });

  // Generate dummy data for testing
  app.post("/api/products/dummy-data", async (req, res) => {
    try {
      const dummyProducts = [
        { sku: "GPU-RTX4090", name: "NVIDIA RTX 4090", category: "Graphics Cards", supplier: "NVIDIA", cost_price: 18000, selling_price: 24999, stock_quantity: 15, description: "High-end gaming GPU" },
        { sku: "CPU-I9-13900K", name: "Intel Core i9-13900K", category: "Processors", supplier: "Intel", cost_price: 8500, selling_price: 11999, stock_quantity: 25, description: "24-core flagship processor" },
        { sku: "RAM-DDR5-32GB", name: "Corsair Vengeance DDR5 32GB", category: "Memory", supplier: "Corsair", cost_price: 2200, selling_price: 3499, stock_quantity: 50, description: "High-speed DDR5 RAM kit" },
        { sku: "SSD-990PRO-2TB", name: "Samsung 990 PRO 2TB", category: "Storage", supplier: "Samsung", cost_price: 3500, selling_price: 4999, stock_quantity: 30, description: "PCIe 4.0 NVMe SSD" },
        { sku: "MB-Z790-GAMING", name: "ASUS ROG Maximus Z790", category: "Motherboards", supplier: "ASUS", cost_price: 6000, selling_price: 8499, stock_quantity: 12, description: "Premium gaming motherboard" },
        { sku: "PSU-850W-PLAT", name: "Seasonic 850W Platinum", category: "Power Supplies", supplier: "Seasonic", cost_price: 1800, selling_price: 2799, stock_quantity: 40, description: "80+ Platinum certified PSU" },
        { sku: "CASE-LIAN-O11", name: "Lian Li O11 Dynamic", category: "Cases", supplier: "Lian Li", cost_price: 1500, selling_price: 2299, stock_quantity: 20, description: "Popular mid-tower case" },
        { sku: "MON-LG-27GP950", name: "LG 27GP950 4K Monitor", category: "Monitors", supplier: "LG", cost_price: 8000, selling_price: 11499, stock_quantity: 8, description: "27-inch 4K 144Hz gaming monitor" },
      ];

      const createdProducts = [];
      for (const productData of dummyProducts) {
        try {
          const existing = await storage.getProductBySku(productData.sku);
          if (!existing) {
            const product = await storage.createProduct(productData);
            createdProducts.push(product);
          }
        } catch (error) {
          console.error(`Failed to create product ${productData.sku}:`, error);
        }
      }

      // Create dummy fire sales
      const allProducts = await storage.getAllProducts();
      const fireSalesToCreate = [
        {
          product_id: allProducts.find(p => p.sku === "GPU-RTX4090")?.id,
          supplier: "NVIDIA",
          original_price: 24999,
          sale_price: 19999,
          discount_percentage: 20,
          stock_available: 10,
          sale_start: new Date().toISOString(),
          sale_end: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString(),
          description: "Limited time offer on RTX 4090",
          is_active: true,
        },
        {
          product_id: allProducts.find(p => p.sku === "SSD-990PRO-2TB")?.id,
          supplier: "Samsung",
          original_price: 4999,
          sale_price: 3999,
          discount_percentage: 20,
          stock_available: 25,
          sale_start: new Date().toISOString(),
          sale_end: new Date(Date.now() + 3 * 24 * 60 * 60 * 1000).toISOString(),
          description: "Flash sale on Samsung SSDs",
          is_active: true,
        },
      ];

      const createdFireSales = [];
      for (const saleData of fireSalesToCreate) {
        if (saleData.product_id) {
          try {
            const sale = await storage.createFireSale({
              ...saleData,
              product_id: saleData.product_id,
              sale_start: new Date(saleData.sale_start),
              sale_end: new Date(saleData.sale_end),
            });
            createdFireSales.push(sale);
          } catch (error) {
            console.error(`Failed to create fire sale:`, error);
          }
        }
      }

      res.json({
        products: createdProducts.length,
        fireSales: createdFireSales.length,
        message: `Created ${createdProducts.length} products and ${createdFireSales.length} fire sales`,
      });
    } catch (error) {
      console.error("Error creating dummy data:", error);
      res.status(500).json({ error: "Failed to create dummy data" });
    }
  });

  // Upload fire sales from Excel
  app.post("/api/fire-sales/upload", ensureAdmin, excelUpload.single('file'), async (req, res) => {
    try {
      if (!req.file) {
        return res.status(400).json({ error: "No file uploaded" });
      }

      // Parse Excel file
      const workbook = XLSX.read(req.file.buffer, { type: 'buffer' });
      const sheetName = workbook.SheetNames[0];
      const worksheet = workbook.Sheets[sheetName];
      const data = XLSX.utils.sheet_to_json(worksheet);

      const results = { success: 0, failed: 0, errors: [] as string[] };

      // Process each row
      for (let i = 0; i < data.length; i++) {
        const row = data[i] as any;
        try {
          // Find product by SKU - try multiple column name variations and convert to string
          const productSku = String(row['Product SKU'] ?? row.product_sku ?? row['Product_SKU'] ?? row.productSku ?? row.SKU ?? row.sku ?? '');
          
          if (!productSku) {
            results.failed++;
            results.errors.push(`Row ${i + 2}: Missing Product SKU`);
            continue;
          }

          const product = await storage.getProductBySku(productSku);

          if (!product) {
            results.failed++;
            results.errors.push(`Row ${i + 2}: Product with SKU ${productSku} not found`);
            continue;
          }

          const supplier = String(row.Supplier ?? row.supplier ?? '');
          const originalPrice = parseFloat(row['Original Price'] || row.original_price || row['Original_Price'] || row.originalPrice || 0);
          const salePrice = parseFloat(row['Sale Price'] || row.sale_price || row['Sale_Price'] || row.salePrice || 0);
          const discountPercentage = parseFloat(row['Discount %'] || row['Discount Percentage'] || row.discount_percentage || row.discountPercentage || 0);
          const stockAvailable = parseInt(row['Stock Available'] || row.stock_available || row['Stock_Available'] || row.stockAvailable || 0);
          const saleStart = row['Sale Start'] || row.sale_start || row['Sale_Start'] || row.saleStart;
          const saleEnd = row['Sale End'] || row.sale_end || row['Sale_End'] || row.saleEnd;
          const description = (row.Description ?? row.description) != null ? String(row.Description ?? row.description) : null;
          const isActive = row['Is Active'] !== undefined ? row['Is Active'] : (row.is_active !== undefined ? row.is_active : true);

          if (!supplier || isNaN(originalPrice) || isNaN(salePrice) || !saleStart || !saleEnd) {
            results.failed++;
            results.errors.push(`Row ${i + 2}: Missing required fields or invalid values`);
            continue;
          }

          const fireSaleData = insertFireSaleSchemaWithCoercion.parse({
            product_id: product.id,
            supplier,
            original_price: originalPrice,
            sale_price: salePrice,
            discount_percentage: discountPercentage,
            stock_available: stockAvailable,
            sale_start: saleStart,
            sale_end: saleEnd,
            description,
            is_active: isActive,
          });

          await storage.createFireSale(fireSaleData);
          results.success++;
        } catch (error: any) {
          results.failed++;
          const errorMsg = error.issues ? error.issues.map((e: any) => e.message).join(', ') : error.message;
          results.errors.push(`Row ${i + 2}: ${errorMsg}`);
        }
      }

      res.json(results);
    } catch (error) {
      console.error("Error uploading fire sales:", error);
      res.status(500).json({ error: "Failed to upload fire sales from Excel" });
    }
  });

  // Marketplace endpoints (Partner-only access)
  // Get all public deals (marketplace)
  app.get("/api/marketplace/deals", ensurePartner, async (req, res) => {
    try {
      if (!req.user) {
        return res.status(401).json({ error: "Authentication required" });
      }

      // Get all public deals except user's own deals
      const deals = await storage.getMarketplaceDeals(req.user.id);
      console.log(`Marketplace deals found: ${deals.length} for user ${req.user.id}`);
      console.log("Sample deals:", deals.slice(0, 2));
      res.json(deals);
    } catch (error) {
      console.error("Error fetching marketplace deals:", error);
      res.status(500).json({ error: "Failed to fetch marketplace deals" });
    }
  });

  // Cart endpoints (Partner-only access)
  app.get("/api/cart", ensurePartner, async (req, res) => {
    try {
      if (!req.user) {
        return res.status(401).json({ error: "Authentication required" });
      }

      const cartItems = await storage.getCartItems(req.user.id);
      res.json(cartItems);
    } catch (error) {
      console.error("Error fetching cart items:", error);
      res.status(500).json({ error: "Failed to fetch cart items" });
    }
  });

  app.post("/api/cart/add", ensurePartner, async (req, res) => {
    try {
      if (!req.user) {
        return res.status(401).json({ error: "Authentication required" });
      }

      const { leadId, quantity = 1 } = req.body;

      if (!leadId) {
        return res.status(400).json({ error: "Lead ID is required" });
      }

      // Check if lead exists and is public
      const lead = await storage.getLead(leadId);
      if (!lead) {
        return res.status(404).json({ error: "Deal not found" });
      }

      if (!lead.is_public) {
        return res.status(400).json({ error: "This deal is not available for purchase" });
      }

      if (lead.participant_id === req.user.id) {
        return res.status(400).json({ error: "You cannot add your own deals to cart" });
      }

      if (!lead.expected_deal_value) {
        return res.status(400).json({ error: "This deal does not have a marketplace price set" });
      }

      // Check if already in cart
      const existingCartItem = await storage.getCartItemByUserAndLead(req.user.id, leadId);
      if (existingCartItem) {
        // Update quantity
        const cartItem = await storage.updateCartItemQuantity(existingCartItem.id, existingCartItem.quantity + quantity);
        res.json(cartItem);
      } else {
        // Add new cart item
        const cartItem = await storage.addToCart({
          participant_id: req.user.id,
          lead_id: leadId,
          quantity,
          price_per_item: lead.expected_deal_value,
        });
        res.status(201).json(cartItem);
      }
    } catch (error) {
      console.error("Error adding to cart:", error);
      res.status(500).json({ error: "Failed to add to cart" });
    }
  });

  app.patch("/api/cart/:id", ensurePartner, async (req, res) => {
    try {
      if (!req.user) {
        return res.status(401).json({ error: "Authentication required" });
      }

      const id = parseInt(req.params.id);
      const { quantity } = req.body;

      if (!quantity || quantity < 1) {
        return res.status(400).json({ error: "Quantity must be at least 1" });
      }

      // Verify cart item belongs to user
      const cartItem = await storage.getCartItem(id);
      if (!cartItem) {
        return res.status(404).json({ error: "Cart item not found" });
      }

      if (cartItem.participant_id !== req.user.id) {
        return res.status(403).json({ error: "Access denied" });
      }

      const updatedItem = await storage.updateCartItemQuantity(id, quantity);
      res.json(updatedItem);
    } catch (error) {
      console.error("Error updating cart item:", error);
      res.status(500).json({ error: "Failed to update cart item" });
    }
  });

  app.delete("/api/cart/:id", ensurePartner, async (req, res) => {
    try {
      if (!req.user) {
        return res.status(401).json({ error: "Authentication required" });
      }

      const id = parseInt(req.params.id);

      // Verify cart item belongs to user
      const cartItem = await storage.getCartItem(id);
      if (!cartItem) {
        return res.status(404).json({ error: "Cart item not found" });
      }

      if (cartItem.participant_id !== req.user.id) {
        return res.status(403).json({ error: "Access denied" });
      }

      await storage.removeFromCart(id);
      res.json({ success: true });
    } catch (error) {
      console.error("Error removing from cart:", error);
      res.status(500).json({ error: "Failed to remove from cart" });
    }
  });

  // Orders endpoints (Partner-only access)
  app.get("/api/orders", ensurePartner, async (req, res) => {
    try {
      if (!req.user) {
        return res.status(401).json({ error: "Authentication required" });
      }

      const orders = await storage.getOrdersByUser(req.user.id);
      res.json(orders);
    } catch (error) {
      console.error("Error fetching orders:", error);
      res.status(500).json({ error: "Failed to fetch orders" });
    }
  });

  app.get("/api/orders/:id", ensurePartner, async (req, res) => {
    try {
      if (!req.user) {
        return res.status(401).json({ error: "Authentication required" });
      }

      const id = parseInt(req.params.id);
      const order = await storage.getOrderWithItems(id);

      if (!order) {
        return res.status(404).json({ error: "Order not found" });
      }

      if (order.buyer_id !== req.user.id) {
        return res.status(403).json({ error: "Access denied" });
      }

      res.json(order);
    } catch (error) {
      console.error("Error fetching order:", error);
      res.status(500).json({ error: "Failed to fetch order" });
    }
  });

  app.post("/api/orders/create", ensurePartner, async (req, res) => {
    try {
      if (!req.user) {
        return res.status(401).json({ error: "Authentication required" });
      }

      const { shipping_address, notes } = req.body;

      // Get user's cart items
      const cartItems = await storage.getCartItems(req.user.id);
      if (cartItems.length === 0) {
        return res.status(400).json({ error: "Cart is empty" });
      }

      // Calculate total amount
      const totalAmount = cartItems.reduce((sum: number, item: any) => sum + (item.price_per_item * item.quantity), 0);

      // Create order
      const order = await storage.createOrder({
        buyer_id: req.user.id,
        total_amount: totalAmount,
        shipping_address,
        notes,
      });

      // Create order items from cart items
      for (const cartItem of cartItems) {
        const lead = await storage.getLead(cartItem.lead_id);
        if (lead) {
          await storage.createOrderItem({
            order_id: order.id,
            lead_id: cartItem.lead_id,
            seller_id: lead.participant_id!,
            quantity: cartItem.quantity,
            price_per_item: cartItem.price_per_item,
            total_price: cartItem.price_per_item * cartItem.quantity,
          });
        }
      }

      // Clear cart
      await storage.clearCart(req.user.id);

      res.status(201).json(order);
    } catch (error) {
      console.error("Error creating order:", error);
      res.status(500).json({ error: "Failed to create order" });
    }
  });

  // Sales Agreement Signature Endpoints
  // Get leads that need signature by end user (user role only)
  app.get("/api/signatures/pending", ensureUser, async (req, res) => {
    try {
      if (!req.user) {
        return res.status(401).json({ error: "Authentication required" });
      }

      // Get user's leads that need signature (status is "Docs Signed" and not yet signed)
      const leads = await storage.getLeadsByParticipant(req.user.id);
      const pendingSignatures = leads.filter((lead: any) => 
        lead.status === "Docs Signed" &&
        !lead.sales_agreement_signed &&
        lead.approval_status === "approved"
      );

      res.json(pendingSignatures);
    } catch (error) {
      console.error("Error fetching pending signatures:", error);
      res.status(500).json({ error: "Failed to fetch pending signatures" });
    }
  });

  // Submit signature for sales agreement
  app.post("/api/leads/:id/sign-agreement", ensureUser, async (req, res) => {
    try {
      if (!req.user) {
        return res.status(401).json({ error: "Authentication required" });
      }

      const leadId = parseInt(req.params.id);
      const { signature_data } = req.body;

      if (!signature_data) {
        return res.status(400).json({ error: "Signature data is required" });
      }

      // Verify lead exists and belongs to user
      const lead = await storage.getLead(leadId);
      if (!lead) {
        return res.status(404).json({ error: "Lead not found" });
      }

      if (lead.participant_id !== req.user.id) {
        return res.status(403).json({ error: "Access denied: This is not your lead" });
      }

      // Check if status is "Docs Signed" (ready for signature)
      if (lead.status !== "Docs Signed") {
        return res.status(400).json({ error: "Deal is not ready for signature" });
      }

      if (lead.sales_agreement_signed) {
        return res.status(400).json({ error: "Sales agreement already signed" });
      }

      // Update lead with signature
      const updatedLead = await storage.updateLead(leadId, {
        sales_agreement_signed: true,
        sales_agreement_signature_data: signature_data,
        sales_agreement_signed_at: new Date(),
        status: "Deal Won", // Update status to Deal Won
      });

      // Create audit log
      await storage.createAuditLog({
        lead_id: leadId,
        participant_id: req.user.id,
        action: "Sales Agreement Signed",
        notes: "End user signed the sales agreement document",
      });

      // Create order/bounty entry automatically
      try {
        const order = await storage.createOrder({
          buyer_id: req.user.id,
          total_amount: lead.expected_deal_value || lead.deal_value_gp,
          order_status: "Sales Agreement",
          payment_status: "Pending",
          notes: `Auto-created from signed deal: ${lead.company_name}`,
        });

        // Create order item
        await storage.createOrderItem({
          order_id: order.id,
          lead_id: leadId,
          seller_id: lead.participant_id!,
          quantity: 1,
          price_per_item: lead.expected_deal_value || lead.deal_value_gp,
          total_price: lead.expected_deal_value || lead.deal_value_gp,
          item_status: "Confirmed",
        });

        // Create audit log for order creation
        await storage.createAuditLog({
          lead_id: leadId,
          participant_id: req.user.id,
          action: "Bounty Entry Created",
          notes: `Bounty entry #${order.id} automatically created after sales agreement signature`,
        });

        res.json({ 
          lead: updatedLead,
          order: order,
          message: "Sales agreement signed successfully and bounty entry created"
        });
      } catch (orderError) {
        console.error("Error creating order after signature:", orderError);
        // Still return success for signature even if order creation fails
        res.json({ 
          lead: updatedLead,
          message: "Sales agreement signed successfully (bounty entry creation pending)"
        });
      }
    } catch (error) {
      console.error("Error signing sales agreement:", error);
      res.status(500).json({ error: "Failed to sign sales agreement" });
    }
  });

  const httpServer = createServer(app);
  return httpServer;
}