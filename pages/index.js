import { useState, useEffect } from 'react';
import { db } from '../firebase';
import { collection, onSnapshot, query, orderBy, doc, getDoc } from 'firebase/firestore';

export default function PublicAds() {
  const [ads, setAds] = useState([]);
  const [loading, setLoading] = useState(true);
  const [whatsappNumber, setWhatsappNumber] = useState("96170000000"); // رقم افتراضي لحد ما نقرا من الداتابيز

  useEffect(() => {
    // جلب رقم الواتساب من الإعدادات
    const fetchSettings = async () => {
      const docRef = doc(db, "settings", "app");
      const docSnap = await getDoc(docRef);
      if (docSnap.exists() && docSnap.data().whatsappNumber) {
        setWhatsappNumber(docSnap.data().whatsappNumber);
      }
    };
    fetchSettings();

    // جلب الإعلانات
    const q = query(collection(db, "ads"), orderBy("createdAt", "desc"));
    const unsubscribe = onSnapshot(q, (snapshot) => {
      setAds(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })));
      setLoading(false);
    });
    return () => unsubscribe();
  }, []);

  const handleWhatsApp = (adTitle, adId) => {
    const text = `مرحبا، بدي أستفسر عن: ${adTitle} — رقم الإعلان: ${adId}`;
    window.open(`https://wa.me/${whatsappNumber}?text=${encodeURIComponent(text)}`, '_blank');
  };

  const handleGeneralContact = () => {
    const text = "مرحبا يا أدمن، بدي أنزل إعلان عندكم بالتطبيق.";
    window.open(`https://wa.me/${whatsappNumber}?text=${encodeURIComponent(text)}`, '_blank');
  };

  if (loading) return <div style={{ backgroundColor: '#0f172a', color: 'white', height: '100vh', display: 'flex', justifyContent: 'center', alignItems: 'center', fontSize: '1.5rem', fontWeight: 'bold' }}>جاري التحميل...</div>;

  return (
    <div style={{ background: 'linear-gradient(135deg, #0f172a 0%, #1e1b4b 100%)', minHeight: '100vh', color: 'white', fontFamily: 'system-ui, sans-serif', padding: '20px', paddingBottom: '100px' }} dir="rtl">
      
      {/* CSS for Hover Effects */}
      <style>{`
        .luxury-card { transition: transform 0.3s ease, box-shadow 0.3s ease; }
        .luxury-card:hover { transform: translateY(-5px); box-shadow: 0 10px 25px rgba(59, 130, 246, 0.3); }
        .whatsapp-btn:hover { background-color: #1ebe5d !important; transform: scale(1.02); }
        .floating-btn:hover { transform: scale(1.05); box-shadow: 0 0 20px rgba(37, 211, 102, 0.6); }
      `}</style>

      <header style={{ textAlign: 'center', marginBottom: '40px', paddingTop: '30px' }}>
        <h1 style={{ margin: 0, fontSize: '3rem', fontWeight: '900', background: '-webkit-linear-gradient(45deg, #3b82f6, #8b5cf6)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' }}>
          سوق الإعلانات
        </h1>
        <p style={{ color: '#94a3b8', fontSize: '1.1rem', marginTop: '10px' }}>أفخم الأغراض المعروضة للبيع</p>
      </header>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(320px, 1fr))', gap: '25px', maxWidth: '1200px', margin: '0 auto' }}>
        {ads.length === 0 ? <p style={{ textAlign: 'center', gridColumn: '1/-1', color: '#94a3b8' }}>ما في إعلانات حالياً.</p> : null}
        {ads.map(ad => (
          <div key={ad.id} className="luxury-card" style={{ background: 'rgba(255, 255, 255, 0.05)', backdropFilter: 'blur(10px)', border: '1px solid rgba(255, 255, 255, 0.1)', borderRadius: '16px', overflow: 'hidden' }}>
            {ad.imageUrl ? (
              <img src={ad.imageUrl} alt={ad.title} style={{ width: '100%', height: '220px', objectFit: 'cover' }} />
            ) : (
              <div style={{ width: '100%', height: '220px', backgroundColor: 'rgba(0,0,0,0.3)', display: 'flex', justifyContent: 'center', alignItems: 'center', color: '#64748b' }}>لا توجد صورة</div>
            )}
            <div style={{ padding: '20px' }}>
              <h2 style={{ margin: '0 0 10px 0', fontSize: '1.3rem', fontWeight: 'bold' }}>{ad.title}</h2>
              <p style={{ color: '#cbd5e1', margin: '0 0 20px 0', fontSize: '0.95rem', display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>{ad.description}</p>
              
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
                <span style={{ fontSize: '1.4rem', fontWeight: '900', color: '#10b981' }}>${ad.price}</span>
                <span style={{ color: '#94a3b8', fontSize: '0.9rem', background: 'rgba(255,255,255,0.1)', padding: '5px 10px', borderRadius: '20px' }}>📍 {ad.location}</span>
              </div>

              <button 
                className="whatsapp-btn"
                onClick={() => handleWhatsApp(ad.title, ad.id)}
                style={{ width: '100%', padding: '14px', borderRadius: '10px', border: 'none', backgroundColor: '#25D366', color: 'white', fontSize: '1rem', fontWeight: 'bold', cursor: 'pointer', display: 'flex', justifyContent: 'center', alignItems: 'center', gap: '10px', transition: 'all 0.2s' }}
              >
                <svg width="22" height="22" fill="currentColor" viewBox="0 0 24 24"><path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z"/></svg>
                تواصل عبر واتساب
              </button>
            </div>
          </div>
        ))}
      </div>

      {/* Floating Button for General Contact */}
      <button 
        className="floating-btn"
        onClick={handleGeneralContact}
        style={{ position: 'fixed', bottom: '30px', left: '30px', backgroundColor: '#25D366', color: 'white', border: 'none', borderRadius: '50px', padding: '15px 30px', fontSize: '1.2rem', fontWeight: 'bold', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '10px', boxShadow: '0 4px 15px rgba(0,0,0,0.4)', transition: 'all 0.3s' }}
      >
        <svg width="24" height="24" fill="currentColor" viewBox="0 0 24 24"><path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm5 11h-4v4h-2v-4H7v-2h4V7h2v4h4v2z"/></svg>
        بدك تنزل إعلان؟ راسلنا
      </button>
      
      <div style={{ textAlign: 'center', marginTop: '50px' }}>
        <a href="/admin" style={{ color: '#475569', textDecoration: 'none', fontSize: '0.9rem' }}>دخول الأدمن</a>
      </div>
    </div>
  );
}
