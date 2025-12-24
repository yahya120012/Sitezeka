const express = require('express');

const router = express.Router();
const openai = require('../config/openai');

// Alan adı önerisi
router.post('/suggest', async (req, res) => {
    try {
        if (!openai) {
            return res.status(503).json({ 
                error: 'AI servisi şu anda kullanılamıyor. Lütfen OpenAI API key\'inizi .env dosyasına ekleyin.' 
            });
        }

        const { businessType, businessName, keywords } = req.body;

        const prompt = `Aşağıdaki işletme bilgilerine göre 10 adet alan adı (domain) öner:

İşletme Türü: ${businessType || 'Genel'}
İşletme Adı: ${businessName || ''}
Anahtar Kelimeler: ${keywords || ''}

Öneriler:
- .com, .com.tr, .net uzantılı olabilir
- Kısa, akılda kalıcı, SEO dostu
- Türkçe karakter kullanma
- Her öneriyi numaralandır
- Her önerinin yanında kısa açıklama ekle

Format:
1. örnek.com - Açıklama
2. örnek2.com.tr - Açıklama
...`;

        const completion = await openai.chat.completions.create({
            model: 'gpt-4o-mini', // Yeni model: gpt-4o-mini
            messages: [
                { role: 'system', content: 'Sen alan adı (domain) öneri uzmanısın.' },
                { role: 'user', content: prompt }
            ],
            temperature: 0.8,
            max_tokens: 500
        });

        const suggestions = completion.choices[0].message.content;

        res.json({
            success: true,
            suggestions: suggestions,
            formatted: parseDomainSuggestions(suggestions)
        });

    } catch (error) {
        console.error('Domain Suggestion Error:', error);
        res.status(500).json({ 
            error: 'Alan adı önerisi alınırken hata oluştu',
            details: error.message 
        });
    }
});

function parseDomainSuggestions(text) {
    // Basit parsing - gerçek uygulamada daha gelişmiş olabilir
    const lines = text.split('\n').filter(line => line.trim());
    const suggestions = [];
    
    lines.forEach(line => {
        const match = line.match(/(\d+)\.\s*([^\s-]+)\s*-\s*(.+)/);
        if (match) {
            suggestions.push({
                number: match[1],
                domain: match[2],
                description: match[3]
            });
        }
    });
    
    return suggestions;
}

module.exports = router;

