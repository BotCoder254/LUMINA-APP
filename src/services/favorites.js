import { db, auth } from '../config/firebase';
import { collection, doc, setDoc, deleteDoc, getDocs, getDoc } from 'firebase/firestore';

const FAVORITES_COLLECTION = 'favorites';

export const addToFavorites = async (image) => {
  if (!auth.currentUser) return;
  
  try {
    const favoriteRef = doc(db, FAVORITES_COLLECTION, image.id);
    await setDoc(favoriteRef, {
      userId: auth.currentUser.uid,
      imageId: image.id,
      url: image.url,
      thumb: image.thumb,
      user: image.user,
      description: image.description,
      addedAt: new Date().toISOString(),
    });
  } catch (error) {
    console.error('Error adding to favorites:', error);
    throw error;
  }
};

export const removeFromFavorites = async (imageId) => {
  if (!auth.currentUser) return;

  try {
    const favoriteRef = doc(db, FAVORITES_COLLECTION, imageId);
    await deleteDoc(favoriteRef);
  } catch (error) {
    console.error('Error removing from favorites:', error);
    throw error;
  }
};

export const getFavorites = async () => {
  if (!auth.currentUser) return [];

  try {
    const favoritesRef = collection(db, FAVORITES_COLLECTION);
    const snapshot = await getDocs(favoritesRef);
    return snapshot.docs
      .map(doc => ({ id: doc.id, ...doc.data() }))
      .filter(fav => fav.userId === auth.currentUser.uid);
  } catch (error) {
    console.error('Error getting favorites:', error);
    return [];
  }
};

export const checkIsFavorite = async (imageId) => {
  if (!auth.currentUser) return false;

  try {
    const favoriteRef = doc(db, FAVORITES_COLLECTION, imageId);
    const docSnap = await getDoc(favoriteRef);
    return docSnap.exists() && docSnap.data().userId === auth.currentUser.uid;
  } catch (error) {
    console.error('Error checking favorite status:', error);
    return false;
  }
};
