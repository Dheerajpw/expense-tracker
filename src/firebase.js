// Import the functions you need from the SDKs you need
import { initializeApp } from "firebase/app";
// TODO: Add SDKs for Firebase products that you want to use
// https://firebase.google.com/docs/web/setup#available-libraries
import { getAuth } from "firebase/auth";

// Your web app's Firebase configuration
export const firebaseConfig = {
  apiKey: "AIzaSyC1J2eSVsgkvhYvVb6i8PMt_qjMF10lDLo",
  authDomain: "expense-tracker-e4f19.firebaseapp.com",
  projectId: "expense-tracker-e4f19",
  storageBucket: "expense-tracker-e4f19.firebasestorage.app",
  messagingSenderId: "417817769331",
  appId: "1:417817769331:web:e01d11de1c5f021d160106",
  databaseURL: "https://expense-tracker-e4f19-default-rtdb.asia-southeast1.firebasedatabase.app"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);