import { initializeApp } from "firebase/app";
import { getAuth } from "firebase/auth";
import { getFirestore } from "firebase/firestore";

const firebaseConfig = {
  apiKey:  "AIzaSyAgZV8h-4L3daS2cAmX_YDNz0i8qWCgSRQ",
  authDomain: "formulaire1-386d5.firebaseapp.com",
  projectId: "formulaire1-386d5",
  storageBucket: "formulaire1-386d5.firebasestorage.app",
  messagingSenderId: "376260965957",
  appId: "1:376260965957:web:da728553fce263472b952c"
};

const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const db = getFirestore(app);