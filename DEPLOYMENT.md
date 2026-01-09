# How to Share Your React App

## Option 1: Deploy to Vercel (Easiest - Recommended)

Vercel is free and automatically deploys from GitHub.

### Steps:
1. **Create a GitHub repository:**
   ```bash
   git init
   git add .
   git commit -m "Initial commit"
   git branch -M main
   git remote add origin https://github.com/YOUR_USERNAME/military-capability-tracker.git
   git push -u origin main
   ```

2. **Deploy to Vercel:**
   - Go to https://vercel.com
   - Sign up/login with GitHub
   - Click "New Project"
   - Import your GitHub repository
   - Vercel auto-detects Vite settings
   - Click "Deploy"
   - Your app will be live at: `https://your-app-name.vercel.app`

**That's it!** Share the Vercel URL with your friend.

---

## Option 2: Deploy to Netlify

Similar to Vercel, also free.

### Steps:
1. **Push to GitHub** (same as Option 1)

2. **Deploy to Netlify:**
   - Go to https://netlify.com
   - Sign up/login with GitHub
   - Click "Add new site" → "Import an existing project"
   - Select your repository
   - Build settings:
     - Build command: `npm run build`
     - Publish directory: `dist`
   - Click "Deploy site"
   - Your app will be live at: `https://your-app-name.netlify.app`

---

## Option 3: Build and Share Static Files

Create a production build and share the files.

### Steps:
1. **Build the app:**
   ```bash
   npm run build
   ```
   This creates a `dist` folder with all static files.

2. **Share the dist folder:**
   - Zip the `dist` folder
   - Send it to your friend
   - They can open `index.html` in a browser (or use a local server)

3. **Or use a simple server:**
   ```bash
   cd dist
   python3 -m http.server 8000
   # Or: npx serve dist
   ```
   Then share: `http://localhost:8000`

---

## Option 4: Share via GitHub (They Run Locally)

Your friend can clone and run it themselves.

### Steps:
1. **Push to GitHub** (same as Option 1)

2. **Your friend:**
   ```bash
   git clone https://github.com/YOUR_USERNAME/military-capability-tracker.git
   cd military-capability-tracker
   npm install
   npm run dev
   ```
   Then open `http://localhost:5173`

---

## Option 5: Use CodeSandbox/StackBlitz (Quick Demo)

For quick sharing without deployment.

### CodeSandbox:
1. Go to https://codesandbox.io
2. Click "Import from GitHub"
3. Paste your GitHub repo URL
4. Share the CodeSandbox URL

### StackBlitz:
1. Go to https://stackblitz.com
2. Click "Import from GitHub"
3. Paste your GitHub repo URL
4. Share the StackBlitz URL

---

## Quick Deploy Script (Vercel CLI)

If you have Node.js installed:

```bash
npm install -g vercel
vercel
```

Follow the prompts. Done!

---

## Recommended: Vercel (Option 1)

- ✅ Free
- ✅ Automatic deployments on git push
- ✅ Custom domain support
- ✅ HTTPS by default
- ✅ Fast CDN
- ✅ Zero configuration needed

Just push to GitHub and connect to Vercel - your friend gets a live URL!
