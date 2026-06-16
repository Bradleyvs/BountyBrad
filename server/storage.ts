import { 
  participants, leads, commissions, audit_logs, lead_notes, products, fire_sales, email_verification_tokens,
  cart_items, orders, order_items,
  type Participant, type InsertParticipant,
  type Lead, type InsertLead,
  type Commission, type InsertCommission,
  type AuditLog, type InsertAuditLog,
  type LeadNote, type InsertLeadNote,
  type Product, type InsertProduct,
  type FireSale, type InsertFireSale,
  type EmailVerificationToken, type InsertEmailVerificationToken,
  type CartItem, type InsertCartItem,
  type Order, type InsertOrder,
  type OrderItem, type InsertOrderItem,
  type User, type InsertUser,
  type SafeParticipant
} from "@shared/schema";
import { db } from "./db";
import { eq, desc, and, or, ilike, gte, lte, ne, isNotNull } from "drizzle-orm";

export interface IStorage {
  // Participants
  getParticipant(id: number): Promise<Participant | undefined>;
  getParticipantByEmail(email: string): Promise<Participant | undefined>;
  getParticipantByUsername(username: string): Promise<Participant | undefined>;
  createParticipant(participant: InsertParticipant): Promise<Participant>;
  updateParticipant(id: number, updates: Partial<Participant>): Promise<Participant>;
  getAllParticipants(): Promise<Participant[]>;
  
  // Leads
  getLead(id: number): Promise<Lead | undefined>;
  getLeadsByParticipant(participantId: number): Promise<Lead[]>;
  createLead(lead: InsertLead): Promise<Lead>;
  updateLead(id: number, updates: Partial<Lead>): Promise<Lead>;
  getAllLeads(): Promise<Lead[]>;
  getLeadsWithParticipants(): Promise<(Lead & { participant: SafeParticipant | null })[]>;
  getClosedLeads(): Promise<Lead[]>;
  
  // Commissions
  getCommission(id: number): Promise<Commission | undefined>;
  getCommissionsByParticipant(participantId: number): Promise<Commission[]>;
  getCommissionsByLead(leadId: number): Promise<Commission[]>;
  createCommission(commission: InsertCommission): Promise<Commission>;
  updateCommission(id: number, updates: Partial<Commission>): Promise<Commission>;
  getAllCommissions(): Promise<Commission[]>;
  getPendingCommissions(): Promise<Commission[]>;
  
  // Audit logs
  createAuditLog(auditLog: InsertAuditLog): Promise<AuditLog>;
  getAuditLogsByLead(leadId: number): Promise<AuditLog[]>;
  getAuditLogsByParticipant(participantId: number): Promise<AuditLog[]>;
  
  // Lead notes
  createLeadNote(note: InsertLeadNote): Promise<LeadNote>;
  getLeadNotes(leadId: number): Promise<LeadNote[]>;
  
  // Email verification tokens
  createEmailVerificationToken(token: InsertEmailVerificationToken): Promise<EmailVerificationToken>;
  getEmailVerificationToken(token: string): Promise<EmailVerificationToken | undefined>;
  deleteEmailVerificationToken(token: string): Promise<void>;
  cleanupExpiredTokens(): Promise<void>;
  
  // Products
  getProduct(id: number): Promise<Product | undefined>;
  getProductBySku(sku: string): Promise<Product | undefined>;
  getAllProducts(): Promise<Product[]>;
  searchProducts(query: string): Promise<Product[]>;
  createProduct(product: InsertProduct): Promise<Product>;
  updateProduct(id: number, updates: Partial<Product>): Promise<Product>;
  deleteProduct(id: number): Promise<void>;
  
  // Fire Sales
  getFireSale(id: number): Promise<(FireSale & { product: Product }) | undefined>;
  getActiveFireSales(): Promise<(FireSale & { product: Product })[]>;
  getAllFireSales(): Promise<(FireSale & { product: Product })[]>;
  createFireSale(fireSale: InsertFireSale): Promise<FireSale>;
  updateFireSale(id: number, updates: Partial<FireSale>): Promise<FireSale>;
  deleteFireSale(id: number): Promise<void>;
  
  // Marketplace
  getMarketplaceDeals(excludeUserId: number): Promise<(Lead & { participant: SafeParticipant })[]>;
  
