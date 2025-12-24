const express = require('express');
const router = express.Router();
const { spawn } = require('child_process');
const path = require('path');

// Mail gönderme endpoint'i
router.post('/send', async (req, res) => {
    try {
        const { to, subject, message, fromEmail, fromName } = req.body;

        // Validasyon
        if (!to || !subject || !message) {
            return res.status(400).json({
                success: false,
                error: 'E-posta, konu ve mesaj gereklidir'
            });
        }

        // Email format kontrolü
        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        if (!emailRegex.test(to)) {
            return res.status(400).json({
                success: false,
                error: 'Geçerli bir e-posta adresi giriniz'
            });
        }

        // PHP script'ini çalıştır
        const phpScriptPath = path.join(__dirname, '..', 'scripts', 'send-mail.php');
        const data = JSON.stringify({
            to,
            subject,
            message,
            fromEmail: fromEmail || '',
            fromName: fromName || ''
        });

        try {
            // PHP script'ini spawn ile çalıştır
            const phpProcess = spawn('php', [phpScriptPath]);
            
            let stdout = '';
            let stderr = '';
            
            phpProcess.stdout.on('data', (data) => {
                stdout += data.toString();
            });
            
            phpProcess.stderr.on('data', (data) => {
                stderr += data.toString();
            });
            
            // JSON verisini stdin'e yaz
            phpProcess.stdin.write(data);
            phpProcess.stdin.end();
            
            // Process'in bitmesini bekle
            await new Promise((resolve, reject) => {
                phpProcess.on('close', (code) => {
                    if (code !== 0) {
                        reject(new Error(stderr || 'PHP script hatası'));
                    } else {
                        resolve();
                    }
                });
            });

            // stdout'u temizle (HTML hatalarını kaldır)
            const cleanOutput = stdout.trim();
            
            // Eğer HTML içeriyorsa hata ver
            if (cleanOutput.startsWith('<!DOCTYPE') || cleanOutput.startsWith('<html')) {
                console.error('PHP HTML hatası:', cleanOutput.substring(0, 200));
                throw new Error('PHP script HTML hatası döndürdü. PHP hatası olabilir.');
            }

            let result;
            try {
                result = JSON.parse(cleanOutput);
            } catch (parseError) {
                console.error('PHP çıktısı:', cleanOutput.substring(0, 500));
                throw new Error('PHP script geçersiz JSON döndürdü: ' + parseError.message);
            }

            if (result.success) {
                res.json({
                    success: true,
                    message: result.message || 'E-posta başarıyla gönderildi'
                });
            } else {
                res.status(500).json({
                    success: false,
                    error: result.error || 'E-posta gönderilemedi'
                });
            }
        } catch (execError) {
            console.error('PHP script hatası:', execError);
            res.status(500).json({
                success: false,
                error: 'Mail gönderme hatası: ' + execError.message
            });
        }
    } catch (error) {
        console.error('Mail route hatası:', error);
        res.status(500).json({
            success: false,
            error: 'Bir hata oluştu: ' + error.message
        });
    }
});

// İletişim formu endpoint'i
router.post('/contact', async (req, res) => {
    try {
        const { name, email, subject, message } = req.body;

        // Validasyon
        if (!name || !email || !subject || !message) {
            return res.status(400).json({
                success: false,
                error: 'Tüm alanlar gereklidir'
            });
        }

        // Email format kontrolü
        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        if (!emailRegex.test(email)) {
            return res.status(400).json({
                success: false,
                error: 'Geçerli bir e-posta adresi giriniz'
            });
        }

        // Konu başlıklarını dönüştür
        const subjectMap = {
            'support': 'Teknik Destek',
            'sales': 'Satış Sorusu',
            'feedback': 'Geri Bildirim',
            'other': 'Diğer'
        };
        const subjectText = subjectMap[subject] || subject;

        // Mail içeriği
        const mailSubject = `Sitezeka İletişim Formu: ${subjectText}`;
        const mailMessage = `
Merhaba,

Sitezeka iletişim formundan yeni bir mesaj alındı:

Ad Soyad: ${name}
E-posta: ${email}
Konu: ${subjectText}

Mesaj:
${message}

---
Bu mesaj Sitezeka iletişim formu aracılığıyla gönderilmiştir.
        `.trim();

        // PHP script'ini çalıştır
        const contactEmail = process.env.CONTACT_EMAIL;
        if (!contactEmail) {
            return res.status(500).json({
                success: false,
                error: 'Mail yapılandırması eksik. CONTACT_EMAIL environment variable tanımlanmalıdır.'
            });
        }
        
        const phpScriptPath = path.join(__dirname, '..', 'scripts', 'send-mail.php');
        const data = JSON.stringify({
            to: contactEmail,
            subject: mailSubject,
            message: mailMessage,
            fromEmail: email,
            fromName: name
        });

        try {
            // PHP script'ini spawn ile çalıştır
            const phpProcess = spawn('php', [phpScriptPath]);
            
            let stdout = '';
            let stderr = '';
            
            phpProcess.stdout.on('data', (data) => {
                stdout += data.toString();
            });
            
            phpProcess.stderr.on('data', (data) => {
                stderr += data.toString();
            });
            
            // JSON verisini stdin'e yaz
            phpProcess.stdin.write(data);
            phpProcess.stdin.end();
            
            // Process'in bitmesini bekle
            await new Promise((resolve, reject) => {
                phpProcess.on('close', (code) => {
                    if (code !== 0) {
                        reject(new Error(stderr || 'PHP script hatası'));
                    } else {
                        resolve();
                    }
                });
            });

            // stdout'u temizle (HTML hatalarını kaldır)
            const cleanOutput = stdout.trim();
            
            // Eğer HTML içeriyorsa hata ver
            if (cleanOutput.startsWith('<!DOCTYPE') || cleanOutput.startsWith('<html')) {
                console.error('PHP HTML hatası:', cleanOutput.substring(0, 200));
                throw new Error('PHP script HTML hatası döndürdü. PHP hatası olabilir.');
            }

            let result;
            try {
                result = JSON.parse(cleanOutput);
            } catch (parseError) {
                console.error('PHP çıktısı:', cleanOutput.substring(0, 500));
                throw new Error('PHP script geçersiz JSON döndürdü: ' + parseError.message);
            }

            if (result.success) {
                res.json({
                    success: true,
                    message: 'Mesajınız başarıyla gönderildi! En kısa sürede size dönüş yapacağız.'
                });
            } else {
                res.status(500).json({
                    success: false,
                    error: result.error || 'Mesaj gönderilemedi'
                });
            }
        } catch (execError) {
            console.error('PHP script hatası:', execError);
            res.status(500).json({
                success: false,
                error: 'Mesaj gönderme hatası: ' + execError.message
            });
        }
    } catch (error) {
        console.error('Contact route hatası:', error);
        res.status(500).json({
            success: false,
            error: 'Bir hata oluştu: ' + error.message
        });
    }
});

module.exports = router;
