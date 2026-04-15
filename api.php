<?php
header('Content-Type: application/json');
require_once 'config.php';

$action = $_GET['action'] ?? $_POST['action'] ?? '';

switch ($action) {
    case 'get_data':
        try {
            // Auto-migración: Verificar si la columna existe
            $stmt = $pdo->query("SHOW COLUMNS FROM usuarios LIKE 'debe_cambiar_password'");
            if (!$stmt->fetch()) {
                $pdo->exec("ALTER TABLE usuarios ADD COLUMN debe_cambiar_password TINYINT(1) DEFAULT 0");
            }
            
            // Limpieza específica para Jguerrero si quedó con el flag activo por error
            $pdo->exec("UPDATE usuarios SET debe_cambiar_password = 0 WHERE usuario = 'jguerrero'");

            // Obtener usuarios sin exponer contraseñas, ordenados por rol
            $stmt = $pdo->query("SELECT usuario, nombre, sede, rol, debe_cambiar_password FROM usuarios 
                                 ORDER BY FIELD(rol, 'admin_general', 'admin_sede', 'operator'), nombre ASC");
            $usuarios = $stmt->fetchAll();


            $registros = $pdo->query("SELECT * FROM registros ORDER BY id DESC")->fetchAll();
            
            echo json_encode(['usuarios' => $usuarios, 'registros' => $registros]);
        } catch (Exception $e) {
            echo json_encode(['error' => $e->getMessage()]);
        }
        break;

    case 'change_password':
        $data = json_decode(file_get_contents('php://input'), true);
        if (!$data || empty($data['usuario']) || empty($data['contrasena_actual']) || empty($data['contrasena_nueva'])) {
            echo json_encode(['success' => false, 'error' => 'Por favor competa todos los campos.']);
            break;
        }

        try {
            $stmt = $pdo->prepare("SELECT contrasena FROM usuarios WHERE usuario = ?");
            $stmt->execute([$data['usuario']]);
            $user = $stmt->fetch();

            if (!$user || !password_verify($data['contrasena_actual'], $user['contrasena'])) {
                echo json_encode(['success' => false, 'error' => 'La contraseña actual es incorrecta.']);
                break;
            }

            $hashed = password_hash($data['contrasena_nueva'], PASSWORD_DEFAULT);
            $stmt = $pdo->prepare("UPDATE usuarios SET contrasena = ?, debe_cambiar_password = 0 WHERE usuario = ?");
            $stmt->execute([$hashed, $data['usuario']]);

            echo json_encode(['success' => true]);
        } catch (Exception $e) {
            echo json_encode(['success' => false, 'error' => $e->getMessage()]);
        }
        break;

    case 'login':
        $data = json_decode(file_get_contents('php://input'), true);
        if (!$data || empty($data['usuario']) || empty($data['contrasena'])) { 
            echo json_encode(['success' => false, 'error' => 'Datos inválidos']); 
            break; 
        }

        try {
            $stmt = $pdo->prepare("SELECT * FROM usuarios WHERE usuario = ?");
            $stmt->execute([$data['usuario']]);
            $user = $stmt->fetch();

            if ($user) {
                $login_success = false;
                if (password_verify($data['contrasena'], $user['contrasena'])) {
                    $login_success = true;
                } elseif ($user['contrasena'] === $data['contrasena']) {
                    // Contraseña en texto plano: migrar a hash
                    $login_success = true;
                    $hashed = password_hash($data['contrasena'], PASSWORD_DEFAULT);
                    $upd = $pdo->prepare("UPDATE usuarios SET contrasena = ? WHERE usuario = ?");
                    $upd->execute([$hashed, $user['usuario']]);
                }
                
                if ($login_success) {
                    // Remove password before sending to frontend
                    unset($user['contrasena']);
                    echo json_encode(['success' => true, 'usuario' => $user]);
                } else {
                    echo json_encode(['success' => false, 'error' => 'Credenciales incorrectas']);
                }
            } else {
                echo json_encode(['success' => false, 'error' => 'Credenciales incorrectas']);
            }
        } catch (Exception $e) {
            echo json_encode(['success' => false, 'error' => $e->getMessage()]);
        }
        break;

    case 'save_record':
        $data = json_decode(file_get_contents('php://input'), true);
        if (!$data) { echo json_encode(['error' => 'Datos invalidos']); break; }

        try {
            $stmt = $pdo->prepare("REPLACE INTO registros (id, maquina, sede, operario, motivo, fechaParada, fechaReinicio, duracion) 
                                   VALUES (?, ?, ?, ?, ?, ?, ?, ?)");
            $stmt->execute([
                $data['id'],
                $data['maquina'],
                $data['sede'],
                $data['operario'],
                $data['motivo'],
                $data['fechaParada'],
                $data['fechaReinicio'],
                $data['duracion']
            ]);
            echo json_encode(['success' => true]);
        } catch (Exception $e) {
            echo json_encode(['error' => $e->getMessage()]);
        }
        break;

    case 'delete_record':
        $id = $_GET['id'] ?? 0;
        try {
            $stmt = $pdo->prepare("DELETE FROM registros WHERE id = ?");
            $stmt->execute([$id]);
            echo json_encode(['success' => true]);
        } catch (Exception $e) {
            echo json_encode(['success' => false, 'error' => $e->getMessage()]);
        }
        break;

    case 'save_user':
        $data = json_decode(file_get_contents('php://input'), true);
        if (!$data) { echo json_encode(['error' => 'Datos invalidos']); break; }

        try {
            // Check if user exists
            $stmt = $pdo->prepare("SELECT contrasena FROM usuarios WHERE usuario = ?");
            $stmt->execute([$data['usuario']]);
            $existingUser = $stmt->fetch();

            if ($existingUser) {
                // Update
                if (!empty($data['contrasena'])) {
                    $hashed = password_hash($data['contrasena'], PASSWORD_DEFAULT);
                    $stmt = $pdo->prepare("UPDATE usuarios SET contrasena = ?, nombre = ?, sede = ?, rol = ? WHERE usuario = ?");
                    $stmt->execute([$hashed, $data['nombre'], $data['sede'], $data['rol'], $data['usuario']]);
                } else {
                    $stmt = $pdo->prepare("UPDATE usuarios SET nombre = ?, sede = ?, rol = ? WHERE usuario = ?");
                    $stmt->execute([$data['nombre'], $data['sede'], $data['rol'], $data['usuario']]);
                }
            } else {
                // Insert
                $hashed = password_hash($data['contrasena'], PASSWORD_DEFAULT);
                $stmt = $pdo->prepare("INSERT INTO usuarios (usuario, contrasena, nombre, sede, rol, debe_cambiar_password) VALUES (?, ?, ?, ?, ?, 1)");
                $stmt->execute([$data['usuario'], $hashed, $data['nombre'], $data['sede'], $data['rol']]);
            }
            echo json_encode(['success' => true]);
        } catch (Exception $e) {
            echo json_encode(['error' => $e->getMessage()]);
        }
        break;

    case 'delete_user':
        $user = $_GET['usuario'] ?? '';
        try {
            $stmt = $pdo->prepare("DELETE FROM usuarios WHERE usuario = ?");
            $stmt->execute([$user]);
            echo json_encode(['success' => true]);
        } catch (Exception $e) {
            echo json_encode(['error' => $e->getMessage()]);
        }
        break;

    default:
        echo json_encode(['error' => 'Acción no válida']);
        break;
}
?>
