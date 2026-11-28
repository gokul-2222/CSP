/**
 * ChatController.js — SafePath FAQ Chatbot Controller
 *
 * WebLLM completely removed.
 * No AI, no GPU, no model downloads.
 *
 * Responsibilities:
 *  - Submit customer support requests to the backend
 *  - Provide a typed result back to the widget
 */

/**
 * Submit a customer support request to the backend.
 * Returns { ok: true, ticketId, message } on success.
 * Returns { ok: false, message } on validation or network failure.
 */
export async function submitSupportRequest({ name, email, subject, description }) {
    // Client-side validation before hitting network
    if (!name?.trim())        return { ok: false, message: 'Please enter your full name.' };
    if (!email?.trim())       return { ok: false, message: 'Please enter your email address.' };
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
        return { ok: false, message: 'Please enter a valid email address.' };
    }
    if (!subject?.trim())     return { ok: false, message: 'Please enter a subject.' };
    if (!description?.trim()) return { ok: false, message: 'Please describe your issue.' };

    try {
        const response = await fetch('/api/v1/support', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                name: name.trim(),
                email: email.trim(),
                subject: subject.trim(),
                description: description.trim()
            })
        });

        const data = await response.json();

        if (!response.ok) {
            return { ok: false, message: data?.message || 'Server error. Please try again.' };
        }

        return {
            ok: true,
            ticketId: data?.data?.ticketId || '',
            message: data?.data?.message || 'Request submitted successfully.'
        };

    } catch (err) {
        return {
            ok: false,
            message: 'Could not connect to the server. Please check your connection and try again.'
        };
    }
}
