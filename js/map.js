const GameMap = {
    map: null,
    marker: null,
    watchId: null,
    position: { lat: 0, lng: 0 },

    init() {
        // 延遲初始化，確保 DOM 已顯示
        setTimeout(() => {
            // 初始化地圖（預設台北）
            this.map = L.map('map').setView([25.0330, 121.5654], 13);

            // 使用 OpenStreetMap 圖層
            L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
                attribution: '© OpenStreetMap contributors'
            }).addTo(this.map);

            // 自定義圖標
            const playerIcon = L.divIcon({
                className: 'player-marker',
                iconSize: [20, 20],
                iconAnchor: [10, 10]
            });

            // 建立玩家標記
            this.marker = L.marker([25.0330, 121.5654], { icon: playerIcon }).addTo(this.map);
            this.marker.bindPopup('<b>你在這裡！</b>');

            // 強制重新計算地圖大小
            this.map.invalidateSize();

            // 開始追蹤位置
            this.startTracking();
        }, 100);
    },

    startTracking() {
        if (!navigator.geolocation) {
            Game.addMessage('⚠️ 你的瀏覽器不支援地理位置');
            return;
        }

        Game.addMessage('📍 正在取得位置...');

        // 立即取得一次位置
        this.getCurrentPosition();

        // 持續追蹤位置
        this.watchId = navigator.geolocation.watchPosition(
            (position) => this.onPositionUpdate(position),
            (error) => this.onPositionError(error),
            {
                enableHighAccuracy: true,
                maximumAge: 0,
                timeout: 10000
            }
        );
    },

    getCurrentPosition() {
        navigator.geolocation.getCurrentPosition(
            (position) => this.onPositionUpdate(position),
            (error) => this.onPositionError(error),
            {
                enableHighAccuracy: true,
                maximumAge: 0,
                timeout: 10000
            }
        );
    },

    onPositionUpdate(position) {
        const { latitude, longitude, accuracy } = position.coords;
        
        this.position.lat = latitude;
        this.position.lng = longitude;

        // 更新地圖
        this.marker.setLatLng([latitude, longitude]);
        this.map.setView([latitude, longitude], this.map.getZoom());

        // 更新 UI
        document.getElementById('lat').textContent = latitude.toFixed(6);
        document.getElementById('lng').textContent = longitude.toFixed(6);

        // 顯示精確度
        if (accuracy > 1000) {
            Game.addMessage(`⚠️ 定位精度較低（誤差 ${Math.round(accuracy)} 公尺），建議使用手機`);
        }

        // 計算移動距離並加分
        Game.onMove(latitude, longitude);
    },

    onPositionError(error) {
        const messages = {
            1: '⚠️ 定位權限被拒絕',
            2: '⚠️ 無法取得位置',
            3: '⚠️ 定位超時'
        };
        Game.addMessage(messages[error.code] || '⚠️ 定位錯誤');
    },

    stopTracking() {
        if (this.watchId !== null) {
            navigator.geolocation.clearWatch(this.watchId);
            this.watchId = null;
        }
    },

    // 計算兩點間距離（公里）
    calculateDistance(lat1, lng1, lat2, lng2) {
        const R = 6371; // 地球半徑（公里）
        const dLat = this.toRad(lat2 - lat1);
        const dLng = this.toRad(lng2 - lng1);
        const a = Math.sin(dLat / 2) * Math.sin(dLat / 2) +
                  Math.cos(this.toRad(lat1)) * Math.cos(this.toRad(lat2)) *
                  Math.sin(dLng / 2) * Math.sin(dLng / 2);
        const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
        return R * c;
    },

    toRad(deg) {
        return deg * (Math.PI / 180);
    }
};
