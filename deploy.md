# Deploying Deepchat IDE for Free

You can deploy this application to **Render**, **Railway**, or **Fly.io** for free. All of them support Docker or Node.js apps.

## Database & Persistence
**Important:** Free tier hosting often has ephemeral filesystems. This means files you create in the IDE might disappear if the server restarts.
- **For Persistent Storage:** You would need to mount a volume (paid feature on most platforms) or integrate a cloud storage provider (AWS S3, etc.) for the `/app/workspace` directory.
- **For Demo/Testing:** The default ephemeral storage is fine.

## Option 1: Deploy to Render (Easiest)
1.  Push this code to a GitHub repository.
2.  Sign up at [render.com](https://render.com).
3.  Click **New +** -> **Web Service**.
4.  Connect your GitHub repository.
5.  **Runtime:** Select **Docker**.
6.  **Region:** Choose closest to you.
7.  **Free Tier:** Select "Free".
8.  **Environment Variables:** Add keys if needed (e.g., `OPENROUTER_API_KEY`).
9.  Click **Create Web Service**.

## Option 2: Deploy to Railway
1.  Sign up at [railway.app](https://railway.app).
2.  Click **New Project** -> **Deploy from GitHub repo**.
3.  Select your repository.
4.  Railway will automatically detect the Dockerfile and build it.
5.  Go to **Variables** to add your API keys.
6.  Go to **Settings** -> **Generate Domain** to get a public URL.

## Local Verification
To test the "production" build locally before deploying:

```bash
# 1. Build the app
npm run build

# 2. Start the unified server
npm start
```

Access at `http://localhost:3000`.
