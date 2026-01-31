import { initializeApp } from 'firebase/app';
import { getFirestore } from 'firebase/firestore';
import { getAuth } from 'firebase/auth';

const firebaseConfig = {
  apiKey: "AIzaSyBkkFF0XhNZeWuDmOfEhsgdfX1VBG7WTas",
  authDomain: "kaleidoscope-app-c9e9c.firebaseapp.com",
  projectId: "kaleidoscope-app-c9e9c",
  storageBucket: "kaleidoscope-app-c9e9c.firebasestorage.app",
  messagingSenderId: "305aborede857922961",
  appId: "1:857922961:web:xyz"
};

const app = initializeApp(firebaseConfig);
export const db = getFirestore(app);
export const auth = getAuth(app);
export default app;
