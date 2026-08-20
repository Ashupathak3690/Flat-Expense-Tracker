import React, { createContext, useContext, useEffect, useState } from 'react';
import { 
  User, 
  onAuthStateChanged, 
  signInWithPopup, 
  signInWithRedirect,
  getRedirectResult,
  signInWithEmailAndPassword, 
  createUserWithEmailAndPassword, 
  signOut as fbSignOut, 
  updateProfile 
} from 'firebase/auth';
import { 
  doc, 
  getDoc, 
  setDoc, 
  collection, 
  query, 
  where, 
  getDocs, 
  onSnapshot,
  serverTimestamp 
} from 'firebase/firestore';
import { auth, db, googleProvider } from '../services/firebase';
import { UserProfile, Household, HouseholdMember } from '../types';

interface AuthContextType {
  user: User | null;
  profile: UserProfile | null;
  activeHousehold: Household | null;
  members: HouseholdMember[];
  loading: boolean;
  isOffline: boolean;
  signInWithGoogle: () => Promise<void>;
  signInWithEmail: (email: string, pass: string) => Promise<void>;
  signUpWithEmail: (email: string, pass: string, name: string) => Promise<void>;
  signOut: () => Promise<void>;
  createHousehold: (name: string) => Promise<string>;
  joinHouseholdByCode: (inviteCode: string) => Promise<string>;
  switchHousehold: (householdId: string) => Promise<void>;
  refreshProfile: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [activeHousehold, setActiveHousehold] = useState<Household | null>(null);
  const [members, setMembers] = useState<HouseholdMember[]>([]);
  const [loading, setLoading] = useState(true);
  const [isOffline, setIsOffline] = useState(!navigator.onLine);

