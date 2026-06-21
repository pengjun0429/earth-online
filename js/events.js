const Events = {
    currentEvent: null,
    eventTimer: null,
    eventEndTime: null,

    // 事件配置
    configs: {
        quantum_burst: {
            name: '⚡ 量子爆發',
            description: '所有在線節點生存時間與點數累積速度提升為 3.0 倍！',
            duration: 2 * 60 * 60 * 1000, // 2 小時
            multiplier: 3.0,
            icon: '⚡'
        },
        solar_storm: {
            name: '🩸 太陽風暴',
            description: '斷線扣除 100 點，倖存者獲得 200 點獎勵！',
            duration: 1 * 60 * 60 * 1000, // 1 小時
            penalty: 100,
            reward: 200,
            icon: '🩸'
        },
        data_gold_rush: {
            name: '🟡 數據淘金潮',
            description: '極其罕見！點數累積速度狂飆至 5.0 倍！',
            duration: 15 * 60 * 1000, // 15 分鐘
            multiplier: 5.0,
            icon: '🟡'
        },
        satellite_alignment: {
            name: '🟢 衛星連線最佳化',
            description: '基礎倍率 1.0x，每多 1 人在線 +0.1x！',
            duration: 2 * 60 * 60 * 1000, // 2 小時
            baseMultiplier: 1.0,
            perPlayerBonus: 0.1,
            icon: '🟢'
        },
        system_maintenance: {
            name: '⚠️ 系統維護模式',
            description: '點數累積降低為 0.5 倍，撐過去獲得 500 點補償！',
            duration: 30 * 60 * 1000, // 30 分鐘
            multiplier: 0.5,
            reward: 500,
            icon: '⚠️'
        }
    },

    init() {
        this.showBanner();
        this.startRandomEvents();
    },

    // 隨機觸發事件
    startRandomEvents() {
        // 每 5-15 分鐘有機率觸發事件
        const checkInterval = () => {
            const randomTime = (Math.random() * 10 + 5) * 60 * 1000; // 5-15 分鐘
            
            this.eventTimer = setTimeout(() => {
                if (!this.currentEvent) {
                    this.triggerRandomEvent();
                }
                checkInterval();
            }, randomTime);
        };
        
        checkInterval();
    },

    triggerRandomEvent() {
        const eventKeys = Object.keys(this.configs);
        const randomKey = eventKeys[Math.floor(Math.random() * eventKeys.length)];
        this.startEvent(randomKey);
    },

    startEvent(eventKey) {
        const config = this.configs[eventKey];
        if (!config) return;

        this.currentEvent = {
            key: eventKey,
            config: config,
            startTime: Date.now(),
            endTime: Date.now() + config.duration
        };

        this.eventEndTime = this.currentEvent.endTime;

        // 顯示事件橫幅
        this.showEventBanner(config);

        // 訊息通知
        Game.addMessage(`🚨 全域事件觸發：${config.name}`);
        Game.addMessage(`📝 ${config.description}`);
        Game.addMessage(`⏱️ 持續時間：${this.formatDuration(config.duration)}`);

        // 設定事件結束計時
        setTimeout(() => {
            this.endEvent(eventKey);
        }, config.duration);
    },

    endEvent(eventKey) {
        const config = this.configs[eventKey];
        
        if (eventKey === 'solar_storm') {
            // 太陽風暴結束，發放獎勵
            Game.addMessage('🩸 太陽風暴結束！恭喜倖存者獲得 200 點獎勵！');
            Game.state.points += 200;
            Game.state.totalEarned += 200;
        } else if (eventKey === 'system_maintenance') {
            // 系統維護結束，發放補償
            Game.addMessage('⚠️ 系統維護結束！感謝陪伴，獲得 500 點補償！');
            Game.state.points += 500;
            Game.state.totalEarned += 500;
        } else {
            Game.addMessage(`📢 ${config.name} 已結束`);
        }

        this.currentEvent = null;
        this.hideEventBanner();
    },

    // 太陽風暴懲罰（斷線時呼叫）
    onDisconnect() {
        if (this.currentEvent && this.currentEvent.key === 'solar_storm') {
            // 檢查是否有加成（豁免權限）
            if (Game.state.hasBoost) {
                Game.addMessage('🛡️ 風暴豁免權限啟動！免疫太陽風暴懲罰！');
                return false;
            }
            
            Game.addMessage('🩸 太陽風暴懲罰：扣除 100 點！');
            Game.state.points = Math.max(0, Game.state.points - 100);
            return true;
        }
        return false;
    },

    // 取得目前倍率
    getMultiplier() {
        if (!this.currentEvent) return 1.0;

        const config = this.currentEvent.config;
        
        switch (this.currentEvent.key) {
            case 'quantum_burst':
            case 'data_gold_rush':
                return config.multiplier || 1.0;
            
            case 'satellite_alignment':
                return config.baseMultiplier + (Game.onlinePlayers || 0) * config.perPlayerBonus;
            
            case 'system_maintenance':
                return config.multiplier || 1.0;
            
            default:
                return 1.0;
        }
    },

    showEventBanner(config) {
        const banner = document.getElementById('event-banner');
        if (banner) {
            banner.innerHTML = `
                <div class="event-icon">${config.icon}</div>
                <div class="event-info">
                    <div class="event-name">${config.name}</div>
                    <div class="event-desc">${config.description}</div>
                </div>
                <div class="event-timer" id="event-countdown"></div>
            `;
            banner.className = 'event-banner active';
            banner.style.display = 'flex';
            
            this.startCountdown();
        }
    },

    hideEventBanner() {
        const banner = document.getElementById('event-banner');
        if (banner) {
            banner.style.display = 'none';
            banner.className = 'event-banner';
        }
        if (this.countdownInterval) {
            clearInterval(this.countdownInterval);
        }
    },

    startCountdown() {
        this.countdownInterval = setInterval(() => {
            const now = Date.now();
            const remaining = Math.max(0, this.eventEndTime - now);
            
            const countdown = document.getElementById('event-countdown');
            if (countdown) {
                countdown.textContent = `剩餘 ${this.formatDuration(remaining)}`;
            }
            
            if (remaining <= 0) {
                clearInterval(this.countdownInterval);
            }
        }, 1000);
    },

    formatDuration(ms) {
        const totalSeconds = Math.floor(ms / 1000);
        const hours = Math.floor(totalSeconds / 3600);
        const minutes = Math.floor((totalSeconds % 3600) / 60);
        const seconds = totalSeconds % 60;
        
        if (hours > 0) {
            return `${hours}時 ${minutes}分 ${seconds}秒`;
        } else if (minutes > 0) {
            return `${minutes}分 ${seconds}秒`;
        }
        return `${seconds}秒`;
    },

    showBanner() {
        // 初始隱藏事件橫幅
        const banner = document.getElementById('event-banner');
        if (banner) {
            banner.style.display = 'none';
        }
    }
};
