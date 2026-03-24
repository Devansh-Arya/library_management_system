# LIBRVM — Library Management System

A dark-aesthetic library management system built with HTML, CSS, JavaScript, PHP, and MySQL.

## Features
- 📚 **Books Management** — Add, edit, delete books with cover colors and availability tracking
- 👥 **Members Management** — Manage library members with active/inactive status
- 🔄 **Transactions** — Issue and return books with full history
- ⚠️ **Overdue Tracking** — Automatic fine calculation ($1/day)
- 📊 **Dashboard** — Stats, activity feed, genre chart, popular books

## Setup Instructions

### Requirements
- PHP 7.4+ with MySQLi extension
- MySQL 5.7+ or MariaDB 10+
- A web server (Apache/Nginx) or PHP built-in server

### 1. Database Setup
```sql
-- Import the database schema
mysql -u root -p < database.sql
```
Or open phpMyAdmin and import `database.sql`.

### 2. Configure Database Connection
Edit `api/config.php`:
```php
define('DB_HOST', 'localhost');
define('DB_USER', 'your_username');
define('DB_PASS', 'your_password');
define('DB_NAME', 'library_db');
```

### 3. Deploy Files
Place the entire `library_system/` folder in your web server's root directory.
- Apache: `/var/www/html/library_system/`
- XAMPP: `C:/xampp/htdocs/library_system/`
- MAMP: `/Applications/MAMP/htdocs/library_system/`

### 4. Run with PHP Built-in Server (Quick Test)
```bash
cd library_system
php -S localhost:8000
# Open: http://localhost:8000
```

## File Structure
```
library_system/
├── index.html          # Main frontend
├── style.css           # Dark aesthetic styles
├── app.js              # Frontend JavaScript
├── database.sql        # MySQL schema + sample data
├── README.md           # This file
└── api/
    ├── config.php      # Database configuration
    ├── books.php       # Books CRUD API
    ├── members.php     # Members CRUD API
    ├── borrows.php     # Transactions API
    └── stats.php       # Dashboard statistics API
```

## API Endpoints
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | api/stats.php | Dashboard statistics |
| GET/POST/PUT/DELETE | api/books.php | Books CRUD |
| GET/POST/PUT/DELETE | api/members.php | Members CRUD |
| GET/POST/PUT | api/borrows.php | Transactions |

## Fine Policy
Overdue fines are calculated at **$1.00 per day** past the due date.
The fine is recorded when the book is returned.

## Design
- **Font**: Cinzel (headers) + Rajdhani (body) + Share Tech Mono (data)
- **Theme**: Dark with gold (#c9a84c) and blue (#4c9ac9) accents
- **Responsive**: Works on mobile, tablet, and desktop
