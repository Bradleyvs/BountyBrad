import { sql, relations } from "drizzle-orm";
import { pgTable, text, varchar, boolean, timestamp, integer, real, serial } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

export const participants = pgTable("participants", {
  id: serial("id").primaryKey(),
  full_name: text("full_name").notNull(),
  email: text("email").notNull().unique(),
  username: text("username").unique(),
  phone: text("phone"),
  job_title: text("job_title"),
  avatar_url: text("avatar_url"),
  bank_account_name: text("bank_account_name"),
  bank_account_number: text("bank_account_number"),
  bank_name: text("bank_name"),
  password: text("password"),
  is_admin: boolean("is_admin").default(false),
  user_role: text("user_role").default("user").$type<"user" | "partner" | "admin">(), // Role-based access control
  nda_signed: boolean("nda_signed").default(false),
  nda_signature_data: text("nda_signature_data"),
  nda_signed_date: timestamp("nda_signed_date"),
  disclaimer_signed: boolean("disclaimer_signed").default(false),
  disclaimer_signature_data: text("disclaimer_signature_data"),
  disclaimer_signed_date: timestamp("disclaimer_signed_date"),
  email_verified: boolean("email_verified").default(false),
  email_verification_token: text("email_verification_token"),
  email_verification_expires: timestamp("email_verification_expires"),
  date_joined: timestamp("date_joined").defaultNow(),
});

export const leads = pgTable("leads", {
  id: serial("id").primaryKey(),
  participant_id: integer("participant_id").references(() => participants.id),
  company_name: text("company_name").notNull(),
  contact_name: text("contact_name").notNull(),
  contact_email: text("contact_email").notNull(),
  contact_phone: text("contact_phone"),
  deal_value_gp: real("deal_value_gp").notNull(),
  expected_deal_value: real("expected_deal_value"),
  deal_description: text("deal_description").notNull(),
  status: text("status").default("New").$type<"New" | "Docs Signed" | "Meeting Booked" | "Deal Won" | "Deal Lost" | "Commission Paid">(),
  nda_pdf_url: text("nda_pdf_url"),
  disclaimer_pdf_url: text("disclaimer_pdf_url"),
  meeting_link: text("meeting_link"),
  document_url: text("document_url"),
  is_public: boolean("is_public").default(true), // Visible in marketplace
  marketplace_price: real("marketplace_price"), // Price for selling this lead
  order_reference: text("order_reference"), // Auto-generated Order ID (e.g., "Order #01")
  sales_agreement_pdf_url: text("sales_agreement_pdf_url"), // PDF uploaded by admin for signature
  sales_agreement_signed: boolean("sales_agreement_signed").default(false), // Whether end user has signed
  sales_agreement_signature_data: text("sales_agreement_signature_data"), // Signature image data from end user
  sales_agreement_signed_at: timestamp("sales_agreement_signed_at"), // When it was signed
  // Admin approval fields
  approval_status: text("approval_status").default("pending").$type<"pending" | "approved" | "rejected">(),
  approved_by: integer("approved_by").references(() => participants.id),
  approved_at: timestamp("approved_at"),
  rejection_reason: text("rejection_reason"),
  admin_notes: text("admin_notes"),
  date_submitted: timestamp("date_submitted").defaultNow(),
  date_updated: timestamp("date_updated").defaultNow(),
});

export const commissions = pgTable("commissions", {
  id: serial("id").primaryKey(),
  lead_id: integer("lead_id").references(() => leads.id),
  participant_id: integer("participant_id").references(() => participants.id),
  total_gp: real("total_gp").notNull(),
  participant_share: real("participant_share").notNull(),
  company_share: real("company_share").notNull(),
  payout_status: text("payout_status").default("Pending").$type<"Pending" | "Paid">(),
  payout_date: timestamp("payout_date"),
  notes: text("notes"),
});

