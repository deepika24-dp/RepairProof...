
import { initializeApp } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-app.js";

import {
    getAuth
} from "https://www.gstatic.com/firebasejs/10.14.1/firebase-auth.js";

import {
    getFirestore
} from "https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js";

const firebaseConfig = {
    apiKey: "AIzaSyCzV06DO5HdTyVi3yZXCHmRIIA3NpA1LrY",
    authDomain: "repairproof-fafa8.firebaseapp.com",
    projectId: "repairproof-fafa8",
    storageBucket: "repairproof-fafa8.firebasestorage.app",
    messagingSenderId: "651814587147",
    appId: "1:651814587147:web:980ec9a7c72b9e6a52700e",
    measurementId: "G-S9G6DDBV45"
};

const app = initializeApp(firebaseConfig);

export const auth = getAuth(app);
export const db = getFirestore(app);
