import { useState, useCallback, useRef } from 'react';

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
const useHeartReactions = ({
  socketRef,
  roomCode,
  guestNameRef = null,
  onNeedsRejoin = null,
  cooldownMs = 220,
  heartDuration = 2800,
}) => {
  const [hearts, setHearts] = useState([]);
  const heartIdRef = useRef(0);
  const lastHeartTimeRef = useRef(0);
  const onNeedsRejoinRef = useRef(onNeedsRejoin);
  onNeedsRejoinRef.current = onNeedsRejoin;

  // Spawn a single heart with optional sender name tag
  const spawnHeart = useCallback(
    (senderName = '') => {
      const id = heartIdRef.current++;
      const cleanName = typeof senderName === 'string' ? senderName.trim().slice(0, 24) : '';
      const heart = {
        id,
        name: cleanName,
        // Center named reactions well inside the viewport so name pills never clip on narrow phones
        x: cleanName ? 24 + Math.random() * 52 : 68 + Math.random() * 20,
        color: ['#fb7185', '#f472b6', '#ff6b6b', '#f43f5e', '#fb923c', '#ec4899'][
          Math.floor(Math.random() * 6)
        ],
        scale: cleanName ? 0.96 + Math.random() * 0.14 : 0.78 + Math.random() * 0.38,
        rotation: -12 + Math.random() * 24,
        drift: cleanName ? -12 + Math.random() * 24 : -18 + Math.random() * 36,
      };

      setHearts(prev => {
        const trimmed = prev.length >= 25 ? prev.slice(prev.length - 24) : prev;
        return [...trimmed, heart];
      });

      setTimeout(() => {
        setHearts(prev => prev.filter(h => h.id !== id));
      }, heartDuration);
    },
    [heartDuration]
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

  // Clear all hearts (useful for cleanup)
  const clearHearts = useCallback(() => {
    setHearts([]);
  }, []);

  return {
    hearts,
    sendHeart,
    spawnHeart,
    clearHearts,
    heartCount: hearts.length,
  };
};

export default useHeartReactions;
