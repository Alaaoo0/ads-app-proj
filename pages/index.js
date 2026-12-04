import { useState, useEffect } from 'react';
import { db } from '../firebase';
import { collection, onSnapshot, query, orderBy } from 'firebase/firestore';

export default function PublicAds() {
  const [ads, setAds] = useState([]);
  const [loading, setLoading] = useState(true);
  const whatsappNumber = "96170000000"; // رقم واتساب مؤقت، رح نخليه يتعدل من لوحة الأدمن بعدين

  useEffect(() => {
    const q = query(collection(db, "ads"), orderBy("createdAt", "desc"));
    const unsubscribe = onSnapshot(q, (snapshot) => {
      setAds(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })));
      setLoading(false);
    });
    return () => unsubscribe();
  }, []);

  const handleWhatsApp = (adTitle, adId) => {
    const text = \`مرحبا، بدي أستفسر عن: \${adTitle} — رقم الإعلان: \${adId}\`;
    window.open(\`https://wa.me/\${whatsappNumber}?text=\${encodeURIComponent(text)}\`, '_blank');
  };

  if (loading) return <div style={{ backgroundColor: '#1a1a1a', color: 'white', height: '100vh', display: 'flex', justifyContent: 'center', alignItems: 'center' }}>جاري التحميل...</div>;

  return (
    <div style={{ backgroundColor: '#121212', minHeight: '100vh', color: 'white', fontFamily: 'sans-serif', padding: '20px' }} dir="rtl">
      <header style={{ textAlign: 'center', marginBottom: '40px', paddingTop: '20px' }}>
        <h1 style={{ margin: 0, fontSize: '2.5rem', color: '#3b82f6' }}>سوق الإعلانات</h1>
        <p style={{ color: '#aaa' }}>أفضل الأغراض المعروضة للبيع</p>
      </header>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))', gap: '20px', maxWidth: '1200px', margin: '0 auto' }}>
        {ads.length === 0 ? <p style={{ textAlign: 'center', gridColumn: '1/-1' }}>ما في إعلانات حالياً.</p> : null}
        {ads.map(ad => (
          <div key={ad.id} style={{ backgroundColor: '#1e1e1e', borderRadius: '12px', overflow: 'hidden', boxShadow: '0 4px 6px rgba(0,0,0,0.3)' }}>
            {ad.imageUrl ? (
              <img src={ad.imageUrl} alt={ad.title} style={{ width: '100%', height: '200px', objectFit: 'cover' }} />
            ) : (
              <div style={{ width: '100%', height: '200px', backgroundColor: '#333', display: 'flex', justifyContent: 'center', alignItems: 'center', color: '#666' }}>لا توجد صورة</div>
            )}
            <div style={{ padding: '20px' }}>
              <h2 style={{ margin: '0 0 10px 0', fontSize: '1.2rem' }}>{ad.title}</h2>
              <p style={{ color: '#aaa', margin: '0 0 15px 0', fontSize: '0.9rem', display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>{ad.description}</p>
              
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '15px' }}>
                <span style={{ fontSize: '1.2rem', fontWeight: 'bold', color: '#10b981' }}>${ad.price}</span>
                <span style={{ color: '#888', fontSize: '0.9rem' }}>📍 {ad.location}</span>
              </div>

              <button 
                onClick={() => handleWhatsApp(ad.title, ad.id)}
                style={{ width: '100%', padding: '12px', borderRadius: '8px', border: 'none', backgroundColor: '#25D366', color: 'white', fontSize: '1rem', fontWeight: 'bold', cursor: 'pointer', display: 'flex', justifyContent: 'center', alignItems: 'center', gap: '10px' }}
              >
                <svg width="20" height="20" fill="currentColor" viewBox="0 0 24 24"><path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z"/></svg>
                تواصل عبر واتساب
              </button>
            </div>
          </div>
        ))}
      </div>
      
      <div style={{ textAlign: 'center', marginTop: '50px' }}>
        <a href="/admin" style={{ color: '#555', textDecoration: 'none', fontSize: '0.8rem' }}>دخول الأدمن</a>
      </div>
    </div>
  );
}
