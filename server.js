const express = require('express');
const cors = require('cors');

const app = express();
app.use(cors());
app.use(express.json());

// In-memory global state
let students = [
  { id: '26dpga0068@student.mes.ac.in', name: 'Aarav Sharma', balance: 500 },
  { id: 'dev@student.mes.ac.in', name: 'Developer Account', balance: 100 }
];

let transactions = [];

const recordTransaction = (studentId, type, amount) => {
  transactions.unshift({
    studentId,
    type,
    amount,
    timestamp: new Date().toISOString()
  });
};

// Endpoints
app.post('/login', (req, res) => {
  const { email, name } = req.body;
  if (!email) return res.status(400).json({ error: 'Email required' });
  let role = email.toLowerCase() === 'canteen@mes.ac.in' ? 'worker' : 'student';
  let student = students.find(s => s.id.toLowerCase() === email.toLowerCase());
  if (!student) {
    student = { id: email, name: name ? name.split('@')[0] : 'User', balance: 0 };
    students.push(student);
  }
  res.json({ email: student.id, name: student.name, role, balance: student.balance });
});

app.get('/students', (req, res) => res.json(students));

app.post('/student', (req, res) => {
  const { email, name, balance } = req.body;
  if (students.find(s => s.id === email)) return res.status(400).json({ error: 'Student exists' });
  const newStudent = { id: email, name, balance: Number(balance) || 0 };
  students.push(newStudent);
  res.json(newStudent);
});

app.delete('/student/:email', (req, res) => {
  const email = req.params.email;
  students = students.filter(s => s.id !== email);
  res.json({ success: true });
});

app.post('/adjustment', (req, res) => {
  const { email, amount, type } = req.body; // type: 'add' or 'subtract'
  const student = students.find(s => s.id === email);
  if (!student) return res.status(404).json({ error: 'Not found' });
  
  const val = Number(amount);
  if (type === 'add') {
    student.balance += val;
    recordTransaction(email, 'recharge', val);
  } else {
    student.balance -= val;
    recordTransaction(email, 'purchase', val);
  }
  res.json(student);
});

// Legacy support
app.post('/recharge', (req, res) => {
  const { email, amount } = req.body;
  const student = students.find(s => s.id === email);
  if (!student) return res.status(404).json({ error: 'Not found' });
  student.balance += Number(amount);
  recordTransaction(email, 'recharge', Number(amount));
  res.json(student);
});

app.post('/purchase', (req, res) => {
  const { email, amount } = req.body;
  const student = students.find(s => s.id === email);
  if (!student) return res.status(404).json({ error: 'Not found' });
  student.balance -= Number(amount);
  recordTransaction(email, 'purchase', Number(amount));
  res.json(student);
});

app.get('/student/:email', (req, res) => {
  const student = students.find(s => s.id === req.params.email);
  student ? res.json(student) : res.status(404).json({ error: 'Not found' });
});

app.get('/transactions', (req, res) => res.json(transactions));
app.get('/transactions/:email', (req, res) => res.json(transactions.filter(t => t.studentId === req.params.email)));

app.get('/admin/stats', (req, res) => {
  res.json({
    studentsCount: students.length,
    totalTransactions: transactions.length,
    totalSales: transactions.filter(t => t.type === 'purchase').reduce((a, b) => a + b.amount, 0)
  });
});

const PORT = process.env.PORT || 3001;
app.listen(PORT, '0.0.0.0', () => console.log(`Canteen Backend live on port ${PORT}`));
