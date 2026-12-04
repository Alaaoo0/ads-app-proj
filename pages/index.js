import { useState, useEffect } from 'react';
import { auth } from '../firebase';
import { signInWithEmailAndPassword, signOut, onAuthStateChanged } from 'firebase/auth';

export default function Home() {
  const [user, setUser] = useState(null);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  
  const [adTitle, setAdTitle] = useState('');
  const [adDesc, setAdDesc] = useState('');

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (currentUser) => {
      setUser(currentUser);
    });
    return () => unsubscribe();
  }, []);

  const handleLogin = async (e) => {
    e.preventDefault();
    try {
      await signInWithEmailAndPassword(auth, email, password);
    } catch (err) {
      // هون غيرنا الرسالة عشان تطلع الخطأ الحقيقي
      setError('الخطأ الحقيقي: ' + err.code); 
      console.error(err);
    }
  };

  const handleLogout = () => signOut(auth);

  if (!user) {
    return (
      <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '100vh', backgroundColor: '#1a1a1a', color: 'white', fontFamily: 'sans-serif' }}>
        <form onSubmit={handleLogin} style={{ display: 'flex', flexDirection: 'column', gap: '15px', padding: '30px', borderRadius: '10px', backgroundColor: '#2a2a2a', width: '350px' }}>
          <h2 style={{ textAlign: 'center', margin: '0 0 10px 0' }}>لوحة تحكم الأدمن</h2>
          {error && <p style={{ color: 'red', fontSize: '14px', margin: 0, textAlign: 'center', wordBreak: 'break-word' }}>{error}</p>}
          <input type="email" placeholder="الإيميل" value={email} onChange={(e) => setEmail(e.target.value)} style={{ padding: '10px', borderRadius: '5px', border: 'none' }} required />
          <input type="password" placeholder="الباسورد" value={password} onChange={(e) => setPassword(e.target.value)} style={{ padding: '10px', borderRadius: '5px', border: 'none' }} required />
          <button type="submit" style={{ padding: '10px', borderRadius: '5px', border: 'none', backgroundColor: '#3b82f6', color: 'white', cursor: 'pointer', fontWeight: 'bold' }}>دخول</button>
        </form>
      </div>
    );
  }

  return (
    <div style={{ padding: '40px', backgroundColor: '#1a1a1a', color: 'white', minHeight: '100vh', fontFamily: 'sans-serif' }} dir="rtl">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '30px', borderBottom: '1px solid #333', paddingBottom: '15px' }}>
        <h1 style={{ margin: 0 }}>مرحبا يا boss man</h1>
        <button onClick={handleLogout} style={{ padding: '8px 15px', borderRadius: '5px', border: 'none', backgroundColor: '#ef4444', color: 'white', cursor: 'pointer', fontWeight: 'bold' }}>تسجيل خروج</button>
      </div>
      <div style={{ backgroundColor: '#2a2a2a', padding: '20px', borderRadius: '10px', maxWidth: '600px' }}>
        <h2>إضافة إعلان جديد</h2>
        <form style={{ display: 'flex', flexDirection: 'column', gap: '15px' }}>
          <input type="text" placeholder="عنوان الغرض" value={adTitle} onChange={(e) => setAdTitle(e.target.value)} style={{ padding: '10px', borderRadius: '5px', border: 'none' }} />
          <textarea placeholder="وصف الغرض" value={adDesc} onChange={(e) => setAdDesc(e.target.value)} style={{ padding: '10px', borderRadius: '5px', border: 'none', minHeight: '100px' }} />
          <button type="button" style={{ padding: '10px', borderRadius: '5px', border: 'none', backgroundColor: '#10b981', color: 'white', cursor: 'pointer', fontWeight: 'bold' }}>حفظ الإعلان (قريباً)</button>
        </form>
      </div>
    </div>
  );
}