export const audit_logs = pgTable("audit_logs", {
  id: serial("id").primaryKey(),
  lead_id: integer("lead_id").references(() => leads.id),
  participant_id: integer("participant_id").references(() => participants.id),
  action: text("action").notNull(),
  timestamp: timestamp("timestamp").defaultNow(),
  notes: text("notes"),
});

export const lead_notes = pgTable("lead_notes", {
  id: serial("id").primaryKey(),
  lead_id: integer("lead_id").references(() => leads.id).notNull(),
  participant_id: integer("participant_id").references(() => participants.id).notNull(),
  note: text("note").notNull(),
  created_at: timestamp("created_at").defaultNow(),
});

export const email_verification_tokens = pgTable("email_verification_tokens", {
  id: serial("id").primaryKey(),
  participant_id: integer("participant_id").references(() => participants.id).notNull(),
  token: text("token").notNull().unique(),
  expires_at: timestamp("expires_at").notNull(),
  created_at: timestamp("created_at").defaultNow(),
});

export const session = pgTable("session", {
  sid: varchar("sid").primaryKey(),
  sess: text("sess").notNull(),
  expire: timestamp("expire").notNull(),
});

export const products = pgTable("products", {
  id: serial("id").primaryKey(),
  sku: text("sku").notNull().unique(),
  name: text("name").notNull(),
  category: text("category"),
  supplier: text("supplier").notNull(),
  cost_price: real("cost_price").notNull(),
  selling_price: real("selling_price").notNull(),
  stock_quantity: integer("stock_quantity").default(0),
  description: text("description"),
  created_at: timestamp("created_at").defaultNow(),
  updated_at: timestamp("updated_at").defaultNow(),
});

export const fire_sales = pgTable("fire_sales", {
  id: serial("id").primaryKey(),
  product_id: integer("product_id").references(() => products.id).notNull(),
  supplier: text("supplier").notNull(),
  original_price: real("original_price").notNull(),
  sale_price: real("sale_price").notNull(),
  discount_percentage: real("discount_percentage").notNull(),
  stock_available: integer("stock_available").notNull(),
  sale_start: timestamp("sale_start").notNull(),
  sale_end: timestamp("sale_end").notNull(),
  description: text("description"),
  is_active: boolean("is_active").default(true),
  created_at: timestamp("created_at").defaultNow(),
});

// Marketplace tables
export const cart_items = pgTable("cart_items", {
  id: serial("id").primaryKey(),
  participant_id: integer("participant_id").references(() => participants.id).notNull(),
  lead_id: integer("lead_id").references(() => leads.id).notNull(),
  quantity: integer("quantity").default(1).notNull(),
  price_per_item: real("price_per_item").notNull(), // Price at time of adding to cart
  created_at: timestamp("created_at").defaultNow(),
});

export const orders = pgTable("orders", {
  id: serial("id").primaryKey(),
  buyer_id: integer("buyer_id").references(() => participants.id).notNull(),
  total_amount: real("total_amount").notNull(),
  order_status: text("order_status").default("Pending").$type<"Pending" | "Sales Agreement" | "Deal Close" | "End Client Payment" | "Bounty Payment" | "Completed" | "Cancelled">(),
  payment_status: text("payment_status").default("Pending").$type<"Pending" | "Paid" | "Failed">(),
  shipping_address: text("shipping_address"),
  notes: text("notes"),
  admin_notes: text("admin_notes"),
  is_processed: boolean("is_processed").default(false), // Whether bounty has been fully processed
  processed_at: timestamp("processed_at"), // When it was marked as processed
  order_date: timestamp("order_date").defaultNow(),
  updated_at: timestamp("updated_at").defaultNow(),
});

export const order_items = pgTable("order_items", {
  id: serial("id").primaryKey(),
  order_id: integer("order_id").references(() => orders.id).notNull(),
  lead_id: integer("lead_id").references(() => leads.id).notNull(),
  seller_id: integer("seller_id").references(() => participants.id).notNull(), // The participant who submitted the lead
  quantity: integer("quantity").notNull(),
  price_per_item: real("price_per_item").notNull(),
  total_price: real("total_price").notNull(),
  item_status: text("item_status").default("Pending").$type<"Pending" | "Confirmed" | "Processing" | "Shipped" | "Delivered" | "Cancelled">(),
  created_at: timestamp("created_at").defaultNow(),
});

