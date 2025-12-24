const express = require('express');
const router = express.Router();
const path = require('path');
const fs = require('fs-extra');
const archiver = require('archiver');
const pool = require('../config/database');

// Site indirme - ZIP dosyası olarak
router.get('/download/:sessionId', async (req, res) => {
    try {
        const { sessionId } = req.params;
        const siteDir = path.join(__dirname, '../generated-sites', sessionId);
        
        if (!await fs.pathExists(siteDir)) {
            return res.status(404).json({ error: 'Site bulunamadı' });
        }

        // ZIP dosyası oluştur
        const zipFileName = `site-${sessionId}.zip`;
        res.setHeader('Content-Type', 'application/zip');
        res.setHeader('Content-Disposition', `attachment; filename="${zipFileName}"`);

        const archive = archiver('zip', {
            zlib: { level: 9 } // Maksimum sıkıştırma
        });

        // Hata yönetimi
        archive.on('error', (err) => {
            console.error('Archive Error:', err);
            if (!res.headersSent) {
                res.status(500).json({ error: 'ZIP oluşturma hatası' });
            }
        });

        // Pipe archive data to response
        archive.pipe(res);

        // Dosyaları ZIP'e ekle
        const htmlPath = path.join(siteDir, 'index.html');
        const cssPath = path.join(siteDir, 'style.css');
        const jsPath = path.join(siteDir, 'script.js');

        if (await fs.pathExists(htmlPath)) {
            archive.file(htmlPath, { name: 'index.html' });
        }

        if (await fs.pathExists(cssPath)) {
            archive.file(cssPath, { name: 'style.css' });
        }

        if (await fs.pathExists(jsPath)) {
            archive.file(jsPath, { name: 'script.js' });
        }

        // Finalize the archive
        await archive.finalize();

    } catch (error) {
        console.error('Download Error:', error);
        if (!res.headersSent) {
            res.status(500).json({ error: 'İndirme hatası' });
        }
    }
});

