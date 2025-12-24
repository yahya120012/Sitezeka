<?php
/**
 * PHPMailer ile mail gönderme script'i
 */

// Output buffering başlat (tüm çıktıyı yakalamak için)
ob_start();

// Hata raporlamayı kapat (sadece JSON döndürmek için)
error_reporting(0);
ini_set('display_errors', 0);

// Hata yakalama
set_error_handler(function($errno, $errstr, $errfile, $errline) {
    ob_clean();
    echo json_encode([
        'success' => false,
        'error' => 'PHP Hatası: ' . $errstr
    ]);
    exit;
});

// Fatal error yakalama
register_shutdown_function(function() {
    $error = error_get_last();
    if ($error && in_array($error['type'], [E_ERROR, E_PARSE, E_CORE_ERROR, E_COMPILE_ERROR])) {
        ob_clean();
        echo json_encode([
            'success' => false,
            'error' => 'PHP Fatal Hatası: ' . $error['message']
        ]);
        exit;
    }
});

// Vendor path'i düzelt (Windows path separator için)
// Vendor scripts klasörü altında
$vendorPath = __DIR__ . DIRECTORY_SEPARATOR . 'vendor' . DIRECTORY_SEPARATOR . 'autoload.php';
$vendorPath = realpath($vendorPath);

if (!$vendorPath || !file_exists($vendorPath)) {
    ob_clean();
    echo json_encode([
        'success' => false,
        'error' => 'Vendor klasörü bulunamadı. Lütfen composer install çalıştırın. Aranan yol: ' . $vendorPath
    ]);
    exit;
}

try {
    require_once $vendorPath;
} catch (\Exception $e) {
    ob_clean();
    echo json_encode([
        'success' => false,
        'error' => 'Autoload hatası: ' . $e->getMessage()
    ]);
    exit;
}

use PHPMailer\PHPMailer\PHPMailer;
use PHPMailer\PHPMailer\Exception;

// JSON input al (stdin'den)
$input = '';
$handle = fopen('php://stdin', 'r');
if ($handle) {
    while (!feof($handle)) {
        $input .= fread($handle, 8192);
    }
    fclose($handle);
}

// Eğer stdin boşsa php://input'dan oku
if (empty($input)) {
    $input = file_get_contents('php://input');
}

$data = json_decode(trim($input), true);

if (!$data) {
    ob_clean();
    echo json_encode(['success' => false, 'error' => 'Geçersiz veri: ' . json_last_error_msg()]);
    exit;
}

$to = $data['to'] ?? '';
$subject = $data['subject'] ?? '';
$message = $data['message'] ?? '';
$fromEmail = $data['fromEmail'] ?? '';
$fromName = $data['fromName'] ?? '';

if (empty($to) || empty($subject) || empty($message)) {
    ob_clean();
    echo json_encode(['success' => false, 'error' => 'E-posta, konu ve mesaj gereklidir']);
    exit;
}

// .env dosyasından mail ayarlarını oku
$envFile = __DIR__ . '/../.env';
$mailConfig = [];

if (file_exists($envFile)) {
    $lines = file($envFile, FILE_IGNORE_NEW_LINES | FILE_SKIP_EMPTY_LINES);
    foreach ($lines as $line) {
        if (strpos(trim($line), '#') === 0) continue;
        if (strpos($line, '=') !== false) {
            list($key, $value) = explode('=', $line, 2);
            $mailConfig[trim($key)] = trim($value);
        }
    }
}

// Mail ayarları (.env dosyasından zorunlu olarak alınmalı)
$smtpHost = $mailConfig['SMTP_HOST'] ?? '';
$smtpPort = intval($mailConfig['SMTP_PORT'] ?? 587);
$smtpUser = $mailConfig['SMTP_USER'] ?? '';
$smtpPass = $mailConfig['SMTP_PASS'] ?? '';
$smtpFrom = $mailConfig['SMTP_FROM'] ?? $smtpUser;
$smtpFromName = $mailConfig['SMTP_FROM_NAME'] ?? 'Sitezeka';

// SMTP ayarları kontrolü
if (empty($smtpHost) || empty($smtpUser) || empty($smtpPass)) {
    ob_clean();
    echo json_encode([
        'success' => false,
        'error' => 'SMTP ayarları eksik. Lütfen .env dosyasında SMTP_HOST, SMTP_USER ve SMTP_PASS değerlerini ayarlayın.'
    ]);
    exit;
}

$mail = new PHPMailer(true);

try {
    // SMTP ayarları
    $mail->isSMTP();
    $mail->Host = $smtpHost;
    $mail->SMTPAuth = true;
    $mail->Username = $smtpUser;
    $mail->Password = $smtpPass;
    $mail->SMTPSecure = PHPMailer::ENCRYPTION_STARTTLS;
    $mail->Port = $smtpPort;
    $mail->CharSet = 'UTF-8';

    // Gönderen bilgileri
    $mail->setFrom($smtpFrom, $smtpFromName);
    
    // Alıcı bilgileri
    $mail->addAddress($to);
    
    // Yanıt adresi
    if (!empty($fromEmail)) {
        $mail->addReplyTo($fromEmail, $fromName ?: '');
    }

    // İçerik
    $mail->isHTML(true);
    $mail->Subject = $subject;
    $mail->Body = nl2br($message);
    $mail->AltBody = strip_tags($message);

    $mail->send();
    
    // Buffer'ı temizle ve JSON döndür
    ob_clean();
    echo json_encode([
        'success' => true,
        'message' => 'E-posta başarıyla gönderildi'
    ]);
    exit;
    
} catch (\Exception $e) {
    // Buffer'ı temizle
    ob_clean();
    
    $errorMsg = 'Mail gönderilemedi';
    if (isset($mail)) {
        $errorMsg .= ': ' . $mail->ErrorInfo;
    } else {
        $errorMsg .= ': ' . $e->getMessage();
    }
    echo json_encode([
        'success' => false,
        'error' => $errorMsg
    ]);
    exit;
}
?>
