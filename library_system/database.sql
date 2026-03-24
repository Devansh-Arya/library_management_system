-- Library Management System Database
CREATE DATABASE IF NOT EXISTS library_db;
USE library_db;

CREATE TABLE IF NOT EXISTS members (
    id INT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(100) NOT NULL,
    email VARCHAR(100) UNIQUE NOT NULL,
    phone VARCHAR(20),
    address TEXT,
    membership_date DATE DEFAULT (CURRENT_DATE),
    status ENUM('active', 'inactive') DEFAULT 'active',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS books (
    id INT AUTO_INCREMENT PRIMARY KEY,
    title VARCHAR(200) NOT NULL,
    author VARCHAR(100) NOT NULL,
    isbn VARCHAR(20) UNIQUE,
    genre VARCHAR(50),
    publisher VARCHAR(100),
    year INT,
    total_copies INT DEFAULT 1,
    available_copies INT DEFAULT 1,
    description TEXT,
    cover_color VARCHAR(7) DEFAULT '#1a1a2e',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS borrows (
    id INT AUTO_INCREMENT PRIMARY KEY,
    book_id INT NOT NULL,
    member_id INT NOT NULL,
    borrow_date DATE DEFAULT (CURRENT_DATE),
    due_date DATE NOT NULL,
    return_date DATE NULL,
    status ENUM('borrowed', 'returned', 'overdue') DEFAULT 'borrowed',
    fine DECIMAL(10,2) DEFAULT 0.00,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (book_id) REFERENCES books(id),
    FOREIGN KEY (member_id) REFERENCES members(id)
);

-- Sample Data
INSERT INTO members (name, email, phone, address) VALUES
('Alex Morgan', 'alex@example.com', '555-0101', '123 Main St'),
('Jordan Lee', 'jordan@example.com', '555-0102', '456 Oak Ave'),
('Sam Rivera', 'sam@example.com', '555-0103', '789 Pine Rd'),
('Casey Chen', 'casey@example.com', '555-0104', '321 Elm St');

INSERT INTO books (title, author, isbn, genre, publisher, year, total_copies, available_copies, cover_color) VALUES
('Dune', 'Frank Herbert', '978-0441013593', 'Sci-Fi', 'Ace Books', 1965, 3, 2, '#0d1b2a'),
('Neuromancer', 'William Gibson', '978-0441569595', 'Cyberpunk', 'Ace Books', 1984, 2, 2, '#1a0a2e'),
('Foundation', 'Isaac Asimov', '978-0553293357', 'Sci-Fi', 'Bantam', 1951, 4, 3, '#0a1628'),
('1984', 'George Orwell', '978-0451524935', 'Dystopian', 'Signet Classic', 1949, 3, 3, '#1e0a0a'),
('Brave New World', 'Aldous Huxley', '978-0060850524', 'Dystopian', 'Harper Perennial', 1932, 2, 2, '#0a1a0a'),
('The Dark Tower', 'Stephen King', '978-0451211965', 'Fantasy', 'Signet', 1982, 2, 1, '#1a1a0a'),
('Snow Crash', 'Neal Stephenson', '978-0553380958', 'Cyberpunk', 'Bantam', 1992, 3, 3, '#0d0d1e'),
('Fahrenheit 451', 'Ray Bradbury', '978-1451673319', 'Dystopian', 'Simon & Schuster', 1953, 2, 2, '#2a0a0a');

INSERT INTO borrows (book_id, member_id, borrow_date, due_date, status) VALUES
(1, 1, CURDATE() - INTERVAL 5 DAY, CURDATE() + INTERVAL 9 DAY, 'borrowed'),
(6, 2, CURDATE() - INTERVAL 20 DAY, CURDATE() - INTERVAL 6 DAY, 'overdue'),
(3, 3, CURDATE() - INTERVAL 10 DAY, CURDATE() + INTERVAL 4 DAY, 'borrowed');
