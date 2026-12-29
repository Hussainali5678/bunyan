/* الضغط على تنبيه المهمة يفتح بُنيان على مهامك. */
self.addEventListener('notificationclick', e => { e.notification.close(); e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(l => (l[0] ? l[0].focus() : self.clients.openWindow('./#today')))); });
