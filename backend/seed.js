const fs = require('fs');
const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '.env') });
const mongoose = require('mongoose');
const connectDB = require('./config/db');
const User = require('./models/User');
const Book = require('./models/Book');
const Post = require('./models/Post');
const Comment = require('./models/Comment');
const Review = require('./models/Review');
const Follow = require('./models/Follow');
const Collection = require('./models/Collection');
const Poll = require('./models/Poll');
const Notification = require('./models/Notification');
const Achievement = require('./models/Achievement');
const Borrow = require('./models/Borrow');
const { evaluateAchievements } = require('./utils/achievements');

const seedDir = path.join(__dirname, 'uploads', 'seed');
fs.mkdirSync(seedDir, { recursive: true });

function escapeXml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function generateBookCover(filename, title, author, genre, c1, c2, accent) {
  const words = title.split(' ');
  const lines = [];
  let current = '';
  for (const w of words) {
    if ((current + ' ' + w).trim().length > 14 && current) {
      lines.push(current.trim());
      current = w;
    } else {
      current = (current + ' ' + w).trim();
    }
  }
  if (current) lines.push(current);

  const titleSvg = lines
    .slice(0, 4)
    .map(
      (line, idx) =>
        `<text x="36" y="${155 + idx * 42}" font-family="Georgia, 'Times New Roman', serif" font-size="34" font-weight="700" fill="#ffffff" letter-spacing="-0.5">${escapeXml(
          line
        )}</text>`
    )
    .join('\n');

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 360 520" width="360" height="520">
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="${c1}"/>
      <stop offset="100%" stop-color="${c2}"/>
    </linearGradient>
    <radialGradient id="glow" cx="80%" cy="22%" r="60%">
      <stop offset="0%" stop-color="${accent}" stop-opacity="0.45"/>
      <stop offset="100%" stop-color="${accent}" stop-opacity="0"/>
    </radialGradient>
  </defs>
  <rect width="360" height="520" fill="url(#bg)"/>
  <rect width="360" height="520" fill="url(#glow)"/>
  <circle cx="290" cy="400" r="140" fill="${accent}" fill-opacity="0.16"/>
  <circle cx="70" cy="80" r="90" fill="#ffffff" fill-opacity="0.06"/>
  <path d="M0 360 Q180 310 360 390 L360 520 L0 520 Z" fill="#000000" fill-opacity="0.22"/>
  <rect x="24" y="24" width="312" height="472" rx="14" fill="none" stroke="#ffffff" stroke-opacity="0.18" stroke-width="1.5"/>
  <rect x="36" y="48" width="${Math.min(genre.length * 10 + 28, 220)}" height="28" rx="14" fill="#ffffff" fill-opacity="0.16"/>
  <text x="50" y="67" font-family="Inter, Arial, sans-serif" font-size="11" font-weight="600" fill="#f8fafc" letter-spacing="1.4">${escapeXml(
    genre.toUpperCase()
  )}</text>
  ${titleSvg}
  <line x1="36" y1="${175 + Math.min(lines.length, 4) * 42}" x2="96" y2="${175 + Math.min(lines.length, 4) * 42}" stroke="${accent}" stroke-width="3" stroke-linecap="round"/>
  <text x="36" y="446" font-family="Inter, Arial, sans-serif" font-size="14" fill="#e2e8f0" letter-spacing="0.4">BY ${escapeXml(
    author.toUpperCase()
  )}</text>
  <text x="36" y="472" font-family="Inter, Arial, sans-serif" font-size="10" fill="#cbd5e1" fill-opacity="0.7" letter-spacing="2">SOCIAL ELIBRARY EDITION</text>
</svg>`;

  fs.writeFileSync(path.join(seedDir, filename), svg, 'utf8');
  return `/uploads/seed/${filename}`;
}

function generatePostArt(filename, title, subtitle, c1, c2, c3, motif = 'circles') {
  let shapes = '';
  if (motif === 'circles') {
    shapes = `
      <circle cx="620" cy="120" r="170" fill="${c3}" fill-opacity="0.32"/>
      <circle cx="160" cy="380" r="140" fill="#ffffff" fill-opacity="0.08"/>
      <circle cx="520" cy="310" r="95" fill="none" stroke="#ffffff" stroke-opacity="0.22" stroke-width="2"/>
      <rect x="440" y="130" width="180" height="240" rx="14" fill="#0f172a" fill-opacity="0.42" stroke="#ffffff" stroke-opacity="0.25" transform="rotate(-6 530 250)"/>
      <rect x="485" y="155" width="160" height="215" rx="12" fill="${c3}" fill-opacity="0.35" stroke="#ffffff" stroke-opacity="0.4" transform="rotate(5 565 262)"/>
    `;
  } else if (motif === 'waves') {
    shapes = `
      <path d="M0 310 C180 210 340 410 560 280 C680 210 760 260 800 240 L800 480 L0 480 Z" fill="${c3}" fill-opacity="0.28"/>
      <path d="M0 370 C220 290 420 440 800 320 L800 480 L0 480 Z" fill="#000000" fill-opacity="0.25"/>
      <circle cx="630" cy="140" r="68" fill="#fef3c7" fill-opacity="0.85"/>
    `;
  } else {
    shapes = `
      <rect x="490" y="90" width="210" height="300" rx="18" fill="#ffffff" fill-opacity="0.1" stroke="#ffffff" stroke-opacity="0.22"/>
      <rect x="520" y="125" width="150" height="12" rx="6" fill="${c3}" fill-opacity="0.85"/>
      <rect x="520" y="155" width="120" height="10" rx="5" fill="#ffffff" fill-opacity="0.45"/>
      <rect x="520" y="180" width="140" height="10" rx="5" fill="#ffffff" fill-opacity="0.35"/>
      <rect x="520" y="218" width="100" height="10" rx="5" fill="#ffffff" fill-opacity="0.3"/>
      <circle cx="140" cy="110" r="120" fill="${c3}" fill-opacity="0.22"/>
    `;
  }

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 480" width="800" height="480">
  <defs>
    <linearGradient id="pbg" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="${c1}"/>
      <stop offset="100%" stop-color="${c2}"/>
    </linearGradient>
  </defs>
  <rect width="800" height="480" fill="url(#pbg)"/>
  ${shapes}
  <rect x="48" y="122" width="110" height="28" rx="14" fill="#ffffff" fill-opacity="0.18"/>
  <text x="64" y="141" font-family="Inter, Arial, sans-serif" font-size="11" font-weight="700" fill="#ffffff" letter-spacing="1.2">BOOK NOTE</text>
  <text x="48" y="212" font-family="Georgia, 'Times New Roman', serif" font-size="40" font-weight="700" fill="#ffffff">${escapeXml(
    title
  )}</text>
  <text x="48" y="256" font-family="Inter, Arial, sans-serif" font-size="19" fill="#e2e8f0" fill-opacity="0.92">${escapeXml(
    subtitle
  )}</text>
  <line x1="48" y1="296" x2="130" y2="296" stroke="${c3}" stroke-width="4" stroke-linecap="round"/>
  <text x="48" y="390" font-family="Inter, Arial, sans-serif" font-size="13" fill="#e2e8f0" fill-opacity="0.75" letter-spacing="1.5">CURATED ON SOCIAL ELIBRARY</text>
</svg>`;

  fs.writeFileSync(path.join(seedDir, filename), svg, 'utf8');
  return `/uploads/seed/${filename}`;
}

