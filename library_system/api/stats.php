<?php
require_once 'config.php';

$conn = getConnection();

// Auto-update overdue
$conn->query("UPDATE borrows SET status='overdue' WHERE due_date < CURDATE() AND status='borrowed'");

$stats = [];

$r = $conn->query("SELECT COUNT(*) as c, SUM(total_copies) as total FROM books");
$row = $r->fetch_assoc();
$stats['total_books'] = (int)$row['c'];
$stats['total_copies'] = (int)$row['total'];

$r = $conn->query("SELECT COUNT(*) as c FROM members WHERE status='active'");
$stats['active_members'] = (int)$r->fetch_assoc()['c'];

$r = $conn->query("SELECT COUNT(*) as c FROM borrows WHERE status='borrowed'");
$stats['active_borrows'] = (int)$r->fetch_assoc()['c'];

$r = $conn->query("SELECT COUNT(*) as c FROM borrows WHERE status='overdue'");
$stats['overdue_books'] = (int)$r->fetch_assoc()['c'];

$r = $conn->query("SELECT SUM(fine) as total FROM borrows WHERE fine > 0");
$stats['total_fines'] = round((float)$r->fetch_assoc()['total'], 2);

// Recent activity
$r = $conn->query("SELECT br.*, b.title as book_title, m.name as member_name, b.cover_color
                   FROM borrows br JOIN books b ON br.book_id=b.id JOIN members m ON br.member_id=m.id
                   ORDER BY br.created_at DESC LIMIT 5");
$stats['recent_activity'] = [];
while ($row = $r->fetch_assoc()) $stats['recent_activity'][] = $row;

// Genre distribution
$r = $conn->query("SELECT genre, COUNT(*) as count FROM books GROUP BY genre ORDER BY count DESC");
$stats['genres'] = [];
while ($row = $r->fetch_assoc()) $stats['genres'][] = $row;

// Popular books
$r = $conn->query("SELECT b.title, b.author, b.cover_color, COUNT(br.id) as borrow_count
                   FROM books b LEFT JOIN borrows br ON b.id=br.book_id
                   GROUP BY b.id ORDER BY borrow_count DESC LIMIT 5");
$stats['popular_books'] = [];
while ($row = $r->fetch_assoc()) $stats['popular_books'][] = $row;

echo json_encode($stats);
$conn->close();
?>
