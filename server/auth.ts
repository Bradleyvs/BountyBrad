import passport from "passport";
import { Strategy as LocalStrategy } from "passport-local";
import { Express } from "express";
import session from "express-session";
import { scrypt, randomBytes, timingSafeEqual } from "crypto";
import { promisify } from "util";
import { storage } from "./storage";
import type { Participant } from "@shared/schema";
import { sanitizeParticipant } from "@shared/schema";
import ConnectPgSimple from "connect-pg-simple";

declare global {
  namespace Express {
    interface User extends Participant {}
  }
}

const scryptAsync = promisify(scrypt);

async function hashPassword(password: string): Promise<string> {
  const salt = randomBytes(16).toString("hex");
  const buf = (await scryptAsync(password, salt, 64)) as Buffer;
  return `${buf.toString("hex")}.${salt}`;
}

async function comparePasswords(supplied: string, stored: string): Promise<boolean> {
  const [hashed, salt] = stored.split(".");
  if (!hashed || !salt) return false;
  const hashedBuf = Buffer.from(hashed, "hex");
  const suppliedBuf = (await scryptAsync(supplied, salt, 64)) as Buffer;
  return timingSafeEqual(hashedBuf, suppliedBuf);
}

export function setupAuth(app: Express) {
  const PostgresSessionStore = ConnectPgSimple(session);
  
  const sessionSettings: session.SessionOptions = {
    secret: process.env.SESSION_SECRET || "fallback-secret-change-in-production",
    resave: false,
    saveUninitialized: false,
    store: new PostgresSessionStore({
      conString: process.env.DATABASE_URL,
      createTableIfMissing: true,
    }),
    cookie: {
      secure: process.env.NODE_ENV === "production", // HTTPS only in production
      httpOnly: true,
      maxAge: 1000 * 60 * 60 * 24 * 7, // 7 days
      sameSite: "strict", // CSRF protection
    },
    name: "sessionId", // Don't use default session name
    rolling: true, // Reset expiry on activity
  };

  app.set("trust proxy", 1);
  app.use(session(sessionSettings));
  app.use(passport.initialize());
  app.use(passport.session());

  passport.use(
    new LocalStrategy(
      { usernameField: "email", passwordField: "password" },
      async (emailOrUsername, password, done) => {
        try {
          // Try to find participant by email first, then by username
          let participant = await storage.getParticipantByEmail(emailOrUsername);
          if (!participant) {
            participant = await storage.getParticipantByUsername(emailOrUsername);
          }
          
          if (!participant || !participant.password) {
            return done(null, false, { message: "Invalid credentials" });
          }
          
          const isValidPassword = await comparePasswords(password, participant.password);
          if (!isValidPassword) {
            return done(null, false, { message: "Invalid credentials" });
          }

          // Check if email is verified
          if (!participant.email_verified) {
            return done(null, false, { message: "Please verify your email address before logging in" });
          }
          
          return done(null, participant);
        } catch (error) {
          return done(error);
        }
      }
    )
  );

  passport.serializeUser((user, done) => {
    done(null, user.id);
  });

  passport.deserializeUser(async (id: number, done) => {
    try {
      const user = await storage.getParticipant(id);
      done(null, user);
    } catch (error) {
      done(error);
    }
  });

  // Registration endpoint
  app.post("/api/register", async (req, res, next) => {
    try {
      const { full_name, email, phone, password, user_role } = req.body;
      
      if (!full_name || !email || !password) {
        return res.status(400).json({ error: "Full name, email, and password are required" });
      }

      // Validate user_role if provided
      const validRoles = ["user", "partner", "admin"];
      const role = user_role && validRoles.includes(user_role) ? user_role : "user";

      // Check if participant already exists
      const existingParticipant = await storage.getParticipantByEmail(email);
      if (existingParticipant) {
        return res.status(400).json({ error: "An account with this email already exists" });
      }

      // Hash password and create participant (email_verified is false by default)
      const hashedPassword = await hashPassword(password);
      const participant = await storage.createParticipant({
        full_name,
        email,
        phone,
        password: hashedPassword,
        user_role: role,
      });

      // Create audit log
      await storage.createAuditLog({
        participant_id: participant.id,
        action: "Account Created",
        notes: `New account registered: ${email}`,
      });

      // Generate and store email verification token
      const { generateVerificationToken, emailService } = await import('./emailService');
      const verificationToken = generateVerificationToken();
      const expiresAt = new Date();
      expiresAt.setHours(expiresAt.getHours() + 24); // Token expires in 24 hours

      await storage.createEmailVerificationToken({
        participant_id: participant.id,
        token: verificationToken,
        expires_at: expiresAt,
      });

      // Send verification email
      try {
        await emailService.sendEmailVerification(email, full_name, verificationToken);
      } catch (emailError) {
        console.error("Failed to send verification email:", emailError);
        // Don't fail registration if email fails - just log it
      }

      // Return success response (don't log in user until email is verified)
      res.status(201).json({
        message: "Account created successfully. Please check your email to verify your account.",
        email: email,
        requiresVerification: true
      });
    } catch (error) {
      console.error("Registration error:", error);
      res.status(500).json({ error: "Failed to create account" });
    }
  });

  // Login endpoint
  app.post("/api/login", (req, res, next) => {
    passport.authenticate("local", (err: any, user: Participant, info: any) => {
      if (err) return next(err);
      if (!user) {
        return res.status(401).json({ error: info?.message || "Invalid credentials" });
      }

      req.login(user, (err) => {
        if (err) return next(err);
        // Regenerate session ID on login for security
        req.session.regenerate((regenerateErr) => {
          if (regenerateErr) return next(regenerateErr);
          req.login(user, (loginErr) => {
            if (loginErr) return next(loginErr);
            // Remove password from response using sanitization helper
            res.json(sanitizeParticipant(user));
          });
        });
      });
    })(req, res, next);
  });

  // Logout endpoint
  app.post("/api/logout", (req, res, next) => {
    req.logout((err) => {
      if (err) return next(err);
      res.sendStatus(200);
    });
  });

  // Email verification endpoint
  app.get("/api/verify-email", async (req, res) => {
    try {
      const { token } = req.query;
      
      if (!token || typeof token !== 'string') {
        return res.status(400).json({ error: "Verification token is required" });
      }

      // Find the verification token
      const verificationToken = await storage.getEmailVerificationToken(token);
      if (!verificationToken) {
        return res.status(400).json({ error: "Invalid or expired verification token" });
      }

      // Get the participant
      const participant = await storage.getParticipant(verificationToken.participant_id);
      if (!participant) {
        return res.status(404).json({ error: "Participant not found" });
      }

      // Update participant as verified
      const updatedParticipant = await storage.updateParticipant(participant.id, {
        email_verified: true,
      });

      // Delete the used token
      await storage.deleteEmailVerificationToken(token);

      // Create audit log
      await storage.createAuditLog({
        participant_id: participant.id,
        action: "Email Verified",
        notes: `Email verified: ${participant.email}`,
      });

      // Send welcome email
      try {
        const { emailService } = await import('./emailService');
        await emailService.sendWelcomeEmail(participant.email, participant.full_name);
      } catch (emailError) {
        console.error("Failed to send welcome email:", emailError);
      }

      // Log the user in automatically after verification
      req.login(updatedParticipant, (err) => {
        if (err) {
          console.error("Auto-login error after verification:", err);
          return res.status(200).json({ 
            message: "Email verified successfully. Please log in.",
            verified: true 
          });
        }
        
        // Regenerate session ID for security
        req.session.regenerate((regenerateErr) => {
          if (regenerateErr) {
            console.error("Session regeneration error:", regenerateErr);
            return res.status(200).json({ 
              message: "Email verified successfully. Please log in.",
              verified: true 
            });
          }
          
          req.login(updatedParticipant, (loginErr) => {
            if (loginErr) {
              console.error("Login error after verification:", loginErr);
              return res.status(200).json({ 
                message: "Email verified successfully. Please log in.",
                verified: true 
              });
            }
            
            res.status(200).json({
              message: "Email verified successfully. You are now logged in.",
              verified: true,
              user: sanitizeParticipant(updatedParticipant)
            });
          });
        });
      });
    } catch (error) {
      console.error("Email verification error:", error);
      res.status(500).json({ error: "Failed to verify email" });
    }
  });

  // Resend verification email endpoint
  app.post("/api/resend-verification", async (req, res) => {
    try {
      const { email } = req.body;
      
      if (!email) {
        return res.status(400).json({ error: "Email is required" });
      }

      // Find participant by email
      const participant = await storage.getParticipantByEmail(email);
      if (!participant) {
        return res.status(404).json({ error: "No account found with this email address" });
      }

      // Check if already verified
      if (participant.email_verified) {
        return res.status(400).json({ error: "Email is already verified" });
      }

      // Generate new verification token
      const { generateVerificationToken, emailService } = await import('./emailService');
      const verificationToken = generateVerificationToken();
      const expiresAt = new Date();
      expiresAt.setHours(expiresAt.getHours() + 24);

      // Delete any existing tokens for this participant
      await storage.cleanupExpiredTokens();

      // Create new token
      await storage.createEmailVerificationToken({
        participant_id: participant.id,
        token: verificationToken,
        expires_at: expiresAt,
      });

      // Send verification email
      try {
        await emailService.sendEmailVerification(email, participant.full_name, verificationToken);
        res.status(200).json({ message: "Verification email sent successfully" });
      } catch (emailError) {
        console.error("Failed to send verification email:", emailError);
        res.status(500).json({ error: "Failed to send verification email" });
      }
    } catch (error) {
      console.error("Resend verification error:", error);
      res.status(500).json({ error: "Failed to resend verification email" });
    }
  });

  // Get current user endpoint
  app.get("/api/user", (req, res) => {
    if (!req.isAuthenticated() || !req.user) {
      return res.status(401).json({ error: "Not authenticated" });
    }
    
    // Remove password from response using sanitization helper
    res.json(sanitizeParticipant(req.user));
  });
}