  // Cart
  getCartItems(userId: number): Promise<(CartItem & { lead: Lead & { participant: SafeParticipant } })[]>;
  getCartItem(id: number): Promise<CartItem | undefined>;
  getCartItemByUserAndLead(userId: number, leadId: number): Promise<CartItem | undefined>;
  addToCart(cartItem: InsertCartItem): Promise<CartItem>;
  updateCartItemQuantity(id: number, quantity: number): Promise<CartItem>;
  removeFromCart(id: number): Promise<void>;
  clearCart(userId: number): Promise<void>;
  
  // Orders
  getOrdersByUser(userId: number): Promise<Order[]>;
  getOrderWithItems(id: number): Promise<(Order & { items: (OrderItem & { lead: Lead & { participant: SafeParticipant } })[] }) | undefined>;
  createOrder(order: InsertOrder): Promise<Order>;
  createOrderItem(orderItem: InsertOrderItem): Promise<OrderItem>;
  
  // Legacy user methods
  getUser(id: string): Promise<User | undefined>;
  getUserByUsername(username: string): Promise<User | undefined>;
  createUser(user: InsertUser): Promise<User>;
}

export class DatabaseStorage implements IStorage {
  // Participants
  async getParticipant(id: number): Promise<Participant | undefined> {
    const [participant] = await db.select().from(participants).where(eq(participants.id, id));
    return participant || undefined;
  }

  async getParticipantByEmail(email: string): Promise<Participant | undefined> {
    const [participant] = await db.select().from(participants).where(eq(participants.email, email));
    return participant || undefined;
  }

  async getParticipantByUsername(username: string): Promise<Participant | undefined> {
    const [participant] = await db.select().from(participants).where(eq(participants.username, username));
    return participant || undefined;
  }

  async createParticipant(insertParticipant: InsertParticipant): Promise<Participant> {
    const [participant] = await db
      .insert(participants)
      .values(insertParticipant as any)
      .returning();
    return participant;
  }

  async updateParticipant(id: number, updates: Partial<Participant>): Promise<Participant> {
    const [participant] = await db
      .update(participants)
      .set(updates)
      .where(eq(participants.id, id))
      .returning();
    return participant;
  }

  async getAllParticipants(): Promise<Participant[]> {
    return await db.select().from(participants).orderBy(desc(participants.date_joined));
  }

  // Leads
  async getLead(id: number): Promise<Lead | undefined> {
    const [lead] = await db.select().from(leads).where(eq(leads.id, id));
    return lead || undefined;
  }

  async getLeadsByParticipant(participantId: number): Promise<Lead[]> {
    return await db.select().from(leads)
      .where(eq(leads.participant_id, participantId))
      .orderBy(desc(leads.date_submitted));
  }

  async createLead(insertLead: InsertLead): Promise<Lead> {
    const [lead] = await db
      .insert(leads)
      .values(insertLead as any)
      .returning();
    return lead;
  }

  async updateLead(id: number, updates: Partial<Lead>): Promise<Lead> {
    const [lead] = await db
      .update(leads)
      .set({ ...updates, date_updated: new Date() })
      .where(eq(leads.id, id))
      .returning();
    return lead;
  }

  async getAllLeads(): Promise<Lead[]> {
    return await db.select().from(leads).orderBy(desc(leads.date_submitted));
  }

  async getLeadsWithParticipants(): Promise<(Lead & { participant: SafeParticipant | null })[]> {
    const results = await db.query.leads.findMany({
      with: {
        participant: {
          columns: {
            password: false,
          },
        },
      },
      orderBy: desc(leads.date_submitted),
    });

    return results.map(lead => ({
      ...lead,
      participant: lead.participant ? lead.participant as SafeParticipant : null,
    }));
  }

  async getClosedLeads(): Promise<Lead[]> {
    return await db.select().from(leads)
      .where(or(
        eq(leads.status, "Deal Won"),
        eq(leads.status, "Commission Paid")
      ))
      .orderBy(desc(leads.date_submitted));
  }

  // Commissions
  async getCommission(id: number): Promise<Commission | undefined> {
    const [commission] = await db.select().from(commissions).where(eq(commissions.id, id));
    return commission || undefined;
  }

  async getCommissionsByParticipant(participantId: number): Promise<Commission[]> {
    return await db.select().from(commissions)
      .where(eq(commissions.participant_id, participantId));
  }

  async getCommissionsByLead(leadId: number): Promise<Commission[]> {
    return await db.select().from(commissions)
      .where(eq(commissions.lead_id, leadId));
  }

