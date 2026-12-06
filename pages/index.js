import { useState, useEffect } from 'react';
import { useRouter } from 'next/router';
import { db } from '../firebase';
import { collection, onSnapshot, query, orderBy, doc, getDoc, updateDoc, increment } from 'firebase/firestore';
import { QRCodeSVG } from 'qrcode.react';

const getYouTubeId = (url) => {
  if (!url) return null;
  const regExp = /^.*(youtu.be\/|v\/|u\/\w\/|embed\/|watch\?v=|&v=)([^#&?]*).*/;
  const match = url.match(regExp);
  return (match && match[2].length === 11) ? match[2] : null;
};

export default function PublicAds() {
  const router = useRouter();
  const [ads, setAds] = useState([]);
  const [loading, setLoading] = useState(true);
  
  const [siteTitle, setSiteTitle] = useState('سوق الإعلانات');
  const [siteSubtitle, setSiteSubtitle] = useState('أفضل الأغراض المعروضة للبيع');
  const [whatsappNumber, setWhatsappNumber] = useState("96170000000");
  const [siteNotice, setSiteNotice] = useState('');
  const [socialInsta, setSocialInsta] = useState('');
  const [socialFacebook, setSocialFacebook] = useState('');
  const [socialTikTok, setSocialTikTok] = useState('');
  
  const [searchTerm, setSearchTerm] = useState("");
  const [minPrice, setMinPrice] = useState('');
  const [maxPrice, setMaxPrice] = useState('');
  const [selectedCategory, setSelectedCategory] = useState("الكل");
  const [sortBy, setSortBy] = useState("newest");
  
  const [categories, setCategories] = useState(['سيارات', 'إلكترونيات', 'عقارات', 'أثاث', 'أخرى']);
  const [favorites, setFavorites] = useState([]);
  const [recentAds, setRecentAds] = useState([]); 
  
  const [selectedAd, setSelectedAd] = useState(null);
  const [currentImage, setCurrentImage] = useState(null);
  const [showScrollTop, setShowScrollTop] = useState(false);

  const [deferredPrompt, setDeferredPrompt] = useState(null);
  const [showPwaBanner, setShowPwaBanner] = useState(false);

  // حالة الـ QR للتطبيق
  const [showAppQr, setShowAppQr] = useState(false);
  const [appUrl, setAppUrl] = useState('');

  const [toast, setToast] = useState({ show: false, msg: '' });
  const showToast = (msg) => {
    setToast({ show: true, msg });
    setTimeout(() => setToast({ show: false, msg: '' }), 3000);
  };

  useEffect(() => {
    setAppUrl(window.location.origin);

    const savedFavs = JSON.parse(localStorage.getItem('fav_ads') || '[]');
    setFavorites(savedFavs);
    
    const savedRecent = JSON.parse(localStorage.getItem('recent_ads') || '[]');
    setRecentAds(savedRecent);

    const fetchSettings = async () => {
      const docRef = doc(db, "settings", "app");
      const docSnap = await getDoc(docRef);
      if (docSnap.exists()) {
        if (docSnap.data().siteTitle) setSiteTitle(docSnap.data().siteTitle);
        if (docSnap.data().siteSubtitle) setSiteSubtitle(docSnap.data().siteSubtitle);
        if (docSnap.data().whatsappNumber) setWhatsappNumber(docSnap.data().whatsappNumber);
        if (docSnap.data().siteNotice) setSiteNotice(docSnap.data().siteNotice);
        if (docSnap.data().socialInsta) setSocialInsta(docSnap.data().socialInsta);
        if (docSnap.data().socialFacebook) setSocialFacebook(docSnap.data().socialFacebook);
        if (docSnap.data().socialTikTok) setSocialTikTok(docSnap.data().socialTikTok);
        if (docSnap.data().categories) setCategories(docSnap.data().categories);
      }
    };
    fetchSettings();

    const q = query(collection(db, "ads"), orderBy("createdAt", "desc"));
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const adsData = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
      setAds(adsData);
      setLoading(false);

      if (router.query.ad) {
        const adIdFromUrl = router.query.ad;
        const foundAd = adsData.find(a => a.id === adIdFromUrl);
        if (foundAd) {
          setSelectedAd(foundAd);
          setCurrentImage(foundAd.mediaUrl);
        }
      }
    });

    const handleScroll = () => {
      if (window.scrollY > 500) {
        setShowScrollTop(true);
      } else {
        setShowScrollTop(false);
      }
    };
    window.addEventListener('scroll', handleScroll);

    const handleBeforeInstallPrompt = (e) => {
      e.preventDefault();
      setDeferredPrompt(e);
      setShowPwaBanner(true);
    };
    window.addEventListener('beforeinstallprompt', handleBeforeInstallPrompt);

    return () => {
      unsubscribe();
      window.removeEventListener('scroll', handleScroll);
      window.removeEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
    };
  }, [router.query.ad]);

  const handleInstallClick = async () => {
    if (deferredPrompt) {
      deferredPrompt.prompt();
      const { outcome } = await deferredPrompt.userChoice;
      if (outcome === 'accepted') setShowPwaBanner(false);
      setDeferredPrompt(null);
    }
  };

  const toggleFavorite = (id) => {
    let newFavs;
    if (favorites.includes(id)) {
      newFavs = favorites.filter(favId => favId !== id);
      showToast('تمت الإزالة من المفضلة');
    } else {
      newFavs = [...favorites, id];
      showToast('تمت الإضافة للمفضلة ❤️');
    }
    setFavorites(newFavs);
    localStorage.setItem('fav_ads', JSON.stringify(newFavs));
  };

  const handleAdClick = async (ad) => {
    setSelectedAd(ad); 
    setCurrentImage(ad.mediaUrl);
    router.push(`?ad=${ad.id}`, undefined, { shallow: true });

    let newRecent = [ad.id, ...recentAds.filter(id => id !== ad.id)].slice(0, 5);
    setRecentAds(newRecent);
    localStorage.setItem('recent_ads', JSON.stringify(newRecent));

    try {
      const adRef = doc(db, "ads", ad.id);
      await updateDoc(adRef, { views: increment(1) });
    } catch (error) {
      console.log("Error updating views", error);
    }
  };

  const closeModal = () => {
    setSelectedAd(null);
    router.push('/', undefined, { shallow: true });
  };

  const handleWhatsApp = async (adTitle, adId, shortId) => {
    const displayId = shortId ? `#${shortId}` : adId;
    const text = `مرحبا، بدي أستفسر عن: ${adTitle} — رقم الإعلان: ${displayId}`;
    window.open(`https://wa.me/${whatsappNumber}?text=${encodeURIComponent(text)}`, '_blank');
  };

  const handlePromote = (ad) => {
    const displayId = ad.shortId ? `#${ad.shortId}` : ad.id;
    const text = `مرحبا يا أدمن، أنا صاحب الإعلان رقم ${displayId} (${ad.title}). بدي ثبّت (أروّج) إعلاني عشان يطلع أول شي. شو التكلفة وكيف بدي أدفع؟`;
    window.open(`https://wa.me/${whatsappNumber}?text=${encodeURIComponent(text)}`, '_blank');
  };

  const handleGeneralContact = () => {
    const text = "مرحبا، بدي أنزل إعلان عندكم بالتطبيق.";
    window.open(`https://wa.me/${whatsappNumber}?text=${encodeURIComponent(text)}`, '_blank');
  };

  const handleReport = (ad) => {
    const displayId = ad.shortId ? `#${ad.shortId}` : ad.id;
    const text = `مرحبا يا أدمن، بدي أبلغ عن الإعلان رقم: ${displayId} (${ad.title}) لأنه مخالف أو فيه مشكلة.`;
    window.open(`https://wa.me/${whatsappNumber}?text=${encodeURIComponent(text)}`, '_blank');
  };

  const handleShare = async (ad, e) => {
    if (e) e.stopPropagation();
    const shareData = {
      title: ad.title,
      text: `شوف هالإعلان: ${ad.title} بسعر $${ad.price}`,
      url: `${window.location.origin}?ad=${ad.id}`
    };
    try {
      if (navigator.share) {
        await navigator.share(shareData);
      } else {
        await navigator.clipboard.writeText(`${shareData.text}\n${shareData.url}`);
        showToast('تم نسخ رابط الإعلان!');
      }
    } catch (err) {
      console.log('Error sharing', err);
    }
  };

  const copyAppLink = () => {
    navigator.clipboard.writeText(appUrl);
    showToast('تم نسخ رابط التطبيق!');
  };

  let filteredAds = ads.filter(ad => {
    const term = searchTerm.trim().toLowerCase();
    const matchesSearch = 
      ad.title.toLowerCase().includes(term) || 
      ad.location.toLowerCase().includes(term) ||
      (ad.shortId && ad.shortId.toString().includes(term.replace('#', '')));
      
    const matchesCategory = selectedCategory === 'الكل' || selectedCategory === 'المفضلة' || ad.category === selectedCategory;
    const matchesFav = selectedCategory !== 'المفضلة' || favorites.includes(ad.id);
    
    const matchesMinPrice = minPrice === '' || ad.price >= Number(minPrice);
    const matchesMaxPrice = maxPrice === '' || ad.price <= Number(maxPrice);

    return matchesSearch && matchesCategory && matchesFav && matchesMinPrice && matchesMaxPrice;
  });

  filteredAds.sort((a, b) => {
    if (a.isFeatured && !b.isFeatured) return -1;
    if (!a.isFeatured && b.isFeatured) return 1;
    
    if (sortBy === 'priceLow') return a.price - b.price;
    if (sortBy === 'priceHigh') return b.price - a.price;
    if (sortBy === 'views') return (b.views || 0) - (a.views || 0);
    return 0;
  });

  const recentAdsDetails = ads.filter(ad => recentAds.includes(ad.id));

  if (loading) return (
    <div style={{ backgroundColor: '#09090b', minHeight: '100vh', padding: '20px', fontFamily: "'Cairo', sans-serif" }}>
      <div style={{ height: '60px', backgroundColor: 'rgba(255,255,255,0.05)', borderRadius: '10px', marginBottom: '20px', animation: 'pulse 1.5s infinite ease-in-out' }}></div>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))', gap: '25px', maxWidth: '1300px', margin: '40px auto' }}>
        {[1, 2, 3, 4, 5, 6].map(i => (
          <div key={i} style={{ backgroundColor: 'rgba(255,255,255,0.05)', height: '350px', borderRadius: '20px', animation: 'pulse 1.5s infinite ease-in-out' }}></div>
        ))}
      </div>
      <style>{`@keyframes pulse { 0% { opacity: 1; } 50% { opacity: 0.5; } 100% { opacity: 1; } }`}</style>
    </div>
  );

  return (
    <div style={{ minHeight: '100vh', color: 'white', fontFamily: "'Cairo', system-ui, sans-serif", paddingBottom: '120px', position: 'relative' }} dir="rtl">
      
      {toast.show && (
        <div style={{ position: 'fixed', top: '20px', left: '50%', transform: 'translateX(-50%)', padding: '12px 25px', borderRadius: '30px', color: 'white', fontWeight: 'bold', zIndex: 9999, backdropFilter: 'blur(10px)', border: '1px solid rgba(255,255,255,0.2)', backgroundColor: 'rgba(59, 130, 246, 0.9)', boxShadow: '0 10px 20px rgba(0,0,0,0.3)', animation: 'slideDown 0.3s ease' }}>
          {toast.msg}
        </div>
      )}

      <div style={{
        position: 'fixed', top: 0, left: 0, right: 0, bottom: 0,
        backgroundImage: 'url(https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?q=80&w=2564&auto=format&fit=crop)', 
        backgroundSize: 'cover', backgroundPosition: 'center', zIndex: -2
      }}></div>
      
      <div style={{
        position: 'fixed', top: 0, left: 0, right: 0, bottom: 0,
        backgroundColor: 'rgba(9, 9, 11, 0.85)', backdropFilter: 'blur(8px)', WebkitBackdropFilter: 'blur(8px)', zIndex: -1
      }}></div>

      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Cairo:wght@400;700;900&display=swap');
        
        @keyframes slideDown { from { top: -50px; opacity: 0; } to { top: 20px; opacity: 1; } }
        @keyframes pulse { 0% { opacity: 1; } 50% { opacity: 0.5; } 100% { opacity: 1; } }
        @keyframes slideUpFade { from { transform: translateY(50px); opacity: 0; } to { transform: translateY(0); opacity: 1; } }

        .card { transition: all 0.4s cubic-bezier(0.175, 0.885, 0.32, 1.275); position: relative; cursor: pointer; }
        .card:hover { transform: translateY(-8px); box-shadow: 0 20px 40px rgba(59, 130, 246, 0.25); border-color: rgba(59, 130, 246, 0.6); }
        .card-img { transition: transform 0.6s ease; }
        .card:hover .card-img { transform: scale(1.05); }
        
        .glass { background: rgba(24, 24, 27, 0.6); backdrop-filter: blur(16px); -webkit-backdrop-filter: blur(16px); border: 1px solid rgba(255, 255, 255, 0.1); }
        
        .btn-wa { transition: all 0.3s ease; position: relative; overflow: hidden; }
        .btn-wa:hover:not(:disabled) { background: #1ebe5d !important; box-shadow: 0 0 20px rgba(37, 211, 102, 0.5); transform: translateY(-2px); }
        
        .float-btn { animation: float 3s ease-in-out infinite; transition: all 0.3s ease; }
        .float-btn:hover { transform: scale(1.05) !important; box-shadow: 0 0 30px rgba(37, 211, 102, 0.7); }
        
        @keyframes float { 0% { transform: translateY(0px); } 50% { transform: translateY(-10px); } 100% { transform: translateY(0px); } }
        
        .badge { position: absolute; top: 15px; right: 15px; padding: 5px 12px; border-radius: 20px; font-size: 0.75rem; font-weight: bold; backdrop-filter: blur(10px); z-index: 10; }
        .search-input { transition: all 0.3s ease; }
        .search-input:focus { outline: none; border-color: #3b82f6; box-shadow: 0 0 15px rgba(59, 130, 246, 0.3); background: rgba(24, 24, 27, 0.95); }
        
        .category-chip { transition: all 0.3s ease; cursor: pointer; white-space: nowrap; }
        .category-chip:hover { background: rgba(59, 130, 246, 0.2); border-color: rgba(59, 130, 246, 0.5); color: #60a5fa; }
        
        .clear-btn { cursor: pointer; transition: color 0.2s; }
        .clear-btn:hover { color: #fff !important; }

        .sold-overlay { position: absolute; inset: 0; background: rgba(0,0,0,0.6); display: flex; justify-content: center; align-items: center; z-index: 20; backdrop-filter: blur(2px); }
        .sold-text { border: 4px solid #ef4444; color: #ef4444; font-size: 2.5rem; font-weight: 900; padding: 10px 30px; transform: rotate(-15deg); border-radius: 10px; letter-spacing: 2px; text-shadow: 0 0 10px rgba(0,0,0,0.8); }
        
        .sort-select { background: rgba(0,0,0,0.4); color: white; border: 1px solid rgba(255,255,255,0.1); padding: 8px 15px; border-radius: 20px; font-family: 'Cairo'; outline: none; cursor: pointer; }
        .sort-select option { background: #18181b; }
        
        .fav-btn { position: absolute; top: 15px; left: 15px; z-index: 30; background: rgba(0,0,0,0.5); border: 1px solid rgba(255,255,255,0.2); border-radius: 50%; width: 40px; height: 40px; display: flex; justify-content: center; align-items: center; cursor: pointer; transition: all 0.3s; backdrop-filter: blur(5px); }
        .fav-btn:hover { transform: scale(1.1); background: rgba(0,0,0,0.8); }

        .featured-card { border: 2px solid #f59e0b !important; box-shadow: 0 0 15px rgba(245, 158, 11, 0.2) !important; }
        .featured-badge { position: absolute; top: 60px; right: 15px; background: linear-gradient(45deg, #f59e0b, #fbbf24); color: black; padding: 4px 10px; border-radius: 10px; font-weight: bold; font-size: 0.8rem; z-index: 10; box-shadow: 0 4px 10px rgba(0,0,0,0.3); }
        
        .tag-badge { position: absolute; top: 100px; right: 15px; background: rgba(239, 68, 68, 0.9); color: white; padding: 4px 10px; border-radius: 10px; font-weight: bold; font-size: 0.8rem; z-index: 10; box-shadow: 0 4px 10px rgba(0,0,0,0.3); backdrop-filter: blur(5px); }

        .discount-badge { position: absolute; bottom: 15px; left: 15px; background: #ef4444; color: white; padding: 5px 10px; border-radius: 8px; font-weight: bold; font-size: 0.9rem; z-index: 10; box-shadow: 0 4px 10px rgba(0,0,0,0.5); }

        .modal-overlay { position: fixed; inset: 0; background: rgba(0,0,0,0.85); backdrop-filter: blur(8px); z-index: 1000; display: flex; justify-content: center; align-items: center; padding: 20px; animation: fadeIn 0.3s ease; }
        .modal-content { width: 100%; maxWidth: 600px; maxHeight: 90vh; overflowY: auto; borderRadius: 20px; position: relative; background: #18181b; border: 1px solid rgba(255,255,255,0.1); animation: slideUp 0.3s ease; }
        
        @keyframes fadeIn { from { opacity: 0; } to { opacity: 1; } }
        @keyframes slideUp { from { transform: translateY(20px); opacity: 0; } to { transform: translateY(0); opacity: 1; } }
        
        .thumbnail { width: 70px; height: 70px; object-fit: cover; border-radius: 8px; cursor: pointer; opacity: 0.6; transition: all 0.2s; border: 2px solid transparent; }
        .thumbnail:hover { opacity: 1; }
        .thumbnail.active { opacity: 1; border-color: #3b82f6; }

        .scroll-top { position: fixed; bottom: 30px; right: 30px; background: rgba(59, 130, 246, 0.8); color: white; border: none; width: 50px; height: 50px; border-radius: 50%; display: flex; justify-content: center; align-items: center; cursor: pointer; backdrop-filter: blur(5px); transition: all 0.3s; z-index: 100; box-shadow: 0 4px 15px rgba(0,0,0,0.3); }
        .scroll-top:hover { background: rgba(59, 130, 246, 1); transform: scale(1.1); }

        .similar-card { min-width: 120px; background: rgba(255,255,255,0.05); border-radius: 10px; padding: 10px; cursor: pointer; border: 1px solid rgba(255,255,255,0.1); transition: all 0.2s; }
        .similar-card:hover { background: rgba(255,255,255,0.1); border-color: #3b82f6; }
        
        .social-icon { color: #a1a1aa; transition: all 0.3s; }
        .social-icon:hover { color: white; transform: scale(1.2); }

        .pwa-banner { position: fixed; bottom: 20px; right: 50%; transform: translateX(50%); background: rgba(24, 24, 27, 0.95); backdrop-filter: blur(10px); border: 1px solid rgba(59, 130, 246, 0.5); padding: 15px 20px; border-radius: 15px; display: flex; align-items: center; gap: 15px; z-index: 1000; box-shadow: 0 10px 30px rgba(0,0,0,0.5); animation: slideUpFade 0.5s ease forwards; }
        .pwa-btn { background: #3b82f6; color: white; border: none; padding: 8px 15px; border-radius: 8px; font-weight: bold; cursor: pointer; transition: all 0.2s; }
        .pwa-btn:hover { background: #2563eb; }
        
        .promote-btn { background: linear-gradient(45deg, #f59e0b, #fbbf24); color: black; border: none; padding: 8px 15px; border-radius: 10px; font-weight: bold; cursor: pointer; display: flex; align-items: center; justify-content: center; gap: 5px; transition: all 0.3s; }
        .promote-btn:hover { transform: scale(1.05); box-shadow: 0 0 15px rgba(245, 158, 11, 0.5); }
        
        .share-app-btn { background: rgba(255,255,255,0.1); border: 1px solid rgba(255,255,255,0.2); color: white; padding: 8px 12px; border-radius: 10px; cursor: pointer; display: flex; align-items: center; gap: 5px; font-weight: bold; font-size: 0.85rem; transition: all 0.3s; }
        .share-app-btn:hover { background: rgba(255,255,255,0.2); transform: scale(1.05); }

        ::-webkit-scrollbar { width: 6px; height: 6px; }
        ::-webkit-scrollbar-track { background: transparent; }
        ::-webkit-scrollbar-thumb { background: #3f3f46; border-radius: 10px; }
      `}</style>

      <header className="glass" style={{ position: 'sticky', top: 0, zIndex: 50, padding: '20px', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '15px', borderBottom: '1px solid rgba(255,255,255,0.1)' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', width: '100%', maxWidth: '800px', alignItems: 'center', flexWrap: 'wrap', gap: '10px' }}>
          
          <div>
            <h1 style={{ margin: 0, fontSize: '2.2rem', fontWeight: '900', background: '-webkit-linear-gradient(45deg, #3b82f6, #8b5cf6, #ec4899)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent', letterSpacing: '-1px' }}>
              {siteTitle}
            </h1>
            <p style={{ margin: 0, fontSize: '0.9rem', color: '#a1a1aa', fontWeight: 'bold' }}>{siteSubtitle}</p>
          </div>
          
          <div style={{ display: 'flex', gap: '10px', alignItems: 'center' }}>
            <button onClick={() => setShowAppQr(true)} className="share-app-btn" title="مشاركة التطبيق">
              <svg width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M12 4v1m6 11h2m-6 0h-2v4m0-11v3m0 0h.01M12 12h4.01M16 20h4M4 12h4m12 0h.01M5 8h2a1 1 0 001-1V5a1 1 0 00-1-1H5a1 1 0 00-1 1v2a1 1 0 001 1zm14 0h2a1 1 0 001-1V5a1 1 0 00-1-1h-2a1 1 0 00-1 1v2a1 1 0 001 1zM5 20h2a1 1 0 001-1v-2a1 1 0 00-1-1H5a1 1 0 00-1 1v2a1 1 0 001 1z"></path></svg>
              QR التطبيق
            </button>
            
            <input type="number" placeholder="أقل سعر $" value={minPrice} onChange={(e) => setMinPrice(e.target.value)} style={{ width: '80px', padding: '8px', borderRadius: '10px', border: '1px solid rgba(255,255,255,0.1)', backgroundColor: 'rgba(0,0,0,0.4)', color: 'white', outline: 'none', fontFamily: 'Cairo' }} />
            <span style={{ color: '#a1a1aa' }}>-</span>
            <input type="number" placeholder="أعلى سعر $" value={maxPrice} onChange={(e) => setMaxPrice(e.target.value)} style={{ width: '80px', padding: '8px', borderRadius: '10px', border: '1px solid rgba(255,255,255,0.1)', backgroundColor: 'rgba(0,0,0,0.4)', color: 'white', outline: 'none', fontFamily: 'Cairo' }} />
            <select value={sortBy} onChange={(e) => setSortBy(e.target.value)} className="sort-select">
              <option value="newest">الأحدث</option>
              <option value="priceLow">الأرخص</option>
              <option value="priceHigh">الأغلى</option>
              <option value="views">الأكثر مشاهدة</option>
            </select>
          </div>
        </div>
        
        <div style={{ position: 'relative', width: '100%', maxWidth: '800px' }}>
          <input 
            type="text" 
            placeholder="ابحث بالاسم، الموقع، أو رقم الإعلان..." 
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="search-input"
            style={{ width: '100%', padding: '15px 50px 15px 50px', borderRadius: '50px', border: '1px solid rgba(255,255,255,0.2)', backgroundColor: 'rgba(0,0,0,0.6)', color: 'white', fontSize: '1rem', boxSizing: 'border-box' }}
          />
          <svg style={{ position: 'absolute', right: '20px', top: '50%', transform: 'translateY(-50%)', color: '#a1a1aa' }} width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"></path></svg>
          
          {searchTerm && (
            <svg onClick={() => setSearchTerm('')} className="clear-btn" style={{ position: 'absolute', left: '20px', top: '50%', transform: 'translateY(-50%)', color: '#a1a1aa', width: '20px', height: '20px' }} fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12"></path></svg>
          )}
        </div>

        <div style={{ display: 'flex', gap: '10px', overflowX: 'auto', width: '100%', maxWidth: '800px', paddingBottom: '5px' }}>
          <div onClick={() => setSelectedCategory('المفضلة')} className="category-chip" style={{ padding: '8px 16px', borderRadius: '20px', border: selectedCategory === 'المفضلة' ? '1px solid #ef4444' : '1px solid rgba(255,255,255,0.2)', fontSize: '0.9rem', color: selectedCategory === 'المفضلة' ? '#f87171' : '#d4d4d8', backgroundColor: selectedCategory === 'المفضلة' ? 'rgba(239, 68, 68, 0.2)' : 'rgba(0,0,0,0.4)', display: 'flex', alignItems: 'center', gap: '5px' }}>
            ❤️ المفضلة
          </div>
          {['الكل', ...categories].map(cat => {
            const count = ads.filter(a => a.category === cat).length;
            return (
              <div key={cat} onClick={() => setSelectedCategory(cat)} className="category-chip" style={{ padding: '8px 16px', borderRadius: '20px', border: selectedCategory === cat ? '1px solid #3b82f6' : '1px solid rgba(255,255,255,0.2)', fontSize: '0.9rem', color: selectedCategory === cat ? '#60a5fa' : '#d4d4d8', backgroundColor: selectedCategory === cat ? 'rgba(59, 130, 246, 0.2)' : 'rgba(0,0,0,0.4)' }}>
                {cat} <span style={{ fontSize: '0.75rem', opacity: 0.7 }}>({cat === 'الكل' ? ads.length : count})</span>
              </div>
            );
          })}
        </div>
      </header>

      {siteNotice && (
        <div className="glass" style={{ maxWidth: '800px', margin: '20px auto 0', padding: '15px 20px', borderRadius: '15px', border: '1px solid rgba(59, 130, 246, 0.3)', backgroundColor: 'rgba(59, 130, 246, 0.1)', display: 'flex', alignItems: 'center', gap: '15px', boxShadow: '0 4px 15px rgba(0,0,0,0.2)' }}>
          <span style={{ fontSize: '1.5rem' }}>📢</span>
          <p style={{ margin: 0, color: '#e4e4e7', fontSize: '1rem', lineHeight: '1.5', fontWeight: 'bold' }}>{siteNotice}</p>
        </div>
      )}

      {recentAdsDetails.length > 0 && (
        <div style={{ maxWidth: '1300px', margin: '20px auto 0', padding: '0 20px' }}>
          <h3 style={{ color: '#a1a1aa', fontSize: '1rem', marginBottom: '15px', display: 'flex', alignItems: 'center', gap: '5px' }}>
            <svg width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z"></path></svg>
            شوهد مؤخراً
          </h3>
          <div style={{ display: 'flex', gap: '15px', overflowX: 'auto', paddingBottom: '10px' }}>
            {recentAdsDetails.map(ad => (
              <div key={ad.id} onClick={() => handleAdClick(ad)} style={{ minWidth: '150px', backgroundColor: 'rgba(24,24,27,0.6)', borderRadius: '10px', padding: '10px', cursor: 'pointer', border: '1px solid rgba(255,255,255,0.1)', display: 'flex', alignItems: 'center', gap: '10px' }}>
                <img src={ad.mediaUrl} style={{ width: '40px', height: '40px', borderRadius: '8px', objectFit: 'cover' }} alt={ad.title} />
                <div>
                  <h4 style={{ margin: 0, fontSize: '0.8rem', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', maxWidth: '80px' }}>{ad.title}</h4>
                  <span style={{ fontSize: '0.8rem', color: '#10b981', fontWeight: 'bold' }}>${ad.price}</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))', gap: '25px', maxWidth: '1300px', margin: '20px auto 40px', padding: '0 20px' }}>
        {filteredAds.length === 0 ? (
          <div style={{ textAlign: 'center', gridColumn: '1/-1', padding: '50px 0', color: '#e4e4e7' }}>
            <svg width="60" height="60" fill="none" stroke="currentColor" strokeWidth="1" viewBox="0 0 24 24" style={{ margin: '0 auto 20px', display: 'block' }}><path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"></path></svg>
            <h3 style={{ fontSize: '1.5rem', margin: '0 0 10px 0' }}>ما في نتائج مطابقة</h3>
            <p style={{ margin: 0, color: '#a1a1aa' }}>جرب تدور على كلمات مفتاحية تانية، أو تأكد من رقم الإعلان.</p>
          </div>
        ) : null}

        {filteredAds.map(ad => {
          const isSold = ad.status === 'sold';
          const isFav = favorites.includes(ad.id);
          const ytId = getYouTubeId(ad.mediaUrl);
          
          let discountPercent = 0;
          if (ad.originalPrice && ad.originalPrice > ad.price) {
            discountPercent = Math.round(((ad.originalPrice - ad.price) / ad.originalPrice) * 100);
          }
          
          return (
          <div key={ad.id} className={`card glass ${ad.isFeatured ? 'featured-card' : ''}`} onClick={() => handleAdClick(ad)} style={{ borderRadius: '20px', overflow: 'hidden', display: 'flex', flexDirection: 'column', opacity: isSold ? 0.7 : 1 }}>
            
            <div style={{ position: 'relative', overflow: 'hidden', height: '200px' }}>
              <div className="badge" style={{ background: ad.mediaType === 'video' ? 'rgba(239, 68, 68, 0.9)' : 'rgba(59, 130, 246, 0.9)' }}>
                {ad.mediaType === 'video' ? '🎥 فيديو' : '📸 صورة'}
              </div>
              
              {ad.isFeatured && <div className="featured-badge">⭐ مميز</div>}
              {ad.tag && <div className="tag-badge">{ad.tag}</div>}

              <div className="fav-btn" onClick={(e) => { e.stopPropagation(); toggleFavorite(ad.id); }}>
                <svg width="24" height="24" fill={isFav ? "#ef4444" : "none"} stroke={isFav ? "#ef4444" : "white"} strokeWidth="2" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M4.318 6.318a4.5 4.5 0 000 6.364L12 20.364l7.682-7.682a4.5 4.5 0 00-6.364-6.364L12 7.636l-1.318-1.318a4.5 4.5 0 00-6.364 0z"></path></svg>
              </div>

              {isSold && (
                <div className="sold-overlay">
                  <div className="sold-text">تم البيع</div>
                </div>
              )}

              {ad.mediaType === 'video' && ytId ? (
                <div style={{ width: '100%', height: '100%', position: 'relative' }}>
                   <img src={`https://img.youtube.com/vi/${ytId}/maxresdefault.jpg`} alt={ad.title} className="card-img" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                   <div style={{ position: 'absolute', top: '50%', left: '50%', transform: 'translate(-50%, -50%)', background: 'rgba(0,0,0,0.6)', borderRadius: '50%', padding: '15px', backdropFilter: 'blur(5px)' }}>
                     <svg width="40" height="40" fill="white" viewBox="0 0 24 24"><path d="M8 5v14l11-7z"/></svg>
                   </div>
                </div>
              ) : ad.mediaType === 'video' ? (
                <video src={ad.mediaUrl} autoPlay loop muted playsInline className="card-img" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
              ) : ad.mediaUrl ? (
                <img src={ad.mediaUrl} alt={ad.title} className="card-img" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
              ) : (
                <div style={{ width: '100%', height: '100%', backgroundColor: '#27272a', display: 'flex', justifyContent: 'center', alignItems: 'center', color: '#71717a' }}>لا توجد وسائط</div>
              )}
              
              {discountPercent > 0 && !isSold && (
                <div className="discount-badge">-{discountPercent}%</div>
              )}
              
              <div style={{ position: 'absolute', bottom: 0, left: 0, right: 0, height: '80px', background: 'linear-gradient(to top, #18181b, transparent)' }}></div>
            </div>

            <div style={{ padding: '20px', display: 'flex', flexDirection: 'column', flex: 1 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '10px' }}>
                <h2 style={{ margin: 0, fontSize: '1.4rem', fontWeight: '700', color: '#f4f4f5', textDecoration: isSold ? 'line-through' : 'none' }}>{ad.title}</h2>
                <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end' }}>
                  {ad.originalPrice && <span style={{ fontSize: '1rem', color: '#a1a1aa', textDecoration: 'line-through' }}>${ad.originalPrice}</span>}
                  <span style={{ fontSize: '1.5rem', fontWeight: '900', color: isSold ? '#71717a' : '#10b981', whiteSpace: 'nowrap' }}>${ad.price}</span>
                </div>
              </div>
              
              <p style={{ color: '#d4d4d8', margin: '0 0 15px 0', fontSize: '0.95rem', lineHeight: '1.5', display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden', flex: 1 }}>{ad.description}</p>
              
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', color: '#a1a1aa', fontSize: '0.9rem', marginBottom: '20px' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '15px' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '5px' }}>
                    <svg width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z"></path><path strokeLinecap="round" strokeLinejoin="round" d="M15 11a3 3 0 11-6 0 3 3 0 016 0z"></path></svg>
                    {ad.location}
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '5px' }} title="عدد المشاهدات">
                    <svg width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z"></path><path strokeLinecap="round" strokeLinejoin="round" d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z"></path></svg>
                    {ad.views || 0}
                  </div>
                </div>
                {ad.category && <span style={{ backgroundColor: 'rgba(255,255,255,0.1)', padding: '4px 10px', borderRadius: '10px', fontSize: '0.8rem', color: '#e4e4e7' }}>{ad.category}</span>}
              </div>

              <div style={{ display: 'flex', gap: '10px' }}>
                <button 
                  className="btn-wa"
                  onClick={(e) => { e.stopPropagation(); handleWhatsApp(ad.title, ad.id, ad.shortId); }}
                  disabled={isSold}
                  style={{ flex: 1, padding: '14px', borderRadius: '12px', border: 'none', backgroundColor: isSold ? '#3f3f46' : '#25D366', color: isSold ? '#a1a1aa' : 'white', fontSize: '1.1rem', fontWeight: 'bold', cursor: isSold ? 'not-allowed' : 'pointer', display: 'flex', justifyContent: 'center', alignItems: 'center', gap: '10px' }}
                >
                  {isSold ? 'تم البيع' : (
                    <>
                      <svg width="24" height="24" fill="currentColor" viewBox="0 0 24 24"><path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z"/></svg>
                      تواصل
                    </>
                  )}
                </button>
                
                <button 
                  onClick={(e) => { e.stopPropagation(); handleShare(ad, e); }}
                  style={{ padding: '14px', borderRadius: '12px', border: '1px solid rgba(255,255,255,0.2)', backgroundColor: 'rgba(255,255,255,0.05)', color: 'white', fontSize: '1.1rem', cursor: 'pointer', display: 'flex', justifyContent: 'center', alignItems: 'center' }}
                  title="مشاركة الإعلان"
                >
                  <svg width="24" height="24" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M8.684 13.342C8.886 12.938 9 12.482 9 12c0-.482-.114-.938-.316-1.342m0 2.684a3 3 0 110-2.684m0 2.684l6.632 3.316m-6.632-6l6.632-3.316m0 0a3 3 0 105.367-2.684 3 3 0 00-5.367 2.684zm0 9.316a3 3 0 105.368 2.684 3 3 0 00-5.368-2.684z"></path></svg>
                </button>
              </div>
            </div>
          </div>
        )})}
      </div>

      {/* نافذة QR التطبيق */}
      {showAppQr && (
        <div className="modal-overlay" onClick={() => setShowAppQr(false)}>
          <div className="modal-content" style={{ maxWidth: '400px', textAlign: 'center', padding: '30px' }} onClick={(e) => e.stopPropagation()}>
            <h2 style={{ marginTop: 0, color: '#3b82f6' }}>📱 شارك التطبيق</h2>
            <p style={{ color: '#a1a1aa', fontSize: '0.9rem', marginBottom: '20px' }}>امسح الرمز بكاميرا تلفونك أو شارك الرابط مع أصحابك.</p>
            
            <div style={{ backgroundColor: 'white', padding: '20px', borderRadius: '15px', display: 'inline-block', marginBottom: '20px', boxShadow: '0 10px 25px rgba(0,0,0,0.5)' }}>
              {appUrl && <QRCodeSVG value={appUrl} size={200} />}
            </div>
            
            <div style={{ display: 'flex', gap: '10px', justifyContent: 'center' }}>
              <button onClick={copyAppLink} style={{ padding: '12px 20px', borderRadius: '10px', border: 'none', backgroundColor: '#3b82f6', color: 'white', fontWeight: 'bold', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '5px' }}>
                <svg width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z"></path></svg>
                نسخ الرابط
              </button>
              <button onClick={() => setShowAppQr(false)} style={{ padding: '12px 20px', borderRadius: '10px', border: '1px solid #ef4444', backgroundColor: 'transparent', color: '#ef4444', fontWeight: 'bold', cursor: 'pointer' }}>
                إغلاق
              </button>
            </div>
          </div>
        </div>
      )}

      {(socialInsta || socialFacebook || socialTikTok) && (
        <div style={{ display: 'flex', justifyContent: 'center', gap: '20px', marginTop: '50px', marginBottom: '20px' }}>
          {socialInsta && (
            <a href={socialInsta} target="_blank" rel="noreferrer" className="social-icon">
              <svg width="30" height="30" fill="currentColor" viewBox="0 0 24 24"><path d="M12 2.163c3.204 0 3.584.012 4.85.07 3.252.148 4.771 1.691 4.919 4.919.058 1.265.069 1.645.069 4.849 0 3.205-.012 3.584-.069 4.849-.149 3.225-1.664 4.771-4.919 4.919-1.266.058-1.644.07-4.85.07-3.204 0-3.584-.012-4.849-.07-3.26-.149-4.771-1.699-4.919-4.92-.058-1.265-.07-1.644-.07-4.849 0-3.204.013-3.583.07-4.849.149-3.227 1.664-4.771 4.919-4.919 1.266-.057 1.645-.069 4.849-.069zm0-2.163c-3.259 0-3.667.014-4.947.072-4.358.2-6.78 2.618-6.98 6.98-.059 1.281-.073 1.689-.073 4.948 0 3.259.014 3.668.072 4.948.2 4.358 2.618 6.78 6.98 6.98 1.281.058 1.689.072 4.948.072 3.259 0 3.668-.014 4.948-.072 4.354-.2 6.782-2.618 6.979-6.98.059-1.28.073-1.689.073-4.948 0-3.259-.014-3.667-.072-4.947-.196-4.354-2.617-6.78-6.979-6.98-1.281-.059-1.69-.073-4.949-.073zm0 5.838c-3.403 0-6.162 2.759-6.162 6.162s2.759 6.163 6.162 6.163 6.162-2.759 6.162-6.163c0-3.403-2.759-6.162-6.162-6.162zm0 10.162c-2.209 0-4-1.79-4-4 0-2.209 1.791-4 4-4s4 1.791 4 4c0 2.21-1.791 4-4 4zm6.406-11.845c-.796 0-1.441.645-1.441 1.44s.645 1.44 1.441 1.44c.795 0 1.439-.645 1.439-1.44s-.644-1.44-1.439-1.44z"/></svg>
            </a>
          )}
          {socialFacebook && (
            <a href={socialFacebook} target="_blank" rel="noreferrer" className="social-icon">
              <svg width="30" height="30" fill="currentColor" viewBox="0 0 24 24"><path d="M9 8h-3v4h3v12h5v-12h3.642l.358-4h-4v-1.667c0-.955.192-1.333 1.115-1.333h2.885v-5h-3.808c-3.596 0-5.192 1.583-5.192 4.615v3.385z"/></svg>
            </a>
          )}
          {socialTikTok && (
            <a href={socialTikTok} target="_blank" rel="noreferrer" className="social-icon">
              <svg width="30" height="30" fill="currentColor" viewBox="0 0 24 24"><path d="M12.525.02c1.31-.02 2.61-.01 3.91-.02.08 1.53.63 3.09 1.75 4.17 1.12 1.11 2.7 1.62 4.24 1.79v4.03c-1.44-.05-2.89-.35-4.2-.97-.57-.26-1.1-.59-1.62-.93-.01 2.92.01 5.84-.02 8.75-.08 1.4-.54 2.79-1.35 3.94-1.31 1.92-3.58 3.17-5.91 3.21-1.43.08-2.86-.31-4.08-1.03-2.02-1.19-3.44-3.37-3.65-5.71-.02-.5-.03-1-.01-1.49.18-1.9 1.12-3.72 2.58-4.96 1.66-1.44 3.98-2.13 6.15-1.72.02 1.48-.04 2.96-.04 4.44-.99-.32-2.15-.23-3.02.37-.63.41-1.11 1.04-1.36 1.75-.21.51-.15 1.07-.14 1.61.24 1.64 1.82 3.02 3.5 2.87 1.12-.01 2.19-.66 2.77-1.61.19-.33.4-.67.41-1.06.1-1.79.06-3.57.07-5.36.01-4.03-.01-8.05.02-12.07z"/></svg>
            </a>
          )}
        </div>
      )}

      {selectedAd && (
        <div className="modal-overlay" onClick={closeModal}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            
            <button onClick={closeModal} style={{ position: 'absolute', top: '15px', right: '15px', zIndex: 10, background: 'rgba(0,0,0,0.6)', border: 'none', color: 'white', width: '40px', height: '40px', borderRadius: '50%', cursor: 'pointer', display: 'flex', justifyContent: 'center', alignItems: 'center', backdropFilter: 'blur(5px)' }}>
              <svg width="24" height="24" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12"></path></svg>
            </button>

            <div style={{ position: 'relative', width: '100%', maxHeight: '400px', overflow: 'hidden', backgroundColor: '#000' }}>
              {selectedAd.mediaType === 'video' ? (
                getYouTubeId(selectedAd.mediaUrl) ? (
                  <iframe width="100%" height="350px" src={`https://www.youtube.com/embed/${getYouTubeId(selectedAd.mediaUrl)}?autoplay=1`} title="YouTube video player" frameBorder="0" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture" allowFullScreen></iframe>
                ) : (
                  <video src={selectedAd.mediaUrl} autoPlay loop controls playsInline style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                )
              ) : currentImage ? (
                <img src={currentImage} alt={selectedAd.title} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
              ) : (
                <div style={{ width: '100%', height: '250px', backgroundColor: '#27272a', display: 'flex', justifyContent: 'center', alignItems: 'center', color: '#71717a' }}>لا توجد وسائط</div>
              )}
            </div>

            {selectedAd.mediaType === 'image' && selectedAd.gallery && selectedAd.gallery.length > 0 && (
              <div style={{ display: 'flex', gap: '10px', overflowX: 'auto', padding: '15px 25px 0 25px', borderBottom: '1px solid rgba(255,255,255,0.1)' }}>
                <img src={selectedAd.mediaUrl} className={`thumbnail ${currentImage === selectedAd.mediaUrl ? 'active' : ''}`} onClick={() => setCurrentImage(selectedAd.mediaUrl)} />
                {selectedAd.gallery.map((img, idx) => (
                  <img key={idx} src={img} className={`thumbnail ${currentImage === img ? 'active' : ''}`} onClick={() => setCurrentImage(img)} />
                ))}
              </div>
            )}

            <div style={{ padding: '25px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '15px' }}>
                <h2 style={{ margin: 0, fontSize: '1.8rem', fontWeight: '700', color: '#f4f4f5' }}>{selectedAd.title}</h2>
                <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end' }}>
                  {selectedAd.originalPrice && <span style={{ fontSize: '1.2rem', color: '#a1a1aa', textDecoration: 'line-through' }}>${selectedAd.originalPrice}</span>}
                  <span style={{ fontSize: '1.8rem', fontWeight: '900', color: '#10b981', whiteSpace: 'nowrap' }}>${selectedAd.price}</span>
                </div>
              </div>

              <div style={{ display: 'flex', gap: '15px', marginBottom: '20px', flexWrap: 'wrap' }}>
                <span style={{ display: 'flex', alignItems: 'center', gap: '5px', color: '#a1a1aa', backgroundColor: 'rgba(255,255,255,0.05)', padding: '6px 12px', borderRadius: '10px' }}>
                  <svg width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z"></path><path strokeLinecap="round" strokeLinejoin="round" d="M15 11a3 3 0 11-6 0 3 3 0 016 0z"></path></svg>
                  {selectedAd.location}
                </span>
                {selectedAd.category && <span style={{ backgroundColor: 'rgba(59, 130, 246, 0.15)', color: '#60a5fa', padding: '6px 12px', borderRadius: '10px' }}>{selectedAd.category}</span>}
                <span style={{ display: 'flex', alignItems: 'center', gap: '5px', color: '#a1a1aa', backgroundColor: 'rgba(255,255,255,0.05)', padding: '6px 12px', borderRadius: '10px' }}>
                  <svg width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z"></path><path strokeLinecap="round" strokeLinejoin="round" d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z"></path></svg>
                  {selectedAd.views || 0} مشاهدة
                </span>
                <span style={{ display: 'flex', alignItems: 'center', gap: '5px', color: '#f59e0b', backgroundColor: 'rgba(245, 158, 11, 0.1)', padding: '6px 12px', borderRadius: '10px', fontWeight: 'bold' }}>
                  رقم الإعلان: #{selectedAd.shortId || '---'}
                </span>
                {selectedAd.tag && <span style={{ display: 'flex', alignItems: 'center', gap: '5px', color: 'white', backgroundColor: 'rgba(239, 68, 68, 0.9)', padding: '6px 12px', borderRadius: '10px', fontWeight: 'bold' }}>{selectedAd.tag}</span>}
              </div>

              <div style={{ backgroundColor: 'rgba(255,255,255,0.03)', padding: '15px', borderRadius: '12px', marginBottom: '25px', border: '1px solid rgba(255,255,255,0.05)' }}>
                <h4 style={{ margin: '0 0 10px 0', color: '#e4e4e7' }}>تفاصيل الإعلان:</h4>
                <p style={{ margin: 0, color: '#d4d4d8', lineHeight: '1.8', whiteSpace: 'pre-wrap' }}>{selectedAd.description}</p>
              </div>

              <div style={{ display: 'flex', gap: '15px', marginBottom: '15px', alignItems: 'center', flexWrap: 'wrap' }}>
                <button 
                  className="btn-wa" 
                  onClick={() => handleWhatsApp(selectedAd.title, selectedAd.id, selectedAd.shortId)} 
                  disabled={selectedAd.status === 'sold'}
                  style={{ flex: 1, minWidth: '200px', padding: '16px', borderRadius: '12px', border: 'none', backgroundColor: selectedAd.status === 'sold' ? '#3f3f46' : '#25D366', color: selectedAd.status === 'sold' ? '#a1a1aa' : 'white', fontSize: '1.2rem', fontWeight: 'bold', cursor: selectedAd.status === 'sold' ? 'not-allowed' : 'pointer', display: 'flex', justifyContent: 'center', alignItems: 'center', gap: '10px' }}
                >
                  {selectedAd.status === 'sold' ? 'تم البيع' : (
                    <>
                      <svg width="26" height="26" fill="currentColor" viewBox="0 0 24 24"><path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z"/></svg>
                      تواصل عبر واتساب
                    </>
                  )}
                </button>
                <div style={{ backgroundColor: 'white', padding: '10px', borderRadius: '10px', display: 'flex', justifyContent: 'center', alignItems: 'center' }}>
                  <QRCodeSVG value={`${window.location.origin}?ad=${selectedAd.id}`} size={60} />
                </div>
              </div>

              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px', flexWrap: 'wrap', gap: '10px' }}>
                {selectedAd.status !== 'sold' ? (
                  <button onClick={() => handlePromote(selectedAd)} className="promote-btn">
                    <svg width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M13 10V3L4 14h7v7l9-11h-7z"></path></svg>
                    روّج إعلانك (ثبته)
                  </button>
                ) : (
                  <span style={{ color: '#a1a1aa', fontSize: '0.9rem', fontWeight: 'bold' }}>❌ لا يمكن ترويج إعلان تم بيعه</span>
                )}
                
                <button onClick={() => handleReport(selectedAd)} style={{ background: 'none', border: 'none', color: '#ef4444', textDecoration: 'underline', fontSize: '0.9rem', cursor: 'pointer' }}>🚩 إبلاغ</button>
              </div>

              {ads.filter(a => a.category === selectedAd.category && a.id !== selectedAd.id).length > 0 && (
                <div style={{ borderTop: '1px solid rgba(255,255,255,0.1)', paddingTop: '20px' }}>
                  <h4 style={{ margin: '0 0 15px 0', color: '#e4e4e7', fontSize: '1.1rem' }}>إعلانات مشابهة:</h4>
                  <div style={{ display: 'flex', gap: '10px', overflowX: 'auto', paddingBottom: '10px' }}>
                    {ads.filter(a => a.category === selectedAd.category && a.id !== selectedAd.id).slice(0, 4).map(simAd => (
                      <div key={simAd.id} onClick={() => handleAdClick(simAd)} className="similar-card">
                        <img src={simAd.mediaUrl} alt={simAd.title} style={{ width: '100%', height: '60px', objectFit: 'cover', borderRadius: '5px', marginBottom: '5px' }} />
                        <h5 style={{ margin: '0 0 5px 0', fontSize: '0.8rem', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{simAd.title}</h5>
                        <span style={{ fontSize: '0.8rem', color: '#10b981', fontWeight: 'bold' }}>${simAd.price}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {showPwaBanner && (
        <div className="pwa-banner">
          <div style={{ fontSize: '1.5rem' }}>📱</div>
          <div>
            <h4 style={{ margin: '0 0 5px 0', color: 'white', fontSize: '0.95rem' }}>ثبت التطبيق على شاشتك!</h4>
            <p style={{ margin: 0, color: '#a1a1aa', fontSize: '0.8rem' }}>تجربة أسرع وأسهل بدون متصفح.</p>
          </div>
          <button onClick={handleInstallClick} className="pwa-btn">تثبيت</button>
          <button onClick={() => setShowPwaBanner(false)} style={{ background: 'none', border: 'none', color: '#71717a', cursor: 'pointer', fontSize: '1.2rem', padding: '0 5px' }}>×</button>
        </div>
      )}

      {showScrollTop && (
        <button className="scroll-top" onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })} title="الرجوع للأعلى">
          <svg width="24" height="24" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M5 10l7-7m0 0l7 7m-7-7v18"></path></svg>
        </button>
      )}

      <button className="float-btn" onClick={handleGeneralContact} style={{ position: 'fixed', bottom: '30px', left: '30px', backgroundColor: '#25D366', color: 'white', border: 'none', borderRadius: '50px', padding: '16px 32px', fontSize: '1.2rem', fontWeight: 'bold', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '12px', boxShadow: '0 10px 25px rgba(37, 211, 102, 0.4)', zIndex: 100 }}>
        <svg width="26" height="26" fill="currentColor" viewBox="0 0 24 24"><path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm5 11h-4v4h-2v-4H7v-2h4V7h2v4h4v2z"/></svg>
        بدك تنزل إعلان؟ راسلنا
      </button>
      
      <div style={{ textAlign: 'center', marginTop: '50px', paddingBottom: '20px' }}>
        <a href="/admin" style={{ color: '#52525b', textDecoration: 'none', fontSize: '0.9rem', transition: 'color 0.3s' }}>دخول الأدمن</a>
      </div>
    </div>
  );
}