// Custom fire sale insert schema with date coercion
export const insertFireSaleSchemaWithCoercion = createInsertSchema(fire_sales).omit({
  id: true,
  created_at: true,
}).extend({
  sale_start: z.coerce.date(),
  sale_end: z.coerce.date(),
});

// Relations
export const participantsRelations = relations(participants, ({ many }) => ({
  leads: many(leads),
  commissions: many(commissions),
  auditLogs: many(audit_logs),
  leadNotes: many(lead_notes),
  emailVerificationTokens: many(email_verification_tokens),
  cartItems: many(cart_items),
  orders: many(orders),
  orderItemsSold: many(order_items, { relationName: "seller" }),
}));

export const leadsRelations = relations(leads, ({ one, many }) => ({
  participant: one(participants, {
    fields: [leads.participant_id],
    references: [participants.id],
  }),
  commissions: many(commissions),
  auditLogs: many(audit_logs),
  notes: many(lead_notes),
  cartItems: many(cart_items),
  orderItems: many(order_items),
}));

export const leadNotesRelations = relations(lead_notes, ({ one }) => ({
  lead: one(leads, {
    fields: [lead_notes.lead_id],
    references: [leads.id],
  }),
  participant: one(participants, {
    fields: [lead_notes.participant_id],
    references: [participants.id],
  }),
}));

export const commissionsRelations = relations(commissions, ({ one }) => ({
  lead: one(leads, {
    fields: [commissions.lead_id],
    references: [leads.id],
  }),
  participant: one(participants, {
    fields: [commissions.participant_id],
    references: [participants.id],
  }),
}));

export const auditLogsRelations = relations(audit_logs, ({ one }) => ({
  lead: one(leads, {
    fields: [audit_logs.lead_id],
    references: [leads.id],
  }),
  participant: one(participants, {
    fields: [audit_logs.participant_id],
    references: [participants.id],
  }),
}));

export const productsRelations = relations(products, ({ many }) => ({
  fireSales: many(fire_sales),
}));

export const fireSalesRelations = relations(fire_sales, ({ one }) => ({
  product: one(products, {
    fields: [fire_sales.product_id],
    references: [products.id],
  }),
}));

export const emailVerificationTokensRelations = relations(email_verification_tokens, ({ one }) => ({
  participant: one(participants, {
    fields: [email_verification_tokens.participant_id],
    references: [participants.id],
  }),
}));

export const cartItemsRelations = relations(cart_items, ({ one }) => ({
  participant: one(participants, {
    fields: [cart_items.participant_id],
    references: [participants.id],
  }),
  lead: one(leads, {
    fields: [cart_items.lead_id],
    references: [leads.id],
  }),
}));

export const ordersRelations = relations(orders, ({ one, many }) => ({
  buyer: one(participants, {
    fields: [orders.buyer_id],
    references: [participants.id],
  }),
  items: many(order_items),
}));

export const orderItemsRelations = relations(order_items, ({ one }) => ({
  order: one(orders, {
    fields: [order_items.order_id],
    references: [orders.id],
  }),
  lead: one(leads, {
    fields: [order_items.lead_id],
    references: [leads.id],
  }),
  seller: one(participants, {
    fields: [order_items.seller_id],
    references: [participants.id],
    relationName: "seller",
  }),
}));

// Insert schemas
export const insertParticipantSchema = createInsertSchema(participants).omit({
  id: true,
  date_joined: true,
  nda_signed: true,
  disclaimer_signed: true,
  is_admin: true,
});

export const insertLeadSchema = createInsertSchema(leads).omit({
  id: true,
  date_submitted: true,
  date_updated: true,
  status: true,
  nda_pdf_url: true,
  disclaimer_pdf_url: true,
  meeting_link: true,
  document_url: true,
});

