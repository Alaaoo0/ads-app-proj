import { useState } from 'react';
import { auth } from '../firebase';
import { signInWithEmailAndPassword } from 'firebase/auth';

export default function Home() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');

  const handleLogin = async (e) => {
    e.preventDefault();
    try {
      await signInWithEmailAndPassword(auth, email, password);
      alert('تم تسجيل الدخول بنجاح يا boss man!');
    } catch (err) {
      setError('إيميل أو باسورد غلط. تأكد منهم.');
    }
  };

  return (
    <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '100vh', backgroundColor: '#1a1a1a', color: 'white', fontFamily: 'sans-serif' }}>
      <form onSubmit={handleLogin} style={{ display: 'flex', flexDirection: 'column', gap: '15px', padding: '30px', borderRadius: '10px', backgroundColor: '#2a2a2a', width: '300px' }}>
        <h2 style={{ textAlign: 'center', margin: '0 0 10px 0' }}>لوحة تحكم الأدمن</h2>
        {error && <p style={{ color: 'red', fontSize: '14px', margin: 0, textAlign: 'center' }}>{error}</p>}
        <input 
          type="email" 
          placeholder="الإيميل" 
          value={email} 
          onChange={(e) => setEmail(e.target.value)} 
          style={{ padding: '10px', borderRadius: '5px', border: 'none' }}
          required 
        />
        <input 
          type="password" 
          placeholder="الباسورد" 
          value={password} 
          onChange={(e) => setPassword(e.target.value)} 
          style={{ padding: '10px', borderRadius: '5px', border: 'none' }}
          required 
        />
        <button type="submit" style={{ padding: '10px', borderRadius: '5px', border: 'none', backgroundColor: '#3b82f6', color: 'white', cursor: 'pointer', fontWeight: 'bold' }}>
          دخول
        </button>
      </form>
    </div>
  );
}
