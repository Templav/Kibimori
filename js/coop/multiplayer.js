export function createMultiplayerSession({ getState, onPeerUpdate, onTradeMessage }) {
  const session = {
    mode: 'solo',
    roomCode: '',
    nickname: 'Player 1',
    peers: [],
    statusText: 'Single Player'
  };

  let channel = null;
  let globalTradeChannel = null;
  let heartbeatTimer = null;

  if (typeof BroadcastChannel !== 'undefined') {
    globalTradeChannel = new BroadcastChannel('kibimori_global_trade');
    globalTradeChannel.onmessage = (ev) => {
      if (ev.data?.type === 'TRADE_EVENT' && onTradeMessage) {
        onTradeMessage(ev.data.payload);
      }
    };
  }

  function broadcastTradeEvent(payload) {
    try {
      globalTradeChannel?.postMessage({ type: 'TRADE_EVENT', payload });
    } catch {
      // Ignore
    }
  }

  function makeRoomCode() {
    const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
    let out = 'KIBI-';
    for (let i = 0; i < 4; i++) out += chars[Math.floor(Math.random() * chars.length)];
    return out;
  }

  function disconnect() {
    if (heartbeatTimer) {
      clearInterval(heartbeatTimer);
      heartbeatTimer = null;
    }
    if (channel) {
      try {
        channel.postMessage({ type: 'LEAVE', nickname: session.nickname });
        channel.close();
      } catch {
        // Ignore
      }
      channel = null;
    }
    session.mode = 'solo';
    session.roomCode = '';
    session.peers = [];
    session.statusText = 'Single Player';
    const st = getState();
    if (st?.clock) st.clock.activePlayers = 1;
    if (onPeerUpdate) onPeerUpdate(session);
  }

  function attachChannel(roomCode) {
    if (typeof BroadcastChannel === 'undefined') return;
    channel = new BroadcastChannel(`kibimori_room_${roomCode}`);
    channel.onmessage = (ev) => {
      const msg = ev.data || {};
      if (!msg.type) return;

      if (msg.type === 'JOIN' && session.mode === 'host') {
        if (!session.peers.includes(msg.nickname)) session.peers.push(msg.nickname);
        const st = getState();
        if (st?.clock) st.clock.activePlayers = 1 + session.peers.length;
        channel.postMessage({
          type: 'WELCOME',
          hostName: session.nickname,
          peers: [session.nickname, ...session.peers],
          day: st?.clock?.day || 1,
          weather: st?.clock?.weather || 'Clear'
        });
        if (onPeerUpdate) onPeerUpdate(session);
      } else if (msg.type === 'WELCOME' && session.mode === 'guest') {
        session.peers = msg.peers || [];
        session.statusText = `Connected to ${msg.hostName} (${roomCode})`;
        const st = getState();
        if (st?.clock) st.clock.activePlayers = Math.max(1, session.peers.length);
        if (onPeerUpdate) onPeerUpdate(session);
      } else if (msg.type === 'LEAVE') {
        session.peers = session.peers.filter((p) => p !== msg.nickname);
        const st = getState();
        if (st?.clock) st.clock.activePlayers = Math.max(1, (session.mode === 'host' ? 1 : 0) + session.peers.length);
        if (onPeerUpdate) onPeerUpdate(session);
      }
    };
  }

  function startSolo(nickname = 'Player 1') {
    disconnect();
    session.nickname = nickname.trim() || 'Player 1';
    session.mode = 'solo';
    session.statusText = 'Single Player';
    return session;
  }

  function hostWorld(nickname = 'Host') {
    disconnect();
    session.nickname = nickname.trim() || 'Host';
    session.mode = 'host';
    session.roomCode = makeRoomCode();
    session.peers = [];
    session.statusText = `Hosting ${session.roomCode} (1 online)`;
    attachChannel(session.roomCode);
    if (onPeerUpdate) onPeerUpdate(session);
    return session;
  }

  function joinWorld(roomCode, nickname = 'Guest') {
    const cleanCode = String(roomCode || '').trim().toUpperCase();
    if (!cleanCode) return { ok: false, reason: 'Enter a Room Code (e.g. KIBI-4829).' };
    disconnect();
    session.nickname = nickname.trim() || 'Guest';
    session.mode = 'guest';
    session.roomCode = cleanCode;
    session.statusText = `Joined ${cleanCode} (syncing...)`;
    attachChannel(cleanCode);
    if (channel) {
      channel.postMessage({ type: 'JOIN', nickname: session.nickname });
      heartbeatTimer = setInterval(() => {
        if (channel && session.peers.length === 0) {
          channel.postMessage({ type: 'JOIN', nickname: session.nickname });
        }
      }, 2500);
    }
    if (onPeerUpdate) onPeerUpdate(session);
    return { ok: true, session };
  }

  return {
    getSession: () => session,
    startSolo,
    hostWorld,
    joinWorld,
    disconnect,
    broadcastTradeEvent
  };
}