const express = require('express');
const router = express.Router();
const bcrypt = require('bcrypt');
const pool = require('../config/database');

// Kullanıcı kayıt
router.post('/register', async (req, res) => {
    try {
        const { email, password, name } = req.body;

        // Validasyon
        if (!email || !password) {
            return res.status(400).json({ 
                error: 'E-posta ve şifre gereklidir' 
            });
        }

        if (password.length < 6) {
            return res.status(400).json({ 
                error: 'Şifre en az 6 karakter olmalıdır' 
            });
        }

        // Email format kontrolü
        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        if (!emailRegex.test(email)) {
            return res.status(400).json({ 
                error: 'Geçerli bir e-posta adresi giriniz' 
            });
        }

        // Kullanıcı var mı kontrol et
        const [existingUsers] = await pool.execute(
            'SELECT id FROM users WHERE email = ?',
            [email]
        );

        if (existingUsers.length > 0) {
            return res.status(400).json({ 
                error: 'Bu e-posta adresi zaten kullanılıyor' 
            });
        }

        // Şifreyi hashle
        const hashedPassword = await bcrypt.hash(password, 10);

        // Kullanıcıyı kaydet (normal kullanıcı için 1 hak)
        const [result] = await pool.execute(
            'INSERT INTO users (email, password, name, credits) VALUES (?, ?, ?, ?)',
            [email, hashedPassword, name || null, 1]
        );

        // Session'a kullanıcı bilgilerini kaydet
        req.session.userId = result.insertId;
        req.session.userEmail = email;
        req.session.userName = name || email.split('@')[0];
        req.session.userRole = 'user';
        req.session.userPlan = 'free';
        req.session.userCredits = 1;

        res.json({ 
            success: true,
            message: 'Kayıt başarılı',
            user: {
                id: result.insertId,
                email: email,
                name: name || email.split('@')[0],
                role: 'user',
                plan: 'free',
                credits: 1
            }
        });
    } catch (error) {
        console.error('Kayıt hatası:', error);
        res.status(500).json({ 
            error: 'Kayıt sırasında bir hata oluştu' 
        });
    }
});

// Kullanıcı giriş
router.post('/login', async (req, res) => {
    try {
        const { email, password } = req.body;

        // Validasyon
        if (!email || !password) {
            return res.status(400).json({ 
                error: 'E-posta ve şifre gereklidir' 
            });
        }

        // Kullanıcıyı bul
        const [users] = await pool.execute(
            'SELECT id, email, password, name, role, plan, credits FROM users WHERE email = ?',
            [email]
        );

        if (users.length === 0) {
            return res.status(401).json({ 
                error: 'E-posta veya şifre hatalı' 
            });
        }

        const user = users[0];

        // Şifreyi kontrol et
        const passwordMatch = await bcrypt.compare(password, user.password);

        if (!passwordMatch) {
            return res.status(401).json({ 
                error: 'E-posta veya şifre hatalı' 
            });
        }

        // Session'a kullanıcı bilgilerini kaydet
        req.session.userId = user.id;
        req.session.userEmail = user.email;
        req.session.userName = user.name || user.email.split('@')[0];
        req.session.userRole = user.role || 'user';
        req.session.userPlan = user.plan || 'free';
        req.session.userCredits = user.credits;

        res.json({ 
            success: true,
            message: 'Giriş başarılı',
            user: {
                id: user.id,
                email: user.email,
                name: user.name || user.email.split('@')[0],
                role: user.role || 'user',
                plan: user.plan || 'free',
                credits: user.credits
            }
        });
    } catch (error) {
        console.error('Giriş hatası:', error);
        res.status(500).json({ 
            error: 'Giriş sırasında bir hata oluştu' 
        });
    }
});

// Kullanıcı çıkış
router.post('/logout', (req, res) => {
    req.session.destroy((err) => {
        if (err) {
            console.error('Çıkış hatası:', err);
            return res.status(500).json({ 
                error: 'Çıkış sırasında bir hata oluştu' 
            });
        }
        res.clearCookie('connect.sid');
        res.json({ 
            success: true,
            message: 'Çıkış başarılı' 
        });
    });
});

// Oturum kontrolü
router.get('/check', async (req, res) => {
    if (req.session && req.session.userId) {
        // Veritabanından güncel plan ve credits bilgisini çek
        try {
            const [users] = await pool.execute(
                'SELECT plan, credits, role FROM users WHERE id = ?',
                [req.session.userId]
            );
            if (users.length > 0) {
                const userData = users[0];
                req.session.userPlan = userData.plan || 'free';
                req.session.userCredits = userData.credits;
                req.session.userRole = userData.role || 'user';
                
                res.json({ 
                    authenticated: true,
                    user: {
                        id: req.session.userId,
                        email: req.session.userEmail,
                        name: req.session.userName,
                        role: userData.role || 'user',
                        plan: userData.plan || 'free',
                        credits: userData.credits
                    }
                });
            } else {
                res.json({ 
                    authenticated: true,
                    user: {
                        id: req.session.userId,
                        email: req.session.userEmail,
                        name: req.session.userName,
                        role: req.session.userRole || 'user',
                        plan: req.session.userPlan || 'free',
                        credits: req.session.userCredits || 0
                    }
                });
            }
        } catch (error) {
            res.json({ 
                authenticated: true,
                user: {
                    id: req.session.userId,
                    email: req.session.userEmail,
                    name: req.session.userName,
                    role: req.session.userRole || 'user',
                    plan: req.session.userPlan || 'free',
                    credits: req.session.userCredits || 0
                }
            });
        }
    } else {
        res.json({ 
            authenticated: false 
        });
    }
});

module.exports = router;
