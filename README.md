# Social eLibrary — A Social Network for Book Lovers

**Instagram + Digital Library + Reading Community**, built with the **MERN Stack** (MongoDB, Express.js, React.js JSX, Node.js, Axios, React Router DOM, JWT, bcrypt, and plain CSS with Dark/Light Mode).

## Features

- **Modern Social UI & Dark/Light Mode**
  - CozMeet-inspired 3-column dashboard on the Home Feed (Profile & Shortcuts, Post Composer & Feed, Activity & Suggested Readers).
  - Sleek editorial hero banner on the Explore page with floating stat cards.
  - Complete **Dark Mode & Light Mode** toggle (Sun/Moon icons), system preference detection on first visit, and `localStorage` persistence.
  - Smooth lightweight CSS animations (page transitions, card lifts, image zoom, heart burst on double-click like, skeleton loaders, modal popups, toast alerts).
  - Responsive layout across desktop, tablet, and mobile (with bottom mobile navigation bar).

- **Authentication & Roles**
  - Registration (with duplicate email/username prevention & bcrypt hashing), Login (JWT session), Forgot Password (learning-level reset code flow), and Profile Setup (with avatar & cover upload).
  - Two roles: `member` and `admin`.

- **Member Features**
  - **Home Feed**: Create/edit/delete posts, upload images, tag books, `#hashtags`, like/unlike (duplicate prevented), bookmark, share, inline comments & replies (edit/delete/report), sort (Recent / Popular / Following), load-more pagination.
  - **Explore**: Search books by title/author/genre, filter by genre chips, sort by popularity/rating/newest, curated Trending / Highest-Rated / Recently Added sections, Most Liked Posts, Popular Readers.
  - **Book Details**: Full metadata, borrow/return digital copies, add to favourites & collections, 1–5 star ratings & reviews (one per user, auto-calculated average), helpful upvotes.
  - **Reader Profiles**: Cover banner, avatar, bio, followers/following counts & modal lists, posts, reviews, shelves, and **Reading Achievements** badges (First Book Completed, 5 Books Completed, 10 Books Completed, Reading Streak, Active Reader, Review Contributor).
  - **Reading Collections**: Want to Read, Currently Reading, Completed, Favourite Books.
  - **Community & Polls**: Create polls (2–6 options, duplicate voting prevented, live result bars) & discussions with replies and upvotes.
  - **Notifications**: In-app alerts for likes, comments, replies, follows, and helpful review upvotes with read/unread management.

- **Admin Dashboard**
  - Overview metrics, most popular books, most active members.
  - Book CRUD with cover image upload.
  - Member search and activate/deactivate controls.
  - Content moderation queue for posts, reported comments, and reported reviews.

## Demo Accounts (Seeded)

All seeded accounts use password: `password123`

- **Admin**: `admin@socialelibrary.com` (`@admin_clara`)
- **Member**: `maya@socialelibrary.com` (`@maya.reads`)
- **Member**: `arjun@socialelibrary.com` (`@arjun_pages`)
- **Member**: `elena@socialelibrary.com` (`@elena.writes`)
- **Member**: `leo@socialelibrary.com` (`@leo_chapters`)
- **Member**: `nina@socialelibrary.com` (`@nina.library`)

## Project Structure

```
d:\elib\
├── backend\
│   ├── config\db.js
│   ├── models\          (11 Mongoose models)
│   ├── controllers\     (11 controllers)
│   ├── routes\          (11 route modules)
│   ├── middleware\      (auth, admin, error, upload)
│   ├── utils\           (achievements, notifications)
│   ├── uploads\         (user uploads + generated seed artwork)
│   ├── seed.js
│   ├── server.js
│   ├── .env.example
│   └── package.json
└── frontend\
    ├── index.html
    ├── vite.config.js
    ├── package.json
    └── src\
        ├── components\  (Navbar, Sidebar, PostCard, BookCard, CommentSection, NotificationItem, RatingStars, ThemeToggle, Toast, ConfirmModal, SkeletonCard, Avatar, Icons)
        ├── pages\       (Home, Explore, BookDetails, Profile, Collections, Community, Notifications, AdminDashboard, Login, Register, ForgotPassword, ProfileSetup)
        ├── context\     (AuthContext, ThemeContext, ToastContext)
        ├── services\api.js
        ├── styles\global.css
        ├── utils\format.js
        ├── App.jsx
        └── main.jsx
```