  async createCommission(insertCommission: InsertCommission): Promise<Commission> {
    const [commission] = await db
      .insert(commissions)
      .values(insertCommission)
      .returning();
    return commission;
  }

  async updateCommission(id: number, updates: Partial<Commission>): Promise<Commission> {
    const [commission] = await db
      .update(commissions)
      .set(updates)
      .where(eq(commissions.id, id))
      .returning();
    return commission;
  }

  async getAllCommissions(): Promise<Commission[]> {
    return await db.select().from(commissions);
  }

  async getPendingCommissions(): Promise<Commission[]> {
    return await db.select().from(commissions)
      .where(eq(commissions.payout_status, "Pending"));
  }

  // Audit logs
  async createAuditLog(insertAuditLog: InsertAuditLog): Promise<AuditLog> {
    const [auditLog] = await db
      .insert(audit_logs)
      .values(insertAuditLog)
      .returning();
    return auditLog;
  }

  async getAuditLogsByLead(leadId: number): Promise<AuditLog[]> {
    return await db.select().from(audit_logs)
      .where(eq(audit_logs.lead_id, leadId))
      .orderBy(desc(audit_logs.timestamp));
  }

  async getAuditLogsByParticipant(participantId: number): Promise<AuditLog[]> {
    return await db.select().from(audit_logs)
      .where(eq(audit_logs.participant_id, participantId))
      .orderBy(desc(audit_logs.timestamp));
  }

  // Lead notes
  async createLeadNote(insertNote: InsertLeadNote): Promise<LeadNote> {
    const [note] = await db
      .insert(lead_notes)
      .values(insertNote)
      .returning();
    return note;
  }

  async getLeadNotes(leadId: number): Promise<LeadNote[]> {
    const notesWithParticipants = await db
      .select({
        lead_notes: lead_notes,
        participants: participants,
      })
      .from(lead_notes)
      .leftJoin(participants, eq(lead_notes.participant_id, participants.id))
      .where(eq(lead_notes.lead_id, leadId))
      .orderBy(desc(lead_notes.created_at));

    return notesWithParticipants.map(({ lead_notes: note, participants: participant }) => ({
      ...note,
      participant: participant ? {
        id: participant.id,
        full_name: participant.full_name,
        email: participant.email,
        user_role: participant.user_role,
      } : null,
    })) as any;
  }

  // Email verification tokens
  async createEmailVerificationToken(insertToken: InsertEmailVerificationToken): Promise<EmailVerificationToken> {
    const [token] = await db
      .insert(email_verification_tokens)
      .values(insertToken)
      .returning();
    return token;
  }

  async getEmailVerificationToken(token: string): Promise<EmailVerificationToken | undefined> {
    const [verificationToken] = await db.select().from(email_verification_tokens)
      .where(
        and(
          eq(email_verification_tokens.token, token),
          gte(email_verification_tokens.expires_at, new Date())
        )
      );
    return verificationToken || undefined;
  }

  async deleteEmailVerificationToken(token: string): Promise<void> {
    await db.delete(email_verification_tokens)
      .where(eq(email_verification_tokens.token, token));
  }

  async cleanupExpiredTokens(): Promise<void> {
    await db.delete(email_verification_tokens)
      .where(lte(email_verification_tokens.expires_at, new Date()));
  }

  // Products
  async getProduct(id: number): Promise<Product | undefined> {
    const [product] = await db.select().from(products).where(eq(products.id, id));
    return product || undefined;
  }

  async getProductBySku(sku: string): Promise<Product | undefined> {
    const [product] = await db.select().from(products).where(eq(products.sku, sku));
    return product || undefined;
  }

  async getAllProducts(): Promise<Product[]> {
    return await db.select().from(products).orderBy(desc(products.created_at));
  }

  async searchProducts(query: string): Promise<Product[]> {
    return await db.select().from(products)
      .where(
        or(
          ilike(products.name, `%${query}%`),
          ilike(products.sku, `%${query}%`),
          ilike(products.category, `%${query}%`),
          ilike(products.supplier, `%${query}%`)
        )
      )
      .orderBy(desc(products.created_at));
  }

  async createProduct(insertProduct: InsertProduct): Promise<Product> {
    const [product] = await db
      .insert(products)
      .values(insertProduct)
      .returning();
    return product;
  }