// Site önizleme
router.get('/preview/:sessionId', async (req, res) => {
    try {
        const { sessionId } = req.params;
        const siteDir = path.join(__dirname, '../generated-sites', sessionId);
        const htmlPath = path.join(siteDir, 'index.html');
        
        if (await fs.pathExists(htmlPath)) {
            let html = await fs.readFile(htmlPath, 'utf8');
            
            // CSS ve JS linklerini düzelt
            const baseUrl = `/api/sites/preview/${sessionId}`;
            
            // style.css linkini düzelt
            html = html.replace(
                /href=["']style\.css["']/gi,
                `href="${baseUrl}/style.css"`
            );
            html = html.replace(
                /href=["']\.\/style\.css["']/gi,
                `href="${baseUrl}/style.css"`
            );
            
            // script.js linkini düzelt
            html = html.replace(
                /src=["']script\.js["']/gi,
                `src="${baseUrl}/script.js"`
            );
            html = html.replace(
                /src=["']\.\/script\.js["']/gi,
                `src="${baseUrl}/script.js"`
            );
            
            res.send(html);
        } else {
            res.status(404).send('<h1>Site bulunamadı</h1>');
        }
    } catch (error) {
        console.error('Preview Error:', error);
        res.status(500).send('<h1>Önizleme hatası</h1>');
    }
});

// CSS dosyası serve et
router.get('/preview/:sessionId/style.css', async (req, res) => {
    try {
        const { sessionId } = req.params;
        const cssPath = path.join(__dirname, '../generated-sites', sessionId, 'style.css');
        
        if (await fs.pathExists(cssPath)) {
            res.setHeader('Content-Type', 'text/css');
            const css = await fs.readFile(cssPath, 'utf8');
            res.send(css);
        } else {
            res.status(404).send('/* CSS dosyası bulunamadı */');
        }
    } catch (error) {
        console.error('CSS Error:', error);
        res.status(500).send('/* CSS hatası */');
    }
});

// JavaScript dosyası serve et
router.get('/preview/:sessionId/script.js', async (req, res) => {
    try {
        const { sessionId } = req.params;
        const jsPath = path.join(__dirname, '../generated-sites', sessionId, 'script.js');
        
        if (await fs.pathExists(jsPath)) {
            res.setHeader('Content-Type', 'application/javascript');
            const js = await fs.readFile(jsPath, 'utf8');
            res.send(js);
        } else {
            res.status(404).send('// JavaScript dosyası bulunamadı');
        }
    } catch (error) {
        console.error('JS Error:', error);
        res.status(500).send('// JavaScript hatası');
    }
});

// Dosya içeriğini getir (editör için)
router.get('/file/:sessionId/:fileType', async (req, res) => {
    try {
        const { sessionId, fileType } = req.params;
        const siteDir = path.join(__dirname, '../generated-sites', sessionId);
        
        let filePath, contentType;
        if (fileType === 'html') {
            filePath = path.join(siteDir, 'index.html');
            contentType = 'text/html';
        } else if (fileType === 'css') {
            filePath = path.join(siteDir, 'style.css');
            contentType = 'text/css';
        } else if (fileType === 'js') {
            filePath = path.join(siteDir, 'script.js');
            contentType = 'application/javascript';
        } else {
            return res.status(400).json({ error: 'Geçersiz dosya türü' });
        }

        if (await fs.pathExists(filePath)) {
            res.setHeader('Content-Type', contentType);
            const content = await fs.readFile(filePath, 'utf8');
            res.send(content);
        } else {
            res.status(404).send('');
        }
    } catch (error) {
        console.error('File Read Error:', error);
        res.status(500).json({ error: 'Dosya okuma hatası' });
    }
});

// Dosyaları kaydet (editörden)
router.post('/save/:sessionId', async (req, res) => {
    try {
        const { sessionId } = req.params;
        const { html, css, js } = req.body;
        const siteDir = path.join(__dirname, '../generated-sites', sessionId);
        
        await fs.ensureDir(siteDir);

        if (html !== undefined) {
            await fs.writeFile(path.join(siteDir, 'index.html'), html);
        }
        if (css !== undefined) {
            await fs.writeFile(path.join(siteDir, 'style.css'), css);
        }
        if (js !== undefined) {
            await fs.writeFile(path.join(siteDir, 'script.js'), js);
        }

        res.json({ success: true, message: 'Dosyalar kaydedildi' });
    } catch (error) {
        console.error('Save Error:', error);
        res.status(500).json({ error: 'Kayıt hatası' });
    }
});

// Tek dosya indir
router.get('/download-file/:sessionId/:fileType', async (req, res) => {
    try {
        const { sessionId, fileType } = req.params;
        const siteDir = path.join(__dirname, '../generated-sites', sessionId);
        
        let filePath, fileName, contentType;
        if (fileType === 'html') {
            filePath = path.join(siteDir, 'index.html');
            fileName = 'index.html';
            contentType = 'text/html';
        } else if (fileType === 'css') {
            filePath = path.join(siteDir, 'style.css');
            fileName = 'style.css';
            contentType = 'text/css';
        } else if (fileType === 'js') {
            filePath = path.join(siteDir, 'script.js');
            fileName = 'script.js';
            contentType = 'application/javascript';
        } else {
            return res.status(400).json({ error: 'Geçersiz dosya türü' });
        }

        if (await fs.pathExists(filePath)) {
            res.setHeader('Content-Type', contentType);
            res.setHeader('Content-Disposition', `attachment; filename="${fileName}"`);
            const content = await fs.readFile(filePath, 'utf8');
            res.send(content);
        } else {
            res.status(404).json({ error: 'Dosya bulunamadı' });
        }
    } catch (error) {
        console.error('Download File Error:', error);
        res.status(500).json({ error: 'İndirme hatası' });
    }
});

module.exports = router;

