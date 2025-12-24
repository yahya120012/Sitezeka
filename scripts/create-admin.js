/**
 * Admin kullanıcısını oluşturur
 * Kullanım: node scripts/create-admin.js
 */

require('dotenv').config();
const bcrypt = require('bcrypt');
const pool = require('../config/database');

async function createAdmin() {
    try {
        const adminEmail = process.env.ADMIN_EMAIL;
        const adminPassword = process.env.ADMIN_PASSWORD;
        const adminName = process.env.ADMIN_NAME || 'Admin';
        
        // Admin credentials zorunlu
        if (!adminEmail || !adminPassword) {
            console.error('❌ HATA: ADMIN_EMAIL ve ADMIN_PASSWORD .env dosyasında tanımlanmalıdır.');
            console.error('💡 Lütfen .env dosyanızı kontrol edin.');
            process.exit(1);
        }

        console.log('🔐 Admin kullanıcısı oluşturuluyor...');
        console.log(`📧 E-posta: ${adminEmail}`);

        // Kullanıcı var mı kontrol et
        const [existingUsers] = await pool.execute(
            'SELECT id, role FROM users WHERE email = ?',
            [adminEmail]
        );

            if (existingUsers.length > 0) {
                const user = existingUsers[0];
                // Eğer admin değilse admin yap
                if (user.role !== 'admin') {
                    await pool.execute(
                        'UPDATE users SET role = ?, password = ?, plan = ? WHERE id = ?',
                        ['admin', await bcrypt.hash(adminPassword, 10), 'pro', user.id]
                    );
                    console.log('✅ Kullanıcı admin rolüne güncellendi');
                } else {
                    // Şifreyi güncelle
                    await pool.execute(
                        'UPDATE users SET password = ?, plan = ? WHERE id = ?',
                        [await bcrypt.hash(adminPassword, 10), 'pro', user.id]
                    );
                    console.log('✅ Admin şifresi güncellendi');
                }
            } else {
                // Yeni admin oluştur
                const hashedPassword = await bcrypt.hash(adminPassword, 10);
                await pool.execute(
                    'INSERT INTO users (email, password, name, role, plan) VALUES (?, ?, ?, ?, ?)',
                    [adminEmail, hashedPassword, adminName, 'admin', 'pro']
                );
                console.log('✅ Admin kullanıcısı oluşturuldu');
            }

        console.log('🎉 İşlem tamamlandı!');
        process.exit(0);
    } catch (error) {
        console.error('❌ Hata:', error);
        process.exit(1);
    }
}

createAdmin();
