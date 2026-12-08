import {
  signInWithEmailAndPassword,
  sendPasswordResetEmail,
  signOut,
} from 'firebase/auth';
import { auth, isFirebaseConfigured } from '../firebase/firebase';
import api from './api';
import { loadDemoState, saveDemoState, appendDemoActivity } from './demoStore';

export const authService = {
  async loginFirebase(email, password) {
    if (!isFirebaseConfigured || !auth) {
      throw new Error('Firebase Web SDK is not configured. Check your .env variables or use Demo Mode.');
    }
    const credential = await signInWithEmailAndPassword(auth, email, password);
    const { data } = await api.get('/auth/me');
    return { firebaseUser: credential.user, profile: data.data };
  },

  async sendPasswordReset(email) {
    if (!isFirebaseConfigured || !auth) {
      throw new Error('Password reset emails require Firebase Auth configuration.');
    }
    await sendPasswordResetEmail(auth, email);
    return true;
  },

  async logoutFirebase() {
    if (isFirebaseConfigured && auth) {
      await signOut(auth);
    }
  },

  async fetchMe() {
    const { data } = await api.get('/auth/me');
    return data.data;
  },

  async updateProfile(isDemo, userId, payload) {
    if (!isDemo) {
      const { data } = await api.post('/auth/profile', payload);
      return data.data;
    }
    const state = loadDemoState();
    const idx = state.employees.findIndex((e) => e.id === userId);
    if (idx === -1) throw new Error('User profile not found.');
    state.employees[idx] = { ...state.employees[idx], ...payload };
    appendDemoActivity(state, {
      eventType: 'Profile updated',
      actor: state.employees[idx],
      description: `Updated user profile details for ${state.employees[idx].fullName}.`,
      entityType: 'user',
      entityId: userId,
    });
    saveDemoState(state);
    return state.employees[idx];
  },
};
