(function () {
    'use strict';

    var root = document.querySelector('.notifications-page[data-notification-count-url]');
    if (!root) return;

    var unreadOutput = root.querySelector('[data-unread-count]');
    var live = root.querySelector('[data-notification-live]');
    var newNotice = root.querySelector('[data-new-notifications]');
    var baselineUnread = Number(unreadOutput && unreadOutput.textContent) || 0;

    function updateCounts(counts) {
        var all = Number(counts.all) || 0;
        var unread = Number(counts.unread) || 0;
        root.querySelectorAll('[data-filter-count]').forEach(function (count) {
            if (count.dataset.filterCount === 'all') count.textContent = all;
            if (count.dataset.filterCount === 'unread') count.textContent = unread;
            if (count.dataset.filterCount === 'read') count.textContent = Number(counts.read) || 0;
        });
        if (unreadOutput) unreadOutput.textContent = unread;
        if (!unread) {
            var markAllForm = root.querySelector('[data-mark-all]');
            if (markAllForm) markAllForm.remove();
        }
        if (live) live.textContent = unread + ' unread notification' + (unread === 1 ? '' : 's');
        baselineUnread = unread;
    }

    function showEmptyState() {
        var center = root.querySelector('.notification-center');
        if (!center || center.classList.contains('is-empty') || center.querySelector('[data-notification-card]')) return;
        center.classList.add('is-empty');
        var heading = document.createElement('h2');
        heading.textContent = 'You are all caught up';
        var message = document.createElement('p');
        message.textContent = 'New request updates will appear here.';
        center.appendChild(heading);
        center.appendChild(message);
    }

    function markCardRead(card) {
        if (!card || card.dataset.unread !== 'true') return;
        card.dataset.unread = 'false';
        card.classList.remove('is-unread');
        var label = card.querySelector('.notification-unread-label');
        if (label) label.remove();
        var form = card.querySelector('.notification-card__action');
        if (form) form.remove();

        if (root.dataset.filter === 'unread') {
            card.remove();
            showEmptyState();
        }
    }

    root.addEventListener('submit', function (event) {
        var form = event.target.closest('[data-notification-form]');
        if (!form) return;
        event.preventDefault();

        var button = form.querySelector('button[type="submit"]');
        if (button) button.disabled = true;
        fetch(form.action, {
            method: 'POST',
            headers: {
                Accept: 'application/json',
                'Content-Type': 'application/x-www-form-urlencoded;charset=UTF-8'
            },
            body: new URLSearchParams(new FormData(form)),
            credentials: 'same-origin'
        }).then(function (response) {
            if (!response.ok) throw new Error('Could not update notification read state.');
            return response.json();
        }).then(function (result) {
            if (form.hasAttribute('data-mark-all')) {
                root.querySelectorAll('[data-notification-card]').forEach(markCardRead);
                form.remove();
            } else {
                markCardRead(form.closest('[data-notification-card]'));
            }
            updateCounts(result);
            showEmptyState();
        }).catch(function (error) {
            console.error(error);
            if (live) live.textContent = 'Could not update the notification. Please try again.';
            if (button) button.disabled = false;
        });
    });

    function refreshUnreadCount() {
        if (document.hidden) return;
        fetch(root.dataset.notificationCountUrl, {
            headers: { Accept: 'application/json' },
            cache: 'no-store',
            credentials: 'same-origin'
        }).then(function (response) {
            if (!response.ok) throw new Error('Could not refresh notification count.');
            return response.json();
        }).then(function (result) {
            var unread = Number(result.unread) || 0;
            if (unread > baselineUnread && newNotice) newNotice.hidden = false;
            if (
                unread !== baselineUnread ||
                Number(result.all) !== Number(root.querySelector('[data-filter-count="all"]') && root.querySelector('[data-filter-count="all"]').textContent) ||
                Number(result.read) !== Number(root.querySelector('[data-filter-count="read"]') && root.querySelector('[data-filter-count="read"]').textContent)
            ) {
                updateCounts(result);
            }
        }).catch(function (error) {
            console.error(error);
        });
    }

    window.setInterval(refreshUnreadCount, 20000);
})();
