const Game = {
    state: {
        points: 0,
        pointsPerSecond: 1,
        totalEarned: 0,
        totalDistance: 0,
        lastPosition: null,
        startTime: Date.now(),
        lastSave: Date.now(),
        lastOnline: Date.now(),
        hasBoost: false, // 核心加成 1.5x
        totalPlayTime: 0
    },
    
    interval: null,
    userId: null,
    onlinePlayers: 1,

    start(userId) {
        this.userId = userId;
        this.load();
        this.calculateOfflineEarnings();
        this.startLoop();
        this.updateUI();
        this.addMessage('🌍 歡迎來到地球Online！');
    },

    stop() {
        if (this.interval) {
            clearInterval(this.interval);
            this.interval = null;
        }
        this.save();
        this.userId = null;
    },

    startLoop() {
        this.interval = setInterval(() => {
            this.update();
        }, 1000 / 30);
    },

    update() {
        const now = Date.now();
        
        // 計算倍率（事件 + 加成）
        let multiplier = Events.getMultiplier();
        if (this.state.hasBoost) {
            multiplier *= 1.5; // 核心加成 1.5x
        }
        
        // 每秒獲得點數
        const pointsThisFrame = (this.state.pointsPerSecond * multiplier) / 30;
        this.state.points += pointsThisFrame;
        this.state.totalEarned += pointsThisFrame;
        this.state.lastOnline = now;
        
        this.updateUI();
    },

    onMove(lat, lng) {
        if (this.state.lastPosition) {
            const distance = GameMap.calculateDistance(
                this.state.lastPosition.lat,
                this.state.lastPosition.lng,
                lat,
                lng
            );
            
            // 移動超過 10 公尺才算
            if (distance > 0.01) {
                this.state.totalDistance += distance;
                // 每移動 1 公里獲得 10 點
                const bonus = Math.floor(distance * 10);
                if (bonus > 0) {
                    this.state.points += bonus;
                    this.state.totalEarned += bonus;
                    this.addMessage(`🚶 移動 ${distance.toFixed(2)} 公里，獲得 ${bonus} 點！`);
                }
            }
        }
        
        this.state.lastPosition = { lat, lng };
    },

    calculateOfflineEarnings() {
        const now = Date.now();
        const offlineSeconds = (now - this.state.lastOnline) / 1000;
        
        if (offlineSeconds > 10) {
            const offlineEarnings = Math.floor(this.state.pointsPerSecond * offlineSeconds * 0.5);
            this.state.points += offlineEarnings;
            this.state.totalEarned += offlineEarnings;
            this.addMessage(`💤 離線 ${this.formatTimeShort(offlineSeconds)}，獲得 ${offlineEarnings} 點！`);
        }
    },

    addMessage(text) {
        const container = document.getElementById('messages');
        if (!container) return;

        const now = new Date();
        const timeStr = now.toLocaleTimeString('zh-TW');
        
        const div = document.createElement('div');
        div.className = 'message-item';
        div.innerHTML = `
            <div>${text}</div>
            <div class="message-time">${timeStr}</div>
        `;
        
        container.insertBefore(div, container.firstChild);
        
        // 最多保留 50 則訊息
        while (container.children.length > 50) {
            container.removeChild(container.lastChild);
        }
    },

    updateUI() {
        document.getElementById('points').textContent = this.formatNumber(this.state.points);
        
        // 計算目前倍率
        let multiplier = Events.getMultiplier();
        if (this.state.hasBoost) {
            multiplier *= 1.5;
        }
        
        document.getElementById('multiplier').textContent = multiplier.toFixed(1) + 'x';
        document.getElementById('rate').textContent = Math.floor(this.state.pointsPerSecond * multiplier);
        
        // 計算在線時長
        const elapsed = (Date.now() - this.state.startTime) / 1000;
        document.getElementById('play-time').textContent = this.formatTime(elapsed);
        
        // 顯示/隱藏加成指示器
        const boostIndicator = document.getElementById('boost-indicator');
        if (boostIndicator) {
            if (this.state.hasBoost) {
                boostIndicator.classList.remove('hidden');
            } else {
                boostIndicator.classList.add('hidden');
            }
        }
    },

    formatNumber(num) {
        if (num >= 1e12) return (num / 1e12).toFixed(2) + '兆';
        if (num >= 1e8) return (num / 1e8).toFixed(2) + '億';
        if (num >= 1e4) return (num / 1e4).toFixed(2) + '萬';
        return Math.floor(num).toLocaleString();
    },

    formatTime(seconds) {
        const hrs = Math.floor(seconds / 3600);
        const mins = Math.floor((seconds % 3600) / 60);
        const secs = Math.floor(seconds % 60);
        return `${hrs.toString().padStart(2, '0')}:${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
    },

    formatTimeShort(seconds) {
        if (seconds >= 3600) {
            return Math.floor(seconds / 3600) + '小時';
        } else if (seconds >= 60) {
            return Math.floor(seconds / 60) + '分鐘';
        }
        return Math.floor(seconds) + '秒';
    },

    async save() {
        if (!this.userId) return;
        
        this.state.lastSave = Date.now();
        this.state.totalPlayTime += (Date.now() - this.state.startTime) / 1000;
        
        try {
            await db.collection('users').doc(this.userId).set({
                points: this.state.points,
                pointsPerSecond: this.state.pointsPerSecond,
                totalEarned: this.state.totalEarned,
                totalDistance: this.state.totalDistance,
                lastSave: this.state.lastSave,
                lastOnline: this.state.lastOnline,
                hasBoost: this.state.hasBoost,
                totalPlayTime: this.state.totalPlayTime
            }, { merge: true });
            
            Leaderboard.update(this.userId, this.state.points, this.state.totalDistance);
        } catch (error) {
            console.error('存檔失敗:', error);
        }
    },

    async load() {
        if (!this.userId) return;
        
        try {
            const doc = await db.collection('users').doc(this.userId).get();
            if (doc.exists) {
                const data = doc.data();
                this.state = {
                    ...this.state,
                    ...data
                };
            }
        } catch (error) {
            console.error('讀取失敗:', error);
        }
    }
};

// 離開頁面時存檔
window.addEventListener('beforeunload', () => {
    Game.save();
});

// 定時存檔
setInterval(() => {
    Game.save();
}, 30000);
