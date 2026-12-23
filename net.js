(() => {
  'use strict';

  // STUN + личные TURN-серверы Metered Global для пробития домашнего и мобильного NAT без VPN
  const ICE_SERVERS = [
    { urls: 'stun:stun.l.google.com:19302' },
    { urls: 'stun:stun1.l.google.com:19302' },
    { urls: 'stun:stun.relay.metered.ca:80' },
    {
      urls: 'turn:global.relay.metered.ca:80',
      username: '9758753b9fe054a492493057',
      credential: 'DKe+td25npDLWpo6'
    },
    {
      urls: 'turn:global.relay.metered.ca:80?transport=tcp',
      username: '9758753b9fe054a492493057',
      credential: 'DKe+td25npDLWpo6'
    },
    {
      urls: 'turn:global.relay.metered.ca:443',
      username: '9758753b9fe054a492493057',
      credential: 'DKe+td25npDLWpo6'
    },
    {
      urls: 'turns:global.relay.metered.ca:443?transport=tcp',
      username: '9758753b9fe054a492493057',
      credential: 'DKe+td25npDLWpo6'
    }
  ];

  const ROOM_PREFIX = 'ashsteel-v2-';
  const MAX_GUESTS = 2; // Хост (p1) + до 2 гостей (p2, p3) = 3 игрока
  const FIREBASE_DB_URL = 'https://ash-and-steel-b47dc-default-rtdb.europe-west1.firebasedatabase.app';

  async function fbGet(path) {
    const res = await fetch(`${FIREBASE_DB_URL}/${path}.json`, { cache: 'no-store' });
    if (!res.ok) throw new Error(`Firebase HTTP ${res.status}`);
    return res.json();
  }

  async function fbPut(path, data) {
    const res = await fetch(`${FIREBASE_DB_URL}/${path}.json`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data)
    });
    if (!res.ok) throw new Error(`Firebase HTTP ${res.status}`);
    return res.json();
  }

  function fbDelete(path, keepalive = false) {
    return fetch(`${FIREBASE_DB_URL}/${path}.json`, {
      method: 'DELETE',
      keepalive: !!keepalive
    }).catch(() => {});
  }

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
      this.transport = null; // 'firebase' | 'peerjs' | 'manual'
      this.connected = false;
      this.roomCode = '';
      this.myPlayerId = 'p1';
      this.pingMs = null;

      // PeerJS / Firebase host guests state
      this.peer = null;
      this.peerConn = null; // соединение гостя к хосту
      this.hostGuests = new Map(); // playerId ('p2' | 'p3') -> { conn?, rtc?, ch?, pingMs }

      // Firebase signaling state (WebRTC P2P до 3 игроков без 0.peerjs.com)
      this._fbPollTimer = null;
      this._fbPolling = false;
      this._fbHandledJoins = new Set();
      this._fbReservedSlots = new Set();
      this._fbPendingRtcs = new Set();
      this._fbHostRoomCode = '';
      this._fbSessionGen = 0;

      // Manual / Guest WebRTC state
      this.rtc = null;
      this.channel = null;

      this.pingTimer = null;

      // Чистка комнаты хоста при закрытии вкладки
      if (typeof window !== 'undefined') {
        window.addEventListener('beforeunload', () => {
          if (this.role === 'host' && this.transport === 'firebase' && this._fbHostRoomCode) {
            fbDelete(`rooms/${this._fbHostRoomCode}`, true);
          }
        });
      }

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
          if (this.transport === 'firebase') {
            const raw = JSON.stringify(payload);
            for (const entry of this.hostGuests.values()) {
              if (entry.ch && entry.ch.readyState === 'open') {
                entry.ch.send(raw);
              }
            }
          } else if (this.transport === 'peerjs') {
            for (const entry of this.hostGuests.values()) {
              if (entry.conn && entry.conn.open) {
                entry.conn.send(payload);
              }
            }
          } else if (this.transport === 'manual' && this.channel && this.channel.readyState === 'open') {
            this.channel.send(JSON.stringify(payload));
          }
        } else if (this.role === 'guest' && this.connected) {
          if (this.transport === 'firebase' && this.channel && this.channel.readyState === 'open') {
            this.channel.send(JSON.stringify(payload));
          } else if (this.transport === 'peerjs' && this.peerConn && this.peerConn.open) {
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
        if (this.transport === 'firebase') {
          const entry = this.hostGuests.get(playerId);
          if (entry && entry.ch && entry.ch.readyState === 'open') {
            entry.ch.send(JSON.stringify(payload));
          }
        } else if (this.transport === 'peerjs') {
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
      const prevHostRoom = this.role === 'host' && this.transport === 'firebase' ? this._fbHostRoomCode : '';
      this._fbSessionGen++;
      this.connected = false;
      this.role = 'offline';
      this.transport = null;
      this.roomCode = '';
      this._fbHostRoomCode = '';
      this.myPlayerId = 'p1';
      this.pingMs = null;
      this._stopPingLoop();

      if (this._fbPollTimer) {
        clearInterval(this._fbPollTimer);
        this._fbPollTimer = null;
      }
      this._fbPolling = false;
      this._fbHandledJoins.clear();
      this._fbReservedSlots.clear();

      for (const pRtc of this._fbPendingRtcs) {
        try {
          pRtc.close();
        } catch (_e) {}
      }
      this._fbPendingRtcs.clear();

      for (const entry of this.hostGuests.values()) {
        try {
          if (entry.conn) entry.conn.close();
          if (entry.ch) entry.ch.close();
          if (entry.rtc) entry.rtc.close();
        } catch (_e) {}
      }
      this.hostGuests.clear();

      if (prevHostRoom) {
        fbDelete(`rooms/${prevHostRoom}`);
      }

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
    // СПОСОБ 1: БЫСТРАЯ КОМНАТА ДО 3 ИГРОКОВ (FIREBASE СИГНАЛИНГ + WEBRTC/TURN)
    // ------------------------------------------------------------------------
    _allocateGuestId() {
      if (!this.hostGuests.has('p2') && !this._fbReservedSlots.has('p2')) return 'p2';
      if (!this.hostGuests.has('p3') && !this._fbReservedSlots.has('p3')) return 'p3';
      return null;
    }

    async createRoom() {
      this.disconnect('');
      const myGen = this._fbSessionGen;
      this.transport = 'firebase';
      this.role = 'host';
      this.myPlayerId = 'p1';
      const code = generateRoomCode();
      this.roomCode = code;
      this._fbHostRoomCode = code;

      this.onStatus('Создаём комнату в сети...', 'info');
      try {
        await fbPut(`rooms/${code}`, {
          hostAlive: true,
          createdAt: Date.now()
        });
      } catch (_err) {
        if (this._fbSessionGen === myGen) {
          this.disconnect('');
          const msg = 'Не удалось создать комнату (ошибка связи с Firebase). Попробуйте ещё раз.';
          this.onStatus(msg, 'err');
          throw new Error(msg);
        }
        return code;
      }

      if (this._fbSessionGen !== myGen) return code;

      this.onStatus(`Комната ${code} открыта (1/3 игроков). Ждём друзей...`, 'info');
      this._fbPollTimer = setInterval(() => {
        this._pollFirebaseJoins(code, myGen);
      }, 700);
      return code;
    }

    async _pollFirebaseJoins(code, myGen) {
      if (this._fbPolling || this._fbSessionGen !== myGen || this.role !== 'host') return;
      this._fbPolling = true;
      try {
        const joins = await fbGet(`rooms/${code}/joins`);
        if (!joins || typeof joins !== 'object' || this._fbSessionGen !== myGen) return;

        for (const [guestKey, joinData] of Object.entries(joins)) {
          if (this._fbHandledJoins.has(guestKey)) continue;
          if (!joinData || !joinData.offer || !joinData.offer.sdp) continue;
          this._fbHandledJoins.add(guestKey);
          this._handleFirebaseGuestJoin(code, guestKey, joinData.offer, myGen);
        }
      } catch (_err) {
        // Кратковременный сбой опроса — попробуем на следующем тике
      } finally {
        this._fbPolling = false;
      }
    }

    async _handleFirebaseGuestJoin(code, guestKey, offerDesc, myGen) {
      const slotId = this._allocateGuestId();
      if (!slotId || this.hostGuests.size + this._fbReservedSlots.size >= MAX_GUESTS) {
        await fbPut(`rooms/${code}/answers/${guestKey}`, { full: true }).catch(() => {});
        fbDelete(`rooms/${code}/joins/${guestKey}`);
        return;
      }

      this._fbReservedSlots.add(slotId);
      const rtc = new RTCPeerConnection({ iceServers: ICE_SERVERS, iceCandidatePoolSize: 4 });
      this._fbPendingRtcs.add(rtc);

      let settled = false;
      const cleanupSlotIfPending = () => {
        if (settled) return;
        settled = true;
        this._fbReservedSlots.delete(slotId);
        this._fbPendingRtcs.delete(rtc);
        try {
          rtc.close();
        } catch (_e) {}
      };

      const pendingTimeout = setTimeout(cleanupSlotIfPending, 22000);

      rtc.ondatachannel = (ev) => {
        if (this._fbSessionGen !== myGen) {
          cleanupSlotIfPending();
          return;
        }
        clearTimeout(pendingTimeout);
        settled = true;
        this._fbPendingRtcs.delete(rtc);
        this._bindFbHostChannel(rtc, ev.channel, slotId, myGen);
      };

      rtc.onconnectionstatechange = () => {
        if (rtc.connectionState === 'failed' || rtc.connectionState === 'closed') {
          if (!this.hostGuests.has(slotId)) {
            clearTimeout(pendingTimeout);
            cleanupSlotIfPending();
          }
        }
      };

      try {
        await rtc.setRemoteDescription(new RTCSessionDescription(offerDesc));
        const answer = await rtc.createAnswer();
        await rtc.setLocalDescription(answer);
        await this._waitIceComplete(rtc, 5000);

        if (this._fbSessionGen !== myGen) {
          clearTimeout(pendingTimeout);
          cleanupSlotIfPending();
          return;
        }

        await fbPut(`rooms/${code}/answers/${guestKey}`, {
          pid: slotId,
          answer: {
            type: rtc.localDescription.type,
            sdp: rtc.localDescription.sdp
          }
        });
        fbDelete(`rooms/${code}/joins/${guestKey}`);
      } catch (_err) {
        clearTimeout(pendingTimeout);
        cleanupSlotIfPending();
        fbDelete(`rooms/${code}/joins/${guestKey}`);
      }
    }

    _bindFbHostChannel(rtc, ch, slotId, myGen) {
      let registered = false;

      const onReady = () => {
        if (registered || this._fbSessionGen !== myGen) return;
        registered = true;
        this._fbReservedSlots.delete(slotId);
        const wasOffline = !this.connected;
        this.connected = true;
        this.hostGuests.set(slotId, { rtc, ch, pingMs: null });
        this._startPingLoop();

        try {
          ch.send(JSON.stringify({ t: 'welcome', pid: slotId }));
        } catch (_e) {}

        const total = 1 + this.hostGuests.size;
        this.onStatus(`Игрок ${slotId.toUpperCase()} подключился! В комнате: ${total}/3`, 'ok');

        if (wasOffline) {
          this.onConnected('host', 'p1');
        }
        this.onGuestJoined(slotId);
      };

      ch.onopen = onReady;
      ch.onmessage = (ev) => {
        if (!registered) onReady();
        this._handleIncoming(ev.data, slotId);
      };

      const handleDrop = () => {
        this._fbReservedSlots.delete(slotId);
        if (!this.hostGuests.has(slotId)) return;
        this.hostGuests.delete(slotId);
        try {
          ch.close();
        } catch (_e) {}
        try {
          rtc.close();
        } catch (_e) {}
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

      ch.onclose = handleDrop;
      ch.onerror = handleDrop;
      rtc.onconnectionstatechange = () => {
        if (rtc.connectionState === 'disconnected' || rtc.connectionState === 'failed' || rtc.connectionState === 'closed') {
          handleDrop();
        }
      };

      if (ch.readyState === 'open') onReady();
    }

    async joinRoom(rawCode) {
      const code = normalizeRoomCode(rawCode);
      if (!code || code.length < 7) {
        const msg = 'Введите корректный код комнаты (например, ASH-7K2M или 7K2M).';
        this.onStatus(msg, 'err');
        throw new Error(msg);
      }

      this.disconnect('');
      const myGen = this._fbSessionGen;
      this.transport = 'firebase';
      this.role = 'guest';
      this.roomCode = code;

      this.onStatus(`Ищем комнату ${code}...`, 'info');
      let alive = null;
      try {
        alive = await fbGet(`rooms/${code}/hostAlive`);
      } catch (_err) {
        if (this._fbSessionGen === myGen) {
          this.disconnect('');
          const msg = 'Ошибка сети при поиске комнаты. Проверьте интернет и попробуйте снова.';
          this.onStatus(msg, 'err');
          throw new Error(msg);
        }
        return code;
      }

      if (this._fbSessionGen !== myGen) return code;
      if (!alive) {
        this.disconnect('');
        const msg = `Комната ${code} не найдена. Проверьте код у хоста.`;
        this.onStatus(msg, 'err');
        throw new Error(msg);
      }

      this.onStatus(`Комната ${code} найдена! Собираем сетевой маршрут...`, 'info');
      const rtc = new RTCPeerConnection({ iceServers: ICE_SERVERS, iceCandidatePoolSize: 4 });
      this.rtc = rtc;
      const ch = rtc.createDataChannel('ashsteel', { ordered: true });
      this.channel = ch;

      const guestKey = `g_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;

      return new Promise(async (resolve, reject) => {
        let settled = false;
        let pollTimer = null;
        let answerApplied = false;

        const fail = (msg) => {
          if (settled) return;
          settled = true;
          if (pollTimer) clearInterval(pollTimer);
          fbDelete(`rooms/${code}/joins/${guestKey}`);
          fbDelete(`rooms/${code}/answers/${guestKey}`);
          if (this._fbSessionGen === myGen) {
            this.disconnect('');
            this.onStatus(msg, 'err');
          }
          reject(new Error(msg));
        };

        const timeout = setTimeout(() => {
          const detail = answerApplied
            ? `Ответ хоста получен, но P2P-канал не открылся (ICE: ${rtc.iceConnectionState}). Попробуйте выключить прокси/VPN.`
            : 'Хост не ответил за 20 сек. Убедитесь, что хост обновил страницу (Ctrl+F5) и держит комнату открытой.';
          fail(detail);
        }, 20000);

        ch.onopen = () => {
          if (this._fbSessionGen !== myGen) return;
          clearTimeout(timeout);
          if (pollTimer) clearInterval(pollTimer);
          // Ждём welcome с точным pid (или подтверждаем через 400 мс)
          setTimeout(() => {
            if (!this.connected && this._fbSessionGen === myGen && ch.readyState === 'open') {
              this.myPlayerId = this.myPlayerId || 'p2';
              this._markGuestConnected();
            }
          }, 400);
          if (!settled) {
            settled = true;
            resolve(code);
          }
        };

        ch.onmessage = (ev) => {
          if (this._fbSessionGen !== myGen) return;
          this._handleIncoming(ev.data, 'p1');
        };

        const onDrop = () => {
          if (this._fbSessionGen !== myGen) return;
          if (this.connected) {
            this.disconnect('Хост закрыл комнату или соединение прервалось.');
          } else if (!settled) {
            clearTimeout(timeout);
            fail('Соединение с хостом прервалось.');
          }
        };

        ch.onclose = onDrop;
        ch.onerror = onDrop;
        rtc.onconnectionstatechange = () => {
          if (rtc.connectionState === 'failed' || rtc.connectionState === 'closed' || (rtc.connectionState === 'disconnected' && this.connected)) {
            onDrop();
          }
        };

        try {
          const offer = await rtc.createOffer();
          await rtc.setLocalDescription(offer);
          await this._waitIceComplete(rtc, 5000);
          if (this._fbSessionGen !== myGen || settled) return;

          this.onStatus(`Запрос отправлен в ${code}. Ждём ответ хоста...`, 'info');
          await fbPut(`rooms/${code}/joins/${guestKey}`, {
            offer: {
              type: rtc.localDescription.type,
              sdp: rtc.localDescription.sdp
            },
            ts: Date.now()
          });

          pollTimer = setInterval(async () => {
            if (settled || answerApplied || this._fbSessionGen !== myGen) return;
            try {
              const ans = await fbGet(`rooms/${code}/answers/${guestKey}`);
              if (!ans || answerApplied || this._fbSessionGen !== myGen) return;
              answerApplied = true;
              clearInterval(pollTimer);
              fbDelete(`rooms/${code}/answers/${guestKey}`);

              if (ans.full) {
                clearTimeout(timeout);
                fail('Комната заполнена (максимум 3 игрока).');
                return;
              }
              if (ans.pid) this.myPlayerId = ans.pid;
              if (ans.answer && ans.answer.sdp) {
                this.onStatus('Ответ хоста получен! Открываем P2P-канал...', 'info');
                await rtc.setRemoteDescription(new RTCSessionDescription(ans.answer));
              }
            } catch (_e) {}
          }, 550);
        } catch (_err) {
          clearTimeout(timeout);
          fail('Ошибка при установке P2P-соединения.');
        }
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
