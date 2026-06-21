const Auth = {
    init() {
        this.setupEventListeners();
        this.checkAuthState();
    },

    setupEventListeners() {
        // Google 登入
        document.getElementById('google-login').addEventListener('click', () => {
            this.loginWithGoogle();
        });

        // 郵箱登入/註冊
        document.getElementById('email-form').addEventListener('submit', (e) => {
            e.preventDefault();
            this.loginWithEmail();
        });

        // 登出
        document.getElementById('logout-btn').addEventListener('click', () => {
            this.logout();
        });
    },

    async loginWithGoogle() {
        try {
            const provider = new firebase.auth.GoogleAuthProvider();
            await auth.signInWithPopup(provider);
        } catch (error) {
            console.error('Google 登入失敗:', error);
            alert('登入失敗: ' + error.message);
        }
    },

    async loginWithEmail() {
        const email = document.getElementById('email').value;
        const password = document.getElementById('password').value;

        try {
            // 嘗試登入
            await auth.signInWithEmailAndPassword(email, password);
        } catch (error) {
            if (error.code === 'auth/user-not-found') {
                // 用戶不存在，嘗試註冊
                try {
                    await auth.createUserWithEmailAndPassword(email, password);
                } catch (regError) {
                    console.error('註冊失敗:', regError);
                    alert('註冊失敗: ' + regError.message);
                }
            } else {
                console.error('登入失敗:', error);
                alert('登入失敗: ' + error.message);
            }
        }
    },

    async logout() {
        Game.stop();
        await auth.signOut();
    },

    checkAuthState() {
        auth.onAuthStateChanged((user) => {
            if (user) {
                App.onUserLogin(user);
            } else {
                App.onUserLogout();
            }
        });
    },

    getCurrentUser() {
        return auth.currentUser;
    }
};
