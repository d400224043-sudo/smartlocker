<?php
$host = 'localhost';         // Hostinger selalu localhost
$db   = 'nama_database';     // Ganti sesuai database Anda
$user = 'nama_user';         // Ganti sesuai user Anda
$pass = 'password_anda';     // Ganti sesuai password Anda

$conn = new mysqli($host, $user, $pass, $db);
if ($conn->connect_error) {
    die(json_encode(['status'=>'error','message'=>$conn->connect_error]));
}
$conn->set_charset('utf8');
?>