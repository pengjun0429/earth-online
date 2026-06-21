const Leaderboard = {
    unsubscribe: null,

    init() {
        this.listen();
    },

    async update(userId, points, distance) {
        try {
            const user = auth.currentUser;
            if (!user) return;

            await db.collection('leaderboard').doc(userId).set({
                userId: userId,
                displayName: user.displayName || user.email.split('@')[0],
                photoURL: user.photoURL || '',
                points: points,
                distance: distance || 0,
                updatedAt: firebase.firestore.FieldValue.serverTimestamp()
            });
        } catch (error) {
            console.error('更新排行榜失敗:', error);
        }
    },

    listen() {
        this.unsubscribe = db.collection('leaderboard')
            .orderBy('points', 'desc')
            .limit(10)
            .onSnapshot((snapshot) => {
                this.render(snapshot.docs);
            });
    },

    render(docs) {
        const container = document.getElementById('leaderboard');
        if (!container) return;

        if (docs.length === 0) {
            container.innerHTML = '<div class="leaderboard-item">暫無數據</div>';
            return;
        }

        container.innerHTML = docs.map((doc, index) => {
            const data = doc.data();
            const rankClass = index === 0 ? 'gold' : index === 1 ? 'silver' : index === 2 ? 'bronze' : '';
            
            return `
                <div class="leaderboard-item">
                    <div class="rank ${rankClass}">${index + 1}</div>
                    <div class="leaderboard-name">${data.displayName}</div>
                    <div class="leaderboard-points">${this.formatPoints(data.points)}</div>
                </div>
            `;
        }).join('');
    },

    formatPoints(points) {
        if (points >= 1e12) return (points / 1e12).toFixed(2) + '兆';
        if (points >= 1e8) return (points / 1e8).toFixed(2) + '億';
        if (points >= 1e4) return (points / 1e4).toFixed(2) + '萬';
        return Math.floor(points).toLocaleString();
    },

    stop() {
        if (this.unsubscribe) {
            this.unsubscribe();
            this.unsubscribe = null;
        }
    }
};
