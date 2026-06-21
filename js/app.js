const App = {
    init() {
        Auth.init();
    },

    onUserLogin(user) {
        document.getElementById('auth-screen').classList.add('hidden');
        document.getElementById('game-screen').classList.remove('hidden');

        document.getElementById('user-name').textContent = user.displayName || user.email;
        document.getElementById('user-avatar').src = user.photoURL || 
            `https://ui-avatars.com/api/?name=${encodeURIComponent(user.email)}&background=random`;

        // 啟動遊戲
        Game.start(user.uid);
        
        // 啟動地圖
        GameMap.init();
        
        // 啟動排行榜
        Leaderboard.init();
        
        // 啟動全域事件系統
        Events.init();
    },

    onUserLogout() {
        document.getElementById('auth-screen').classList.remove('hidden');
        document.getElementById('game-screen').classList.add('hidden');

        Game.stop();
        GameMap.stopTracking();
        Leaderboard.stop();

        document.getElementById('email').value = '';
        document.getElementById('password').value = '';
    }
};

document.addEventListener('DOMContentLoaded', () => {
    App.init();
});