export const insertCommissionSchema = createInsertSchema(commissions).omit({
  id: true,
  payout_status: true,
  payout_date: true,
});

export const insertAuditLogSchema = createInsertSchema(audit_logs).omit({
  id: true,
  timestamp: true,
});

export const insertLeadNoteSchema = createInsertSchema(lead_notes).omit({
  id: true,
  created_at: true,
});

export const insertProductSchema = createInsertSchema(products).omit({
  id: true,
  created_at: true,
  updated_at: true,
});

export const insertFireSaleSchema = createInsertSchema(fire_sales).omit({
  id: true,
  created_at: true,
});

export const insertEmailVerificationTokenSchema = createInsertSchema(email_verification_tokens).omit({
  id: true,
  created_at: true,
});

export const insertSessionSchema = createInsertSchema(session);

export const insertCartItemSchema = createInsertSchema(cart_items).omit({
  id: true,
  created_at: true,
});

export const insertOrderSchema = createInsertSchema(orders).omit({
  id: true,
  order_date: true,
  updated_at: true,
});

export const insertOrderItemSchema = createInsertSchema(order_items).omit({
  id: true,
  created_at: true,
});

// Types
export type Participant = typeof participants.$inferSelect;
export type InsertParticipant = z.infer<typeof insertParticipantSchema>;
export type Lead = typeof leads.$inferSelect;
export type InsertLead = z.infer<typeof insertLeadSchema>;
export type Commission = typeof commissions.$inferSelect;
export type InsertCommission = z.infer<typeof insertCommissionSchema>;
export type AuditLog = typeof audit_logs.$inferSelect;
export type InsertAuditLog = z.infer<typeof insertAuditLogSchema>;
export type LeadNote = typeof lead_notes.$inferSelect;
export type InsertLeadNote = z.infer<typeof insertLeadNoteSchema>;
export type Product = typeof products.$inferSelect;
export type InsertProduct = z.infer<typeof insertProductSchema>;
export type FireSale = typeof fire_sales.$inferSelect;
export type InsertFireSale = z.infer<typeof insertFireSaleSchema>;
export type EmailVerificationToken = typeof email_verification_tokens.$inferSelect;
export type InsertEmailVerificationToken = z.infer<typeof insertEmailVerificationTokenSchema>;
export type Session = typeof session.$inferSelect;
export type InsertSession = z.infer<typeof insertSessionSchema>;
export type CartItem = typeof cart_items.$inferSelect;
export type InsertCartItem = z.infer<typeof insertCartItemSchema>;
export type Order = typeof orders.$inferSelect;
export type InsertOrder = z.infer<typeof insertOrderSchema>;
export type OrderItem = typeof order_items.$inferSelect;
export type InsertOrderItem = z.infer<typeof insertOrderItemSchema>;

// Sanitized participant type (without password)
export type SafeParticipant = Omit<Participant, 'password'>;

// Helper function to sanitize participant objects
export function sanitizeParticipant(participant: Participant): SafeParticipant {
  const { password, ...sanitized } = participant;
  return sanitized;
}

// Legacy user schema (keeping for compatibility)
export const users = pgTable("users", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  username: text("username").notNull().unique(),
  password: text("password").notNull(),
});

export const insertUserSchema = createInsertSchema(users).pick({
  username: true,
  password: true,
});

export type InsertUser = z.infer<typeof insertUserSchema>;
export type User = typeof users.$inferSelect;

// Stats types
export interface ParticipantStats {
  totalDeals: number;
  dealsWon: number;
  dealsLost: number;
  totalEarned: number;
  pendingPayout: number;
}

export interface AdminStats {
  activeParticipants: number;
  newSubmissions: number;
  meetingsBooked: number;
  dealsClosed: number;
  pendingPayouts: number;
  conversionToMeeting: number;
  conversionToDeal: number;
  pipelineValue: number;
  averageDealSize: number;
}
