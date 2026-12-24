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
  cooldownMs = 250,
  heartDuration = 2200,
}) => {
  const [hearts, setHearts] = useState([]);
  const heartIdRef = useRef(0);
  const lastHeartTimeRef = useRef(0);

  // Spawn a single heart with optional sender name tag
  const spawnHeart = useCallback(
    (senderName = '') => {
      const id = heartIdRef.current++;
      const cleanName = typeof senderName === 'string' ? senderName.trim().slice(0, 24) : '';
      const heart = {
        id,
        name: cleanName,
        // Keep named hearts slightly further from the right edge so the name tag never clips
        x: cleanName ? 56 + Math.random() * 24 : 72 + Math.random() * 16,
        color: ['#fb7185', '#f472b6', '#ff6b6b', '#f43f5e', '#fb923c', '#ec4899'][
          Math.floor(Math.random() * 6)
        ],
        scale: 0.78 + Math.random() * 0.42,
        rotation: -14 + Math.random() * 28,
        drift: -18 + Math.random() * 36,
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

  // Send heart via WebSocket (rate limited, carries optional guest nickname)
  const sendHeart = useCallback(() => {
    const now = Date.now();
    if (now - lastHeartTimeRef.current < cooldownMs) return false;
    lastHeartTimeRef.current = now;

    const myName = guestNameRef?.current || '';
    spawnHeart(myName);

    if (socketRef?.current?.connected) {
      socketRef.current.emit('send-heart', myName ? { code: roomCode, name: myName } : roomCode);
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