  useEffect(() => {
    const handleOnline = () => setIsOffline(false);
    const handleOffline = () => setIsOffline(true);

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  // Listen to Auth State and Redirect Results
  useEffect(() => {
    // Check for redirect result on app startup (for mobile redirect auth)
    getRedirectResult(auth)
      .then(async (res) => {
        if (res?.user) {
          await loadUserProfile(res.user);
        }
      })
      .catch((err) => {
        console.warn('Redirect auth result check:', err);
      });

    let unsubUserDoc: (() => void) | null = null;

    const unsubscribeAuth = onAuthStateChanged(auth, async (currentUser) => {
      setUser(currentUser);
      if (currentUser) {
        // Real-time listener for user profile document
        const userDocRef = doc(db, 'users', currentUser.uid);
        unsubUserDoc = onSnapshot(userDocRef, async (userSnap) => {
          if (userSnap.exists()) {
            const uData = userSnap.data() as UserProfile;
            setProfile(uData);
            setLoading(false);
          } else {
            // Document does not exist yet; create initial profile
            const newProfile: UserProfile = {
              uid: currentUser.uid,
              name: currentUser.displayName || currentUser.email?.split('@')[0] || 'Roommate',
              email: currentUser.email || '',
              photoURL: currentUser.photoURL || '',
              createdAt: Date.now(),
              householdIds: [],
            };
            await setDoc(userDocRef, newProfile);
            setProfile(newProfile);
            setLoading(false);
          }
        }, (err) => {
          console.warn('User profile realtime listener notice:', err);
          setLoading(false);
        });
      } else {
        if (unsubUserDoc) {
          unsubUserDoc();
          unsubUserDoc = null;
        }
        setProfile(null);
        setActiveHousehold(null);
        setMembers([]);
        setLoading(false);
      }
    });

    return () => {
      unsubscribeAuth();
      if (unsubUserDoc) unsubUserDoc();
    };
  }, []);

  // Listen to active household & members in real-time
  useEffect(() => {
    if (!profile?.activeHouseholdId) {
      setActiveHousehold(null);
      setMembers([]);
      return;
    }

    const householdRef = doc(db, 'households', profile.activeHouseholdId);
    const unsubHousehold = onSnapshot(householdRef, (snapshot) => {
      if (snapshot.exists()) {
        const data = snapshot.data();
        setActiveHousehold({
          id: snapshot.id,
          name: data.name || 'Flat Group',
          inviteCode: data.inviteCode || '',
          createdBy: data.createdBy || '',
          createdAt: data.createdAt || Date.now(),
          memberCount: data.memberCount || 1,
        });
      }
    }, (err) => {
      console.warn('Household listener notice:', err);
    });

    const membersRef = collection(db, 'households', profile.activeHouseholdId, 'members');
    const unsubMembers = onSnapshot(membersRef, (snapshot) => {
      const memberList: HouseholdMember[] = [];
      snapshot.forEach((docSnap) => {
        const m = docSnap.data();
        memberList.push({
          uid: docSnap.id,
          name: m.name || 'Roommate',
          email: m.email || '',
          photoURL: m.photoURL || '',
          role: m.role || 'member',
          joinedAt: m.joinedAt || Date.now(),
        });
      });
      setMembers(memberList);
    }, (err) => {
      console.warn('Members listener notice:', err);
    });

    return () => {
      unsubHousehold();
      unsubMembers();
    };
  }, [profile?.activeHouseholdId]);

  const loadUserProfile = async (currentUser: User) => {
    try {
      const userDocRef = doc(db, 'users', currentUser.uid);
      const userSnap = await getDoc(userDocRef);

      if (userSnap.exists()) {
        const uData = userSnap.data() as UserProfile;
        setProfile(uData);
      } else {
        // Create initial profile
        const newProfile: UserProfile = {
          uid: currentUser.uid,
          name: currentUser.displayName || currentUser.email?.split('@')[0] || 'Roommate',
          email: currentUser.email || '',
          photoURL: currentUser.photoURL || '',
          createdAt: Date.now(),
          householdIds: [],
        };
        await setDoc(userDocRef, newProfile);
        setProfile(newProfile);
      }
    } catch (err) {
      console.warn('Error loading user profile:', err);
    } finally {
      setLoading(false);
    }
  };

  const refreshProfile = async () => {
    if (user) {
      await loadUserProfile(user);
    }
  };

  const signInWithGoogle = async () => {
    try {
      setLoading(true);
      // Try popup first (works on standard browsers)
      const res = await signInWithPopup(auth, googleProvider);
      if (res.user) {
        await loadUserProfile(res.user);
      }
    } catch (error: any) {
      console.warn('Popup sign in did not complete, trying redirect fallback:', error);
      const code = error?.code || '';
      // If popup is blocked, disallowed in webview, or not supported, try redirect
      if (
        code === 'auth/popup-blocked' ||
        code === 'auth/cancelled-popup-request' ||
        code === 'auth/operation-not-supported-in-this-environment' ||
        code === 'auth/internal-error'
      ) {
        try {
          await signInWithRedirect(auth, googleProvider);
          return;
        } catch (redirectErr: any) {
          console.error('Redirect sign in also failed:', redirectErr);
          throw redirectErr;
        }
      }
      throw error;
    } finally {
      setLoading(false);
    }
  };

  const signInWithEmail = async (email: string, pass: string) => {
    try {
      setLoading(true);
      const res = await signInWithEmailAndPassword(auth, email, pass);
      if (res.user) {
        await loadUserProfile(res.user);
      }
    } catch (error: any) {
      console.error('Email sign in failed:', error);
      throw error;
    } finally {
      setLoading(false);
    }
  };

  const signUpWithEmail = async (email: string, pass: string, name: string) => {
    try {
      setLoading(true);
      const res = await createUserWithEmailAndPassword(auth, email, pass);
      if (res.user) {
        await updateProfile(res.user, { displayName: name });
        const newProfile: UserProfile = {
          uid: res.user.uid,
          name: name,
          email: email,
          createdAt: Date.now(),
          householdIds: [],
        };
        await setDoc(doc(db, 'users', res.user.uid), newProfile);
        setProfile(newProfile);
      }
    } catch (error: any) {
      console.error('Email sign up failed:', error);
      throw error;
    } finally {
      setLoading(false);
    }
  };

  const signOut = async () => {
    await fbSignOut(auth);
    setProfile(null);
    setActiveHousehold(null);
    setMembers([]);
  };

  const createHousehold = async (name: string): Promise<string> => {
    if (!user || !profile) throw new Error('User not logged in');

    const randomSuffix = Math.random().toString(36).substring(2, 6).toUpperCase();
    const cleanName = name.replace(/[^A-Za-z0-9]/g, '').substring(0, 4).toUpperCase() || 'FLAT';
    const inviteCode = `${cleanName}-${randomSuffix}`;
    const householdRef = doc(collection(db, 'households'));
    const householdId = householdRef.id;

    const newHousehold: Household = {
      id: householdId,
      name,
      inviteCode,
      createdBy: user.uid,
      createdAt: Date.now(),
      memberCount: 1,
    };

    await setDoc(householdRef, newHousehold);

    // Add creator as owner member
    const memberRef = doc(db, 'households', householdId, 'members', user.uid);
    const memberData: HouseholdMember = {
      uid: user.uid,
      name: profile.name || 'Owner',
      email: profile.email || '',
      photoURL: profile.photoURL || '',
      role: 'owner',
      joinedAt: Date.now(),
    };
    await setDoc(memberRef, memberData);

    // Update user profile
    const updatedHouseholdIds = [...(profile.householdIds || []), householdId];
    const userDocRef = doc(db, 'users', user.uid);
    await setDoc(userDocRef, {
      ...profile,
      householdIds: updatedHouseholdIds,
      activeHouseholdId: householdId,
    }, { merge: true });

    setProfile(prev => prev ? {
      ...prev,
      householdIds: updatedHouseholdIds,
      activeHouseholdId: householdId,
    } : null);

    return householdId;
  };

  const joinHouseholdByCode = async (inviteCode: string): Promise<string> => {
    if (!user || !profile) throw new Error('User not logged in');

    const code = inviteCode.trim().toUpperCase();
    const q = query(collection(db, 'households'), where('inviteCode', '==', code));
    const querySnap = await getDocs(q);

    if (querySnap.empty) {
      throw new Error('Invalid invite code. Please double check with your roommates.');
    }

    const householdDoc = querySnap.docs[0];
    const householdId = householdDoc.id;

    // Add user to members subcollection
    const memberRef = doc(db, 'households', householdId, 'members', user.uid);
    const memberData: HouseholdMember = {
      uid: user.uid,
      name: profile.name || user.displayName || 'Roommate',
      email: profile.email || user.email || '',
      photoURL: profile.photoURL || user.photoURL || '',
      role: 'member',
      joinedAt: Date.now(),
    };
    await setDoc(memberRef, memberData);

    // Update user profile activeHouseholdId
    const currentList = profile.householdIds || [];
    const updatedHouseholdIds = currentList.includes(householdId) ? currentList : [...currentList, householdId];
    
    await setDoc(doc(db, 'users', user.uid), {
      ...profile,
      householdIds: updatedHouseholdIds,
      activeHouseholdId: householdId,
    }, { merge: true });

    setProfile(prev => prev ? {
      ...prev,
      householdIds: updatedHouseholdIds,
      activeHouseholdId: householdId,
    } : null);

    return householdId;
  };

  const switchHousehold = async (householdId: string) => {
    if (!user || !profile) return;
    await setDoc(doc(db, 'users', user.uid), {
      activeHouseholdId: householdId,
    }, { merge: true });

    setProfile(prev => prev ? { ...prev, activeHouseholdId: householdId } : null);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        profile,
        activeHousehold,
        members,
        loading,
        isOffline,
        signInWithGoogle,
        signInWithEmail,
        signUpWithEmail,
        signOut,
        createHousehold,
        joinHouseholdByCode,
        switchHousehold,
        refreshProfile,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
