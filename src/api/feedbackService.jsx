import apiClient from './apiClient';

/**
 * Feedback Service
 * Handles user feedback submission and owner inbox queries
 */
const feedbackService = {
  /**
   * Submit host feedback from the dashboard
   */
  async submit({ category = 'general', rating = null, message, allowContact = true, context = {} }) {
    return apiClient.post('/api/feedback', {
      category,
      rating,
      message,
      allowContact,
      context,
    });
  },

  /**
   * List feedback submissions (private Owner Inbox — ADMIN_EMAILS only)
   */
  async list({ status = 'all', category = 'all', page = 1, limit = 50 } = {}) {
    const params = new URLSearchParams();
    if (status && status !== 'all') params.set('status', status);
    if (category && category !== 'all') params.set('category', category);
    if (page > 1) params.set('page', String(page));
    if (limit !== 50) params.set('limit', String(limit));
    const qs = params.toString();
    return apiClient.get(`/api/feedback${qs ? `?${qs}` : ''}`);
  },

  /**
   * Update review status of a feedback item ('new' | 'reviewed' | 'archived')
   */
  async updateStatus(id, status) {
    return apiClient.put(`/api/feedback/${encodeURIComponent(id)}`, { status });
  },

  /**
   * Permanently delete a feedback item
   */
  async remove(id) {
    return apiClient.delete(`/api/feedback/${encodeURIComponent(id)}`);
  },
};

export default feedbackService;
