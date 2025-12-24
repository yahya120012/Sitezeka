# Sitezeka - AI Destekli Web Sitesi Oluşturma Platformu

Sitezeka, yapay zekâ ile sohbet ederek profesyonel web siteleri oluşturmanızı sağlayan bir SaaS platformudur.

## 🚀 Özellikler

- **AI Destekli Sohbet**: OpenAI GPT-4 ile akıllı sohbet arayüzü
- **SEO Optimizasyonu**: Oluşturulan siteler arama motorları için optimize edilir
- **Responsive Tasarım**: Tüm cihazlarda mükemmel görünüm
- **Alan Adı Önerileri**: AI destekli alan adı öneri sistemi
- **Dosya İndirme**: HTML dosyası olarak indirme ve hosting'e yükleme
- **Canlı Bildirimler**: Her adımda kullanıcıya bilgi verilir

## 📋 Gereksinimler

- Node.js 16+ 
- MySQL 5.7+
- OpenAI API Key
- npm veya yarn

## 🔧 Kurulum

1. **Projeyi klonlayın veya indirin**
```bash
cd Sitezeka
```

2. **Bağımlılıkları yükleyin**
```bash
npm install
```

3. **Ortam değişkenlerini ayarlayın**
```bash
cp .env.example .env
```

`.env` dosyasını düzenleyin ve tüm değerleri kendi bilgilerinizle değiştirin. `.env.example` dosyasındaki tüm placeholder değerleri (`your_*`, `change-in-production` gibi) mutlaka değiştirin!

**ÖNEMLİ GÜVENLİK NOTLARI:**
- ❌ **ASLA** `.env` dosyasını commit etmeyin (`.gitignore`'da zaten var)
- ✅ `.env.example` dosyası sadece örnek şablon içerir, gerçek bilgiler YOK
- 🔒 Production'da güçlü şifreler ve secret key'ler kullanın
- 🔐 OpenAI API key'inizi güvende tutun

**Not:** `DB_PORT` MySQL veritabanı portunuzdur (varsayılan: 3306). Eğer MySQL'iniz farklı bir portta çalışıyorsa (örneğin 3308), bu değeri güncelleyin. `PORT` ise Node.js web sunucunuzun portudur (varsayılan: 3000).

4. **Veritabanını oluşturun**
```bash
mysql -u root -p < database/schema.sql
```

5. **Sunucuyu başlatın**
```bash
npm start
```

Geliştirme modu için:
```bash
npm run dev
```

6. **Tarayıcıda açın**
```
http://localhost:3000
```

## 📁 Proje Yapısı

```
Sitezeka/
├── config/
│   ├── database.js      # MySQL bağlantı yapılandırması
│   └── openai.js       # OpenAI API yapılandırması
├── routes/
│   ├── ai.js           # AI sohbet ve site oluşturma endpoint'leri
│   ├── sites.js        # Site indirme ve önizleme endpoint'leri
│   └── domains.js      # Alan adı öneri endpoint'leri
├── database/
│   └── schema.sql      # Veritabanı şema dosyası
├── public/
│   ├── index.html      # Ana sayfa
│   ├── sohbet.html     # AI sohbet sayfası
│   ├── nasil-calisir.html
│   ├── fiyatlandirma.html
│   └── iletisim.html
├── generated-sites/    # Oluşturulan siteler (gitignore)
├── server.js           # Ana sunucu dosyası
├── package.json
└── README.md
```

## 🎯 Kullanım

### AI Sohbet
1. Ana sayfadan "Başla" butonuna tıklayın
2. AI ile sohbet ederek ihtiyaçlarınızı belirtin
3. Tasarım ve içerik tercihlerinizi paylaşın
4. "Web Sitesini Oluştur" butonuna basın

### Site İndirme
- Oluşturulan siteyi HTML dosyası olarak indirin
- Hosting'inize yükleyin
- Alan adınızı bağlayın

### Alan Adı Önerileri
- Sohbet sırasında "Alan Adı Öner" butonuna basın
- AI size uygun alan adı önerileri sunar

## 🔐 Güvenlik

- `.env` dosyasını asla commit etmeyin
- OpenAI API key'inizi güvende tutun
- Production'da HTTPS kullanın
- Veritabanı şifrelerini güçlü tutun

## 📊 Teknolojiler

- **Frontend**: HTML5, Tailwind CSS, JavaScript (Vanilla)
- **Backend**: Node.js, Express.js
- **Veritabanı**: MySQL
- **AI**: OpenAI GPT-4 Turbo
- **Hosting**: Node.js destekli (cPanel/VPS)

## 🚀 Production Deployment

1. **Ortam değişkenlerini ayarlayın**
   - Production veritabanı bilgileri
   - OpenAI API key
   - Site URL

2. **PM2 veya benzeri ile çalıştırın**
```bash
pm2 start server.js --name sitezeka
```

3. **Nginx reverse proxy kurulumu** (önerilir)

4. **SSL sertifikası** (Let's Encrypt önerilir)

## 📝 API Endpoints

### POST /api/ai/chat
AI sohbet endpoint'i
```json
{
  "message": "Kullanıcı mesajı",
  "sessionId": "session_id",
  "conversationHistory": []
}
```

### POST /api/ai/generate-site
Web sitesi oluşturma endpoint'i
```json
{
  "sessionId": "session_id",
  "siteData": {
    "businessType": "Restoran",
    "colors": "Mavi-Beyaz",
    "style": "Modern"
  }
}
```

### POST /api/domains/suggest
Alan adı öneri endpoint'i
```json
{
  "businessType": "Restoran",
  "businessName": "Lezzet Durağı",
  "keywords": "yemek, restoran"
}
```

## 🤝 Katkıda Bulunma

1. Fork edin
2. Feature branch oluşturun (`git checkout -b feature/amazing-feature`)
3. Commit edin (`git commit -m 'Add amazing feature'`)
4. Push edin (`git push origin feature/amazing-feature`)
5. Pull Request açın

## 📄 Lisans

MIT License

## 📧 İletişim

- E-posta: info@sitezeka.com
- Web: https://sitezeka.com

## 🎉 Teşekkürler

OpenAI, Tailwind CSS ve tüm açık kaynak topluluğuna teşekkürler!

