import { initializeApp } from "firebase/app";
import { getFirestore } from "firebase/firestore";
import { getAuth } from "firebase/auth";

// User's Real Configuration
const firebaseConfig = {
  apiKey: "AIzaSyAildAu-ikxcHyhvTIK45MGhTudYEAwUlo",
  authDomain: "nexuspms-prototype.firebaseapp.com",
  projectId: "nexuspms-prototype",
  storageBucket: "nexuspms-prototype.firebasestorage.app",
  messagingSenderId: "351173752320",
  appId: "1:351173752320:web:c54b044c2c3faff2350ae5"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);
export const db = getFirestore(app);
export const auth = getAuth(app);
