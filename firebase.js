import { initializeApp } from "firebase/app";
import { getFirestore } from "firebase/firestore";
import { getAuth } from "firebase/auth";
import { getStorage } from "firebase/storage";

const firebaseConfig = {
  apiKey: "AIzaSyD4jwpmNWTb_Vls2XbsoyEIKAWvxWd0b1Q",
  authDomain: "ads-app-proj.firebaseapp.com",
  projectId: "ads-app-proj",
  storageBucket: "ads-app-proj.firebasestorage.app",
  messagingSenderId: "161932190851",
  appId: "1:161932190851:web:7039d814382d364c9fa7b6",
  measurementId: "G-09WDG312YE"
};

const app = initializeApp(firebaseConfig);
export const db = getFirestore(app);
export const auth = getAuth(app);
export const storage = getStorage(app);
