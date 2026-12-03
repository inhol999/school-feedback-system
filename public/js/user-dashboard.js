(() => {
    const root = document.querySelector('[data-status-url]');
    if (!root) return;

    const labels = {
        Pending: 'pending',
        Assigned: 'pending',
        'Under Review': 'review',
        'Awaiting Admin Review': 'review',
        'Returned for Further Action': 'review',
        'In Progress': 'progress',
        Resolved: 'resolved'
    };
    const dateFormatter = new Intl.DateTimeFormat('en-PH', {
        timeZone: 'Asia/Manila',
        year: 'numeric',
        month: 'short',
        day: 'numeric',
        hour: 'numeric',
        minute: '2-digit'
    });

    async function refreshStatuses() {
        if (document.hidden) return;
        try {
            const response = await fetch(root.dataset.statusUrl, {
                headers: { Accept: 'application/json' },
                cache: 'no-store',
                credentials: 'same-origin'
            });
            if (!response.ok || !(response.headers.get('content-type') || '').includes('application/json')) return;
            const payload = await response.json();
            payload.requests.forEach(request => {
                const row = Array.from(root.querySelectorAll('[data-request-row]'))
                    .find(item => item.dataset.requestId === String(request.id));
                if (!row) return;
                const changed = row.dataset.status !== request.status_name;
                row.dataset.status = request.status_name;
                const badge = row.querySelector('[data-request-status] .badge');
                if (badge) {
                    badge.className = `badge badge--${labels[request.status_name] || 'pending'}`;
                    badge.textContent = request.status_name;
                }
                const updated = row.querySelector('[data-request-updated]');
                if (updated && request.last_updated_at) {
                    updated.textContent = dateFormatter.format(new Date(request.last_updated_at));
                }
                if (changed) {
                    const live = root.querySelector('[data-live-status]');
                    if (live) live.textContent = `A request status changed to ${request.status_name}.`;
                }
            });
        } catch (error) {
            console.error('Could not refresh request statuses:', error);
        }
    }

    window.setInterval(refreshStatuses, 20000);
})();
