<?php
require_once 'config.php';

$conn = getConnection();
$method = $_SERVER['REQUEST_METHOD'];
$input = json_decode(file_get_contents('php://input'), true);

switch ($method) {
    case 'GET':
        $search = isset($_GET['search']) ? $conn->real_escape_string($_GET['search']) : '';
        $genre = isset($_GET['genre']) ? $conn->real_escape_string($_GET['genre']) : '';
        $id = isset($_GET['id']) ? (int)$_GET['id'] : 0;

        if ($id) {
            $sql = "SELECT * FROM books WHERE id = $id";
        } else {
            $sql = "SELECT * FROM books WHERE 1=1";
            if ($search) $sql .= " AND (title LIKE '%$search%' OR author LIKE '%$search%' OR isbn LIKE '%$search%')";
            if ($genre) $sql .= " AND genre = '$genre'";
            $sql .= " ORDER BY created_at DESC";
        }

        $result = $conn->query($sql);
        $books = [];
        while ($row = $result->fetch_assoc()) $books[] = $row;
        echo json_encode($books);
        break;

    case 'POST':
        $title = $conn->real_escape_string($input['title'] ?? '');
        $author = $conn->real_escape_string($input['author'] ?? '');
        $isbn = $conn->real_escape_string($input['isbn'] ?? '');
        $genre = $conn->real_escape_string($input['genre'] ?? '');
        $publisher = $conn->real_escape_string($input['publisher'] ?? '');
        $year = (int)($input['year'] ?? 0);
        $copies = (int)($input['total_copies'] ?? 1);
        $desc = $conn->real_escape_string($input['description'] ?? '');
        $color = $conn->real_escape_string($input['cover_color'] ?? '#1a1a2e');

        $sql = "INSERT INTO books (title, author, isbn, genre, publisher, year, total_copies, available_copies, description, cover_color)
                VALUES ('$title','$author','$isbn','$genre','$publisher',$year,$copies,$copies,'$desc','$color')";
        if ($conn->query($sql)) {
            echo json_encode(['success' => true, 'id' => $conn->insert_id]);
        } else {
            echo json_encode(['error' => $conn->error]);
        }
        break;

    case 'PUT':
        $id = (int)($input['id'] ?? 0);
        $title = $conn->real_escape_string($input['title'] ?? '');
        $author = $conn->real_escape_string($input['author'] ?? '');
        $isbn = $conn->real_escape_string($input['isbn'] ?? '');
        $genre = $conn->real_escape_string($input['genre'] ?? '');
        $publisher = $conn->real_escape_string($input['publisher'] ?? '');
        $year = (int)($input['year'] ?? 0);
        $copies = (int)($input['total_copies'] ?? 1);
        $desc = $conn->real_escape_string($input['description'] ?? '');

        $sql = "UPDATE books SET title='$title', author='$author', isbn='$isbn', genre='$genre',
                publisher='$publisher', year=$year, total_copies=$copies, description='$desc'
                WHERE id=$id";
        echo json_encode(['success' => $conn->query($sql), 'error' => $conn->error]);
        break;

    case 'DELETE':
        $id = isset($_GET['id']) ? (int)$_GET['id'] : 0;
        $result = $conn->query("SELECT COUNT(*) as c FROM borrows WHERE book_id=$id AND status='borrowed'");
        $row = $result->fetch_assoc();
        if ($row['c'] > 0) {
            echo json_encode(['error' => 'Cannot delete: book has active borrows']);
        } else {
            $conn->query("DELETE FROM borrows WHERE book_id=$id");
            echo json_encode(['success' => $conn->query("DELETE FROM books WHERE id=$id")]);
        }
        break;
}
$conn->close();
?>
