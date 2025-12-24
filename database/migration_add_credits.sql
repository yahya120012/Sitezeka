-- Credits kolonu ekleme migration script'i
-- Mevcut kullanıcılar için credits kolonu ekler ve varsayılan değerleri ayarlar

USE sitezeka;

-- Credits kolonu yoksa ekle
ALTER TABLE users 
ADD COLUMN IF NOT EXISTS credits INT DEFAULT 1;

-- Mevcut kullanıcılar için varsayılan değerleri ayarla
-- Normal kullanıcılar için 1 hak, admin'ler için NULL (sınırsız)
UPDATE users 
SET credits = 1 
WHERE role = 'user' AND (credits IS NULL OR credits = 0);

-- Admin'ler için NULL (sınırsız) ayarla
UPDATE users 
SET credits = NULL 
WHERE role = 'admin';
