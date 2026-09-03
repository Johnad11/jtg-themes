import { initializeApp } from "firebase/app";
import { getAuth } from "firebase/auth";
import { getFirestore } from "firebase/firestore";

// Master JTG Firebase configuration
const firebaseConfig = {
  apiKey: "AIzaSyDDNYlSKPd1Eef8FWCgphONTgWnw9-csrI",
  authDomain: "jtg-journal.firebaseapp.com",
  projectId: "jtg-journal",
  storageBucket: "jtg-journal.firebasestorage.app",
  messagingSenderId: "1051515355764",
  appId: "1:1051515355764:web:0c6c6f7417cb22b44e4721"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);

// Initialize Firebase Authentication & Firestore
export const auth = getAuth(app);
export const db = getFirestore(app);

export default app;
