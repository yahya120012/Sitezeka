const express = require('express');
const cors = require('cors');
const bodyParser = require('body-parser');
const path = require('path');
const session = require('express-session');
const bcrypt = require('bcrypt');
const pool = require('./config/database');
require('dotenv').config();

const app = express();
const PORT = process.env.PORT || 3000;

// Admin kullanıcısını kontrol et ve oluştur
async function ensureAdminUser() {
    try {
        const adminEmail = process.env.ADMIN_EMAIL;
        const adminPassword = process.env.ADMIN_PASSWORD;
        const adminName = process.env.ADMIN_NAME || 'Admin';
        
        // Admin credentials zorunlu
        if (!adminEmail || !adminPassword) {
            console.warn('⚠️ ADMIN_EMAIL ve ADMIN_PASSWORD .env dosyasında tanımlanmalıdır.');
            return;
        }

        const [existingUsers] = await pool.execute(
            'SELECT id, role FROM users WHERE email = ?',
            [adminEmail]
        );

            if (existingUsers.length > 0) {
                const user = existingUsers[0];
                if (user.role !== 'admin') {
                    await pool.execute(
                        'UPDATE users SET role = ?, password = ?, plan = ? WHERE id = ?',
                        ['admin', await bcrypt.hash(adminPassword, 10), 'pro', user.id]
                    );
                    console.log('✅ Admin kullanıcısı güncellendi');
                }
            } else {
                const hashedPassword = await bcrypt.hash(adminPassword, 10);
                await pool.execute(
                    'INSERT INTO users (email, password, name, role, plan) VALUES (?, ?, ?, ?, ?)',
                    [adminEmail, hashedPassword, adminName, 'admin', 'pro']
                );
                console.log('✅ Admin kullanıcısı oluşturuldu');
            }
    } catch (error) {
        console.warn('⚠️ Admin kullanıcısı kontrol edilemedi:', error.message);
    }
}

// Sunucu başlarken admin kullanıcısını kontrol et
ensureAdminUser();

// Session middleware
app.use(session({
    secret: process.env.SESSION_SECRET || (() => {
        console.warn('⚠️ SESSION_SECRET .env dosyasında tanımlanmalıdır. Production için güçlü bir secret kullanın!');
        return 'sitezeka-secret-key-change-in-production-' + Date.now();
    })(),
    resave: false,
    saveUninitialized: false,
    cookie: {
        secure: process.env.NODE_ENV === 'production',
        httpOnly: true,
        maxAge: 24 * 60 * 60 * 1000 // 24 saat
    }
}));

// Middleware
app.use(cors({
    origin: true,
    credentials: true
}));
app.use(bodyParser.json());
app.use(bodyParser.urlencoded({ extended: true }));
app.use(express.static('public'));

// Routes
const aiRoutes = require('./routes/ai');
const siteRoutes = require('./routes/sites');
const domainRoutes = require('./routes/domains');
const authRoutes = require('./routes/auth');
const mailRoutes = require('./routes/mail');

app.use('/api/ai', aiRoutes);
app.use('/api/sites', siteRoutes);
app.use('/api/domains', domainRoutes);
app.use('/api/auth', authRoutes);
app.use('/api/mail', mailRoutes);

// Serve HTML pages
app.get('/', (req, res) => {
    res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

app.get('/sohbet', (req, res) => {
    res.sendFile(path.join(__dirname, 'public', 'sohbet.html'));
});

app.get('/nasil-calisir', (req, res) => {
    res.sendFile(path.join(__dirname, 'public', 'nasil-calisir.html'));
});

app.get('/fiyatlandirma', (req, res) => {
    res.sendFile(path.join(__dirname, 'public', 'fiyatlandirma.html'));
});

app.get('/iletisim', (req, res) => {
    res.sendFile(path.join(__dirname, 'public', 'iletisim.html'));
});

app.get('/alan-adi-rehberi', (req, res) => {
    res.sendFile(path.join(__dirname, 'public', 'alan-adi-rehberi.html'));
});

app.get('/kod-editoru', (req, res) => {
    res.sendFile(path.join(__dirname, 'public', 'kod-editoru.html'));
});

// SEO dosyaları
app.get('/robots.txt', (req, res) => {
    res.sendFile(path.join(__dirname, 'public', 'robots.txt'));
});

app.get('/sitemap.xml', (req, res) => {
    res.sendFile(path.join(__dirname, 'public', 'sitemap.xml'));
});

// Error handling
app.use((err, req, res, next) => {
    console.error('❌ Server Error:', err);
    console.error('Error Stack:', err.stack);
    res.status(500).json({ 
        error: 'Bir hata oluştu!',
        message: err.message || 'Bilinmeyen hata',
        details: process.env.NODE_ENV === 'development' ? err.stack : undefined
    });
});

app.listen(PORT, () => {
    console.log(`🚀 Sitezeka sunucusu ${PORT} portunda çalışıyor`);
});

