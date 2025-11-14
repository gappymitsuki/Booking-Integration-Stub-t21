# Setup Guide - Booking Integration Stub v1

Complete step-by-step guide to set up the Booking Integration Stub from scratch.

## Prerequisites

Ensure you have the following installed:

- **Node.js** >= 18.0.0 ([Download](https://nodejs.org/))
- **pnpm** >= 8.0.0 (Install: `npm install -g pnpm`)
- **PostgreSQL** >= 14.0 ([Download](https://www.postgresql.org/download/))
- **Git** ([Download](https://git-scm.com/))

## Step 1: Clone and Install

```bash
# Clone the repository
git clone <repository-url>
cd Booking-Integration-Stub-t21

# Install all dependencies
pnpm install
```

This will install dependencies for all packages and apps in the monorepo.

## Step 2: Set Up PostgreSQL Database

### Option A: Local PostgreSQL

1. **Start PostgreSQL** (if not already running):

```bash
# macOS (with Homebrew)
brew services start postgresql

# Linux
sudo systemctl start postgresql

# Windows
# Use pgAdmin or Services panel
```

2. **Create database:**

```bash
# Connect to PostgreSQL
psql postgres

# Create database
CREATE DATABASE gappy;

# Create user (optional)
CREATE USER gappy_user WITH PASSWORD 'your_password';
GRANT ALL PRIVILEGES ON DATABASE gappy TO gappy_user;

# Exit
\q
```

### Option B: Docker PostgreSQL

```bash
docker run --name gappy-postgres \
  -e POSTGRES_DB=gappy \
  -e POSTGRES_USER=gappy_user \
  -e POSTGRES_PASSWORD=your_password \
  -p 5432:5432 \
  -d postgres:15
```

### Option C: Cloud PostgreSQL (Supabase, Neon, etc.)

Sign up for a service and get your connection string.

## Step 3: Configure Environment Variables

1. **Copy environment files:**

```bash
# For database package
cp packages/db/.env.example packages/db/.env

# For web app
cp apps/web/.env.example apps/web/.env
```

2. **Edit `packages/db/.env`:**

```env
# Update with your actual database credentials
DATABASE_URL="postgresql://gappy_user:your_password@localhost:5432/gappy?schema=public"
```

3. **Edit `apps/web/.env`:**

```env
# Same database URL
DATABASE_URL="postgresql://gappy_user:your_password@localhost:5432/gappy?schema=public"

NODE_ENV="development"
```

**Connection String Format:**

```
postgresql://[user]:[password]@[host]:[port]/[database]?schema=public
```

**Examples:**

- Local: `postgresql://postgres:password@localhost:5432/gappy?schema=public`
- Docker: `postgresql://gappy_user:password@localhost:5432/gappy?schema=public`
- Supabase: `postgresql://postgres:[password]@db.[project].supabase.co:5432/postgres`
- Neon: `postgresql://[user]:[password]@[host].neon.tech/[database]?sslmode=require`

## Step 4: Generate Prisma Client and Run Migrations

```bash
# Generate Prisma client
pnpm db:generate

# Create initial migration and apply to database
pnpm db:migrate

# Name your migration when prompted, e.g., "initial_setup"
```

**Expected output:**

```
✔ Generated Prisma Client
✔ Applied migration: 20240101000000_initial_setup
```

**Verify database setup:**

```bash
# Open Prisma Studio to view your database
pnpm db:studio
```

This will open http://localhost:5555 where you can see your tables.

## Step 5: Seed Test Data (Optional)

Create a seed script to add test activities:

```bash
# Create seed file
mkdir -p packages/db/prisma
touch packages/db/prisma/seed.ts
```

**packages/db/prisma/seed.ts:**

```typescript
import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

async function main() {
  console.log("Seeding database...");

  // Create test activities
  const activity1 = await prisma.activity.create({
    data: {
      name: "Shibuya Walking Tour",
      description: "Explore the vibrant streets of Shibuya",
      area: "Shibuya",
      duration: 120,
      bookingUrl: "https://example-ota.com/shibuya-tour?ref=gappy",
    },
  });

  const activity2 = await prisma.activity.create({
    data: {
      name: "Harajuku Fashion Experience",
      description: "Discover Harajuku's unique fashion culture",
      area: "Harajuku",
      duration: 90,
      bookingUrl: null, // No booking URL - will use COMING_SOON mode
    },
  });

  console.log("Created activities:", { activity1, activity2 });
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
```

**Run seed:**

```bash
# Add seed script to packages/db/package.json
# Then run:
pnpm --filter @gappy/db prisma db seed
```

Or run directly:

```bash
cd packages/db
npx tsx prisma/seed.ts
```

## Step 6: Build Packages

```bash
# Build all packages
pnpm build
```

This compiles TypeScript for:

- `@gappy/core`
- `@gappy/db`
- `@gappy/ui`

## Step 7: Start Development Server

```bash
# Start all apps in development mode
pnpm dev
```

**Expected output:**

```
> web@0.1.0 dev
> next dev

  ▲ Next.js 14.1.0
  - Local:        http://localhost:3000
  - Network:      http://192.168.1.x:3000

 ✓ Ready in 2.5s
```

Visit http://localhost:3000 to see the app!

## Step 8: Test the Booking Integration

### Test via Prisma Studio

1. **Open Prisma Studio:**

```bash
pnpm db:studio
```

2. **Create a test activity** with a booking URL
3. **Note the activity ID**

### Test via API

```bash
# Test booking intent creation
curl -X POST http://localhost:3000/api/booking/intent \
  -H "Content-Type: application/json" \
  -d '{
    "activityId": "your_activity_id_here",
    "sourceSurface": "test",
    "locale": "en"
  }'
```

**Expected response:**

```json
{
  "intentId": "bkint_...",
  "activityId": "act_...",
  "mode": "EXTERNAL_LINK",
  "providerType": "OTA",
  "redirectUrl": "https://...",
  "displayProviderName": "Booking Partner"
}
```

### Test via UI

Create a simple test page:

**apps/web/app/test/page.tsx:**

```tsx
import { BookingButton } from "../(toC)/components/BookingButton";

export default function TestPage() {
  return (
    <div className="p-8">
      <h1 className="text-2xl mb-4">Booking Integration Test</h1>

      <BookingButton
        activityId="your_activity_id_here"
        sourceSurface="test_page"
        locale="en"
      />
    </div>
  );
}
```

Visit http://localhost:3000/test and click the booking button.

## Troubleshooting

### Issue: "Can't reach database server"

**Solution:**

- Verify PostgreSQL is running: `psql -U postgres -c "SELECT version();"`
- Check connection string in `.env`
- Ensure port 5432 is not blocked
- Try connecting with a PostgreSQL client (e.g., pgAdmin, TablePlus)

### Issue: "Prisma Client did not initialize yet"

**Solution:**

```bash
pnpm db:generate
pnpm build
```

### Issue: "Module not found: Can't resolve '@gappy/...'"

**Solution:**

```bash
# Clean and reinstall
pnpm clean
rm -rf node_modules
pnpm install
pnpm build
```

### Issue: "Port 3000 is already in use"

**Solution:**

```bash
# Find and kill process using port 3000
lsof -ti:3000 | xargs kill -9

# Or use a different port
PORT=3001 pnpm dev
```

### Issue: "Migration failed"

**Solution:**

```bash
# Reset database (WARNING: deletes all data)
pnpm --filter @gappy/db prisma migrate reset

# Or manually drop and recreate
psql postgres -c "DROP DATABASE IF EXISTS gappy;"
psql postgres -c "CREATE DATABASE gappy;"
pnpm db:migrate
```

### Issue: TypeScript errors in IDE

**Solution:**

```bash
# Regenerate Prisma types
pnpm db:generate

# Restart TypeScript server in your IDE
# VS Code: Cmd+Shift+P -> "TypeScript: Restart TS Server"
```

## Production Deployment

### Environment Variables for Production

```env
# Production database (use SSL)
DATABASE_URL="postgresql://user:pass@prod-host.com:5432/gappy?sslmode=require"

# Node environment
NODE_ENV="production"

# Add other production variables as needed
```

### Build for Production

```bash
# Build all packages
pnpm build

# Start production server
cd apps/web
pnpm start
```

### Deploy to Vercel

1. **Push to GitHub**
2. **Connect to Vercel**
3. **Configure:**
   - Root Directory: `apps/web`
   - Build Command: `cd ../.. && pnpm build`
   - Output Directory: `.next`
4. **Add environment variable:** `DATABASE_URL`

### Deploy to Railway/Render

1. **Add `Procfile` (if needed)**
2. **Set environment variables**
3. **Deploy from GitHub**

## Next Steps

- [Read API Documentation](./API.md)
- [See Usage Examples](./EXAMPLES.md)
- [Review Main README](../README.md)
- Customize booking logic in `packages/core/src/booking.ts`
- Add more activities via Prisma Studio
- Integrate with your analytics platform

## Support

For issues and questions:

- Check [Troubleshooting](#troubleshooting) section
- Review logs in terminal
- Check database connectivity
- Verify all environment variables are set

---

**Congratulations!** 🎉 Your Booking Integration Stub v1 is now set up and ready to use.
