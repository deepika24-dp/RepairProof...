
import { initializeApp } from "https://www.gstatic.com/firebasejs/12.6.0/firebase-app.js";
import { getAuth } from "https://www.gstatic.com/firebasejs/12.6.0/firebase-auth.js";
import { getFirestore } from "https://www.gstatic.com/firebasejs/12.6.0/firebase-firestore.js";

const firebaseConfig = {
    apiKey: "AIzaSyCzV06DO5HdTyVi3yZXCHmRIIA3NpA1LrY",
    authDomain: "repairproof-fafa8.firebaseapp.com",
    projectId: "repairproof-fafa8",
    storageBucket: "repairproof-fafa8.firebasestorage.app",
    messagingSenderId: "651814587147",
    appId: "1:651814587147:web:980ec9a7c72b9e6a52700e"
};

const app = initializeApp(firebaseConfig);

const auth = getAuth(app);
const db = getFirestore(app);

export { app, auth, db };
