# the partner

A simple, secure blog with admin authentication.

## Quick Start (Local Development)

```bash
# Install dependencies
npm install

# Start development server
npm run dev

# Visit http://localhost:3000
```

Default login: `admin` / `admin123` (change this!)

## Deployment

### Option 1: Railway (Recommended)

1. Push code to GitHub
2. Go to [railway.app](https://railway.app)
3. Create new project → Deploy from GitHub repo
4. Add environment variables (see below)
5. Done! Railway gives you a free `.railway.app` domain

### Option 2: Render

1. Push code to GitHub
2. Go to [render.com](https://render.com)
3. Create new Web Service → Connect GitHub repo
4. Set build command: `npm install`
5. Set start command: `npm start`
6. Add environment variables
7. Deploy

### Option 3: Heroku

```bash
# Login to Heroku
heroku login

# Create app
heroku create your-blog-name

# Set environment variables
heroku config:set SESSION_SECRET=your-secret-here
heroku config:set ADMIN_PASSWORD=your-password-here
heroku config:set NODE_ENV=production

# Deploy
git push heroku main
```

### Option 4: VPS (DigitalOcean, Linode, etc.)

```bash
# Clone your repo
git clone your-repo-url
cd blog

# Install dependencies
npm install

# Create .env file
cp .env.example .env
nano .env  # Edit with your values

# Start with PM2 (process manager)
npm install -g pm2
pm2 start server.js --name blog
pm2 save
pm2 startup
```

## Environment Variables

| Variable | Required | Description |
|----------|----------|-------------|
| `PORT` | No | Server port (default: 3000) |
| `NODE_ENV` | Yes | Set to `production` |
| `SESSION_SECRET` | Yes | Random string for session encryption |
| `ADMIN_USERNAME` | No | Admin username (default: admin) |
| `ADMIN_PASSWORD` | No | Initial admin password (default: admin123) |

### Generate a secure SESSION_SECRET:

```bash
node -e "console.log(require('crypto').randomBytes(64).toString('hex'))"
```

## Data Persistence

Posts and admin credentials are stored in the `data/` directory:
- `data/posts.json` - All blog posts
- `data/admin.json` - Admin credentials (hashed password)

**Important:** Most cloud platforms have ephemeral filesystems. For persistent data:
- **Railway/Render**: Use a mounted volume
- **Heroku**: Use an external database addon
- **VPS**: Data persists normally

## Security Features

- Password hashing with bcrypt (12 rounds)
- Secure session cookies (httpOnly, sameSite)
- Helmet.js security headers
- Rate limiting on login attempts
- HTTPS enforced in production

## Custom Domain

After deploying, you can add a custom domain:

1. Buy a domain (Namecheap, Google Domains, etc.)
2. In your hosting platform, add the custom domain
3. Point your domain's DNS to the provided IP/CNAME
4. Enable HTTPS (most platforms do this automatically)

## License

MIT
