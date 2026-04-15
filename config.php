<?php
require '/home/ferrosvel/public_html/wp-load.php';

// Conexi車n usando la segunda base definida en wp-config.php
$pdo = new PDO(
    "mysql:host=" . DB2_HOST . ";dbname=" . DB2_NAME . ";charset=utf8",
    DB2_USER,
    DB2_PASSWORD
);

$pdo->setAttribute(PDO::ATTR_ERRMODE, PDO::ERRMODE_EXCEPTION);
$pdo->setAttribute(PDO::ATTR_DEFAULT_FETCH_MODE, PDO::FETCH_ASSOC);