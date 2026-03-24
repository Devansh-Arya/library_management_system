<?php
require_once 'config.php';

$conn = getConnection();
$method = $_SERVER['REQUEST_METHOD'];
$input = json_decode(file_get_contents('php://input'), true);

switch ($method) {
    case 'GET':
        $search = isset($_GET['search']) ? $conn->real_escape_string($_GET['search']) : '';
        $id = isset($_GET['id']) ? (int)$_GET['id'] : 0;

        if ($id) {
            $sql = "SELECT m.*, 
                    COUNT(CASE WHEN b.status='borrowed' THEN 1 END) as active_borrows,
                    COUNT(CASE WHEN b.status='overdue' THEN 1 END) as overdue_count
                    FROM members m LEFT JOIN borrows b ON m.id = b.member_id WHERE m.id=$id GROUP BY m.id";
        } else {
            $sql = "SELECT m.*, 
                    COUNT(CASE WHEN b.status='borrowed' THEN 1 END) as active_borrows,
                    COUNT(CASE WHEN b.status='overdue' THEN 1 END) as overdue_count
                    FROM members m LEFT JOIN borrows b ON m.id = b.member_id WHERE 1=1";
            if ($search) $sql .= " AND (m.name LIKE '%$search%' OR m.email LIKE '%$search%')";
            $sql .= " GROUP BY m.id ORDER BY m.created_at DESC";
        }

        $result = $conn->query($sql);
        $members = [];
        while ($row = $result->fetch_assoc()) $members[] = $row;
        echo json_encode($members);
        break;

    case 'POST':
        $name = $conn->real_escape_string($input['name'] ?? '');
        $email = $conn->real_escape_string($input['email'] ?? '');
        $phone = $conn->real_escape_string($input['phone'] ?? '');
        $address = $conn->real_escape_string($input['address'] ?? '');

        $sql = "INSERT INTO members (name, email, phone, address) VALUES ('$name','$email','$phone','$address')";
        if ($conn->query($sql)) {
            echo json_encode(['success' => true, 'id' => $conn->insert_id]);
        } else {
            echo json_encode(['error' => $conn->error]);
        }
        break;

    case 'PUT':
        $id = (int)($input['id'] ?? 0);
        $name = $conn->real_escape_string($input['name'] ?? '');
        $email = $conn->real_escape_string($input['email'] ?? '');
        $phone = $conn->real_escape_string($input['phone'] ?? '');
        $address = $conn->real_escape_string($input['address'] ?? '');
        $status = $conn->real_escape_string($input['status'] ?? 'active');

        $sql = "UPDATE members SET name='$name', email='$email', phone='$phone', address='$address', status='$status' WHERE id=$id";
        echo json_encode(['success' => $conn->query($sql), 'error' => $conn->error]);
        break;

    case 'DELETE':
        $id = isset($_GET['id']) ? (int)$_GET['id'] : 0;
        $result = $conn->query("SELECT COUNT(*) as c FROM borrows WHERE member_id=$id AND status='borrowed'");
        $row = $result->fetch_assoc();
        if ($row['c'] > 0) {
            echo json_encode(['error' => 'Cannot delete: member has active borrows']);
        } else {
            $conn->query("DELETE FROM borrows WHERE member_id=$id");
            echo json_encode(['success' => $conn->query("DELETE FROM members WHERE id=$id")]);
        }
        break;
}
$conn->close();
?>
