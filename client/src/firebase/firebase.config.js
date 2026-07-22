// Import the functions you need from the SDKs you need
import { initializeApp } from "firebase/app";
import { getAuth } from "firebase/auth";
// TODO: Add SDKs for Firebase products that you want to use
// https://firebase.google.com/docs/web/setup#available-libraries

// Your web app's Firebase configuration
// For Firebase JS SDK v7.20.0 and later, measurementId is optional
const firebaseConfig = {
  apiKey: "AIzaSyAW0pzmwyCWvSHLlS-ZccMQ2_mta_JJrAo",
  authDomain: "restaurant-ed06d.firebaseapp.com",
  projectId: "restaurant-ed06d",
  storageBucket: "restaurant-ed06d.firebasestorage.app",
  messagingSenderId: "899993596144",
  appId: "1:899993596144:web:030491dde74439709fd235",
  measurementId: "G-2KDVFZGS1T"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);
const auth=getAuth(app);

export default auth;