# Gappy - Booking Integration Stub v1

> **T21: Product Base / Booking Stub – Booking Integration Stub v1**

An AI-powered "gap-time things-to-do" platform for inbound travelers in Japan.

This repository contains the **Booking Integration Stub v1** - a unified booking layer that tracks booking intents and provides a single abstraction point for future OTA integrations.

## 🎯 Purpose

This is a **tracking + redirect + UX stub** designed to:

- Track **every booking intent** in a consistent way (for PMF & partner reporting)
- Provide a **single abstraction point** for future OTA integrations
- Give users a clear, consistent experience when they click "Book"

Think of it as: _"A BookingIntent + Redirect API and a simple stub booking page that sits between our UI and any real booking provider."_

## 🏗️ Architecture

```
┌─────────────────┐
│  User clicks    │
│  "Book" button  │
└────────┬────────┘
         │
         ▼
┌─────────────────┐
│ BookingButton   │  (React component)
│ Component       │
└────────┬────────┘
         │
         ▼
┌─────────────────┐
│ useBookingIntent│  (React hook)
│ Hook            │
└────────┬────────┘
         │
         ▼
┌─────────────────┐
│ POST /api/      │  (Next.js API route)
│ booking/intent  │
└────────┬────────┘
         │
         ▼
┌─────────────────┐
│ resolveBooking  │  (@gappy/core)
│ Intent()        │
└────────┬────────┘
         │
         ▼
┌─────────────────┐
│ Create          │  (Prisma + PostgreSQL)
│ BookingIntent   │
│ Record          │
└────────┬────────┘
         │
         ▼
    ┌────┴────┐
    ▼         ▼         ▼
 EXTERNAL  INTERNAL  COMING_SOON
  _LINK    _STUB_PAGE
```

## 📦 Monorepo Structure

```
Booking-Integration-Stub-t21/
├── apps/
│   └── web/                    # Next.js traveler-facing app
│       ├── app/
│       │   ├── api/booking/intent/
│       │   │   └── route.ts    # Booking intent API endpoint
│       │   ├── booking/[intentId]/
│       │   │   └── page.tsx    # Stub booking page
│       │   └── (toC)/
│       │       ├── components/
│       │       │   └── BookingButton.tsx
│       │       └── hooks/
│       │           └── useBookingIntent.ts
│       └── package.json
├── packages/
│   ├── core/                   # Domain logic and types
│   │   └── src/
│   │       ├── booking.ts      # Core booking types & resolver
│   │       ├── events.ts       # Event logging helpers
│   │       └── index.ts
│   ├── db/                     # Prisma + PostgreSQL
│   │   ├── prisma/
│   │   │   └── schema.prisma   # Database schema
│   │   └── src/
│   │       └── index.ts        # Prisma client export
│   └── ui/                     # Shared UI components
│       └── src/
│           ├── Button.tsx      # Button component
│           └── index.ts
└── package.json                # Root package.json
```

## 🚀 Getting Started

### Prerequisites

- Node.js >= 18.0.0
- pnpm >= 8.0.0
- PostgreSQL database

### Installation

1. **Clone the repository:**

```bash
git clone <repository-url>
cd Booking-Integration-Stub-t21
```

2. **Install dependencies:**

```bash
pnpm install
```

3. **Set up environment variables:**

```bash
# Copy environment file
cp packages/db/.env.example packages/db/.env
cp apps/web/.env.example apps/web/.env

# Edit packages/db/.env and add your PostgreSQL connection string:
DATABASE_URL="postgresql://user:password@localhost:5432/gappy?schema=public"
```

4. **Generate Prisma client and run migrations:**

```bash
pnpm db:generate
pnpm db:migrate
```

5. **Start development server:**

```bash
pnpm dev
```

