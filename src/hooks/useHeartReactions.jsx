import { useState, useCallback, useRef, useEffect } from 'react';

/**
 * Custom hook for Instagram-style heart reactions
 * Follows Single Responsibility Principle - only handles heart reaction logic
 *
 * @param {Object} options - Configuration options
 * @param {React.RefObject} options.socketRef - Reference to WebSocket connection
 * @param {string} options.roomCode - Room code for broadcasting
 * @param {number} options.cooldownMs - Cooldown between hearts (default: 250ms)
 * @param {number} options.heartDuration - How long hearts stay visible (default: 2000ms)
 */
const HEART_COLORS = ['#fb7185', '#f472b6', '#ff6b6b', '#f43f5e', '#fb923c', '#ec4899'];

const useHeartReactions = ({
  socketRef,
  roomCode,
  guestNameRef = null,
  onNeedsRejoin = null,
  cooldownMs = 220,
  heartDuration = 2200,
  reactorDuration = 3600,
}) => {
  const [hearts, setHearts] = useState([]);
  const [reactors, setReactors] = useState([]);
  const heartIdRef = useRef(0);
  const lastHeartTimeRef = useRef(0);
  const reactorTimersRef = useRef(new Map());
  const onNeedsRejoinRef = useRef(onNeedsRejoin);
  onNeedsRejoinRef.current = onNeedsRejoin;

  const recordNamedReactor = useCallback(
    (cleanName, color) => {
      if (!cleanName) return;
      const key = cleanName.toLowerCase();

      setReactors(prev => {
        const existing = prev.find(r => r.key === key);
        const nextItem = existing
          ? { ...existing, name: cleanName, count: existing.count + 1, updatedAt: Date.now() }
          : { key, name: cleanName, color, count: 1, updatedAt: Date.now() };
        const without = prev.filter(r => r.key !== key);
        const merged = [...without, nextItem];
        return merged.length > 3 ? merged.slice(merged.length - 3) : merged;
      });

      const prevTimer = reactorTimersRef.current.get(key);
      if (prevTimer) clearTimeout(prevTimer);
      const timer = setTimeout(() => {
        reactorTimersRef.current.delete(key);
        setReactors(prev => prev.filter(r => r.key !== key));
      }, reactorDuration);
      reactorTimersRef.current.set(key, timer);
    },
    [reactorDuration]
  );

  // Spawn a single floating heart + update the calm stationary reactor feed for named senders
  const spawnHeart = useCallback(
    (senderName = '') => {
      const id = heartIdRef.current++;
      const cleanName = typeof senderName === 'string' ? senderName.trim().slice(0, 24) : '';
      const color = HEART_COLORS[Math.floor(Math.random() * HEART_COLORS.length)];
      const heart = {
        id,
        x: 68 + Math.random() * 22,
        color,
        scale: 0.78 + Math.random() * 0.4,
        rotation: -14 + Math.random() * 28,
        drift: -20 + Math.random() * 40,
      };

      setHearts(prev => {
        const trimmed = prev.length >= 25 ? prev.slice(prev.length - 24) : prev;
        return [...trimmed, heart];
      });

      if (cleanName) {
        recordNamedReactor(cleanName, color);
      }

      setTimeout(() => {
        setHearts(prev => prev.filter(h => h.id !== id));
      }, heartDuration);
    },
    [heartDuration, recordNamedReactor]
  );

  // Send heart via WebSocket (rate limited, carries optional guest nickname, self-heals dropped mobile sockets)
  const sendHeart = useCallback(() => {
    const now = Date.now();
    if (now - lastHeartTimeRef.current < cooldownMs) return false;
    lastHeartTimeRef.current = now;

    const myName = guestNameRef?.current || '';
    spawnHeart(myName);

    const normalizedCode = String(roomCode || '').toUpperCase();
    const payload = myName ? { code: normalizedCode, name: myName } : normalizedCode;
    const socket = socketRef?.current;

    if (socket?.connected) {
      socket.emit('send-heart', payload, ack => {
        if (ack && ack.ok === false && ack.code === 'NOT_IN_ROOM') {
          onNeedsRejoinRef.current?.(payload);
        }
      });
    } else {
      onNeedsRejoinRef.current?.(payload);
    }

    return true;
  }, [socketRef, roomCode, guestNameRef, cooldownMs, spawnHeart]);

  // Clear all hearts & active reactor pills
  const clearHearts = useCallback(() => {
    setHearts([]);
    setReactors([]);
    for (const t of reactorTimersRef.current.values()) clearTimeout(t);
    reactorTimersRef.current.clear();
  }, []);

  useEffect(
    () => () => {
      for (const t of reactorTimersRef.current.values()) clearTimeout(t);
      reactorTimersRef.current.clear();
    },
    []
  );

  return {
    hearts,
    reactors,
    sendHeart,
    spawnHeart,
    clearHearts,
    heartCount: hearts.length,
  };
};

export default useHeartReactions;
