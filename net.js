(() => {
  'use strict';

  // STUN + бесплатные TURN-серверы Open Relay для пробития домашнего и мобильного NAT без VPN
  const ICE_SERVERS = [
    { urls: 'stun:stun.l.google.com:19302' },
    { urls: 'stun:stun1.l.google.com:19302' },
    { urls: 'stun:stun.cloudflare.com:3478' },
    {
      urls: 'turn:openrelay.metered.ca:80',
      username: 'openrelayproject',
      credential: 'openrelayproject'
    },
    {
      urls: 'turn:openrelay.metered.ca:443',
      username: 'openrelayproject',
      credential: 'openrelayproject'
    },
    {
      urls: 'turn:openrelay.metered.ca:443?transport=tcp',
      username: 'openrelayproject',
      credential: 'openrelayproject'
    }
  ];

  const ROOM_PREFIX = 'ashsteel-v2-';
  const MAX_GUESTS = 2; // Хост (p1) + до 2 гостей (p2, p3) = 3 игрока

  function generateRoomCode() {
    const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
    let out = '';
    for (let i = 0; i < 4; i++) {
      out += chars[Math.floor(Math.random() * chars.length)];
    }
    return `ASH-${out}`;
  }

  function normalizeRoomCode(raw) {
    const cleaned = String(raw || '')
      .trim()
      .toUpperCase()
      .replace(/[^A-Z0-9-]/g, '');
    if (!cleaned) return '';
    if (cleaned.startsWith('ASH-')) return cleaned;
    if (cleaned.startsWith('ASH') && cleaned.length > 3) return `ASH-${cleaned.slice(3)}`;
    return `ASH-${cleaned}`;
  }

  function encodeSignal(obj) {
    const json = JSON.stringify(obj);
    const bytes = new TextEncoder().encode(json);
    let bin = '';
    for (let i = 0; i < bytes.length; i++) {
      bin += String.fromCharCode(bytes[i]);
    }
    return btoa(bin);
  }

  function decodeSignal(str) {
    const trimmed = String(str || '').trim();
    const bin = atob(trimmed);
    const bytes = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) {
      bytes[i] = bin.charCodeAt(i);
    }
    const json = new TextDecoder().decode(bytes);
    return JSON.parse(json);
  }

  /**
   * NetManager: P2P-транспорт поверх WebRTC DataChannel с поддержкой до 3 игроков
   * (1 хост + до 2 гостей) и встроенными TURN-ретрансляторами.
   */
  class NetManager {
    constructor() {
      this.role = 'offline'; // 'offline' | 'host' | 'guest'
      this.transport = null; // 'peerjs' | 'manual'
      this.connected = false;
      this.roomCode = '';
      this.myPlayerId = 'p1';
      this.pingMs = null;

      // PeerJS state
      this.peer = null;
      this.peerConn = null; // соединение гостя к хосту
      this.hostGuests = new Map(); // playerId ('p2' | 'p3') -> { conn, pingMs }

      // Manual WebRTC state (1 на 1)
      this.rtc = null;
      this.channel = null;

      this.pingTimer = null;

      // Callbacks
      this.onStatus = () => {};
      this.onConnected = () => {};
      this.onGuestJoined = () => {};
      this.onGuestLeft = () => {};
      this.onDisconnected = () => {};
      this.onMessage = () => {};
      this.onPing = () => {};
    }

    isOnline() {
      if (this.role === 'host') {
        return this.hostGuests.size > 0 || (this.transport === 'manual' && this.connected);
      }
      return this.connected && this.role === 'guest';
    }

    isHost() {
      return this.role === 'host' && this.isOnline();
    }

    isGuest() {
      return this.connected && this.role === 'guest';
    }

    getGuestIds() {
      if (this.transport === 'manual' && this.connected && this.role === 'host') {
        return ['p2'];
      }
      return Array.from(this.hostGuests.keys()).sort();
    }

    getGuestPings() {
      const out = {};
      if (this.transport === 'manual' && this.connected && this.role === 'host') {
        out.p2 = this.pingMs;
        return out;
      }
      for (const [pid, entry] of this.hostGuests.entries()) {
        out[pid] = entry.pingMs;
      }
      return out;
    }

    isPeerJsAvailable() {
      return typeof window.Peer === 'function';
    }

    // ------------------------------------------------------------------------
    // ОТПРАВКА И ПРИЁМ СООБЩЕНИЙ
    // ------------------------------------------------------------------------
    send(payload) {
      try {
        if (this.role === 'host') {
          if (this.transport === 'peerjs') {
            for (const entry of this.hostGuests.values()) {
              if (entry.conn && entry.conn.open) {
                entry.conn.send(payload);
              }
            }
          } else if (this.transport === 'manual' && this.channel && this.channel.readyState === 'open') {
            this.channel.send(JSON.stringify(payload));
          }
        } else if (this.role === 'guest' && this.connected) {
          if (this.transport === 'peerjs' && this.peerConn && this.peerConn.open) {
            this.peerConn.send(payload);
          } else if (this.transport === 'manual' && this.channel && this.channel.readyState === 'open') {
            this.channel.send(JSON.stringify(payload));
          }
        }
      } catch (_err) {}
    }

    sendTo(playerId, payload) {
      if (this.role !== 'host') return;
      try {
        if (this.transport === 'peerjs') {
          const entry = this.hostGuests.get(playerId);
          if (entry && entry.conn && entry.conn.open) {
            entry.conn.send(payload);
          }
        } else if (this.transport === 'manual' && playerId === 'p2' && this.channel && this.channel.readyState === 'open') {
          this.channel.send(JSON.stringify(payload));
        }
      } catch (_err) {}
    }

    _handleIncoming(raw, fromPlayerId = 'p1') {
      let msg = raw;
      if (typeof raw === 'string') {
        try {
          msg = JSON.parse(raw);
        } catch (_err) {
          return;
        }
      }
      if (!msg || typeof msg !== 'object') return;

      // Назначение ID гостю от хоста
      if (msg.t === 'welcome' && this.role === 'guest') {
        this.myPlayerId = msg.pid || 'p2';
        this._markGuestConnected();
        return;
      }

      if (msg.t === 'ping') {
        if (this.role === 'host') {
          this.sendTo(fromPlayerId, { t: 'pong', ts: msg.ts });
        } else {
          this.send({ t: 'pong', ts: msg.ts });
        }
        return;
      }

      if (msg.t === 'pong') {
        const rtt = Math.max(1, Math.round(performance.now() - msg.ts));
        if (this.role === 'host') {
          const entry = this.hostGuests.get(fromPlayerId);
          if (entry) entry.pingMs = rtt;
          const pings = Object.values(this.getGuestPings()).filter((v) => v != null);
          this.pingMs = pings.length ? Math.max(...pings) : rtt;
        } else {
          this.pingMs = rtt;
        }
        this.onPing(this.pingMs);
        return;
      }

      this.onMessage(msg, fromPlayerId);
    }

    _startPingLoop() {
      this._stopPingLoop();
      this.pingTimer = setInterval(() => {
        if (this.isOnline()) {
          this.send({ t: 'ping', ts: performance.now() });
        }
      }, 1500);
    }

    _stopPingLoop() {
      if (this.pingTimer) {
        clearInterval(this.pingTimer);
        this.pingTimer = null;
      }
    }

    _markGuestConnected() {
      if (this.connected) return;
      this.connected = true;
      this.pingMs = null;
      this._startPingLoop();
      this.onStatus(`Подключено к комнате как ${this.myPlayerId.toUpperCase()}!`, 'ok');
      this.onConnected('guest', this.myPlayerId);
    }

    disconnect(reason = 'Соединение разорвано') {
      const wasOnline = this.isOnline();
      this.connected = false;
      this.role = 'offline';
      this.transport = null;
      this.roomCode = '';
      this.myPlayerId = 'p1';
      this.pingMs = null;
      this._stopPingLoop();

      for (const entry of this.hostGuests.values()) {
        try {
          entry.conn.close();
        } catch (_e) {}
      }
      this.hostGuests.clear();

      if (this.peerConn) {
        try {
          this.peerConn.close();
        } catch (_e) {}
        this.peerConn = null;
      }
      if (this.peer) {
        try {
          this.peer.destroy();
        } catch (_e) {}
        this.peer = null;
      }
      if (this.channel) {
        try {
          this.channel.close();
        } catch (_e) {}
        this.channel = null;
      }
      if (this.rtc) {
        try {
          this.rtc.close();
        } catch (_e) {}
        this.rtc = null;
      }

      this.onPing(null);
      if (wasOnline && reason) {
        this.onStatus(reason, 'warn');
        this.onDisconnected(reason);
      }
    }

    // ------------------------------------------------------------------------
    // СПОСОБ 1: БЫСТРАЯ КОМНАТА ДО 3 ИГРОКОВ (PEERJS + TURN)
    // ------------------------------------------------------------------------
    _allocateGuestId() {
      if (!this.hostGuests.has('p2')) return 'p2';
      if (!this.hostGuests.has('p3')) return 'p3';
      return null;
    }

    createRoom() {
      return new Promise((resolve, reject) => {
        if (!this.isPeerJsAvailable()) {
          const msg = 'PeerJS не загрузился. Проверьте подключение к интернету или используйте «Ручной P2P».';
          this.onStatus(msg, 'err');
          reject(new Error(msg));
          return;
        }

        this.disconnect('');
        this.transport = 'peerjs';
        this.role = 'host';
        this.myPlayerId = 'p1';
        const code = generateRoomCode();
        this.roomCode = code;
        const peerId = ROOM_PREFIX + code.replace('ASH-', '').toLowerCase();

        this.onStatus('Создаём комнату в сети...', 'info');
        const peer = new window.Peer(peerId, {
          debug: 0,
          config: {
            iceServers: ICE_SERVERS,
            iceCandidatePoolSize: 4
          }
        });
        this.peer = peer;

        let settled = false;
        const timeout = setTimeout(() => {
          if (!settled) {
            settled = true;
            this.disconnect('');
            const err = new Error('Таймаут подключения к серверу комнат (20 с). Попробуйте ещё раз.');
            this.onStatus(err.message, 'err');
            reject(err);
          }
        }, 20000);

        peer.on('open', () => {
          if (settled) return;
          settled = true;
          clearTimeout(timeout);
          this.onStatus(`Комната ${code} открыта (1/3 игроков). Ждём друзей...`, 'info');
          resolve(code);
        });

        peer.on('connection', (conn) => {
          const slotId = this._allocateGuestId();
          if (!slotId || this.hostGuests.size >= MAX_GUESTS) {
            conn.on('open', () => {
              conn.send({ t: 'full' });
              setTimeout(() => conn.close(), 150);
            });
            return;
          }
          this._bindHostGuestConn(conn, slotId);
        });

        peer.on('error', (err) => {
          clearTimeout(timeout);
          const msg =
            err && err.type === 'unavailable-id'
              ? 'Код комнаты занят, нажмите «Создать комнату» ещё раз.'
              : `Ошибка сети (${err ? err.type : 'unknown'}). Попробуйте пересоздать комнату.`;
          this.onStatus(msg, 'err');
          if (!settled) {
            settled = true;
            this.disconnect('');
            reject(new Error(msg));
          }
        });
      });
    }

    _bindHostGuestConn(conn, slotId) {
      let registered = false;

      const onReady = () => {
        if (registered) return;
        registered = true;
        const wasOffline = !this.connected;
        this.connected = true;
        this.hostGuests.set(slotId, { conn, pingMs: null });
        this._startPingLoop();

        conn.send({ t: 'welcome', pid: slotId });
        const total = 1 + this.hostGuests.size;
        this.onStatus(`Игрок ${slotId.toUpperCase()} подключился! В комнате: ${total}/3`, 'ok');

        if (wasOffline) {
          this.onConnected('host', 'p1');
        }
        this.onGuestJoined(slotId);
      };

      conn.on('open', onReady);
      conn.on('data', (data) => {
        if (!registered) onReady();
        this._handleIncoming(data, slotId);
      });

      const handleDrop = () => {
        if (!this.hostGuests.has(slotId)) return;
        this.hostGuests.delete(slotId);
        if (this.hostGuests.size === 0) {
          this.connected = false;
          this._stopPingLoop();
          this.onPing(null);
          this.onStatus(`Комната ${this.roomCode} открыта (1/3). Все гости вышли.`, 'warn');
        } else {
          this.onStatus(`Игрок ${slotId.toUpperCase()} отключился. В комнате: ${1 + this.hostGuests.size}/3`, 'warn');
        }
        this.onGuestLeft(slotId);
      };

      conn.on('close', handleDrop);
      conn.on('error', handleDrop);
    }

    joinRoom(rawCode) {
      return new Promise((resolve, reject) => {
        if (!this.isPeerJsAvailable()) {
          const msg = 'PeerJS недоступен. Проверьте интернет или используйте «Ручной P2P».';
          this.onStatus(msg, 'err');
          reject(new Error(msg));
          return;
        }

        const code = normalizeRoomCode(rawCode);
        if (!code || code.length < 7) {
          const msg = 'Введите корректный код комнаты (например, ASH-7K2M или 7K2M).';
          this.onStatus(msg, 'err');
          reject(new Error(msg));
          return;
        }

        this.disconnect('');
        this.transport = 'peerjs';
        this.role = 'guest';
        this.roomCode = code;
        const targetId = ROOM_PREFIX + code.replace('ASH-', '').toLowerCase();

        this.onStatus(`Подключаемся к комнате ${code}...`, 'info');
        const peer = new window.Peer(undefined, {
          debug: 0,
          config: {
            iceServers: ICE_SERVERS,
            iceCandidatePoolSize: 4
          }
        });
        this.peer = peer;

        let settled = false;
        const timeout = setTimeout(() => {
          if (!settled) {
            settled = true;
            this.disconnect('');
            const err = new Error('Не удалось подключиться за 20 сек. Проверьте код у хоста.');
            this.onStatus(err.message, 'err');
            reject(err);
          }
        }, 20000);

        peer.on('open', () => {
          const conn = peer.connect(targetId, { reliable: true, serialization: 'json' });
          this.peerConn = conn;

          conn.on('open', () => {
            // Ждём пакет welcome от хоста (с назначением p2 или p3)
            setTimeout(() => {
              if (!this.connected && this.peerConn && this.peerConn.open) {
                this.myPlayerId = 'p2';
                this._markGuestConnected();
              }
            }, 600);
            if (!settled) {
              settled = true;
              clearTimeout(timeout);
              resolve(code);
            }
          });

          conn.on('data', (data) => {
            if (data && data.t === 'full') {
              clearTimeout(timeout);
              this.disconnect('');
              this.onStatus('Комната заполнена (максимум 3 игрока).', 'err');
              return;
            }
            this._handleIncoming(data, 'p1');
          });

          conn.on('close', () => {
            if (this.connected) {
              this.disconnect('Хост закрыл комнату или соединение прервалось.');
            }
          });

          conn.on('error', () => {
            if (this.connected) {
              this.disconnect('Сетевой канал был потерян.');
            }
          });
        });

        peer.on('error', (err) => {
          clearTimeout(timeout);
          const msg =
            err && err.type === 'peer-unavailable'
              ? `Комната ${code} не найдена. Проверьте код у хоста.`
              : `Ошибка подключения (${err ? err.type : 'unknown'}).`;
          this.onStatus(msg, 'err');
          if (!settled) {
            settled = true;
            this.disconnect('');
            reject(new Error(msg));
          }
        });
      });
    }

    // ------------------------------------------------------------------------
    // СПОСОБ 2: РУЧНОЙ WEBRTC P2P (1 НА 1 БЕЗ СЕРВЕРОВ)
    // ------------------------------------------------------------------------
    _createManualRtc() {
      const rtc = new RTCPeerConnection({ iceServers: ICE_SERVERS });
      rtc.onconnectionstatechange = () => {
        if (rtc.connectionState === 'disconnected' || rtc.connectionState === 'failed' || rtc.connectionState === 'closed') {
          if (this.connected) {
            this.disconnect('P2P-соединение разорвано.');
          }
        }
      };
      return rtc;
    }

    _waitIceComplete(rtc, maxWaitMs = 3500) {
      return new Promise((resolve) => {
        if (rtc.iceGatheringState === 'complete') {
          resolve();
          return;
        }
        let done = false;
        const finish = () => {
          if (done) return;
          done = true;
          clearTimeout(timer);
          resolve();
        };
        const timer = setTimeout(finish, maxWaitMs);
        rtc.onicegatheringstatechange = () => {
          if (rtc.iceGatheringState === 'complete') finish();
        };
        rtc.onicecandidate = (e) => {
          if (!e.candidate) finish();
        };
      });
    }

    _bindManualChannel(ch, role) {
      this.channel = ch;
      ch.onopen = () => {
        if (role === 'host') {
          this.connected = true;
          this.myPlayerId = 'p1';
          this._startPingLoop();
          this.onStatus('Соперник/союзник подключился!', 'ok');
          this.onConnected('host', 'p1');
          this.onGuestJoined('p2');
        } else {
          this.myPlayerId = 'p2';
          this._markGuestConnected();
        }
      };
      ch.onmessage = (e) => this._handleIncoming(e.data, role === 'host' ? 'p2' : 'p1');
      ch.onclose = () => {
        if (this.connected) {
          this.disconnect('Второй игрок закрыл соединение.');
        }
      };
    }

    async createManualOffer() {
      this.disconnect('');
      this.transport = 'manual';
      this.role = 'host';
      this.myPlayerId = 'p1';
      this.onStatus('Генерируем код приглашения (сбор ICE)...', 'info');

      const rtc = this._createManualRtc();
      this.rtc = rtc;
      const ch = rtc.createDataChannel('ashsteel', { ordered: true });
      this._bindManualChannel(ch, 'host');

      const offer = await rtc.createOffer();
      await rtc.setLocalDescription(offer);
      await this._waitIceComplete(rtc);

      this.onStatus('Отправьте код приглашения другу и вставьте его ответ ниже.', 'info');
      return encodeSignal({ type: rtc.localDescription.type, sdp: rtc.localDescription.sdp });
    }

    async acceptManualOffer(offerCode) {
      this.disconnect('');
      this.transport = 'manual';
      this.role = 'guest';
      this.myPlayerId = 'p2';
      this.onStatus('Обрабатываем приглашение хоста...', 'info');

      const desc = decodeSignal(offerCode);
      if (!desc || desc.type !== 'offer' || !desc.sdp) {
        throw new Error('Неверный код приглашения.');
      }

      const rtc = this._createManualRtc();
      this.rtc = rtc;
      rtc.ondatachannel = (e) => this._bindManualChannel(e.channel, 'guest');

      await rtc.setRemoteDescription(new RTCSessionDescription(desc));
      const answer = await rtc.createAnswer();
      await rtc.setLocalDescription(answer);
      await this._waitIceComplete(rtc);

      this.onStatus('Отправьте код ответа хосту — игра начнётся сразу после ввода!', 'info');
      return encodeSignal({ type: rtc.localDescription.type, sdp: rtc.localDescription.sdp });
    }

    async completeManualAnswer(answerCode) {
      if (!this.rtc || this.role !== 'host') {
        throw new Error('Сначала создайте код приглашения.');
      }
      const desc = decodeSignal(answerCode);
      if (!desc || desc.type !== 'answer' || !desc.sdp) {
        throw new Error('Неверный код ответа от друга.');
      }
      await this.rtc.setRemoteDescription(new RTCSessionDescription(desc));
      this.onStatus('Устанавливаем прямое P2P-соединение...', 'info');
    }
  }

  window.NetManager = NetManager;
})();