The app will be available at [http://localhost:3000](http://localhost:3000).

## 📚 Usage

### Basic Usage in Activity Card

```tsx
import { BookingButton } from "@/app/(toC)/components/BookingButton";

export function ActivityCard({ activity }: { activity: Activity }) {
  return (
    <div className="activity-card">
      <h3>{activity.name}</h3>
      <p>{activity.description}</p>

      <BookingButton
        activityId={activity.id}
        sourceSurface="activity_card"
        locale="en"
      />
    </div>
  );
}
```

### Usage in Activity Detail Page

```tsx
import { BookingButton } from "@/app/(toC)/components/BookingButton";

export function ActivityDetail({ activity }: { activity: Activity }) {
  return (
    <div className="activity-detail">
      <h1>{activity.name}</h1>
      <p>{activity.description}</p>

      <BookingButton
        activityId={activity.id}
        sourceSurface="activity_detail"
        partnerId={partnerId}
        sessionId={sessionId}
        locale="en"
        onSuccess={(resolved) => {
          console.log("Booking intent created:", resolved);
        }}
        onError={(error) => {
          console.error("Booking failed:", error);
        }}
      />
    </div>
  );
}
```

### Advanced Usage with Custom Hook

```tsx
import { useBookingIntent } from "@/app/(toC)/hooks/useBookingIntent";
import { Button } from "@gappy/ui";

export function CustomBookingFlow({ activityId }: { activityId: string }) {
  const { isLoading, lastError, triggerBooking } = useBookingIntent({
    activityId,
    sourceSurface: "custom_flow",
    onSuccess: (resolved) => {
      // Custom success handling
      console.log("Booking mode:", resolved.mode);
    },
    onError: (error) => {
      // Custom error handling
      alert(`Error: ${error}`);
    },
  });

  return (
    <div>
      <Button onClick={triggerBooking} isLoading={isLoading}>
        Book Now
      </Button>
      {lastError && <p className="error">{lastError}</p>}
    </div>
  );
}
```

## 🔄 Booking Integration Modes

The system supports three booking modes:

### 1. `EXTERNAL_LINK`

Redirects to an external booking URL (OTA, official site, etc.).

**Example:**

```typescript
// Activity with bookingUrl set
{
  id: "act_shibuya_001",
  bookingUrl: "https://booking.com/activity/123?ref=gappy"
}
```

**Behavior:**

- User clicks "Book"
- `BookingIntent` created in DB
- User redirected to external URL in new tab
- Event logged: `BOOKING_INTENT_CREATED`, `BOOKING_REDIRECT_PERFORMED`

### 2. `INTERNAL_STUB_PAGE`

Shows an internal Gappy stub page with a "coming soon" message.

**Behavior:**

- User clicks "Book"
- `BookingIntent` created in DB
- User navigated to `/booking/[intentId]`
- Shows stub page with activity info and "coming soon" message
- Event logged: `BOOKING_INTENT_CREATED`, `BOOKING_STUB_PAGE_VIEWED`

### 3. `COMING_SOON`

No redirect. Shows a modal/alert with "coming soon" message.

**Example:**

```typescript
// Activity with no bookingUrl
{
  id: "act_shibuya_002",
  bookingUrl: null
}
```

**Behavior:**

- User clicks "Book"
- `BookingIntent` created in DB
- Alert shown: "Booking for this activity is not available yet. Coming soon!"
- Event logged: `BOOKING_INTENT_CREATED`

## 🗄️ Database Schema

### BookingIntent Model

```prisma
model BookingIntent {
  id        String   @id @default(cuid())
  createdAt DateTime @default(now())
  updatedAt DateTime @updatedAt

  activity   Activity @relation(fields: [activityId], references: [id])
  activityId String

  partnerId     String?
  sessionId     String?
  sourceSurface String

  mode         String
  providerType String

  redirectUrl  String?
  stubPagePath String?

  locale String?
}
```

### Activity Model

```prisma
model Activity {
  id          String   @id @default(cuid())
  createdAt   DateTime @default(now())
  updatedAt   DateTime @updatedAt

  name        String
  description String?
  area        String?
  duration    Int?

  bookingUrl  String?
  externalUrl String?

  bookingIntents BookingIntent[]
}
```

## 📊 Event Logging

All booking-related events are logged to the `EventLog` table for analytics:

- `BOOKING_INTENT_CREATED` - When a booking intent is created
- `BOOKING_REDIRECT_PERFORMED` - When a redirect is performed
- `BOOKING_STUB_PAGE_VIEWED` - When the stub page is viewed

## 🧪 Testing Examples

### Test Case 1: Activity with External OTA Link

```typescript
// Test data
const activity = {
  id: "act_shibuya_001",
  name: "Shibuya Walking Tour",
  bookingUrl: "https://example-ota.com/act/123?ref=gappy",
};

// Expected behavior:
// 1. POST /api/booking/intent
// 2. BookingIntent created with mode="EXTERNAL_LINK"
// 3. User redirected to OTA in new tab
// 4. Events logged: BOOKING_INTENT_CREATED, BOOKING_REDIRECT_PERFORMED
```

### Test Case 2: Activity with No Provider

```typescript
// Test data
const activity = {
  id: "act_shibuya_002",
  name: "Shibuya Morning Walk",
  bookingUrl: null,
};

// Expected behavior:
// 1. POST /api/booking/intent
// 2. BookingIntent created with mode="COMING_SOON"
// 3. Alert shown: "Booking for this activity is coming soon"
// 4. Event logged: BOOKING_INTENT_CREATED
```

### Test Case 3: Activity with Internal Stub

```typescript
// Test data (manually configured for stub mode)
const activity = {
  id: "act_shibuya_003",
  name: "Shibuya Culture Experience",
  bookingUrl: null,
};

// Expected behavior:
// 1. POST /api/booking/intent
// 2. BookingIntent created with mode="INTERNAL_STUB_PAGE"
// 3. User navigated to /booking/[intentId]
// 4. Events logged: BOOKING_INTENT_CREATED, BOOKING_STUB_PAGE_VIEWED
```

## 🛠️ Development

### Available Scripts

```bash
# Development
pnpm dev              # Start all apps in dev mode
pnpm build            # Build all apps
pnpm lint             # Lint all packages

# Database
pnpm db:generate      # Generate Prisma client
pnpm db:migrate       # Run database migrations
pnpm db:push          # Push schema to database (dev only)
pnpm db:studio        # Open Prisma Studio

# Clean
pnpm clean            # Clean all build outputs
```

### Adding a New Activity

```typescript
// Using Prisma Studio or API
await prisma.activity.create({
  data: {
    name: "Tokyo Tower Visit",
    description: "Visit the iconic Tokyo Tower",
    area: "Minato",
    duration: 120,
    bookingUrl: "https://tokyotower.co.jp/en/booking",
  },
});
```

## 🔮 Future Extensions

This stub is designed to be extended with:

- Real OTA API integrations (Klook, Viator, etc.)
- Payment processing
- Booking confirmations and tickets
- User booking history
- Partner booking management dashboard
- Multi-step booking flows

The core abstraction (`resolveBookingIntent`) will remain the same, making it easy to add new integration modes without changing front-end code.

## 📝 Notes

- This is **NOT** a full booking system - it's a stub for tracking and UX
- No payments or credit card processing
- No real-time availability checks (yet)
- All external redirects open in new tabs
- Event logging is fire-and-forget (non-blocking)

## 🤝 Contributing

This is an early-stage PoC for internal use. Follow standard Git workflow:

1. Create a feature branch
2. Make your changes
3. Test thoroughly
4. Create a pull request

## 📄 License

Proprietary - Gappy, Inc.
