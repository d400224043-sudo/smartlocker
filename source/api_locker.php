<?php
// =======================================
// API SMART LOCKER UNTUK ESP32-S3
// =======================================

header("Content-Type: application/json");
header("Access-Control-Allow-Origin: *");
error_reporting(0);

// ==========================
// KONEKSI DATABASE
// ==========================
$host = "localhost";        // Hostinger selalu localhost
$db   = "nama_database";    // Ganti sesuai database Anda
$user = "nama_user";        // Ganti sesuai user Anda
$pass = "password_anda";    // Ganti sesuai password Anda

$conn = new mysqli($host, $user, $pass, $db);

if ($conn->connect_error) {
    echo json_encode([
        "status" => "error",
        "msg"    => "db_error"
    ]);
    exit;
}

$conn->set_charset("utf8");

// ==========================
// AMBIL ACTION
// ==========================
$action = $_GET['action'] ?? '';

// =====================================================
// 1. ESP32 MEMINTA PERINTAH
// =====================================================
if ($action == "ambil") {

    $conn->query("
        UPDATE perintah_loker
        SET status='KADALUARSA'
        WHERE status='MENUNGGU'
        AND created_at < DATE_SUB(NOW(), INTERVAL 5 MINUTE)
    ");

    $query = $conn->query("
        SELECT id, nomor_loker, perintah
        FROM perintah_loker
        WHERE status='MENUNGGU'
        ORDER BY created_at ASC
        LIMIT 1
    ");

    if ($query && $query->num_rows > 0) {
        $row = $query->fetch_assoc();
        echo json_encode([
            "ada"          => true,
            "id"           => (int)$row['id'],
            "nomor_loker"  => (int)$row['nomor_loker'],
            "perintah"     => $row['perintah']
        ]);
    } else {
        echo json_encode([
            "ada" => false
        ]);
    }

    $conn->close();
    exit;
}

// =====================================================
// 2. ESP32 LAPOR SELESAI
// =====================================================
if ($action == "selesai") {

    $id = intval($_GET['id'] ?? 0);

    if ($id <= 0) {
        echo json_encode([
            "status" => "error",
            "msg"    => "id_invalid"
        ]);
        exit;
    }

    $stmt = $conn->prepare("
        UPDATE perintah_loker
        SET status='SELESAI',
            selesai_at=NOW()
        WHERE id=?
    ");
    $stmt->bind_param("i", $id);
    $stmt->execute();

    echo json_encode([
        "status" => "ok"
    ]);

    $conn->close();
    exit;
}

// =====================================================
// 3. RFID
// =====================================================
if ($action == "rfid") {

    $loker = intval($_GET['loker'] ?? 0);

    if ($loker <= 0) {
        echo json_encode([
            "status" => "error"
        ]);
        exit;
    }

    echo json_encode([
        "status" => "ok",
        "loker"  => $loker
    ]);

    $conn->close();
    exit;
}

// =====================================================
// ACTION TIDAK ADA
// =====================================================
echo json_encode([
    "status" => "error",
    "msg"    => "action_invalid"
]);

$conn->close();
?>