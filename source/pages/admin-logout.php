<?php
session_start();
session_destroy();
header('Location: https://domain-anda.com'); // ← ganti dengan domain Hostinger Anda
exit;
?>