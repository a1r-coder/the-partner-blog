require('dotenv').config();

const express = require('express');
const session = require('express-session');
const helmet = require('helmet');
const bcrypt = require('bcryptjs');
const fs = require('fs');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 3000;
const isProduction = process.env.NODE_ENV === 'production';

// Security middleware
app.use(helmet({
    contentSecurityPolicy: {
        directives: {
            defaultSrc: ["'self'"],
            styleSrc: ["'self'", "'unsafe-inline'"],
            scriptSrc: ["'self'", "'unsafe-inline'"],
            imgSrc: ["'self'", "data:", "https:"],
        },
    },
}));

// Trust proxy for secure cookies behind reverse proxy (Heroku, Railway, etc.)
if (isProduction) {
    app.set('trust proxy', 1);
}

// Middleware
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(express.static(path.join(__dirname, 'public')));

// Session configuration
const sessionSecret = process.env.SESSION_SECRET || 'dev-secret-change-in-production';

if (isProduction && sessionSecret === 'dev-secret-change-in-production') {
    console.error('⚠️  WARNING: Using default session secret in production!');
    console.error('   Please set SESSION_SECRET environment variable.');
}

app.use(session({
    secret: sessionSecret,
    resave: false,
    saveUninitialized: false,
    cookie: {
        secure: isProduction, // HTTPS only in production
        httpOnly: true,
        maxAge: 24 * 60 * 60 * 1000, // 24 hours
        sameSite: 'lax'
    }
}));

// Data files
const DATA_DIR = path.join(__dirname, 'data');
const POSTS_FILE = path.join(DATA_DIR, 'posts.json');
const ADMIN_FILE = path.join(DATA_DIR, 'admin.json');

// Ensure data directory exists
if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
}

// Initialize posts file
if (!fs.existsSync(POSTS_FILE)) {
    const defaultPosts = [
        {
            id: Date.now(),
            title: 'Welcome to the partner',
            content: '<p>This is your first blog post. Edit or delete it from the admin panel.</p><p>Start sharing your thoughts with the world!</p>',
            date: new Date().toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' }),
            createdAt: Date.now()
        }
    ];
    fs.writeFileSync(POSTS_FILE, JSON.stringify(defaultPosts, null, 2));
}

// Initialize admin file
if (!fs.existsSync(ADMIN_FILE)) {
    const adminUsername = process.env.ADMIN_USERNAME || 'admin';
    const adminPassword = process.env.ADMIN_PASSWORD || 'admin123';
    const hashedPassword = bcrypt.hashSync(adminPassword, 12);

    const adminData = {
        username: adminUsername,
        password: hashedPassword
    };
    fs.writeFileSync(ADMIN_FILE, JSON.stringify(adminData, null, 2));

    console.log('\n✅ Admin account created:');
    console.log(`   Username: ${adminUsername}`);
    if (!process.env.ADMIN_PASSWORD) {
        console.log('   Password: admin123');
        console.log('   ⚠️  Please change the default password!\n');
    } else {
        console.log('   Password: (from environment variable)\n');
    }
}

// Helper functions
function getPosts() {
    try {
        const data = fs.readFileSync(POSTS_FILE, 'utf8');
        return JSON.parse(data);
    } catch (err) {
        return [];
    }
}

function savePosts(posts) {
    fs.writeFileSync(POSTS_FILE, JSON.stringify(posts, null, 2));
}

function getAdmin() {
    const data = fs.readFileSync(ADMIN_FILE, 'utf8');
    return JSON.parse(data);
}

function saveAdmin(admin) {
    fs.writeFileSync(ADMIN_FILE, JSON.stringify(admin, null, 2));
}

// Auth middleware
function requireAuth(req, res, next) {
    if (req.session && req.session.isAuthenticated) {
        next();
    } else {
        res.status(401).json({ error: 'Unauthorized' });
    }
}

// Rate limiting for login (simple implementation)
const loginAttempts = new Map();

function checkLoginAttempts(ip) {
    const attempts = loginAttempts.get(ip) || { count: 0, lastAttempt: 0 };
    const now = Date.now();

    // Reset after 15 minutes
    if (now - attempts.lastAttempt > 15 * 60 * 1000) {
        attempts.count = 0;
    }

    return attempts.count < 5; // Allow 5 attempts
}

function recordLoginAttempt(ip, success) {
    if (success) {
        loginAttempts.delete(ip);
    } else {
        const attempts = loginAttempts.get(ip) || { count: 0, lastAttempt: 0 };
        attempts.count++;
        attempts.lastAttempt = Date.now();
        loginAttempts.set(ip, attempts);
    }
}

// Routes

