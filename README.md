# FlowOps - B2B Operations Command Center

Live operations dashboard for Nigerian SMEs. Built for Render deployment.

## Features
- ✅ Multi-bank reconciliation (GTBank, First Bank, UBA)
- ✅ WhatsApp order management
- ✅ Real-time inventory tracking
- ✅ Cash flow dashboard
- ✅ PostgreSQL database

## Deploy to Render (3 Steps)

### Step 1: Push to GitHub
```bash
cd flowops-deploy
git init
git add .
git commit -m "Initial commit"
git branch -M main
git remote add origin https://github.com/YOUR_USERNAME/flowops.git
git push -u origin main
```

### Step 2: Create PostgreSQL on Render
1. Go to dashboard.render.com
2. Click "New PostgreSQL"
3. Copy the "Internal Database URL"

### Step 3: Deploy Web Service
1. Click "New Web Service"
2. Connect your GitHub repo
3. Settings:
   - **Runtime**: Node
   - **Build Command**: `npm install`
   - **Start Command**: `npm start`
4. Add Environment Variable:
   - Key: `DATABASE_URL`
   - Value: (Paste from PostgreSQL)
5. Click "Create Web Service"

Your app will be live in 2-3 minutes!

## API Endpoints
- `GET /api/dashboard` - Dashboard stats
- `GET /api/transactions` - All transactions
- `POST /api/transactions/:id/match` - Match transaction
- `POST /api/reconcile` - Auto-reconcile
- `GET /api/inventory` - Inventory list
- `GET /api/orders` - WhatsApp orders
- `GET /api/banks` - Connected banks

## Next Steps
1. Connect real bank APIs (Mono)
2. Add WhatsApp Business API
3. Add user authentication
4. Set up custom domain