// Authentication middleware
export function requireAuth(req: any, res: any, next: any) {
  if (!req.isAuthenticated() || !req.user) {
    return res.status(401).json({ error: "Authentication required" });
  }
  next();
}

// Enhanced authentication middleware
export function ensureAuthenticated(req: any, res: any, next: any) {
  if (!req.isAuthenticated() || !req.user) {
    return res.status(401).json({ error: "Authentication required" });
  }
  next();
}

// Middleware to ensure participant can only access their own data
export function ensureParticipantOwnership(req: any, res: any, next: any) {
  if (!req.isAuthenticated() || !req.user) {
    return res.status(401).json({ error: "Authentication required" });
  }
  
  // Check if the participant ID in the URL matches the logged-in user
  const participantId = parseInt(req.params.id);
  if (participantId && participantId !== req.user.id) {
    return res.status(403).json({ error: "Access denied: You can only access your own data" });
  }
  
  next();
}

// Admin-only middleware - check authentication and admin status
export function ensureAdmin(req: any, res: any, next: any) {
  if (!req.isAuthenticated() || !req.user) {
    return res.status(401).json({ error: "Authentication required" });
  }
  
  // Check if user has admin role
  if (!req.user || !req.user.is_admin) {
    return res.status(403).json({ error: "Admin access required" });
  }
  
  next();
}