  async updateProduct(id: number, updates: Partial<Product>): Promise<Product> {
    const [product] = await db
      .update(products)
      .set({ ...updates, updated_at: new Date() })
      .where(eq(products.id, id))
      .returning();
    return product;
  }

  async deleteProduct(id: number): Promise<void> {
    await db.delete(products).where(eq(products.id, id));
  }

  // Fire Sales
  async getFireSale(id: number): Promise<(FireSale & { product: Product }) | undefined> {
    const result = await db.query.fire_sales.findFirst({
      where: eq(fire_sales.id, id),
      with: {
        product: true,
      },
    });
    return result as (FireSale & { product: Product }) | undefined;
  }

  async getActiveFireSales(): Promise<(FireSale & { product: Product })[]> {
    const now = new Date();
    const results = await db.query.fire_sales.findMany({
      where: and(
        eq(fire_sales.is_active, true),
        lte(fire_sales.sale_start, now),
        gte(fire_sales.sale_end, now)
      ),
      with: {
        product: true,
      },
      orderBy: desc(fire_sales.created_at),
    });
    return results as (FireSale & { product: Product })[];
  }

  async getAllFireSales(): Promise<(FireSale & { product: Product })[]> {
    const results = await db.query.fire_sales.findMany({
      with: {
        product: true,
      },
      orderBy: desc(fire_sales.created_at),
    });
    return results as (FireSale & { product: Product })[];
  }

  async createFireSale(insertFireSale: InsertFireSale): Promise<FireSale> {
    const [fireSale] = await db
      .insert(fire_sales)
      .values(insertFireSale)
      .returning();
    return fireSale;
  }

  async updateFireSale(id: number, updates: Partial<FireSale>): Promise<FireSale> {
    const [fireSale] = await db
      .update(fire_sales)
      .set(updates)
      .where(eq(fire_sales.id, id))
      .returning();
    return fireSale;
  }

  async deleteFireSale(id: number): Promise<void> {
    await db.delete(fire_sales).where(eq(fire_sales.id, id));
  }

  // Marketplace
  async getMarketplaceDeals(excludeUserId: number): Promise<(Lead & { participant: SafeParticipant })[]> {
    console.log(`Getting marketplace deals, excluding user: ${excludeUserId}`);
    
    const results = await db.query.leads.findMany({
      where: and(
        eq(leads.is_public, true),
        eq(leads.approval_status, "approved"), // Only show approved deals
        // Only show deals that are not from the current user
        ne(leads.participant_id, excludeUserId),
        // Only show deals with marketplace price set
        isNotNull(leads.expected_deal_value)
      ),
      with: {
        participant: {
          columns: {
            password: false,
          },
        },
      },
      orderBy: desc(leads.date_submitted),
    });

    console.log(`Marketplace deals found after filtering: ${results.length}`);
    
    return results.map(lead => ({
      ...lead,
      participant: lead.participant as SafeParticipant,
    }));
  }

  // Cart
  async getCartItems(userId: number): Promise<(CartItem & { lead: Lead & { participant: SafeParticipant } })[]> {
    const results = await db.query.cart_items.findMany({
      where: eq(cart_items.participant_id, userId),
      with: {
        lead: {
          with: {
            participant: {
              columns: {
                password: false,
              },
            },
          },
        },
      },
      orderBy: desc(cart_items.created_at),
    });

    return results.map(item => ({
      ...item,
      lead: {
        ...item.lead,
        participant: item.lead.participant as SafeParticipant,
      },
    }));
  }

  async getCartItem(id: number): Promise<CartItem | undefined> {
    const [item] = await db.select().from(cart_items).where(eq(cart_items.id, id));
    return item || undefined;
  }

  async getCartItemByUserAndLead(userId: number, leadId: number): Promise<CartItem | undefined> {
    const [item] = await db.select().from(cart_items)
      .where(and(
        eq(cart_items.participant_id, userId),
        eq(cart_items.lead_id, leadId)
      ));
    return item || undefined;
  }

  async addToCart(cartItem: InsertCartItem): Promise<CartItem> {
    const [item] = await db
      .insert(cart_items)
      .values(cartItem)
      .returning();
    return item;
  }

  async updateCartItemQuantity(id: number, quantity: number): Promise<CartItem> {
    const [item] = await db
      .update(cart_items)
      .set({ quantity })
      .where(eq(cart_items.id, id))
      .returning();
    return item;
  }

