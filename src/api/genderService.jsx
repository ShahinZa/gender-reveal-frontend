import apiClient from './apiClient';
import { revealHeaders } from './revealAccess';

/**
 * Gender Service
 * Handles gender-related API calls
 */
const genderService = {
  async getStatusByCode(code, voterId = null) {
    const headers = { ...revealHeaders(code) };
    if (voterId) headers['X-Voter-Id'] = voterId;
    return apiClient.get(`/api/status/${encodeURIComponent(code)}`, true, headers);
  },

  async getMyStatus() {
    return apiClient.get('/api/my-status');
  },

  /**
   * Set gender (secret keeper action). Supports single gender string or array for twins/triplets.
   */
  async setGender(code, genderOrGenders, options = {}) {
    const payload = Array.isArray(genderOrGenders)
      ? { code, genders: genderOrGenders }
      : { code, gender: genderOrGenders };
    if (options.hideMultiplesBeforeReveal !== undefined) {
      payload.hideMultiplesBeforeReveal = Boolean(options.hideMultiplesBeforeReveal);
    }
    return apiClient.post('/api/set-gender', payload, false);
  },

  /**
   * Host directly sets gender ("I already know" mode)
   */
  async hostSetGender(genderOrGenders, options = {}) {
    const payload = Array.isArray(genderOrGenders)
      ? { genders: genderOrGenders }
      : { gender: genderOrGenders };
    if (options.hideMultiplesBeforeReveal !== undefined) {
      payload.hideMultiplesBeforeReveal = Boolean(options.hideMultiplesBeforeReveal);
    }
    return apiClient.post('/api/host-set-gender', payload, true);
  },

  /**
   * Reset a host-set reveal to start fresh
   */
  async hostResetGender(clearVotes = false) {
    return apiClient.delete(`/api/host-gender${clearVotes ? '?clearVotes=true' : ''}`, true);
  },

  /**
   * Cast or update a guest prediction vote (Team Boy / Team Girl / Mixed) with optional guest name
   */
  async castVote(code, voterId, choice, voterName = undefined) {
    const payload = { code, voterId, choice };
    if (voterName !== undefined) payload.voterName = voterName;
    return apiClient.post('/api/vote', payload, true, revealHeaders(code));
  },

  /**
   * Reveal gender (party action; supports forceStart for host in scheduled mode)
   */
  async revealGender(code, options = {}) {
    const payload = options.forceStart ? { code, forceStart: true } : { code };
    return apiClient.post('/api/reveal', payload, true, revealHeaders(code));
  },

  async getAudioByCode(code, type) {
    try {
      return await apiClient.get(`/api/audio/${code}/${type}`, false);
    } catch {
      return null;
    }
  },
};

export default genderService;