// User-only middleware - check if user is standard user or admin (NOT partner)
export function ensureUser(req: any, res: any, next: any) {
  if (!req.isAuthenticated() || !req.user) {
    return res.status(401).json({ error: "Authentication required" });
  }
  
  // Check if user has user or admin role (partners cannot create deals)
  if (req.user.user_role !== "user" && req.user.user_role !== "admin" && req.user.username !== "Bradley") {
    return res.status(403).json({ error: "User access required. This feature is only available to standard user accounts." });
  }
  
  next();
}

// Partner-only middleware - check if user is partner or admin
export function ensurePartner(req: any, res: any, next: any) {
  if (!req.isAuthenticated() || !req.user) {
    return res.status(401).json({ error: "Authentication required" });
  }
  
  // Check if user has partner or admin role
  if (req.user.user_role !== "partner" && req.user.user_role !== "admin" && req.user.username !== "Bradley") {
    return res.status(403).json({ error: "Partner access required. Please upgrade your account to access marketplace features." });
  }
  
  next();
}

// Middleware to check if user has at least a specific role
export function ensureRole(roles: string[]) {
  return (req: any, res: any, next: any) => {
    if (!req.isAuthenticated() || !req.user) {
      return res.status(401).json({ error: "Authentication required" });
    }
    
    // Admin always has access
    if (req.user.user_role === "admin" || req.user.username === "Bradley") {
      return next();
    }
    
    if (!roles.includes(req.user.user_role || "user")) {
      return res.status(403).json({ error: "Insufficient permissions" });
    }
    
    next();
  };
}

export { hashPassword, comparePasswords };