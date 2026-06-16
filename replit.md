# Overview

Splizr.io is a Deal Bounty Portal web application designed to enable participants to earn commissions by referring high-value business opportunities. The platform facilitates a 50/50 profit-sharing model, managing the entire deal lifecycle from lead submission, documentation, meeting booking, to commission payout. Its purpose is to streamline the referral process, provide transparent tracking, and incentivize business development through a robust commission system.

# Recent Changes

## October 8, 2025 - Admin Meeting Scheduling & Permission Fixes
- **Admin Meeting Scheduling**: Implemented meeting scheduling for clients in admin dashboard
  - Admin can schedule meetings on behalf of clients who haven't scheduled their own
  - Added comprehensive scheduling dialog with date/time picker and duration selector
  - Support for multiple additional participants via email input (can add/remove participant fields)
  - Meeting invites automatically sent to: lead contact, participant, admin, and all additional participants
  - New backend endpoint `POST /api/calendar/schedule-admin` (admin-only access)
  - Integrates with Google Calendar to create events and send calendar invites
  - Updates lead status to "Meeting Booked" and saves meeting link
  - Creates audit log: "Meeting Scheduled by Admin" with attendee list
- **Fixed Admin Lead Update Permissions**: Resolved "bulk update partially complete" error in admin dashboard
  - Updated `PATCH /api/leads/:id` to allow Bradley (admin) to update ANY lead regardless of ownership
  - Added admin check: `const isAdmin = req.user.username === "Bradley"`
  - Regular participants can still only update their own leads (security maintained)
  - Fixes 403 "Access denied: You can only update your own leads" errors when admin updates leads
- **Login Username/Email Support**: Enhanced login form to accept both username and email
  - Changed login validation from strict email format to accept any text input
  - Updated form label to "Username or Email" with appropriate placeholder
  - Input type changed from "email" to "text" to allow username input
  - Backend already supported both methods via LocalStrategy lookup

# User Preferences

Preferred communication style: Simple, everyday language.

# System Architecture

## Frontend Architecture
The frontend is built with React, TypeScript, Wouter for routing, TanStack Query for state management, and Shadcn/ui (Radix UI + Tailwind CSS) for UI. Form handling uses React Hook Form with Zod validation. File uploads are managed by the Uppy framework.

## Backend Architecture
The backend is a RESTful API developed with Express.js and TypeScript. It uses Drizzle ORM with PostgreSQL for type-safe database operations. The API features resource-based URLs, appropriate HTTP methods and status codes, Zod validation for request payloads, and centralized error handling.

## Data Storage Solutions
PostgreSQL is the primary database, managed by Drizzle ORM. Key tables include: Participants, Leads (with a defined status workflow: New → Docs Signed → Meeting Booked → Deal Won → Commission Paid), Commissions, Audit Logs, Products (for hardware inventory), and Fire Sales (for time-limited deals).

## Authentication and Authorization
The system currently uses a simplified authentication system with basic session management and role-based access for participants and a single administrator ("Bradley"). Authentication supports both username and email.

## File Management and Document Workflow
The platform integrates with Google Cloud Storage for object storage, supports file uploads via Uppy, and includes mock integration points for e-signature services like DocuSign. A custom ACL system manages document permissions.

## External Service Integrations
Integrations include Google Calendar for meeting scheduling (replacing Calendly), Gmail for sending meeting invites, Google Cloud Storage for document storage, and Neon Database for PostgreSQL hosting.

## Development and Build Architecture
The project utilizes Vite for fast development and optimized builds, TypeScript for static type checking, Drizzle Kit for database migrations, and shared type definitions between frontend and backend.

## UI/UX Decisions
The design leverages Shadcn/ui components for a modern and accessible interface. The "Price Check" and "Price Admin" pages provide distinct user experiences, with the latter offering full CRUD functionality for products and fire sales, including Google Sheets and Excel import capabilities. Admin dashboards are enhanced with quick links and a comprehensive participants list. The home page is redesigned to clearly explain the portal's value proposition and process.

# External Dependencies

## Core Framework Dependencies
- **@neondatabase/serverless**: PostgreSQL database connection
- **drizzle-orm**: Type-safe ORM
- **@tanstack/react-query**: Server state management
- **express**: Web framework

## UI and Styling Dependencies
- **@radix-ui/***: UI primitives
- **tailwindcss**: CSS framework
- **lucide-react**: Icon library
- **wouter**: Routing library

## File Upload and Storage Dependencies
- **@uppy/core, @uppy/dashboard, @uppy/aws-s3**: File upload framework
- **@google-cloud/storage**: Google Cloud Storage client

## Form and Validation Dependencies
- **@hookform/resolvers**: React Hook Form integration
- **zod**: Schema validation
- **react-hook-form**: Form library

## Development and Build Dependencies
- **vite**: Build tool
- **typescript**: Static type checking
- **drizzle-kit**: Database migration tools
- **esbuild**: JavaScript bundler

## Additional Dependencies
- **xlsx**: For Excel file parsing.
- **multer**: For handling file uploads.