function generateBanner(filename, c1, c2, c3) {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 220" width="800" height="220">
  <defs>
    <linearGradient id="bn" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="${c1}"/>
      <stop offset="60%" stop-color="${c2}"/>
      <stop offset="100%" stop-color="${c3}"/>
    </linearGradient>
  </defs>
  <rect width="800" height="220" fill="url(#bn)"/>
  <circle cx="690" cy="40" r="140" fill="#ffffff" fill-opacity="0.1"/>
  <circle cx="120" cy="210" r="130" fill="#000000" fill-opacity="0.12"/>
  <path d="M0 160 Q220 90 420 155 T800 120 L800 220 L0 220 Z" fill="#ffffff" fill-opacity="0.06"/>
</svg>`;
  fs.writeFileSync(path.join(seedDir, filename), svg, 'utf8');
  return `/uploads/seed/${filename}`;
}

function generateAvatar(filename, initials, c1, c2) {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 180 180" width="180" height="180">
  <defs>
    <linearGradient id="av" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="${c1}"/>
      <stop offset="100%" stop-color="${c2}"/>
    </linearGradient>
  </defs>
  <rect width="180" height="180" rx="90" fill="url(#av)"/>
  <circle cx="140" cy="36" r="54" fill="#ffffff" fill-opacity="0.12"/>
  <text x="90" y="106" text-anchor="middle" font-family="Inter, Arial, sans-serif" font-size="60" font-weight="700" fill="#ffffff">${escapeXml(
    initials
  )}</text>
</svg>`;
  fs.writeFileSync(path.join(seedDir, filename), svg, 'utf8');
  return `/uploads/seed/${filename}`;
}