// Serve main pages
app.get('/', (req, res) => {
    res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

app.get('/admin', (req, res) => {
    res.sendFile(path.join(__dirname, 'public', 'admin.html'));
});

app.get('/login', (req, res) => {
    res.sendFile(path.join(__dirname, 'public', 'login.html'));
});

// API: Check auth status
app.get('/api/auth/status', (req, res) => {
    res.json({ isAuthenticated: req.session.isAuthenticated || false });
});

// API: Login
app.post('/api/auth/login', (req, res) => {
    const clientIp = req.ip || req.connection.remoteAddress;

    if (!checkLoginAttempts(clientIp)) {
        return res.status(429).json({ error: 'Too many login attempts. Please try again later.' });
    }

    const { username, password } = req.body;
    const admin = getAdmin();

    if (username === admin.username && bcrypt.compareSync(password, admin.password)) {
        req.session.isAuthenticated = true;
        recordLoginAttempt(clientIp, true);
        res.json({ success: true });
    } else {
        recordLoginAttempt(clientIp, false);
        res.status(401).json({ error: 'Invalid credentials' });
    }
});

// API: Logout
app.post('/api/auth/logout', (req, res) => {
    req.session.destroy();
    res.json({ success: true });
});

// API: Change password (requires auth)
app.post('/api/auth/change-password', requireAuth, (req, res) => {
    const { currentPassword, newPassword } = req.body;
    const admin = getAdmin();

    if (!bcrypt.compareSync(currentPassword, admin.password)) {
        return res.status(400).json({ error: 'Current password is incorrect' });
    }

    if (!newPassword || newPassword.length < 8) {
        return res.status(400).json({ error: 'Password must be at least 8 characters' });
    }

    admin.password = bcrypt.hashSync(newPassword, 12);
    saveAdmin(admin);
    res.json({ success: true });
});

// API: Get all posts (public)
app.get('/api/posts', (req, res) => {
    const posts = getPosts();
    // Sort by createdAt descending (newest first)
    posts.sort((a, b) => b.createdAt - a.createdAt);
    res.json(posts);
});

// API: Get single post (public)
app.get('/api/posts/:id', (req, res) => {
    const posts = getPosts();
    const post = posts.find(p => p.id === parseInt(req.params.id));
    if (post) {
        res.json(post);
    } else {
        res.status(404).json({ error: 'Post not found' });
    }
});

// API: Create post (requires auth)
app.post('/api/posts', requireAuth, (req, res) => {
    const { title, content } = req.body;

    if (!title || !content) {
        return res.status(400).json({ error: 'Title and content are required' });
    }

    if (title.length > 200) {
        return res.status(400).json({ error: 'Title too long (max 200 characters)' });
    }

    const posts = getPosts();
    const newPost = {
        id: Date.now(),
        title: title.trim(),
        content: content.trim(),
        date: new Date().toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' }),
        createdAt: Date.now()
    };

    posts.unshift(newPost);
    savePosts(posts);
    res.json(newPost);
});

// API: Update post (requires auth)
app.put('/api/posts/:id', requireAuth, (req, res) => {
    const { title, content } = req.body;
    const posts = getPosts();
    const index = posts.findIndex(p => p.id === parseInt(req.params.id));

    if (index === -1) {
        return res.status(404).json({ error: 'Post not found' });
    }

    if (title) {
        if (title.length > 200) {
            return res.status(400).json({ error: 'Title too long (max 200 characters)' });
        }
        posts[index].title = title.trim();
    }
    if (content) posts[index].content = content.trim();
    posts[index].updatedAt = Date.now();

    savePosts(posts);
    res.json(posts[index]);
});

// API: Delete post (requires auth)
app.delete('/api/posts/:id', requireAuth, (req, res) => {
    let posts = getPosts();
    const initialLength = posts.length;
    posts = posts.filter(p => p.id !== parseInt(req.params.id));

    if (posts.length === initialLength) {
        return res.status(404).json({ error: 'Post not found' });
    }

    savePosts(posts);
    res.json({ success: true });
});

// Health check endpoint (useful for deployment platforms)
app.get('/health', (req, res) => {
    res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// 404 handler
app.use((req, res) => {
    res.status(404).sendFile(path.join(__dirname, 'public', 'index.html'));
});

// Error handler
app.use((err, req, res, next) => {
    console.error(err.stack);
    res.status(500).json({ error: 'Something went wrong' });
});

// Start server
app.listen(PORT, () => {
    console.log(`\n🚀 Blog server running at http://localhost:${PORT}`);
    console.log(`   Environment: ${isProduction ? 'production' : 'development'}`);
    console.log(`   Admin panel: http://localhost:${PORT}/admin\n`);
});