  async removeFromCart(id: number): Promise<void> {
    await db.delete(cart_items).where(eq(cart_items.id, id));
  }

  async clearCart(userId: number): Promise<void> {
    await db.delete(cart_items).where(eq(cart_items.participant_id, userId));
  }

  // Orders
  async getOrdersByUser(userId: number): Promise<Order[]> {
    return await db.select().from(orders)
      .where(eq(orders.buyer_id, userId))
      .orderBy(desc(orders.order_date));
  }

  async getOrderWithItems(id: number): Promise<(Order & { items: (OrderItem & { lead: Lead & { participant: SafeParticipant } })[] }) | undefined> {
    const result = await db.query.orders.findFirst({
      where: eq(orders.id, id),
      with: {
        items: {
          with: {
            lead: {
              with: {
                participant: {
                  columns: {
                    password: false,
                  },
                },
              },
            },
          },
        },
      },
    });

    if (!result) return undefined;

    return {
      ...result,
      items: result.items.map(item => ({
        ...item,
        lead: {
          ...item.lead,
          participant: item.lead.participant as SafeParticipant,
        },
      })),
    };
  }

  async createOrder(order: InsertOrder): Promise<Order> {
    const [newOrder] = await db
      .insert(orders)
      .values(order as any)
      .returning();
    return newOrder;
  }

  async createOrderItem(orderItem: InsertOrderItem): Promise<OrderItem> {
    const [item] = await db
      .insert(order_items)
      .values(orderItem as any)
      .returning();
    return item;
  }

  // Admin: Deal Approval methods
  async getPendingLeads(): Promise<(Lead & { participant: any })[]> {
    const leadsWithParticipants = await db
      .select()
      .from(leads)
      .leftJoin(participants, eq(leads.participant_id, participants.id))
      .where(eq(leads.approval_status, "pending"))
      .orderBy(desc(leads.date_submitted));

    return leadsWithParticipants.map(({ leads: lead, participants: participant }) => ({
      ...lead,
      participant,
    }));
  }

  // Admin: Participant management methods
  async deleteParticipant(id: number): Promise<void> {
    // Delete all related records first to avoid foreign key constraint violations
    // Delete lead notes
    await db.delete(lead_notes).where(eq(lead_notes.participant_id, id));
    
    // Delete email verification tokens
    await db.delete(email_verification_tokens).where(eq(email_verification_tokens.participant_id, id));
    
    // Delete cart items
    await db.delete(cart_items).where(eq(cart_items.participant_id, id));
    
    // Delete audit logs
    await db.delete(audit_logs).where(eq(audit_logs.participant_id, id));
    
    // Delete commissions
    await db.delete(commissions).where(eq(commissions.participant_id, id));
    
    // Delete order items where they are the seller
    await db.delete(order_items).where(eq(order_items.seller_id, id));
    
    // Delete orders where they are the buyer
    await db.delete(orders).where(eq(orders.buyer_id, id));
    
    // Delete leads where they are the participant
    await db.delete(leads).where(eq(leads.participant_id, id));
    
    // Delete leads where they are the approver (set to null or handle differently)
    await db.update(leads)
      .set({ approved_by: null })
      .where(eq(leads.approved_by, id));
    
    // Finally, delete the participant
    await db.delete(participants).where(eq(participants.id, id));
  }

  // Admin: Order management methods
  async getAllOrders(): Promise<Order[]> {
    return await db
      .select()
      .from(orders)
      .orderBy(desc(orders.order_date));
  }

  async updateOrder(id: number, updates: Partial<Order>): Promise<Order> {
    const [updated] = await db
      .update(orders)
      .set({ ...updates, updated_at: new Date() })
      .where(eq(orders.id, id))
      .returning();
    return updated;
  }

  // Legacy user methods (keeping for compatibility)
  async getUser(id: string): Promise<User | undefined> {
    const [user] = await db.select().from(participants).where(eq(participants.id, parseInt(id)));
    return user as any || undefined;
  }

  async getUserByUsername(username: string): Promise<User | undefined> {
    const [user] = await db.select().from(participants).where(eq(participants.email, username));
    return user as any || undefined;
  }

  async createUser(insertUser: InsertUser): Promise<User> {
    // This is a legacy method, redirecting to participant creation
    const participant = await this.createParticipant({
      full_name: insertUser.username,
      email: insertUser.username,
    });
    return participant as any;
  }
}

export const storage = new DatabaseStorage();
