const OpenAI = require('openai');
require('dotenv').config();

let openai = null;

// API key varsa OpenAI'yi başlat, yoksa null döndür (frontend çalışsın diye)
const apiKey = process.env.OPENAI_API_KEY ? process.env.OPENAI_API_KEY.trim() : '';

if (apiKey && apiKey !== '') {
    try {
        // API key formatını kontrol et
        if (!apiKey.startsWith('sk-')) {
            console.warn('⚠️ OpenAI API key formatı hatalı. "sk-" ile başlamalı.');
        } else {
            openai = new OpenAI({
                apiKey: apiKey
            });
            console.log('✅ OpenAI API başarıyla yapılandırıldı');
            console.log('🔑 API Key (ilk 10 karakter):', apiKey.substring(0, 10) + '...');
        }
    } catch (error) {
        console.warn('⚠️ OpenAI API key hatası:', error.message);
    }
} else {
    console.warn('⚠️ OpenAI API key bulunamadı. AI özellikleri çalışmayacak.');
    console.warn('💡 .env dosyasında OPENAI_API_KEY değişkenini kontrol edin.');
}

module.exports = openai;

