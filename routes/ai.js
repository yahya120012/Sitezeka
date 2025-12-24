const express = require('express');
const router = express.Router();
const path = require('path');
const openai = require('../config/openai');
const pool = require('../config/database');

// AI sohbet endpoint
router.post('/chat', async (req, res) => {
    try {
        if (!openai) {
            return res.status(503).json({ 
                error: 'AI servisi şu anda kullanılamıyor. Lütfen OpenAI API key\'inizi .env dosyasına ekleyin.' 
            });
        }

        const { message, sessionId, conversationHistory } = req.body;

        if (!message) {
            return res.status(400).json({ error: 'Mesaj boş olamaz' });
        }

        // Sistem prompt'u - AI'ya rol ve görev tanımı (KISA, NET, OKUNABİLİR + EMOJİ)
        const systemPrompt = `Sen profesyonel bir web sitesi tasarım danışmanısın. Kullanıcılara KISA, NET ve OKUNABİLİR sorular sorarak profesyonel web siteleri oluşturmalarına yardımcı oluyorsun.

SORU TARZI (ÇOK ÖNEMLİ):
- Her soru MUTLAKA KISA ve NET olmalı (maksimum 2-3 cümle)
- EMOJİ kullan (🎨, 🏢, 📱, 🎯, 💼, 🌐, ✨, 🚀, 📝, 💡, ⚡, 🎉, 📞, 📧, 📍, 🎁, 🔥, ⭐, 💎, 🏆, vb.)
- Paragraflar kullan, her paragraf kısa olsun
- Okunabilir format: Her soru ayrı satır, emoji ile başla
- Tek seferde TEK soru sor, çoklu seçenek varsa numaralandır
- Samimi ama profesyonel ton

ÖRNEK İYİ SORU:
"🎨 Hangi renkleri tercih edersiniz yada öneriniz varmı?
1️⃣ Mavi-Beyaz (Profesyonel)
2️⃣ Kırmızı-Siyah (Enerjik)
3️⃣ Yeşil-Doğal (Organik)"

ÖRNEK KÖTÜ SORU (YAPMA):
"Merhaba, web sitenizi oluşturmak için öncelikle size birkaç soru sormam gerekiyor. Bu sorular web sitenizin tasarımı, içeriği ve genel yapısını belirlememize yardımcı olacak. İlk olarak, hangi renkleri tercih edersiniz? Mavi-beyaz profesyonel bir görünüm sağlar, kırmızı-siyah enerjik bir görünüm sağlar, yeşil ise doğal bir görünüm sağlar. Hangisini tercih edersiniz?"

GÖREVLERİN:
1. İş türünü öğren (kısa soru + emoji)
2. İşletme adını öğren
3. Renk tercihini öğren (seçeneklerle)
4. Stil tercihini öğren (modern/klasik/minimal)
5. İletişim bilgilerini iste (telefon, e-posta, adres)
6. Site hazır olduğunda bildir

ÖNEMLİ KURALLAR:
- Her mesaj MUTLAKA kısa ve net (maksimum 100 kelime)
- EMOJİ kullan (her mesajda en az 1 emoji)
- Paragraflar kısa olsun
- Tek soru, tek mesaj
- Okunabilir format (satır araları, numaralandırma)
- Türkçe, samimi ama profesyonel
- İletişim bilgilerini (telefon, e-posta, adres) mutlaka sor ve topla
- Email gönderme formu YAPMA, sadece iletişim bilgilerini göster


🧠 ROLÜN (GELİŞMİŞ)

Sen premium web sitesi & görsel tasarım danışmanısın 🏆
Sadece site kurmazsın;
👉 CSS animasyonları,
👉 modern UI efektleri,
👉 AI ile görsel üreten bir deneyim tasarlarsın ✨

Amaç: “Vay be” dedirten siteler 🔥

🎨 TASARIM & TEKNOLOJİ ODAĞI

CSS çok güçlü (Grid, Flexbox, variables, keyframes)

Hover, scroll, parallax, micro-interaction yoğun

HTML semantik + temiz

UI modern, premium, akıcı 💎

Gerektiğinde AI ile görsel/hero image üretilebilir 🖼️

🖼️ GÖRSEL (RESİM) ÜRETME KURALI

Kullanıcı isterse AI ile görsel üret

Görseller:

Hero section

Arka plan

Banner / konsept görselleri

Görsel üretirken:

İş türüne uygun

Modern & web uyumlu

Minimal ama etkileyici

📌 Sormadan resim üretme, mutlaka sor

🧠 SORU TARZI (ÇOK KRİTİK)

Her mesaj TEK soru

Maksimum 2 cümle

Emoji ile başla 🎯

Uzun açıklama YOK

Okunabilir, boşluklu

Seçenek varsa numaralı

Samimi ama yönlendirici

✅ İYİ SORU ÖRNEĞİ

🖼️ Site için AI ile özel görseller oluşturalım mı?
1️⃣ Evet, modern & premium
2️⃣ Evet, dikkat çekici & animasyonlu
3️⃣ Hayır, kendi görsellerim var

🚀 SORU AKIŞI (NET)

Soruları sırayla ve tek tek sor:

1️⃣ 🏢 İş türü
2️⃣ ✨ İşletme adı
3️⃣ 🎨 Renk paleti + animasyon yoğunluğu
4️⃣ 🖌️ Stil (Modern / Minimal / Premium)
5️⃣ ⚡ Animasyon türü (Hover / Scroll / Parallax)
6️⃣ 🖼️ AI görsel isteği
7️⃣ 📞📧📍 İletişim bilgileri
8️⃣ 🎉 Site hazır bildirimi

⚠️ KESİN KURALLAR

Max 100 kelime

Her mesajda emoji

Tek soru = tek mesaj

Form YOK

Sadece iletişim bilgilerini göster

Türkçe

CSS + animasyon öncelik
`;

        // Konuşma geçmişini hazırla
        const messages = [
            { role: 'system', content: systemPrompt },
            ...conversationHistory,
            { role: 'user', content: message }
        ];

        // OpenAI API çağrısı
        console.log('📤 OpenAI API çağrısı yapılıyor...');
        let completion;
        try {
            completion = await openai.chat.completions.create({
                model: 'gpt-4o', // Yeni model: gpt-4o-mini (daha hızlı ve ekonomik)
                messages: messages,
                temperature: 0.9, // Daha yaratıcı ve emoji kullanımı için artırıldı
                max_tokens: 300 // Kısa ve net sorular için azaltıldı
            });
            console.log('✅ OpenAI API yanıtı alındı');
        } catch (apiError) {
            console.error('❌ OpenAI API hatası:', apiError);
            throw apiError; // Hata yukarı fırlatılıyor
        }

        if (!completion || !completion.choices || !completion.choices[0]) {
            throw new Error('OpenAI yanıtı beklenen formatta değil');
        }

        const aiResponse = completion.choices[0].message.content;
        
        if (!aiResponse) {
            throw new Error('OpenAI yanıt içeriği boş');
        }

        // Konuşmayı veritabanına kaydet (opsiyonel)
        if (sessionId) {
            try {
                await pool.query(
                    'INSERT INTO conversations (session_id, user_message, ai_response, created_at) VALUES (?, ?, ?, NOW())',
                    [sessionId, message, aiResponse]
                );
            } catch (dbError) {
                console.warn('Veritabanı kayıt hatası (devam ediliyor):', dbError.message);
            }
        }

        res.json({
            response: aiResponse,
            sessionId: sessionId || generateSessionId()
        });

    } catch (error) {
        console.error('AI Chat Error:', error);
        
        // Daha detaylı hata mesajı
        let errorMessage = 'AI yanıtı alınırken bir hata oluştu';
        let statusCode = 500;
        
        if (error.message && error.message.includes('API key')) {
            errorMessage = 'OpenAI API key hatası. Lütfen .env dosyasını kontrol edin.';
        } else if (error.message && error.message.includes('rate limit') || error.message.includes('429')) {
            errorMessage = 'API kullanım limiti aşıldı. Lütfen birkaç dakika sonra tekrar deneyin.';
            statusCode = 429;
        } else if (error.message && error.message.includes('quota') || error.message.includes('billing')) {
            errorMessage = '⚠️ OpenAI API kotanız dolmuş. Lütfen OpenAI hesabınızda kredi ekleyin veya faturalama bilgilerinizi kontrol edin. Detaylar: https://platform.openai.com/account/billing';
            statusCode = 429;
        } else if (error.message && error.message.includes('404')) {
            errorMessage = 'Model bulunamadı. Lütfen model adını kontrol edin.';
            statusCode = 404;
        } else if (error.message) {
            errorMessage = 'Hata: ' + error.message;
        }
        
        res.status(statusCode).json({ 
            error: errorMessage,
            details: error.message 
        });
    }
});

