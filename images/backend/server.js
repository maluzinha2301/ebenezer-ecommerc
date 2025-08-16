// server.js - Backend simples de ratings (em memória)
const express = require('express');
const cors = require('cors');

const app = express();
const PORT = 3001;

// Permite requisições do seu front (localhost)
app.use(cors({
  origin: [/^http:\/\/localhost:\d+$/, /^http:\/\/127\.0\.0\.1:\d+$/],
}));
app.use(express.json());

// "Banco" em memória (zera ao reiniciar o servidor)
const ratings = {}; 
// Estrutura: ratings[productId] = { total: number, count: number, users: { ip: rating } }

// GET média/contagem + última nota do IP
app.get('/api/ratings/:productId', (req, res) => {
  const { productId } = req.params;
  const ip = (req.headers['x-forwarded-for'] || req.socket.remoteAddress || '').toString();

  if (!ratings[productId]) {
    return res.json({ average: 0, count: 0, lastUserRating: null });
  }

  const r = ratings[productId];
  const avg = r.count > 0 ? Number((r.total / r.count).toFixed(2)) : 0;
  const lastUserRating = r.users[ip] ?? null;

  res.json({ average: avg, count: r.count, lastUserRating });
});

// POST salva nota (1..5)
app.post('/api/ratings', (req, res) => {
  const { productId, rating } = req.body || {};
  const ip = (req.headers['x-forwarded-for'] || req.socket.remoteAddress || '').toString();

  const nota = Number(rating);
  if (!productId || !Number.isInteger(nota) || nota < 1 || nota > 5) {
    return res.status(400).json({ error: 'Dados inválidos' });
  }

  if (!ratings[productId]) {
    ratings[productId] = { total: 0, count: 0, users: {} };
  }

  const r = ratings[productId];

  // Se o IP já tinha votado, remove a nota anterior do somatório
  if (r.users[ip]) {
    r.total -= r.users[ip];
    r.count -= 1;
  }

  // Adiciona a nova
  r.users[ip] = nota;
  r.total += nota;
  r.count += 1;

  const avg = Number((r.total / r.count).toFixed(2));
  res.json({ ok: true, average: avg, count: r.count });
});

// Healthcheck opcional
app.get('/api/health', (_, res) => res.json({ ok: true }));

app.listen(PORT, () => {
  console.log(`✅ Ratings API rodando em http://localhost:${PORT}`);
});
