import { initializeApp } from "firebase/app";
import { getFirestore } from "firebase/firestore";

const firebaseConfig = {
  apiKey: "AIzaSyB9lzdVukUhLUYjvPszXfVw96TdFAnPS0Q",
  authDomain: "divine-clone-k7c1c.firebaseapp.com",
  projectId: "divine-clone-k7c1c",
  storageBucket: "divine-clone-k7c1c.firebasestorage.app",
  messagingSenderId: "1038364536804",
  appId: "1:1038364536804:web:1cbffa40f318252bffe1f1"
};

const app = initializeApp(firebaseConfig);

// Initialize Firestore with the specific custom databaseId
export const db = getFirestore(app, "ai-studio-dorvepos-1f74a853-950f-4118-bbd4-fb58a0fa11d6");