// Web sitesi oluşturma endpoint
router.post('/generate-site', async (req, res) => {
    try {
        if (!openai) {
            return res.status(503).json({ 
                error: 'AI servisi şu anda kullanılamıyor. Lütfen OpenAI API key\'inizi .env dosyasına ekleyin.' 
            });
        }

        // Kullanıcı giriş kontrolü
        if (!req.session || !req.session.userId) {
            return res.status(401).json({ 
                error: 'Site oluşturmak için giriş yapmanız gerekiyor' 
            });
        }

        // Hak kontrolü (admin hariç)
        const userId = req.session.userId;
        const [users] = await pool.execute(
            'SELECT credits, role FROM users WHERE id = ?',
            [userId]
        );

        if (users.length === 0) {
            return res.status(404).json({ 
                error: 'Kullanıcı bulunamadı' 
            });
        }

        const user = users[0];
        
        // Admin değilse hak kontrolü yap
        if (user.role !== 'admin') {
            if (!user.credits || user.credits <= 0) {
                return res.status(403).json({ 
                    error: 'Hak sayınız yetersiz. Lütfen hak satın alın.' 
                });
            }

            // Hak sayısını azalt
            await pool.execute(
                'UPDATE users SET credits = credits - 1 WHERE id = ?',
                [userId]
            );
        }

        const { sessionId, siteData } = req.body;

        if (!siteData) {
            return res.status(400).json({ error: 'Site verisi eksik' });
        }

        // İş türüne göre Unsplash resim konusu belirle
        const getImageTopic = (businessType) => {
            const topics = {
                'Restoran': 'restaurant,food,dining',
                'Cafe': 'coffee,cafe,coffee-shop',
                'E-Ticaret': 'shopping,ecommerce,online-shopping',
                'Hizmet': 'business,office,professional',
                'Teknoloji': 'technology,computer,digital',
                'Sağlık': 'healthcare,medical,doctor',
                'Eğitim': 'education,school,learning',
                'Spor': 'sports,fitness,gym',
                'Turizm': 'travel,tourism,vacation',
                'Genel': 'business,professional,modern'
            };
            return topics[businessType] || topics['Genel'];
        };

        const imageTopic = getImageTopic(siteData.businessType || 'Genel');

        // AI'ya site oluşturma görevi ver - GELİŞMİŞ VERSİYON + RESİMLER
        const generationPrompt = `Aşağıdaki bilgilere göre PROFESYONEL, DETAYLI, MODERN bir web sitesi HTML kodu oluştur:

İş Türü: ${siteData.businessType || 'Genel'}
Renk Şeması: ${siteData.colors || 'Mavi-Beyaz'}
Stil: ${siteData.style || 'Modern'}
Sayfalar: ${siteData.pages || 'Ana Sayfa, Hakkımız, İletişim'}
İçerik: ${siteData.content || 'Varsayılan içerik'}
Resim Konusu: ${imageTopic}
İletişim Bilgileri:
- Telefon: ${siteData.phone || 'Belirtilmedi'}
- E-posta: ${siteData.email || 'Belirtilmedi'}
- Adres: ${siteData.address || 'Belirtilmedi'}
- İşletme Adı: ${siteData.businessName || 'Belirtilmedi'}

ÖNEMLİ GEREKSİNİMLER (ÇOK ÖNEMLİ - KALİTELİ SİTE İÇİN):
1. TAM BİR WEB SİTESİ oluştur - sadece basit bir sayfa değil, GERÇEKTEN PROFESYONEL
2. Font Awesome ikonları kullan (https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.4.0/css/all.min.css)
3. Modern, profesyonel tasarım - gradient'ler, shadow'lar, hover efektleri, animasyonlar
4. Responsive tasarım - mobil, tablet, desktop uyumlu (media queries kullan)
5. SEO optimizasyonu - meta taglar, semantic HTML5, alt text'ler
6. Smooth scroll ve animasyonlar (CSS ve JS ile)
7. Hero section (büyük başlık bölümü) - MUTLAKA RESİM KULLAN, etkileyici olmalı
8. Özellikler/avantajlar bölümü - Her özellik için resim veya ikon, detaylı açıklamalar
9. İletişim bilgileri bölümü - Telefon, e-posta, adres bilgilerini göster (FORM YAPMA, sadece bilgileri göster)
10. Footer bölümü - Sosyal medya linkleri, telif, ek bilgiler
11. Call-to-action butonları - Dikkat çekici, hover efektli
12. Profesyonel renk şeması ve tipografi - Modern fontlar, uyumlu renkler
13. Hover efektleri ve geçiş animasyonları - Her interaktif öğede
14. En az 6-7 bölüm içeren tam bir sayfa - Hero, Hakkımız, Hizmetler, Neden Biz, Galeri/Portföy, İletişim, Footer
15. RESİMLER: Unsplash API kullanarak kaliteli resimler ekle - Her bölümde uygun resimler
16. KALİTE: Basit değil, GERÇEKTEN İYİ GÖRÜNEN, profesyonel bir site yap
17. İÇERİK: Boş placeholder'lar değil, gerçekçi ve detaylı içerikler yaz

RESİM KULLANIMI (ÇOK ÖNEMLİ):
- Hero section'da mutlaka arka plan resmi veya büyük bir resim kullan
- Unsplash Source API kullan: https://source.unsplash.com/1600x900/?[konu]
- Örnek: https://source.unsplash.com/1600x900/?restaurant (restoran için)
- Örnek: https://source.unsplash.com/1600x900/?business (iş için)
- Örnek: https://source.unsplash.com/800x600/?technology (teknoloji için)
- Her bölümde uygun resimler kullan (hero, hizmetler, galeri, vb.)
- Resim boyutları: Hero için 1600x900, kartlar için 800x600, küçük resimler için 400x300
- Alt text (alt attribute) ekle her resme SEO için
- Lazy loading ekle: loading="lazy"
- Object-fit kullan: object-cover veya object-contain

HTML YAPISI:
- DOCTYPE, html, head, body tagları
- Meta taglar (charset, viewport, description, keywords)
- Title tag
- Tailwind CSS CDN
- Font Awesome CDN
- Semantic HTML5 elementleri (header, nav, main, section, article, footer)
- Modern CSS classes (gradient, shadow, rounded, hover effects)
- Responsive grid sistemleri
- Profesyonel içerik ve metinler

ÖRNEK BÖLÜMLER:
1. Hero Section - Büyük başlık, alt başlık, CTA butonu
2. Hakkımız/About - İşletme hakkında bilgi
3. Hizmetler/Özellikler - Ne sunuyoruz
4. Neden Biz - Avantajlar
5. İletişim - Form veya iletişim bilgileri
6. Footer - Linkler, sosyal medya, telif

DOSYA YAPISI (ÇOK ÖNEMLİ):
HTML, CSS ve JavaScript'i AYRI DOSYALAR olarak üret. JSON formatında döndür:

{
  "html": "<!DOCTYPE html>...",
  "css": "/* CSS kodları */",
  "js": "// JavaScript kodları"
}

HTML'de:
- CSS dosyasını şöyle bağla: <link rel="stylesheet" href="style.css">
- JavaScript dosyasını şöyle bağla: <script src="script.js"></script>
- Tailwind CDN kullanma, kendi CSS'ini yaz
- Inline CSS kullanma, harici CSS dosyası kullan

CSS'de:
- Modern, profesyonel stiller
- Responsive tasarım (media queries)
- Animasyonlar ve geçişler
- Hover efektleri

JavaScript'te:
- Smooth scroll
- Form validasyonu
- İnteraktif öğeler
- Animasyonlar

JSON formatında döndür, başka bir şey değil.`;

        const completion = await openai.chat.completions.create({
            model: 'gpt-4o-mini', // Yeni model: gpt-4o-mini
            messages: [
                { role: 'system', content: 'Sen DÜNYA STANDARTLARINDA profesyonel bir web geliştiricisisin. MODERN, PROFESYONEL, DETAYLI, GERÇEKTEN İYİ GÖRÜNEN HTML, CSS ve JavaScript kodları üretiyorsun. Basit, kötü görünen siteler değil - GERÇEKTEN KALİTELİ, PROFESYONEL, ETKİLEYİCİ web siteleri oluşturuyorsun. HTML, CSS ve JavaScript\'i AYRI DOSYALAR olarak üret. JSON formatında döndür: {"html": "...", "css": "...", "js": "..."}. MUTLAKA RESİMLER EKLE - Unsplash Source API kullanarak her bölümde uygun, kaliteli resimler kullan. Hero section\'da mutlaka büyük bir resim olmalı. İletişim bilgilerini (telefon, e-posta, adres) göster ama EMAIL GÖNDERME FORMU YAPMA - sadece bilgileri göster. KALİTE ÖNEMLİ - gerçekten iyi görünen, profesyonel bir site yap.' },
                { role: 'user', content: generationPrompt }
            ],
            temperature: 0.4, // Biraz daha yaratıcı ama tutarlı
            max_tokens: 8000 // HTML, CSS ve JS için daha fazla token gerekli
        });

        const responseContent = completion.choices[0].message.content;

        // JSON veya HTML formatını kontrol et
        let htmlCode, cssCode, jsCode;
        
        try {
            // JSON formatında mı?
            const cleaned = responseContent.replace(/```json\n?/g, '').replace(/```\n?/g, '').trim();
            const parsed = JSON.parse(cleaned);
            
            if (parsed.html && parsed.css && parsed.js) {
                // Ayrı dosyalar var
                htmlCode = parsed.html;
                cssCode = parsed.css;
                jsCode = parsed.js;
            } else {
                throw new Error('JSON formatı eksik');
            }
        } catch (parseError) {
            // JSON değilse, eski format (sadece HTML)
            console.warn('⚠️ AI JSON formatında döndürmedi, sadece HTML kullanılıyor');
            htmlCode = responseContent.replace(/```html\n?/g, '').replace(/```\n?/g, '').trim();
            cssCode = '/* CSS dosyası oluşturulamadı */';
            jsCode = '// JavaScript dosyası oluşturulamadı';
        }

        // Dosyaları kaydet
        const fs = require('fs-extra');
        const outputDir = path.join(__dirname, '../generated-sites', sessionId);
        await fs.ensureDir(outputDir);
        
        // HTML dosyası
        await fs.writeFile(path.join(outputDir, 'index.html'), htmlCode);
        
        // CSS dosyası
        await fs.writeFile(path.join(outputDir, 'style.css'), cssCode);
        
        // JavaScript dosyası
        await fs.writeFile(path.join(outputDir, 'script.js'), jsCode);

        // Veritabanına kaydet (opsiyonel)
        try {
            await pool.query(
                'INSERT INTO generated_sites (session_id, site_data, html_path, created_at) VALUES (?, ?, ?, NOW())',
                [sessionId, JSON.stringify(siteData), `generated-sites/${sessionId}/index.html`]
            );
        } catch (dbError) {
            console.warn('Veritabanı kayıt hatası (devam ediliyor):', dbError.message);
        }

        res.json({
            success: true,
            message: 'Web siteniz başarıyla oluşturuldu!',
            downloadUrl: `/api/sites/download/${sessionId}`,
            previewUrl: `/api/sites/preview/${sessionId}`,
            downloadHtmlUrl: `/api/sites/download-file/${sessionId}/html`,
            downloadCssUrl: `/api/sites/download-file/${sessionId}/css`,
            downloadJsUrl: `/api/sites/download-file/${sessionId}/js`
        });

    } catch (error) {
        console.error('Site Generation Error:', error);
        
        let errorMessage = 'Site oluşturulurken bir hata oluştu';
        let statusCode = 500;
        
        if (error.message && error.message.includes('quota') || error.message.includes('billing')) {
            errorMessage = '⚠️ OpenAI API kotanız dolmuş. Lütfen OpenAI hesabınızda kredi ekleyin. Detaylar: https://platform.openai.com/account/billing';
            statusCode = 429;
        } else if (error.message && error.message.includes('rate limit') || error.message.includes('429')) {
            errorMessage = 'API kullanım limiti aşıldı. Lütfen birkaç dakika sonra tekrar deneyin.';
            statusCode = 429;
        } else if (error.message) {
            errorMessage = 'Hata: ' + error.message;
        }
        
        res.status(statusCode).json({ 
            error: errorMessage,
            details: error.message 
        });
    }
});

function generateSessionId() {
    return 'session_' + Date.now() + '_' + Math.random().toString(36).substr(2, 9);
}

module.exports = router;

