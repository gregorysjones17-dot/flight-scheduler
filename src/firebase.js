import { initializeApp } from 'firebase/app';
import { getFirestore } from 'firebase/firestore';

// Your web app's Firebase configuration
const firebaseConfig = {
  apiKey: "AIzaSyCzx_w1IP7ixtVqGO5CZLuLGwKzSi5JrY8",
  authDomain: "flight-scheduler-1126.firebaseapp.com",
  projectId: "flight-scheduler-1126",
  storageBucket: "flight-scheduler-1126.firebasestorage.app",
  messagingSenderId: "1090254558211",
  appId: "1:1090254558211:web:a5b1797f8ba3a7a1e22a36"
};

const app = initializeApp(firebaseConfig);
export const db = getFirestore(app);
