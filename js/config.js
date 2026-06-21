// Firebase 配置
const firebaseConfig = {
    apiKey: "AIzaSyAvQl2JrKc8TfmPRYb5LKqotZwVXiE7HdE",
    authDomain: "game-477b8.firebaseapp.com",
    projectId: "game-477b8",
    storageBucket: "game-477b8.firebasestorage.app",
    messagingSenderId: "207540161147",
    appId: "1:207540161147:web:4c25d269128d4a7fd530de"
};

// 初始化 Firebase
firebase.initializeApp(firebaseConfig);

// 導出服務
const auth = firebase.auth();
const db = firebase.firestore();