## Setup & Run Instructions

### 1. Prerequisites
- Node.js 18+
- MongoDB running locally on `mongodb://127.0.0.1:27017`

### 2. Backend Setup
```bash
cd backend
cp .env.example .env
npm install
npm run seed
npm run dev
```
The API runs at `http://localhost:5001`.

### 3. Frontend Setup
```bash
cd frontend
npm install
npm run dev
```
The app runs at `http://localhost:5174`.

## API Documentation

### Auth (`/api/auth`)
- `POST /register` — Register member account
- `POST /login` — Authenticate and receive JWT
- `GET /me` — Current session user (Private)
- `POST /forgot-password` — Generate reset code
- `POST /reset-password` — Reset password using code

### Users (`/api/users`)
- `GET /` — List/search readers (`?q=&suggested=true&limit=`)
- `GET /me/stats` — Current user dashboard counts (Private)
- `PUT /profile` — Update profile + upload `avatar` / `coverBanner` (Private)
- `GET /:identifier` — Profile by username or ID

### Books (`/api/books`)
- `GET /` — Search, filter, sort, paginate books
- `GET /explore` — Trending, highest-rated, recently added overview
- `GET /my/borrows` — User borrow records (Private)
- `GET /:id` — Book details, reviews, related posts
- `POST /` — Add book + upload `coverImage` (Admin)
- `PUT /:id` — Update book (Admin)
- `DELETE /:id` — Delete book (Admin)
- `POST /:id/borrow` — Borrow copy (Private)
- `POST /:id/return` — Return copy & mark Completed (Private)

### Posts (`/api/posts`)
- `GET /` — Feed (`?sort=recent|popular|following&page=&limit=&bookId=&userId=`)
- `POST /` — Create post + optional `image` (Private)
- `PUT /:id` — Edit own post (Private)
- `DELETE /:id` — Delete own post / admin (Private)
- `POST /:id/like` — Toggle like (Private)
- `POST /:id/bookmark` — Toggle bookmark (Private)
- `POST /:id/share` — Increment share counter (Private)
- `POST /:id/report` — Report post (Private)

### Comments (`/api/comments`)
- `GET /:postId` — Get comments for post
- `POST /:postId` — Add comment or reply (Private)
- `PUT /:id` — Edit own comment (Private)
- `DELETE /:id` — Delete own comment / admin (Private)
- `POST /:id/report` — Report comment (Private)

### Reviews (`/api/reviews`)
- `GET /book/:bookId` — Reviews for book
- `POST /book/:bookId` — Create/update rating & review (Private)
- `PUT /:id` — Update review (Private)
- `DELETE /:id` — Delete review (Private)
- `POST /:id/upvote` — Toggle helpful upvote (Private)
- `POST /:id/report` — Report review (Private)

### Follows (`/api/follows`)
- `POST /:userId` — Toggle follow/unfollow (Private)
- `GET /:userId/followers` — Followers list
- `GET /:userId/following` — Following list

### Collections (`/api/collections`)
- `GET /` — Grouped user reading shelves (Private)
- `POST /` — Add book to shelf (Private)
- `DELETE /` — Remove book from shelf (Private)

### Community Polls (`/api/polls`)
- `GET /` — List polls & discussions (`?type=poll|discussion`)
- `POST /` — Create poll or discussion (Private)
- `POST /:id/vote` — Vote on option (Private, once per user)
- `POST /:id/upvote` — Toggle upvote (Private)
- `POST /:id/reply` — Add reply (Private)
- `DELETE /:id` — Delete own item / admin (Private)

### Notifications (`/api/notifications`)
- `GET /` — User notifications & unread count (Private)
- `PUT /read-all` — Mark all read (Private)
- `PUT /:id/read` — Mark single read (Private)
- `DELETE /:id` — Delete notification (Private)

### Admin (`/api/admin` — Admin role required)
- `GET /overview` — Dashboard counts, popular books, active members
- `GET /members` — List/search members
- `PUT /members/:id/toggle-status` — Activate/deactivate member
- `GET /moderation` — Posts & reported comments/reviews
- `PUT /dismiss/:type/:id` — Clear report flag
