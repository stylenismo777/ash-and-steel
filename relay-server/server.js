'use strict';

const http = require('http');
const { WebSocketServer } = require('ws');

const PORT = Number(process.env.PORT) || 8080;
const MAX_PAYLOAD_BYTES = 256 * 1024; // 256 КБ защита от флуда

// Карта активных комнат: code -> { host: ws, guests: Map<pid, ws>, createdAt: number }
const rooms = new Map();

function sendJson(ws, obj) {
  if (ws && ws.readyState === 1) {
    try {
      ws.send(JSON.stringify(obj));
    } catch (_err) {}
  }
}

function pickFreeSlot(room) {
  if (!room.guests.has('p2')) return 'p2';
  if (!room.guests.has('p3')) return 'p3';
  return null;
}

function cleanupSocket(ws) {
  const code = ws._roomCode;
  if (!code) return;
  const room = rooms.get(code);
  ws._roomCode = null;
  if (!room) return;

  if (ws._role === 'host' && room.host === ws) {
    for (const guestWs of room.guests.values()) {
      sendJson(guestWs, { t: 'host_left' });
      guestWs._roomCode = null;
      try {
        guestWs.close(1000, 'Host left');
      } catch (_err) {}
    }
    rooms.delete(code);
  } else if (ws._role === 'guest' && ws._pid) {
    if (room.guests.get(ws._pid) === ws) {
      room.guests.delete(ws._pid);
      sendJson(room.host, { t: 'guest_left', pid: ws._pid });
    }
  }
}

const server = http.createServer((req, res) => {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, OPTIONS');
  if (req.method === 'OPTIONS') {
    res.writeHead(204);
    res.end();
    return;
  }
  res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8' });
  res.end(JSON.stringify({ ok: true, service: 'ash-and-steel-relay', rooms: rooms.size }));
});

const wss = new WebSocketServer({ server, maxPayload: MAX_PAYLOAD_BYTES });

wss.on('connection', (ws) => {
  ws.isAlive = true;
  ws._role = null;
  ws._pid = null;
  ws._roomCode = null;

  ws.on('pong', () => {
    ws.isAlive = true;
  });

  ws.on('message', (raw) => {
    let msg;
    try {
      msg = JSON.parse(raw.toString());
    } catch (_err) {
      return;
    }
    if (!msg || typeof msg !== 'object') return;

    // 1. Создание комнаты хостом
    if (msg.t === 'create') {
      cleanupSocket(ws);
      const code = String(msg.code || '').trim().toUpperCase().replace(/[^A-Z0-9-]/g, '');
      if (!code || code.length > 16) {
        sendJson(ws, { t: 'error', msg: 'Некорректный код комнаты.' });
        return;
      }
      if (rooms.has(code)) {
        sendJson(ws, { t: 'error', code: 'EXISTS', msg: 'Комната с таким кодом уже существует.' });
        return;
      }
      rooms.set(code, { host: ws, guests: new Map(), createdAt: Date.now() });
      ws._role = 'host';
      ws._pid = 'p1';
      ws._roomCode = code;
      sendJson(ws, { t: 'created', code });
      return;
    }

    // 2. Вход гостя в комнату по коду
    if (msg.t === 'join') {
      cleanupSocket(ws);
      const code = String(msg.code || '').trim().toUpperCase().replace(/[^A-Z0-9-]/g, '');
      const room = rooms.get(code);
      if (!room || !room.host || room.host.readyState !== 1) {
        sendJson(ws, { t: 'error', code: 'NOT_FOUND', msg: 'Комната не найдена. Проверьте код у хоста.' });
        return;
      }
      const pid = pickFreeSlot(room);
      if (!pid) {
        sendJson(ws, { t: 'error', code: 'FULL', msg: 'Комната заполнена (максимум 3 игрока).' });
        return;
      }
      room.guests.set(pid, ws);
      ws._role = 'guest';
      ws._pid = pid;
      ws._roomCode = code;
      sendJson(ws, { t: 'joined', code, pid });
      sendJson(room.host, { t: 'guest_joined', pid });
      return;
    }

    // 3. Пересылка игровых сообщений внутри комнаты
    if (msg.t === 'msg' && ws._roomCode) {
      const room = rooms.get(ws._roomCode);
      if (!room) return;

      if (ws._role === 'host') {
        const packet = JSON.stringify({ t: 'msg', from: 'p1', data: msg.data });
        if (msg.to) {
          const target = room.guests.get(msg.to);
          if (target && target.readyState === 1) {
            try {
              target.send(packet);
            } catch (_err) {}
          }
        } else {
          for (const guestWs of room.guests.values()) {
            if (guestWs.readyState === 1) {
              try {
                guestWs.send(packet);
              } catch (_err) {}
            }
          }
        }
      } else if (ws._role === 'guest' && room.host && room.host.readyState === 1) {
        try {
          room.host.send(JSON.stringify({ t: 'msg', from: ws._pid, data: msg.data }));
        } catch (_err) {}
      }
    }
  });

  ws.on('close', () => cleanupSocket(ws));
  ws.on('error', () => cleanupSocket(ws));
});

// Поддержание живых соединений (прокси Render закрывает тихие сокеты без ping)
const keepAlive = setInterval(() => {
  for (const ws of wss.clients) {
    if (ws.isAlive === false) {
      cleanupSocket(ws);
      ws.terminate();
      continue;
    }
    ws.isAlive = false;
    try {
      ws.ping();
    } catch (_err) {}
  }
}, 25000);

wss.on('close', () => clearInterval(keepAlive));

server.listen(PORT, () => {
  console.log(`Ash & Steel Relay listening on port ${PORT}`);
});
