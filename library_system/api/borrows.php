<?php
require_once 'config.php';

$conn = getConnection();
$method = $_SERVER['REQUEST_METHOD'];
$input = json_decode(file_get_contents('php://input'), true);

// Auto-update overdue status
$conn->query("UPDATE borrows SET status='overdue' WHERE due_date < CURDATE() AND status='borrowed'");

switch ($method) {
    case 'GET':
        $status = isset($_GET['status']) ? $conn->real_escape_string($_GET['status']) : '';
        $member_id = isset($_GET['member_id']) ? (int)$_GET['member_id'] : 0;
        $book_id = isset($_GET['book_id']) ? (int)$_GET['book_id'] : 0;
        $search = isset($_GET['search']) ? $conn->real_escape_string($_GET['search']) : '';

        $sql = "SELECT br.*, 
                b.title as book_title, b.author, b.cover_color,
                m.name as member_name, m.email as member_email,
                DATEDIFF(CURDATE(), br.due_date) as days_overdue
                FROM borrows br
                JOIN books b ON br.book_id = b.id
                JOIN members m ON br.member_id = m.id
                WHERE 1=1";

        if ($status) $sql .= " AND br.status='$status'";
        if ($member_id) $sql .= " AND br.member_id=$member_id";
        if ($book_id) $sql .= " AND br.book_id=$book_id";
        if ($search) $sql .= " AND (b.title LIKE '%$search%' OR m.name LIKE '%$search%')";
        $sql .= " ORDER BY br.created_at DESC";

        $result = $conn->query($sql);
        $borrows = [];
        while ($row = $result->fetch_assoc()) $borrows[] = $row;
        echo json_encode($borrows);
        break;

    case 'POST':
        // New borrow
        $book_id = (int)($input['book_id'] ?? 0);
        $member_id = (int)($input['member_id'] ?? 0);
        $due_date = $conn->real_escape_string($input['due_date'] ?? '');

        // Check availability
        $result = $conn->query("SELECT available_copies FROM books WHERE id=$book_id");
        $book = $result->fetch_assoc();
        if (!$book || $book['available_copies'] < 1) {
            echo json_encode(['error' => 'Book not available']);
            break;
        }

        // Check member status
        $result = $conn->query("SELECT status FROM members WHERE id=$member_id");
        $member = $result->fetch_assoc();
        if (!$member || $member['status'] !== 'active') {
            echo json_encode(['error' => 'Member is not active']);
            break;
        }

        $conn->begin_transaction();
        try {
            $conn->query("INSERT INTO borrows (book_id, member_id, due_date) VALUES ($book_id, $member_id, '$due_date')");
            $conn->query("UPDATE books SET available_copies = available_copies - 1 WHERE id=$book_id");
            $conn->commit();
            echo json_encode(['success' => true, 'id' => $conn->insert_id]);
        } catch (Exception $e) {
            $conn->rollback();
            echo json_encode(['error' => $e->getMessage()]);
        }
        break;

    case 'PUT':
        // Return book
        $id = (int)($input['id'] ?? 0);
        $result = $conn->query("SELECT * FROM borrows WHERE id=$id");
        $borrow = $result->fetch_assoc();
        if (!$borrow) { echo json_encode(['error' => 'Borrow not found']); break; }

        $fine = 0;
        if (strtotime($borrow['due_date']) < time()) {
            $days = ceil((time() - strtotime($borrow['due_date'])) / 86400);
            $fine = $days * 1.00; // $1 per day
        }

        $conn->begin_transaction();
        try {
            $conn->query("UPDATE borrows SET status='returned', return_date=CURDATE(), fine=$fine WHERE id=$id");
            $conn->query("UPDATE books SET available_copies = available_copies + 1 WHERE id={$borrow['book_id']}");
            $conn->commit();
            echo json_encode(['success' => true, 'fine' => $fine]);
        } catch (Exception $e) {
            $conn->rollback();
            echo json_encode(['error' => $e->getMessage()]);
        }
        break;
}
$conn->close();
?>
