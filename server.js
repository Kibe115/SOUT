const express = require('express');
const cors = require('cors');
const fs = require('fs');
const path = require('path');
const PDFDocument = require('pdfkit');

const app = express();
const PORT = process.env.PORT || 10000;
const DATA_FILE = path.join(__dirname, 'data', 'database.json');
const PUBLIC_DIR = path.join(__dirname, 'public');

app.use(cors());
app.use(express.json());
app.use(express.static(PUBLIC_DIR));

function readDb() {
  if (!fs.existsSync(DATA_FILE)) {
    fs.mkdirSync(path.dirname(DATA_FILE), { recursive: true });
    fs.writeFileSync(DATA_FILE, JSON.stringify({ members: [], events: [], candidates: [], votes: [], admin: { username: 'admin', password: 'admin123' } }, null, 2));
  }
  return JSON.parse(fs.readFileSync(DATA_FILE, 'utf8'));
}

function writeDb(db) {
  fs.writeFileSync(DATA_FILE, JSON.stringify(db, null, 2));
}

function nextId(items) {
  return items.length ? Math.max(...items.map(i => Number(i.id) || 0)) + 1 : 1;
}

app.get('/api/health', (req, res) => {
  res.json({ ok: true });
});

app.post('/api/members/register', (req, res) => {
  const { name, phone, idNumber } = req.body || {};
  if (!name || !phone || !idNumber) {
    return res.status(400).json({ message: 'All fields are required.' });
  }

  const db = readDb();
  const exists = db.members.some(m => String(m.idNumber) === String(idNumber));
  if (exists) {
    return res.status(400).json({ message: 'Registration failed or ID already exists.' });
  }

  db.members.push({ id: nextId(db.members), name, phone, idNumber, createdAt: new Date().toISOString() });
  writeDb(db);
  res.json({ message: 'Registration successful.' });
});

app.get('/api/admin/members', (req, res) => {
  const db = readDb();
  res.json(db.members);
});

app.get('/api/events', (req, res) => {
  const db = readDb();
  res.json(db.events.sort((a, b) => Number(b.id) - Number(a.id)));
});

app.post('/api/events', (req, res) => {
  const { title, description, date, venue } = req.body || {};
  if (!title || !description || !date || !venue) {
    return res.status(400).json({ message: 'All event fields are required.' });
  }
  const db = readDb();
  db.events.push({ id: nextId(db.events), title, description, date, venue, createdAt: new Date().toISOString() });
  writeDb(db);
  res.json({ message: 'Event added successfully.' });
});

app.delete('/api/events/:id', (req, res) => {
  const db = readDb();
  const before = db.events.length;
  db.events = db.events.filter(e => String(e.id) !== String(req.params.id));
  if (db.events.length === before) {
    return res.status(404).json({ message: 'Event not found.' });
  }
  writeDb(db);
  res.json({ message: 'Event deleted successfully.' });
});

app.get('/api/voting/candidates', (req, res) => {
  const db = readDb();
  res.json(db.candidates);
});

app.get('/api/admin/results', (req, res) => {
  const db = readDb();
  const results = db.candidates.map(candidate => ({
    ...candidate,
    votes: db.votes.filter(v => String(v.candidateId) === String(candidate.id)).length,
  }));
  res.json(results);
});

app.post('/api/admin/candidates', (req, res) => {
  const { name, position } = req.body || {};
  if (!name || !position) {
    return res.status(400).json({ message: 'Candidate name and position are required.' });
  }
  const db = readDb();
  db.candidates.push({ id: nextId(db.candidates), name, position, createdAt: new Date().toISOString() });
  writeDb(db);
  res.json({ message: 'Candidate added successfully.' });
});

app.post('/api/voting/vote', (req, res) => {
  const { voterId, candidateId } = req.body || {};
  if (!voterId || !candidateId) {
    return res.status(400).json({ message: 'Voter ID and candidate are required.' });
  }
  const db = readDb();
  const already = db.votes.some(v => String(v.voterId) === String(voterId));
  if (already) {
    return res.status(400).json({ message: 'You have already voted or vote failed.' });
  }
  const candidate = db.candidates.find(c => String(c.id) === String(candidateId));
  if (!candidate) {
    return res.status(400).json({ message: 'Selected candidate not found.' });
  }
  db.votes.push({ id: nextId(db.votes), voterId, candidateId, createdAt: new Date().toISOString() });
  writeDb(db);
  res.json({ message: 'Vote submitted successfully.' });
});

app.post('/api/admin/login', (req, res) => {
  const { username, password } = req.body || {};
  const db = readDb();
  if (username === db.admin.username && password === db.admin.password) {
    return res.json({ message: 'Login successful.' });
  }
  res.status(401).json({ message: 'Invalid credentials.' });
});

app.get('/api/admin/export-members-pdf', (req, res) => {
  const db = readDb();
  res.setHeader('Content-Type', 'application/pdf');
  res.setHeader('Content-Disposition', 'attachment; filename=members_list.pdf');
  const doc = new PDFDocument({ margin: 40 });
  doc.pipe(res);
  doc.fontSize(18).text('Sachangwan Youths Association Members List', { align: 'center' });
  doc.moveDown();
  if (!db.members.length) {
    doc.fontSize(12).text('No members registered yet.');
  } else {
    db.members.forEach((member, index) => {
      doc.fontSize(12).text(`${index + 1}. ${member.name} | ${member.phone} | ID: ${member.idNumber}`);
    });
  }
  doc.end();
});

app.get('*', (req, res) => {
  res.sendFile(path.join(PUBLIC_DIR, 'index.html'));
});

app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});