async function seed() {
  await connectDB();

  console.log('Clearing existing collections...');
  await Promise.all([
    User.deleteMany({}),
    Book.deleteMany({}),
    Post.deleteMany({}),
    Comment.deleteMany({}),
    Review.deleteMany({}),
    Follow.deleteMany({}),
    Collection.deleteMany({}),
    Poll.deleteMany({}),
    Notification.deleteMany({}),
    Achievement.deleteMany({}),
    Borrow.deleteMany({}),
  ]);

  console.log('Generating local SVG artwork assets...');
  const banners = [
    generateBanner('banner-navy.svg', '#0f2544', '#1d4ed8', '#38bdf8'),
    generateBanner('banner-indigo.svg', '#1e1b4b', '#3b82f6', '#818cf8'),
    generateBanner('banner-teal.svg', '#0f2933', '#0e7490', '#2dd4bf'),
    generateBanner('banner-sunset.svg', '#1f2937', '#4f46e5', '#f472b6'),
    generateBanner('banner-slate.svg', '#0f172a', '#334155', '#60a5fa'),
    generateBanner('banner-emerald.svg', '#064e3b', '#0d9488', '#34d399'),
  ];

  const usersData = [
    {
      fullName: 'Clara Vance',
      username: 'admin_clara',
      email: 'admin@socialelibrary.com',
      password: 'password123',
      role: 'admin',
      avatar: generateAvatar('av-clara.svg', 'CV', '#0f2544', '#2563eb'),
      coverBanner: banners[0],
      bio: 'Head Curator at Social eLibrary. Passionate about modern classics, literary fiction, and welcoming book clubs.',
      favouriteGenre: 'Classics',
      readingStreak: 14,
      profileSetupComplete: true,
    },
    {
      fullName: 'Maya Lin',
      username: 'maya.reads',
      email: 'maya@socialelibrary.com',
      password: 'password123',
      role: 'member',
      avatar: generateAvatar('av-maya.svg', 'ML', '#2563eb', '#7c3aed'),
      coverBanner: banners[1],
      bio: 'Annotating sci-fi paperbacks with a cup of oolong tea. Always looking for my next 5-star read!',
      favouriteGenre: 'Sci-Fi',
      readingStreak: 9,
      profileSetupComplete: true,
    },
    {
      fullName: 'Arjun Mehta',
      username: 'arjun_pages',
      email: 'arjun@socialelibrary.com',
      password: 'password123',
      role: 'member',
      avatar: generateAvatar('av-arjun.svg', 'AM', '#0f766e', '#2563eb'),
      coverBanner: banners[2],
      bio: 'Deep-dive reader of history, biographies, and behavioral psychology. Sharing weekly notes & highlights.',
      favouriteGenre: 'Non-Fiction',
      readingStreak: 5,
      profileSetupComplete: true,
    },
    {
      fullName: 'Elena Rostova',
      username: 'elena.writes',
      email: 'elena@socialelibrary.com',
      password: 'password123',
      role: 'member',
      avatar: generateAvatar('av-elena.svg', 'ER', '#4f46e5', '#ec4899'),
      coverBanner: banners[3],
      bio: 'Fantasy worldbuilder and slow-burn mystery enthusiast. 42 books planned for this year.',
      favouriteGenre: 'Fantasy',
      readingStreak: 4,
      profileSetupComplete: true,
    },
    {
      fullName: 'Leo Carter',
      username: 'leo_chapters',
      email: 'leo@socialelibrary.com',
      password: 'password123',
      role: 'member',
      avatar: generateAvatar('av-leo.svg', 'LC', '#1e293b', '#3b82f6'),
      coverBanner: banners[4],
      bio: 'Cozy mysteries, noir detectives, and rainy Sunday library visits.',
      favouriteGenre: 'Mystery',
      readingStreak: 3,
      profileSetupComplete: true,
    },
    {
      fullName: 'Nina Brooks',
      username: 'nina.library',
      email: 'nina@socialelibrary.com',
      password: 'password123',
      role: 'member',
      avatar: generateAvatar('av-nina.svg', 'NB', '#047857', '#06b6d4'),
      coverBanner: banners[5],
      bio: 'Romance & contemporary fiction reviewer. Curating mood-based reading shelves.',
      favouriteGenre: 'Romance',
      readingStreak: 6,
      profileSetupComplete: true,
    },
  ];

  const users = [];
  for (const data of usersData) {
    users.push(await User.create(data));
  }
  const [admin, maya, arjun, elena, leo, nina] = users;

  const booksData = [
    {
      title: 'The Midnight Archive',
      author: 'Julian Mercer',
      genre: 'Mystery',
      isbn: '978-1-4028-9462-1',
      publishedYear: 2024,
      pages: 384,
      totalCopies: 8,
      availableCopies: 6,
      borrowCount: 42,
      coverImage: generateBookCover('cov-midnight.svg', 'The Midnight Archive', 'Julian Mercer', 'Mystery', '#0f172a', '#1e3a8a', '#38bdf8'),
      description: 'When a young archivist discovers an unlisted reading room beneath an old coastal library, she uncovers century-old marginalia pointing to a disappearance that shaped the city.',
      addedBy: admin._id,
    },
    {
      title: 'Orbital Gardens',
      author: 'Sora Takahashi',
      genre: 'Sci-Fi',
      isbn: '978-0-5931-3520-4',
      publishedYear: 2025,
      pages: 412,
      totalCopies: 10,
      availableCopies: 7,
      borrowCount: 58,
      coverImage: generateBookCover('cov-orbital.svg', 'Orbital Gardens', 'Sora Takahashi', 'Sci-Fi', '#0b192c', '#2563eb', '#22d3ee'),
      description: 'Aboard the last botanical station drifting between Earth and Europa, two reluctant engineers race to preserve a seed vault that remembers human history.',
      addedBy: admin._id,
    },
    {
      title: 'Echoes of Winter',
      author: 'Maren Lindqvist',
      genre: 'Fantasy',
      isbn: '978-0-3164-9821-7',
      publishedYear: 2023,
      pages: 496,
      totalCopies: 6,
      availableCopies: 4,
      borrowCount: 37,
      coverImage: generateBookCover('cov-winter.svg', 'Echoes of Winter', 'Maren Lindqvist', 'Fantasy', '#1e1b4b', '#4338ca', '#a78bfa'),
      description: 'In a kingdom where seasons are forged by glassblowers, an apprentice crafts a lantern capable of holding the warmth of forgotten summers.',
      addedBy: admin._id,
    },
    {
      title: 'Quiet Habits',
      author: 'Dr. Samuel Okafor',
      genre: 'Psychology',
      isbn: '978-0-7352-1129-2',
      publishedYear: 2022,
      pages: 298,
      totalCopies: 9,
      availableCopies: 6,
      borrowCount: 64,
      coverImage: generateBookCover('cov-habits.svg', 'Quiet Habits', 'Samuel Okafor', 'Psychology', '#0f2933', '#0e7490', '#2dd4bf'),
      description: 'A practical, research-backed guide to reclaiming attention, building calm morning routines, and reading more deeply in a distracted digital world.',
      addedBy: admin._id,
    },
    {
      title: 'Letters to Harbour Street',
      author: 'Hannah Delaney',
      genre: 'Romance',
      isbn: '978-1-2502-7192-3',
      publishedYear: 2024,
      pages: 336,
      totalCopies: 7,
      availableCopies: 5,
      borrowCount: 49,
      coverImage: generateBookCover('cov-harbour.svg', 'Letters to Harbour Street', 'Hannah Delaney', 'Romance', '#311b4f', '#be185d', '#f9a8d4'),
      description: 'Two secondhand booksellers trade anonymous notes tucked inside classic novels until a sudden storm brings their rival shops under one roof.',
      addedBy: admin._id,
    },
    {
      title: 'The Silk Cartographer',
      author: 'Rohan Kulkarni',
      genre: 'Historical',
      isbn: '978-0-1431-2854-0',
      publishedYear: 2021,
      pages: 428,
      totalCopies: 5,
      availableCopies: 3,
      borrowCount: 31,
      coverImage: generateBookCover('cov-silk.svg', 'The Silk Cartographer', 'Rohan Kulkarni', 'Historical', '#1c1917', '#b45309', '#fbbf24'),
      description: 'Spanning desert observatories and monsoon ports, this sweeping tale follows a mapmaker charting the hidden sea routes of the seventeenth century.',
      addedBy: admin._id,
    },
    {
      title: 'Glasslight Chronicles',
      author: 'Arthur Pendelton',
      genre: 'Classics',
      isbn: '978-0-4515-2493-5',
      publishedYear: 1968,
      pages: 364,
      totalCopies: 10,
      availableCopies: 9,
      borrowCount: 28,
      coverImage: generateBookCover('cov-glasslight.svg', 'Glasslight Chronicles', 'Arthur Pendelton', 'Classics', '#172554', '#334155', '#93c5fd'),
      description: 'A luminous mid-century novel tracing the intertwined lives of lighthouse keepers, poets, and ferrymen along a fog-drenched archipelago.',
      addedBy: admin._id,
    },
    {
      title: 'Algorithms of Craft',
      author: 'Nadia Haddad',
      genre: 'Non-Fiction',
      isbn: '978-1-4919-5035-7',
      publishedYear: 2024,
      pages: 318,
      totalCopies: 6,
      availableCopies: 5,
      borrowCount: 35,
      coverImage: generateBookCover('cov-craft.svg', 'Algorithms of Craft', 'Nadia Haddad', 'Non-Fiction', '#0f172a', '#0f766e', '#5eead4'),
      description: 'How architects, typographers, watchmakers, and software engineers balance precision with intuition to create timeless work.',
      addedBy: admin._id,
    },
    {
      title: 'The Saltwater Detective',
      author: 'Caleb Dawson',
      genre: 'Mystery',
      isbn: '978-0-0628-3411-9',
      publishedYear: 2023,
      pages: 352,
      totalCopies: 6,
      availableCopies: 5,
      borrowCount: 26,
      coverImage: generateBookCover('cov-saltwater.svg', 'The Saltwater Detective', 'Caleb Dawson', 'Mystery', '#0c4a6e', '#1e293b', '#38bdf8'),
      description: 'Retired harbormaster Eli Vance returns to investigate a vanishing sailboat whose logbook ends mid-sentence.',
      addedBy: admin._id,
    },
    {
      title: 'Starbound Almanac',
      author: 'Priya Nair',
      genre: 'Sci-Fi',
      isbn: '978-0-3855-4418-2',
      publishedYear: 2025,
      pages: 448,
      totalCopies: 7,
      availableCopies: 4,
      borrowCount: 44,
      coverImage: generateBookCover('cov-starbound.svg', 'Starbound Almanac', 'Priya Nair', 'Sci-Fi', '#111827', '#1d4ed8', '#60a5fa'),
      description: 'Told through recovered radio logs and star charts, a crew journeys beyond the Kuiper Belt chasing a repeating musical signal.',
      addedBy: admin._id,
    },
    {
      title: 'A Biography of Light',
      author: 'Thomas Reid',
      genre: 'Biography',
      isbn: '978-0-3933-5122-4',
      publishedYear: 2022,
      pages: 404,
      totalCopies: 5,
      availableCopies: 4,
      borrowCount: 22,
      coverImage: generateBookCover('cov-bio.svg', 'A Biography of Light', 'Thomas Reid', 'Biography', '#1e293b', '#475569', '#fde047'),
      description: 'An intimate portrait of the astronomers, lens-makers, and dreamers who revealed the invisible spectrum shaping our universe.',
      addedBy: admin._id,
    },
    {
      title: 'Emberwood Tales',
      author: 'Clara Osei',
      genre: 'Fantasy',
      isbn: '978-1-2508-2910-4',
      publishedYear: 2024,
      pages: 390,
      totalCopies: 8,
      availableCopies: 6,
      borrowCount: 51,
      coverImage: generateBookCover('cov-ember.svg', 'Emberwood Tales', 'Clara Osei', 'Fantasy', '#1f2937', '#7c2d12', '#fb923c'),
      description: 'Deep inside a forest illuminated by ember-bearing trees, a young herbalist bargains with the council of owls to save her village library.',
      addedBy: admin._id,
    },
  ];

  const books = await Book.insertMany(booksData);

  // Follows graph
  const followPairs = [
    [maya, arjun], [maya, elena], [maya, admin], [maya, nina],
    [arjun, maya], [arjun, leo], [arjun, admin],
    [elena, maya], [elena, nina], [elena, admin],
    [leo, arjun], [leo, elena],
    [nina, maya], [nina, elena], [nina, leo],
    [admin, maya], [admin, arjun],
  ];
  await Follow.insertMany(followPairs.map(([follower, following]) => ({ follower: follower._id, following: following._id })));

  // Reviews
  const reviewSeed = [
    [books[0], maya, 5, 'Unputdownable coastal mystery', 'The atmosphere of the hidden reading room felt so vivid I finished it in two rainy evenings.'],
    [books[0], leo, 4, 'Atmospheric slow burn', 'Loved the archival clues and layered characters. The pacing dips briefly in the middle, but the finale delivers.'],
    [books[1], maya, 5, 'Best sci-fi I read all year', 'Orbital Gardens balances hard botanical science with genuine emotional warmth. Truly unforgettable.'],
    [books[1], elena, 5, 'Poetic worldbuilding', 'Every chapter feels like floating quietly past a greenhouse window overlooking Saturn.'],
    [books[1], arjun, 4, 'Thoughtful and humane', 'Refreshing optimistic science fiction without losing tension.'],
    [books[2], elena, 5, 'Pure winter magic', 'The glassblowing magic system is inventive and deeply tied to grief and memory.'],
    [books[2], nina, 4, 'Cozy yet poignant', 'Ideal fireside read with a mug of spiced cider.'],
    [books[3], arjun, 5, 'Finally rebuilt my reading habit', 'Chapter four on evening digital sunsets alone helped me double the books I finish each month.'],
    [books[3], admin, 5, 'Grounded and encouraging', 'No preachy hustle talk — just gentle, evidence-based ideas that stick.'],
    [books[4], nina, 5, 'A love letter to bookshops', 'The epistolary exchanges between the two leads made me smile on every single page.'],
    [books[4], elena, 4, 'Charming enemies-to-friends', 'Soft, comforting, and full of classic novel references.'],
    [books[5], arjun, 5, 'Rich historical immersion', 'You can practically smell the cardamom and parchment in every harbor scene.'],
    [books[6], admin, 5, 'A timeless classic', 'Re-reading this ten years later revealed entirely new layers of kindness and melancholy.'],
    [books[7], arjun, 4, 'Crisp reflections on craft', 'Great bridge between creative artistry and systematic thinking.'],
    [books[9], maya, 5, 'Wonder-filled deep space mystery', 'The radio log structure keeps you flipping pages well past midnight.'],
    [books[11], elena, 5, 'Lush folklore and heart', 'Emberwood feels alive from the very first sentence. Instant favourite!'],
    [books[11], nina, 5, 'Magical library fantasy', 'Give me enchanted forests and stubborn librarians any day.'],
  ];

  for (const [book, user, rating, title, comment] of reviewSeed) {
    const upvotes = [admin._id];
    if (user._id.toString() !== maya._id.toString()) upvotes.push(maya._id);
    await Review.create({
      book: book._id,
      user: user._id,
      rating,
      title,
      comment,
      upvotes,
    });
  }

  // Update average ratings on books
  for (const b of books) {
    const stats = await Review.aggregate([
      { $match: { book: b._id } },
      { $group: { _id: '$book', avg: { $avg: '$rating' }, count: { $sum: 1 } } },
    ]);
    if (stats.length) {
      b.averageRating = Math.round(stats[0].avg * 10) / 10;
      b.ratingsCount = stats[0].count;
      b.reviewsCount = stats[0].count;
      await b.save();
    }
  }

  // Reading Collections
  const collectionsData = [
    [maya, books[1], 'Completed'],
    [maya, books[0], 'Completed'],
    [maya, books[9], 'Completed'],
    [maya, books[3], 'Completed'],
    [maya, books[6], 'Completed'],
    [maya, books[11], 'Currently Reading'],
    [maya, books[5], 'Want to Read'],
    [maya, books[1], 'Favourite Books'],
    [maya, books[0], 'Favourite Books'],
    [arjun, books[3], 'Completed'],
    [arjun, books[5], 'Completed'],
    [arjun, books[7], 'Currently Reading'],
    [arjun, books[10], 'Want to Read'],
    [arjun, books[3], 'Favourite Books'],
    [elena, books[2], 'Completed'],
    [elena, books[11], 'Completed'],
    [elena, books[4], 'Currently Reading'],
    [elena, books[11], 'Favourite Books'],
    [nina, books[4], 'Completed'],
    [nina, books[11], 'Completed'],
    [nina, books[0], 'Want to Read'],
    [nina, books[4], 'Favourite Books'],
    [leo, books[0], 'Completed'],
    [leo, books[8], 'Currently Reading'],
    [admin, books[6], 'Completed'],
    [admin, books[3], 'Completed'],
    [admin, books[1], 'Favourite Books'],
  ];
  await Collection.insertMany(
    collectionsData.map(([user, book, category]) => ({ user: user._id, book: book._id, category }))
  );

  // Active Borrows
  await Borrow.insertMany([
    { user: maya._id, book: books[11]._id, status: 'borrowed' },
    { user: arjun._id, book: books[7]._id, status: 'borrowed' },
    { user: leo._id, book: books[8]._id, status: 'borrowed' },
  ]);

  // Social Feed Posts
  const postsData = [
    {
      user: maya._id,
      book: books[1]._id,
      caption: 'Just finished Orbital Gardens and I am genuinely speechless. Quiet, hopeful sci-fi about memory, seed vaults, and what we carry forward into the stars. #scifi #bookreview #fiveStars #readingcommunity',
      image: generatePostArt('post-orbital.svg', 'Orbital Gardens', 'Five stars — luminous hopeful sci-fi', '#0b192c', '#1d4ed8', '#38bdf8', 'circles'),
      tags: ['scifi', 'bookreview', 'fivestars', 'readingcommunity'],
      likes: [admin._id, arjun._id, elena._id, leo._id, nina._id],
      bookmarks: [arjun._id, elena._id],
      sharesCount: 7,
      createdAt: new Date(Date.now() - 1000 * 60 * 35),
    },
    {
      user: arjun._id,
      book: books[3]._id,
      caption: 'Switched my last 30 minutes of scrolling to physical pages after reading Quiet Habits. Day 18 streak and my evenings feel so much calmer! #habits #nonfiction #readingstreak',
      image: generatePostArt('post-habits.svg', 'Quiet Habits', 'Notes on calm attention & deep reading', '#0f2933', '#0e7490', '#2dd4bf', 'grid'),
      tags: ['habits', 'nonfiction', 'readingstreak'],
      likes: [admin._id, maya._id, nina._id],
      bookmarks: [maya._id, leo._id],
      sharesCount: 4,
      createdAt: new Date(Date.now() - 1000 * 60 * 140),
    },
    {
      user: elena._id,
      book: books[11]._id,
      caption: 'Cozy rainy afternoon companion: Emberwood Tales + cinnamon tea. Nothing beats enchanted forest libraries and stubborn protagonists! #fantasy #bookstagram #cozyread',
      image: generatePostArt('post-ember.svg', 'Emberwood Tales', 'Enchanted forests & midnight bookshelves', '#1f2937', '#9a3412', '#fb923c', 'waves'),
      tags: ['fantasy', 'bookstagram', 'cozyread'],
      likes: [maya._id, nina._id, admin._id, leo._id],
      bookmarks: [nina._id],
      sharesCount: 5,
      createdAt: new Date(Date.now() - 1000 * 60 * 60 * 6),
    },
    {
      user: nina._id,
      book: books[4]._id,
      caption: 'If you adore rival bookshops and handwritten notes tucked inside paperbacks, bump Letters to Harbour Street straight to the top of your Want to Read shelf! #romance #bookrecs #booklovers',
      image: generatePostArt('post-harbour.svg', 'Harbour Street', 'Anonymous letters between rival bookshops', '#2e1065', '#be185d', '#f9a8d4', 'circles'),
      tags: ['romance', 'bookrecs', 'booklovers'],
      likes: [elena._id, maya._id, admin._id],
      bookmarks: [elena._id],
      sharesCount: 3,
      createdAt: new Date(Date.now() - 1000 * 60 * 60 * 15),
    },
    {
      user: leo._id,
      book: books[0]._id,
      caption: 'Halfway through The Midnight Archive and my notebook is covered in red-herring theories. Anyone else caught the clue about the third brass key? #mystery #bookclub #whodunit',
      image: generatePostArt('post-midnight.svg', 'The Midnight Archive', 'Clues, coastal fog & unlisted rooms', '#0f172a', '#1e3a8a', '#60a5fa', 'grid'),
      tags: ['mystery', 'bookclub', 'whodunit'],
      likes: [maya._id, arjun._id],
      bookmarks: [maya._id],
      sharesCount: 2,
      createdAt: new Date(Date.now() - 1000 * 60 * 60 * 24),
    },
    {
      user: admin._id,
      book: books[6]._id,
      caption: 'Welcome to this week on Social eLibrary! Our featured classic spotlight is Glasslight Chronicles. Cast your vote in the Community tab for next month\'s group read! #socialelibrary #classics #community',
      image: generatePostArt('post-classic.svg', 'Glasslight Chronicles', 'Monthly community spotlight read', '#0f172a', '#334155', '#93c5fd', 'waves'),
      tags: ['socialelibrary', 'classics', 'community'],
      likes: [maya._id, arjun._id, elena._id, leo._id, nina._id],
      bookmarks: [maya._id, arjun._id, nina._id],
      sharesCount: 9,
      createdAt: new Date(Date.now() - 1000 * 60 * 60 * 32),
    },
    {
      user: maya._id,
      book: books[9]._id,
      caption: 'Weekend TBR check: diving into Starbound Almanac next! Radio logs in deep space are my absolute weakness. Drop your current weekend read below! #tbr #scifi #currentlyreading',
      image: generatePostArt('post-starbound.svg', 'Starbound Almanac', 'Recovered logs beyond the Kuiper Belt', '#111827', '#1e40af', '#60a5fa', 'circles'),
      tags: ['tbr', 'scifi', 'currentlyreading'],
      likes: [elena._id, arjun._id, admin._id],
      bookmarks: [],
      sharesCount: 1,
      createdAt: new Date(Date.now() - 1000 * 60 * 60 * 48),
    },
    {
      user: maya._id,
      book: books[5]._id,
      caption: 'Quick tip for new members: organize your shelf using Want to Read, Currently Reading, and Completed to unlock reading badges on your profile! #tips #readinggoals',
      image: '',
      tags: ['tips', 'readinggoals'],
      likes: [arjun._id, nina._id],
      bookmarks: [],
      sharesCount: 1,
      createdAt: new Date(Date.now() - 1000 * 60 * 60 * 60),
    },
  ];

  const posts = await Post.insertMany(postsData);

  // Comments + replies
  const c1 = await Comment.create({
    post: posts[0]._id,
    user: elena._id,
    text: 'Adding this straight to my Want to Read list! Your enthusiasm sold me immediately.',
  });
  await Comment.create({
    post: posts[0]._id,
    user: maya._id,
    parentComment: c1._id,
    text: 'You are going to adore chapter seven — keep tissues nearby!',
  });
  await Comment.create({
    post: posts[0]._id,
    user: arjun._id,
    text: 'Just finished it yesterday and agreed 100% — such a warm and inventive take on space exploration.',
  });
  await Comment.create({
    post: posts[1]._id,
    user: maya._id,
    text: 'Evening reading changed everything for my sleep too. Congrats on the streak!',
  });
  await Comment.create({
    post: posts[2]._id,
    user: nina._id,
    text: 'The council of owls scenes are my favourite part of the whole book.',
  });
  await Comment.create({
    post: posts[4]._id,
    user: admin._id,
    text: 'No spoilers — wait until you reach page 290!',
  });

  // Update comment counts
  for (const p of posts) {
    p.commentsCount = await Comment.countDocuments({ post: p._id });
    await p.save();
  }

  // Community Polls & Discussions
  await Poll.insertMany([
    {
      creator: admin._id,
      type: 'poll',
      question: 'Which book should we pick for next month\'s Community Read?',
      description: 'Cast your vote before Sunday! We will host a spoiler-friendly discussion thread for the winner.',
      tags: ['monthlyread', 'bookclub'],
      options: [
        { text: 'The Midnight Archive — Julian Mercer', votes: [maya._id, leo._id, admin._id] },
        { text: 'Orbital Gardens — Sora Takahashi', votes: [arjun._id, elena._id] },
        { text: 'Emberwood Tales — Clara Osei', votes: [nina._id] },
        { text: 'The Silk Cartographer — Rohan Kulkarni', votes: [] },
      ],
      upvotes: [maya._id, arjun._id, elena._id, nina._id],
      replies: [
        { user: maya._id, text: 'Rooting for The Midnight Archive since so many of us are in the mood for mystery!' },
        { user: elena._id, text: 'Honestly excited to read whichever wins!' },
      ],
    },
    {
      creator: maya._id,
      type: 'poll',
      question: 'Which genre do you reach for on a rainy Sunday?',
      description: 'Curious what everyone\'s ultimate comfort genre looks like.',
      tags: ['genres', 'poll'],
      options: [
        { text: 'Cozy Mystery & Thrillers', votes: [leo._id, admin._id] },
        { text: 'Sci-Fi & Speculative Worlds', votes: [maya._id] },
        { text: 'High Fantasy & Folklore', votes: [elena._id, nina._id] },
        { text: 'Non-Fiction & Essays', votes: [arjun._id] },
      ],
      upvotes: [elena._id, leo._id],
      replies: [],
    },
    {
      creator: arjun._id,
      type: 'discussion',
      question: 'Do you annotate directly in books or keep a separate reading journal?',
      description: 'I switched to sticky tabs and a dedicated notebook last year, but I miss seeing pencil underlines when I revisit a favourite chapter. What is your system?',
      tags: ['readinghabits', 'discussion'],
      upvotes: [maya._id, elena._id, admin._id, nina._id],
      replies: [
        { user: nina._id, text: 'Translucent color-coded tabs! One color for quotes, one for favorite scenes, and one for plot twists.' },
        { user: admin._id, text: 'Digital highlights on eBooks and soft pencil underlines in my own paperbacks.' },
      ],
    },
    {
      creator: elena._id,
      type: 'discussion',
      question: 'Share a single opening line from a book that hooked you immediately!',
      description: 'Drop the line and the book title below — bonus points for underrated gems.',
      tags: ['quotes', 'bookrecs'],
      upvotes: [maya._id, leo._id],
      replies: [
        { user: leo._id, text: '"The harbour bell rang three times before dawn, though no ship had arrived since October." — The Saltwater Detective' },
      ],
    },
  ]);

  // Notifications
  await Notification.insertMany([
    {
      recipient: maya._id,
      sender: elena._id,
      type: 'comment',
      post: posts[0]._id,
      message: 'Elena Rostova commented on your post.',
      isRead: false,
    },
    {
      recipient: maya._id,
      sender: arjun._id,
      type: 'like',
      post: posts[0]._id,
      message: 'Arjun Mehta liked your post.',
      isRead: false,
    },
    {
      recipient: maya._id,
      sender: nina._id,
      type: 'follow',
      message: 'Nina Brooks started following you.',
      isRead: false,
    },
    {
      recipient: maya._id,
      sender: admin._id,
      type: 'upvote',
      book: books[1]._id,
      message: 'Clara Vance found your review helpful.',
      isRead: true,
    },
    {
      recipient: admin._id,
      sender: maya._id,
      type: 'follow',
      message: 'Maya Lin started following you.',
      isRead: false,
    },
    {
      recipient: admin._id,
      sender: leo._id,
      type: 'like',
      post: posts[5]._id,
      message: 'Leo Carter liked your post.',
      isRead: true,
    },
  ]);

  // Evaluate achievements for all seeded users
  for (const u of users) {
    await evaluateAchievements(u._id);
  }

  console.log('Seed completed successfully!');
  console.log('Demo Accounts (password: password123):');
  console.log('  Admin  -> admin@socialelibrary.com');
  console.log('  Member -> maya@socialelibrary.com');
  console.log('  Member -> arjun@socialelibrary.com');
  console.log('  Member -> elena@socialelibrary.com');
  await mongoose.connection.close();
}

seed().catch((err) => {
  console.error('Seed failed:', err);
  process.exit(1);
});
