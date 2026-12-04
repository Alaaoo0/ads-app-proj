import { useState, useEffect } from 'react';
import { auth, db } from '../firebase';
import { signInWithEmailAndPassword, signOut, onAuthStateChanged } from 'firebase/auth';
import { collection, addDoc, serverTimestamp, onSnapshot, query, orderBy, deleteDoc, doc } from 'firebase/firestore';

export default function Admin() {
  const [user, setUser] = useState(null);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  
  // Ad Form States
  const [adTitle, setAdTitle] = useState('');
  const [adDesc, setAdDesc] = useState('');
  const [adPrice, setAdPrice] = useState('');
  const [adLocation, setAdLocation] = useState('');
  const [adImage, setAdImage] = useState('');
  const [isSaving, setIsSaving] = useState(false);

  // Ads List State
  const [ads, setAds] = useState([]);

  useEffect(() => {
    const unsubscribeAuth = onAuthStateChanged(auth, (currentUser) => {
      setUser(currentUser);
    });
    return () => unsubscribeAuth();
  }, []);

  useEffect(() => {
    if (!user) return;
    const q = query(collection(db, "ads"), orderBy("createdAt", "desc"));
    const unsubscribeAds = onSnapshot(q, (snapshot) => {
      const adsData = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
      setAds(adsData);
    });
    return () => unsubscribeAds();
  }, [user]);

  const handleLogin = async (e) => {
    e.preventDefault();
    try {
      await signInWithEmailAndPassword(auth, email, password);
    } catch (err) {
      setError('الخطأ الحقيقي: ' + err.code);
    }
  };

  const handleLogout = () => signOut(auth);

  const handleAddAd = async (e) => {
    e.preventDefault();
    setIsSaving(true);
    try {
      await addDoc(collection(db, "ads"), {
        title: adTitle,
        description: adDesc,
        price: Number(adPrice),
        location: adLocation,
        imageUrl: adImage,
        status: 'available',
        createdAt: serverTimestamp()
      });
      alert('تم حفظ الإعلان بنجاح يا boss man!');
      setAdTitle(''); setAdDesc(''); setAdPrice(''); setAdLocation(''); setAdImage('');
    } catch (err) {
      alert('خطأ بالحفظ: ' + err.message);
    }
    setIsSaving(false);
  };

  const handleDelete = async (id) => {
    if(window.confirm('متأكد بدك تحذف هالإعلان يا boss man؟')) {
      try {
        await deleteDoc(doc(db, "ads", id));
        alert('تم الحذف!');
      } catch (err) {
        alert('خطأ بالحذف: ' + err.message);
      }
    }
  };

  if (!user) {
    return (
      <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '100vh', backgroundColor: '#1a1a1a', color: 'white', fontFamily: 'sans-serif' }}>
        <form onSubmit={handleLogin} style={{ display: 'flex', flexDirection: 'column', gap: '15px', padding: '30px', borderRadius: '10px', backgroundColor: '#2a2a2a', width: '350px' }}>
          <h2 style={{ textAlign: 'center', margin: '0 0 10px 0' }}>لوحة تحكم الأدمن</h2>
          {error && <p style={{ color: 'red', fontSize: '14px', margin: 0, textAlign: 'center', wordBreak: 'break-word' }}>{error}</p>}
          <input type="email" placeholder="الإيميل" value={email} onChange={(e) => setEmail(e.target.value)} style={{ padding: '10px', borderRadius: '5px', border: 'none' }} required />
          <input type="password" placeholder="الباسورد" value={password} onChange={(e) => setPassword(e.target.value)} style={{ padding: '10px', borderRadius: '5px', border: 'none' }} required />
          <button type="submit" style={{ padding: '10px', borderRadius: '5px', border: 'none', backgroundColor: '#3b82f6', color: 'white', cursor: 'pointer', fontWeight: 'bold' }}>دخول</button>
          <a href="/" style={{ color: '#aaa', textAlign: 'center', fontSize: '14px', textDecoration: 'none' }}>العودة للرئيسية</a>
        </form>
      </div>
    );
  }

  return (
    <div style={{ padding: '40px', backgroundColor: '#1a1a1a', color: 'white', minHeight: '100vh', fontFamily: 'sans-serif' }} dir="rtl">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '30px', borderBottom: '1px solid #333', paddingBottom: '15px' }}>
        <h1 style={{ margin: 0 }}>مرحبا يا boss man</h1>
        <div style={{ display: 'flex', gap: '10px' }}>
          <a href="/" style={{ padding: '8px 15px', borderRadius: '5px', textDecoration: 'none', backgroundColor: '#3b82f6', color: 'white', fontWeight: 'bold' }}>الموقع</a>
          <button onClick={handleLogout} style={{ padding: '8px 15px', borderRadius: '5px', border: 'none', backgroundColor: '#ef4444', color: 'white', cursor: 'pointer', fontWeight: 'bold' }}>تسجيل خروج</button>
        </div>
      </div>

      <div style={{ display: 'flex', gap: '30px', flexWrap: 'wrap' }}>
        {/* Add Ad Form */}
        <div style={{ backgroundColor: '#2a2a2a', padding: '20px', borderRadius: '10px', flex: '1', minWidth: '300px' }}>
          <h2>إضافة إعلان جديد</h2>
          <form onSubmit={handleAddAd} style={{ display: 'flex', flexDirection: 'column', gap: '15px' }}>
            <input type="text" placeholder="عنوان الغرض" value={adTitle} onChange={(e) => setAdTitle(e.target.value)} style={{ padding: '10px', borderRadius: '5px', border: 'none' }} required />
            <textarea placeholder="وصف الغرض" value={adDesc} onChange={(e) => setAdDesc(e.target.value)} style={{ padding: '10px', borderRadius: '5px', border: 'none', minHeight: '80px' }} required />
            <div style={{ display: 'flex', gap: '10px' }}>
              <input type="number" placeholder="السعر ($)" value={adPrice} onChange={(e) => setAdPrice(e.target.value)} style={{ padding: '10px', borderRadius: '5px', border: 'none', flex: 1 }} required />
              <input type="text" placeholder="الموقع" value={adLocation} onChange={(e) => setAdLocation(e.target.value)} style={{ padding: '10px', borderRadius: '5px', border: 'none', flex: 1 }} required />
            </div>
            <input type="url" placeholder="رابط الصورة المباشر (URL)" value={adImage} onChange={(e) => setAdImage(e.target.value)} style={{ padding: '10px', borderRadius: '5px', border: 'none' }} />
            <button type="submit" disabled={isSaving} style={{ padding: '12px', borderRadius: '5px', border: 'none', backgroundColor: isSaving ? '#666' : '#10b981', color: 'white', cursor: isSaving ? 'not-allowed' : 'pointer', fontWeight: 'bold' }}>
              {isSaving ? 'جاري الحفظ...' : 'حفظ الإعلان'}
            </button>
          </form>
        </div>

        {/* Ads List */}
        <div style={{ backgroundColor: '#2a2a2a', padding: '20px', borderRadius: '10px', flex: '1', minWidth: '300px' }}>
          <h2>الإعلانات الحالية ({ads.length})</h2>
          {ads.length === 0 ? <p>ما في إعلانات بعد.</p> : null}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
            {ads.map(ad => (
              <div key={ad.id} style={{ backgroundColor: '#333', padding: '15px', borderRadius: '8px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <div>
                  <h3 style={{ margin: '0 0 5px 0' }}>{ad.title}</h3>
                  <p style={{ margin: 0, color: '#10b981', fontWeight: 'bold' }}>${ad.price}</p>
                </div>
                <button onClick={() => handleDelete(ad.id)} style={{ padding: '8px 12px', borderRadius: '5px', border: 'none', backgroundColor: '#ef4444', color: 'white', cursor: 'pointer', fontWeight: 'bold' }}>
                  حذف
                </button>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
