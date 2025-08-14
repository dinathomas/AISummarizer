# Supabase Setup Guide for Meeting Management System

## 🚀 **Overview**
This guide will help you set up a Supabase project and configure the database for your AI Meeting Summarizer application.

## 📋 **Prerequisites**
- Supabase account (free tier is sufficient for development)
- Access to your project's `.env.local` file
- Basic familiarity with SQL (for running migration script)

---

## **Step 1: Create Supabase Project**

1. **Go to Supabase Dashboard**
   - Visit https://supabase.com
   - Sign in to your account (or create one if needed)

2. **Create New Project**
   - Click "New Project" button
   - Choose your organization (or create one)
   - Fill in project details:
     - **Name**: `AI Meeting Summarizer` (or your preferred name)
     - **Database Password**: Generate a strong password (save this!)
     - **Region**: Choose the region closest to your location
   - Click "Create new project"

3. **Wait for Project Creation**
   - This typically takes 2-3 minutes
   - You'll see a progress indicator
   - Once complete, you'll be redirected to the project dashboard

---

## **Step 2: Get Project Credentials**

1. **Navigate to API Settings**
   - In your Supabase project dashboard
   - Go to **Settings** → **API** (in the left sidebar)

2. **Copy Required Credentials**
   - **Project URL**: Copy the URL (starts with `https://`)
   - **anon public key**: Copy the `anon` key (starts with `eyJ`)
   - **service_role key**: Copy the `service_role` key (⚠️ Keep this secret!)

3. **Note the Database URL**
   - Go to **Settings** → **Database**
   - Copy the **Connection string** → **URI** (for DATABASE_URL)

---

## **Step 3: Update Environment Variables**

1. **Open your `.env.local` file**
2. **Replace the placeholder values** with your actual Supabase credentials:

```env
# Supabase Configuration
NEXT_PUBLIC_SUPABASE_URL=https://your-project-ref.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
SUPABASE_SERVICE_ROLE_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...

# Database Configuration
DATABASE_URL=postgresql://postgres:[YOUR-PASSWORD]@db.your-project-ref.supabase.co:5432/postgres
```

3. **Save the file** and restart your development server

---

## **Step 4: Run Database Migration**

1. **Open Supabase SQL Editor**
   - In your project dashboard, go to **SQL Editor**
   - Click "New query"

2. **Execute the Migration Script**
   - Copy the entire contents of `database-schema.sql`
   - Paste it into the SQL Editor
   - Click "Run" to execute the script

3. **Verify Tables Created**
   - Go to **Table Editor** in the sidebar
   - You should see the following tables:
     - `meetings`
     - `participants`
     - `meeting_participants`
     - `summaries`
     - `tags`
     - `meeting_tags`

4. **Check Default Data**
   - Click on the `tags` table
   - You should see 6 default tags (Weekly Standup, Client Meeting, etc.)

---

## **Step 5: Configure Row Level Security (Optional)**

1. **Review RLS Policies**
   - Go to **Authentication** → **Policies**
   - You should see policies for all tables
   - Current setup allows all operations for authenticated users

2. **For Development (Single User)**
   - Current policies are sufficient
   - All operations allowed for testing

3. **For Production (Multi-User)**
   - You may want to customize policies based on your needs
   - Consider user-specific access controls

---

## **Step 6: Test Database Connection**

1. **Start your development server**
   ```bash
   npm run dev
   ```

2. **Test the connection** (we'll create this endpoint in Phase 2)
   - Once implemented, visit: `http://localhost:3000/api/test-db`
   - Should return: `{"success": true, "message": "Database connected"}`

---

## **🔧 Troubleshooting**

### **Common Issues:**

1. **"Invalid API key" error**
   - Double-check your environment variables
   - Ensure no extra spaces in the keys
   - Restart your development server

2. **"Connection refused" error**
   - Verify your DATABASE_URL is correct
   - Check if your Supabase project is active
   - Ensure your IP is not blocked (Supabase allows all by default)

3. **"Table doesn't exist" error**
   - Ensure the migration script ran successfully
   - Check for any SQL errors in the Supabase logs
   - Verify all tables are visible in Table Editor

4. **RLS Policy errors**
   - For development, you can temporarily disable RLS
   - Go to Table Editor → Select table → Settings → Disable RLS

### **Getting Help:**
- Check Supabase documentation: https://supabase.com/docs
- Review Supabase logs in your project dashboard
- Ensure your project is on the latest version

---

## **✅ Next Steps**

Once your Supabase project is set up and the database is migrated:

1. ✅ Supabase project created
2. ✅ Environment variables configured  
3. ✅ Database schema migrated
4. ✅ Connection tested
5. 🔄 Ready for Phase 2: TypeScript Types & Database Layer

**You're now ready to proceed with Phase 2 of the implementation!**
