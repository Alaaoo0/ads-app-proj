import { useState, useEffect } from 'react';
import { auth, db } from '../firebase';
import { signInWithEmailAndPassword, signOut, onAuthStateChanged } from 'firebase/auth';
import { collection, addDoc, serverTimestamp, onSnapshot, query, orderBy, deleteDoc, doc, getDoc, setDoc, updateDoc } from 'firebase/firestore';
import { QRCodeSVG } from 'qrcode.react';

export default function Admin() {
  const [user, setUser] = useState(null);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  
  const [toast, setToast] = useState({ show: false, msg: '', type: 'success' });
  const showToast = (msg, type = 'success') => {
    setToast({ show: true, msg, type });
    setTimeout(() => setToast({ show: false, msg: '', type: 'success' }), 3000);
  };

  // إعدادات الموقع
  const [siteTitle, setSiteTitle] = useState('سوق الإعلانات');
  const [siteSubtitle, setSiteSubtitle] = useState('أفضل الأغراض المعروضة للبيع');
  const [whatsappNumber, setWhatsappNumber] = useState('');
  const [siteNotice, setSiteNotice] = useState('');
  const [socialInsta, setSocialInsta] = useState('');
  const [socialFacebook, setSocialFacebook] = useState('');
  const [socialTikTok, setSocialTikTok] = useState('');
  
  const [isSavingSettings, setIsSavingSettings] = useState(false);

  const [categories, setCategories] = useState(['سيارات', 'إلكترونيات', 'عقارات', 'أثاث', 'أخرى']);
  const [newCategory, setNewCategory] = useState('');

  const [adTitle, setAdTitle] = useState('');
  const [adDesc, setAdDesc] = useState('');
  const [adPrice, setAdPrice] = useState('');
  const [adOriginalPrice, setAdOriginalPrice] = useState('');
  const [adTag, setAdTag] = useState('');
  const [adLocation, setAdLocation] = useState('');
  const [adMediaUrls, setAdMediaUrls] = useState('');
  const [adMediaType, setAdMediaType] = useState('image');
  const [adCategory, setAdCategory] = useState('إلكترونيات');
  const [isSavingAd, setIsSavingAd] = useState(false);

  const [editingAd, setEditingAd] = useState(null);
  const [ads, setAds] = useState([]);
  const [adminSearchTerm, setAdminSearchTerm] = useState('');
  
  // رابط التطبيق للـ QR
  const [appUrl, setAppUrl] = useState('');

  useEffect(() => {
    setAppUrl(window.location.origin);

    const unsubscribeAuth = onAuthStateChanged(auth, (currentUser) => {
      setUser(currentUser);
    });
    return () => unsubscribeAuth();
  }, []);

  useEffect(() => {
    if (!user) return;
    
    const q = query(collection(db, "ads"), orderBy("createdAt", "desc"));
    const unsubscribeAds = onSnapshot(q, (snapshot) => {
      setAds(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })));
    });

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
        
        if (docSnap.data().categories) {
          setCategories(docSnap.data().categories);
          setAdCategory(docSnap.data().categories[0] || 'أخرى');
        }
      }
    };
    fetchSettings();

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

  const handleSaveSettings = async (e) => {
    e.preventDefault();
    setIsSavingSettings(true);
    try {
      await setDoc(doc(db, "settings", "app"), { 
        siteTitle, siteSubtitle, whatsappNumber, siteNotice, socialInsta, socialFacebook, socialTikTok
      }, { merge: true });
      showToast('تم حفظ الإعدادات بنجاح!', 'success');
    } catch (err) {
      showToast('خطأ: ' + err.message, 'error');
    }
    setIsSavingSettings(false);
  };

  const handleAddCategory = async (e) => {
    e.preventDefault();
    if (!newCategory.trim()) return;
    if (categories.includes(newCategory.trim())) return showToast('هذا القسم موجود مسبقاً!', 'error');
    
    const updatedCats = [...categories, newCategory.trim()];
    try {
      await setDoc(doc(db, "settings", "app"), { categories: updatedCats }, { merge: true });
      setCategories(updatedCats);
      setNewCategory('');
      showToast('تمت إضافة القسم!', 'success');
    } catch (err) {
      showToast('خطأ: ' + err.message, 'error');
    }
  };

  const handleDeleteCategory = async (catToDelete) => {
    const updatedCats = categories.filter(c => c !== catToDelete);
    try {
      await setDoc(doc(db, "settings", "app"), { categories: updatedCats }, { merge: true });
      setCategories(updatedCats);
      if (adCategory === catToDelete) setAdCategory(updatedCats[0] || '');
      showToast('تم مسح القسم!', 'success');
    } catch (err) {
      showToast('خطأ: ' + err.message, 'error');
    }
  };

  const handleEditClick = (ad) => {
    setEditingAd(ad);
    setAdTitle(ad.title);
    setAdDesc(ad.description);
    setAdPrice(ad.price);
    setAdOriginalPrice(ad.originalPrice || '');
    setAdTag(ad.tag || '');
    setAdLocation(ad.location);
    setAdMediaUrls([ad.mediaUrl, ...(ad.gallery || [])].join('\n'));
    setAdMediaType(ad.mediaType);
    setAdCategory(ad.category);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const cancelEdit = () => {
    setEditingAd(null);
    setAdTitle(''); setAdDesc(''); setAdPrice(''); setAdOriginalPrice(''); setAdTag(''); setAdLocation(''); setAdMediaUrls(''); setAdMediaType('image');
  };

  const handleAddAd = async (e) => {
    e.preventDefault();
    setIsSavingAd(true);

    try {
      const urlsArray = adMediaUrls.split('\n').map(url => url.trim()).filter(url => url !== '');
      if (urlsArray.length === 0) {
        showToast('الرجاء إدخال رابط واحد على الأقل!', 'error');
        setIsSavingAd(false);
        return;
      }

      const adData = {
        title: adTitle,
        description: adDesc,
        price: Number(adPrice),
        originalPrice: adOriginalPrice ? Number(adOriginalPrice) : null,
        tag: adTag,
        location: adLocation,
        mediaUrl: urlsArray[0],
        gallery: urlsArray.slice(1),
        mediaType: adMediaType,
        category: adCategory,
      };

      if (editingAd) {
        await updateDoc(doc(db, "ads", editingAd.id), adData);
        showToast('تم تعديل الإعلان بنجاح!', 'success');
      } else {
        const shortId = Math.floor(1000 + Math.random() * 9000).toString();
        await addDoc(collection(db, "ads"), {
          ...adData, shortId, status: 'available', isFeatured: false, views: 0, createdAt: serverTimestamp()
        });
        showToast('تم حفظ الإعلان الجديد!', 'success');
      }
      
      cancelEdit();
    } catch (err) {
      showToast('خطأ: ' + err.message, 'error');
    }
    setIsSavingAd(false);
  };

  const handleMarkSold = async (id, currentStatus) => {
    try {
      await updateDoc(doc(db, "ads", id), { status: currentStatus === 'sold' ? 'available' : 'sold' });
      showToast(currentStatus === 'sold' ? 'تم إرجاع الإعلان للبيع!' : 'تم وضع علامة تم البيع!', 'success');
    } catch (err) {
      showToast('خطأ: ' + err.message, 'error');
    }
  };

  const handleToggleFeatured = async (id, currentFeatured) => {
    try {
      await updateDoc(doc(db, "ads", id), { isFeatured: !currentFeatured });
      showToast(!currentFeatured ? 'تم تثبيت الإعلان بنجاح!' : 'تم إلغاء تثبيت الإعلان!', 'success');
    } catch (err) {
      showToast('خطأ: ' + err.message, 'error');
    }
  };

  const handleDelete = async (id) => {
    if(window.confirm('متأكد بدك تحذف هالإعلان يا boss man؟')) {
      try {
        await deleteDoc(doc(db, "ads", id));
        showToast('تم حذف الإعلان!', 'success');
      } catch (err) {
        showToast('خطأ بالحذف: ' + err.message, 'error');
      }
    }
  };

  const handleExportCSV = () => {
    const headers = ['رقم الإعلان', 'العنوان', 'السعر', 'القسم', 'الموقع', 'الحالة', 'المشاهدات', 'التاريخ'];
    const csvRows = ads.map(ad => [
      ad.shortId || ad.id,
      `"${ad.title}"`,
      ad.price,
      `"${ad.category}"`,
      `"${ad.location}"`,
      ad.status === 'sold' ? 'تم البيع' : 'متاح',
      ad.views || 0,
      ad.createdAt ? new Date(ad.createdAt.seconds * 1000).toLocaleDateString('ar-EG') : 'غير محدد'
    ]);
    
    const csvContent = [headers.join(','), ...csvRows.map(row => row.join(','))].join('\n');
    const blob = new Blob(['\uFEFF' + csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', 'ads_export.csv');
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  if (!user) {
    return (
      <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '100vh', backgroundColor: '#0f172a', color: 'white', fontFamily: 'system-ui, sans-serif' }}>
        <form onSubmit={handleLogin} style={{ display: 'flex', flexDirection: 'column', gap: '15px', padding: '30px', borderRadius: '10px', backgroundColor: '#1e293b', width: '350px', boxShadow: '0 10px 25px rgba(0,0,0,0.5)' }}>
          <h2 style={{ textAlign: 'center', margin: '0 0 10px 0', color: '#3b82f6' }}>لوحة تحكم الأدمن</h2>
          {error && <p style={{ color: '#ef4444', fontSize: '14px', margin: 0, textAlign: 'center' }}>{error}</p>}
          <input type="email" placeholder="الإيميل" value={email} onChange={(e) => setEmail(e.target.value)} style={{ padding: '12px', borderRadius: '8px', border: '1px solid #334155', backgroundColor: '#0f172a', color: 'white' }} required />
          <input type="password" placeholder="الباسورد" value={password} onChange={(e) => setPassword(e.target.value)} style={{ padding: '12px', borderRadius: '8px', border: '1px solid #334155', backgroundColor: '#0f172a', color: 'white' }} required />
          <button type="submit" style={{ padding: '12px', borderRadius: '8px', border: 'none', backgroundColor: '#3b82f6', color: 'white', cursor: 'pointer', fontWeight: 'bold', fontSize: '16px' }}>دخول</button>
          <a href="/" style={{ color: '#94a3b8', textAlign: 'center', fontSize: '14px', textDecoration: 'none' }}>العودة للرئيسية</a>
        </form>
      </div>
    );
  }

  const totalAds = ads.length;
  const availableAds = ads.filter(a => a.status !== 'sold').length;
  const soldAds = ads.filter(a => a.status === 'sold').length;
  const topAds = [...ads].sort((a,b) => (b.views || 0) - (a.views || 0)).slice(0, 3);

  const filteredAdminAds = ads.filter(ad => {
    const term = adminSearchTerm.trim().toLowerCase();
    if (!term) return true;
    return (
      (ad.title && ad.title.toLowerCase().includes(term)) ||
      (ad.shortId && ad.shortId.toString().includes(term)) ||
      ad.id.toLowerCase().includes(term)
    );
  });

  const categoryStats = categories.map(cat => {
    return { name: cat, count: ads.filter(a => a.category === cat).length };
  }).sort((a, b) => b.count - a.count);
  
  const maxCategoryCount = Math.max(...categoryStats.map(c => c.count), 1);

  return (
    <div style={{ padding: '40px', backgroundColor: '#0f172a', color: 'white', minHeight: '100vh', fontFamily: 'system-ui, sans-serif' }} dir="rtl">
      
      {toast.show && (
        <div style={{ position: 'fixed', top: '20px', left: '50%', transform: 'translateX(-50%)', padding: '15px 30px', borderRadius: '30px', color: 'white', fontWeight: 'bold', zIndex: 9999, backdropFilter: 'blur(10px)', border: '1px solid rgba(255,255,255,0.2)', backgroundColor: toast.type === 'success' ? 'rgba(16, 185, 129, 0.9)' : 'rgba(239, 68, 68, 0.9)', boxShadow: '0 10px 20px rgba(0,0,0,0.3)' }}>
          {toast.msg}
        </div>
      )}

      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '30px', borderBottom: '1px solid #1e293b', paddingBottom: '15px' }}>
        <h1 style={{ margin: 0, color: '#3b82f6' }}>مرحبا يا boss man</h1>
        <div style={{ display: 'flex', gap: '10px' }}>
          <button onClick={handleExportCSV} style={{ padding: '10px 20px', borderRadius: '8px', border: 'none', backgroundColor: '#10b981', color: 'white', cursor: 'pointer', fontWeight: 'bold', display: 'flex', alignItems: 'center', gap: '5px' }}>
            <svg width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4"></path></svg>
            تصدير Excel
          </button>
          <a href="/" style={{ padding: '10px 20px', borderRadius: '8px', textDecoration: 'none', backgroundColor: '#334155', color: 'white', fontWeight: 'bold' }}>الموقع</a>
          <button onClick={handleLogout} style={{ padding: '10px 20px', borderRadius: '8px', border: 'none', backgroundColor: '#ef4444', color: 'white', cursor: 'pointer', fontWeight: 'bold' }}>تسجيل خروج</button>
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '20px', marginBottom: '30px' }}>
        <div style={{ backgroundColor: '#1e293b', padding: '20px', borderRadius: '12px', border: '1px solid #334155', textAlign: 'center' }}>
          <h3 style={{ margin: '0 0 10px 0', color: '#94a3b8', fontSize: '1rem' }}>إجمالي الإعلانات</h3>
          <p style={{ margin: 0, fontSize: '2.5rem', fontWeight: '900', color: '#3b82f6' }}>{totalAds}</p>
        </div>
        <div style={{ backgroundColor: '#1e293b', padding: '20px', borderRadius: '12px', border: '1px solid #334155', textAlign: 'center' }}>
          <h3 style={{ margin: '0 0 10px 0', color: '#94a3b8', fontSize: '1rem' }}>إعلانات متاحة</h3>
          <p style={{ margin: 0, fontSize: '2.5rem', fontWeight: '900', color: '#10b981' }}>{availableAds}</p>
        </div>
        <div style={{ backgroundColor: '#1e293b', padding: '20px', borderRadius: '12px', border: '1px solid #334155', textAlign: 'center' }}>
          <h3 style={{ margin: '0 0 10px 0', color: '#94a3b8', fontSize: '1rem' }}>تم بيعها</h3>
          <p style={{ margin: 0, fontSize: '2.5rem', fontWeight: '900', color: '#ef4444' }}>{soldAds}</p>
        </div>
      </div>

      <div style={{ display: 'flex', gap: '30px', marginBottom: '30px', flexWrap: 'wrap' }}>
        <div style={{ flex: 1, minWidth: '300px', backgroundColor: '#1e293b', padding: '20px', borderRadius: '12px', border: '1px solid #334155' }}>
          <h2 style={{ marginTop: 0, color: '#f59e0b', display: 'flex', alignItems: 'center', gap: '10px' }}>
            🔥 الأكثر تفاعلاً (توب 3)
          </h2>
          <div style={{ display: 'flex', gap: '15px', flexWrap: 'wrap' }}>
            {topAds.map((ad, index) => (
              <div key={ad.id} style={{ flex: 1, minWidth: '150px', backgroundColor: '#0f172a', padding: '15px', borderRadius: '8px', border: '1px solid #475569' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '10px' }}>
                  <span style={{ fontSize: '1.5rem', fontWeight: 'bold', color: index === 0 ? '#fbbf24' : (index === 1 ? '#94a3b8' : '#b45309') }}>#{index + 1}</span>
                  <span style={{ fontSize: '0.9rem', color: '#60a5fa' }}>👁️ {ad.views || 0}</span>
                </div>
                <h4 style={{ margin: '0 0 5px 0', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{ad.title}</h4>
                <p style={{ margin: 0, color: '#10b981', fontWeight: 'bold' }}>${ad.price}</p>
              </div>
            ))}
          </div>
        </div>

        <div style={{ flex: 1, minWidth: '300px', backgroundColor: '#1e293b', padding: '20px', borderRadius: '12px', border: '1px solid #334155' }}>
          <h2 style={{ marginTop: 0, color: '#8b5cf6', display: 'flex', alignItems: 'center', gap: '10px' }}>
            📊 توزيع الإعلانات حسب الأقسام
          </h2>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
            {categoryStats.map(stat => (
              <div key={stat.name} style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                <span style={{ width: '80px', fontSize: '0.9rem', color: '#cbd5e1' }}>{stat.name}</span>
                <div style={{ flex: 1, backgroundColor: '#0f172a', height: '20px', borderRadius: '10px', overflow: 'hidden' }}>
                  <div style={{ height: '100%', width: `${(stat.count / maxCategoryCount) * 100}%`, backgroundColor: '#8b5cf6', borderRadius: '10px', transition: 'width 1s ease' }}></div>
                </div>
                <span style={{ fontSize: '0.9rem', fontWeight: 'bold', color: '#8b5cf6', width: '30px', textAlign: 'left' }}>{stat.count}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div style={{ display: 'flex', gap: '30px', flexWrap: 'wrap' }}>
        <div style={{ flex: '1', minWidth: '300px', display: 'flex', flexDirection: 'column', gap: '30px' }}>
          
          {/* كارت الـ QR */}
          <div style={{ backgroundColor: '#1e293b', padding: '25px', borderRadius: '12px', border: '1px solid #334155', textAlign: 'center' }}>
            <h2 style={{ marginTop: 0, color: '#3b82f6' }}>📱 رمز الـ QR للتطبيق</h2>
            <p style={{ color: '#94a3b8', fontSize: '0.9rem', marginBottom: '20px' }}>اطبع هذا الرمز وعلقه في محلك أو شاركه مع زبائنك.</p>
            <div style={{ backgroundColor: 'white', padding: '15px', borderRadius: '10px', display: 'inline-block', boxShadow: '0 10px 25px rgba(0,0,0,0.5)' }}>
              {appUrl && <QRCodeSVG value={appUrl} size={180} />}
            </div>
            <p style={{ margin: '15px 0 0 0', fontSize: '0.9rem', color: '#60a5fa', fontWeight: 'bold', wordBreak: 'break-all' }}>{appUrl}</p>
          </div>

          <div style={{ backgroundColor: '#1e293b', padding: '25px', borderRadius: '12px', border: '1px solid #334155' }}>
            <h2 style={{ marginTop: 0, color: '#f59e0b' }}>⚙️ إعدادات الموقع</h2>
            <form onSubmit={handleSaveSettings} style={{ display: 'flex', flexDirection: 'column', gap: '15px' }}>
              <label style={{ color: '#cbd5e1', fontSize: '0.9rem' }}>اسم التطبيق (العنوان الرئيسي):</label>
              <input type="text" value={siteTitle} onChange={(e) => setSiteTitle(e.target.value)} style={{ padding: '12px', borderRadius: '8px', border: '1px solid #334155', backgroundColor: '#0f172a', color: 'white' }} required />

              <label style={{ color: '#cbd5e1', fontSize: '0.9rem' }}>العنوان الفرعي:</label>
              <input type="text" value={siteSubtitle} onChange={(e) => setSiteSubtitle(e.target.value)} style={{ padding: '12px', borderRadius: '8px', border: '1px solid #334155', backgroundColor: '#0f172a', color: 'white' }} />

              <label style={{ color: '#cbd5e1', fontSize: '0.9rem' }}>رقم الواتساب:</label>
              <input type="text" placeholder="مثلاً: 96170123456" value={whatsappNumber} onChange={(e) => setWhatsappNumber(e.target.value)} style={{ padding: '12px', borderRadius: '8px', border: '1px solid #334155', backgroundColor: '#0f172a', color: 'white' }} required />
              
              <label style={{ color: '#cbd5e1', fontSize: '0.9rem' }}>رسالة أعلى الموقع (اختياري):</label>
              <textarea placeholder="مثلاً: أهلاً بكم..." value={siteNotice} onChange={(e) => setSiteNotice(e.target.value)} style={{ padding: '12px', borderRadius: '8px', border: '1px solid #334155', backgroundColor: '#0f172a', color: 'white', minHeight: '60px' }} />

              <label style={{ color: '#cbd5e1', fontSize: '0.9rem' }}>روابط السوشيال ميديا (تظهر بالأسفل):</label>
              <input type="url" placeholder="رابط الانستغرام" value={socialInsta} onChange={(e) => setSocialInsta(e.target.value)} style={{ padding: '12px', borderRadius: '8px', border: '1px solid #334155', backgroundColor: '#0f172a', color: 'white' }} />
              <input type="url" placeholder="رابط الفيسبوك" value={socialFacebook} onChange={(e) => setSocialFacebook(e.target.value)} style={{ padding: '12px', borderRadius: '8px', border: '1px solid #334155', backgroundColor: '#0f172a', color: 'white' }} />
              <input type="url" placeholder="رابط التيك توك" value={socialTikTok} onChange={(e) => setSocialTikTok(e.target.value)} style={{ padding: '12px', borderRadius: '8px', border: '1px solid #334155', backgroundColor: '#0f172a', color: 'white' }} />

              <button type="submit" disabled={isSavingSettings} style={{ padding: '10px', borderRadius: '8px', border: 'none', backgroundColor: '#f59e0b', color: 'white', cursor: 'pointer', fontWeight: 'bold' }}>
                {isSavingSettings ? 'جاري الحفظ...' : 'تحديث الإعدادات'}
              </button>
            </form>
          </div>

          <div style={{ backgroundColor: '#1e293b', padding: '25px', borderRadius: '12px', border: '1px solid #334155' }}>
            <h2 style={{ marginTop: 0, color: '#8b5cf6' }}>📁 إدارة الأقسام</h2>
            <form onSubmit={handleAddCategory} style={{ display: 'flex', gap: '10px', marginBottom: '20px' }}>
              <input type="text" placeholder="اسم القسم..." value={newCategory} onChange={(e) => setNewCategory(e.target.value)} style={{ padding: '12px', borderRadius: '8px', border: '1px solid #334155', backgroundColor: '#0f172a', color: 'white', flex: 1 }} />
              <button type="submit" style={{ padding: '12px 20px', borderRadius: '8px', border: 'none', backgroundColor: '#8b5cf6', color: 'white', cursor: 'pointer', fontWeight: 'bold' }}>إضافة</button>
            </form>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '10px' }}>
              {categories.map(cat => (
                <div key={cat} style={{ backgroundColor: '#0f172a', padding: '8px 15px', borderRadius: '20px', border: '1px solid #334155', display: 'flex', alignItems: 'center', gap: '10px' }}>
                  <span>{cat}</span>
                  <button type="button" onClick={() => handleDeleteCategory(cat)} style={{ background: 'none', border: 'none', color: '#ef4444', cursor: 'pointer', fontWeight: 'bold', fontSize: '1.2rem', padding: 0 }}>×</button>
                </div>
              ))}
            </div>
          </div>

          <div style={{ backgroundColor: editingAd ? '#1e293b' : '#1e293b', padding: '25px', borderRadius: '12px', border: editingAd ? '2px solid #3b82f6' : '1px solid #334155' }}>
            <h2 style={{ marginTop: 0, color: editingAd ? '#3b82f6' : 'white' }}>
              {editingAd ? '✏️ تعديل الإعلان' : 'إضافة إعلان جديد'}
            </h2>
            <form onSubmit={handleAddAd} style={{ display: 'flex', flexDirection: 'column', gap: '15px' }}>
              <input type="text" placeholder="عنوان الغرض" value={adTitle} onChange={(e) => setAdTitle(e.target.value)} style={{ padding: '12px', borderRadius: '8px', border: '1px solid #334155', backgroundColor: '#0f172a', color: 'white' }} required />
              <textarea placeholder="وصف الغرض" value={adDesc} onChange={(e) => setAdDesc(e.target.value)} style={{ padding: '12px', borderRadius: '8px', border: '1px solid #334155', backgroundColor: '#0f172a', color: 'white', minHeight: '80px' }} required />
              <div style={{ display: 'flex', gap: '10px' }}>
                <input type="number" placeholder="السعر ($)" value={adPrice} onChange={(e) => setAdPrice(e.target.value)} style={{ padding: '12px', borderRadius: '8px', border: '1px solid #334155', backgroundColor: '#0f172a', color: 'white', flex: 1 }} required />
                <input type="number" placeholder="قبل الخصم" value={adOriginalPrice} onChange={(e) => setAdOriginalPrice(e.target.value)} style={{ padding: '12px', borderRadius: '8px', border: '1px solid #334155', backgroundColor: '#0f172a', color: 'white', flex: 1 }} />
              </div>
              <div style={{ display: 'flex', gap: '10px' }}>
                <input type="text" placeholder="الموقع" value={adLocation} onChange={(e) => setAdLocation(e.target.value)} style={{ padding: '12px', borderRadius: '8px', border: '1px solid #334155', backgroundColor: '#0f172a', color: 'white', flex: 1 }} required />
                <select value={adTag} onChange={(e) => setAdTag(e.target.value)} style={{ padding: '12px', borderRadius: '8px', border: '1px solid #334155', backgroundColor: '#0f172a', color: 'white', flex: 1 }}>
                  <option value="">بدون وسم</option>
                  <option value="🔥 صفقة ساخنة">🔥 صفقة ساخنة</option>
                  <option value="⚡ عاجل للبيع">⚡ عاجل للبيع</option>
                </select>
              </div>
              <select value={adCategory} onChange={(e) => setAdCategory(e.target.value)} style={{ padding: '12px', borderRadius: '8px', border: '1px solid #334155', backgroundColor: '#0f172a', color: 'white' }} required>
                {categories.map(cat => <option key={cat} value={cat}>{cat}</option>)}
              </select>
              <div style={{ display: 'flex', gap: '10px', alignItems: 'flex-start' }}>
                <select value={adMediaType} onChange={(e) => setAdMediaType(e.target.value)} style={{ padding: '12px', borderRadius: '8px', border: '1px solid #334155', backgroundColor: '#0f172a', color: 'white', width: '120px', marginTop: '5px' }}>
                  <option value="image">صورة</option>
                  <option value="video">فيديو</option>
                </select>
                <textarea placeholder="روابط الصور..." value={adMediaUrls} onChange={(e) => setAdMediaUrls(e.target.value)} style={{ padding: '12px', borderRadius: '8px', border: '1px solid #334155', backgroundColor: '#0f172a', color: 'white', flex: 1, minHeight: '80px' }} required />
              </div>
              <div style={{ display: 'flex', gap: '10px' }}>
                <button type="submit" disabled={isSavingAd} style={{ flex: 1, padding: '12px', borderRadius: '8px', border: 'none', backgroundColor: isSavingAd ? '#666' : (editingAd ? '#3b82f6' : '#10b981'), color: 'white', cursor: isSavingAd ? 'not-allowed' : 'pointer', fontWeight: 'bold' }}>
                  {isSavingAd ? 'جاري الحفظ...' : (editingAd ? 'حفظ التعديلات' : 'حفظ الإعلان')}
                </button>
                {editingAd && (
                  <button type="button" onClick={cancelEdit} style={{ padding: '12px 20px', borderRadius: '8px', border: '1px solid #ef4444', backgroundColor: 'transparent', color: '#ef4444', cursor: 'pointer', fontWeight: 'bold' }}>إلغاء</button>
                )}
              </div>
            </form>
          </div>

        </div>

        <div style={{ backgroundColor: '#1e293b', padding: '25px', borderRadius: '12px', flex: '1', minWidth: '300px', border: '1px solid #334155' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '15px' }}>
            <h2 style={{ marginTop: 0, marginBottom: 0 }}>الإعلانات ({ads.length})</h2>
          </div>
          <div style={{ marginBottom: '20px' }}>
            <input type="text" placeholder="🔍 بحث..." value={adminSearchTerm} onChange={(e) => setAdminSearchTerm(e.target.value)} style={{ width: '100%', padding: '12px 15px', borderRadius: '8px', border: '1px solid #475569', backgroundColor: '#0f172a', color: 'white', boxSizing: 'border-box' }} />
          </div>
          {ads.length === 0 ? <p style={{ color: '#94a3b8' }}>ما في إعلانات بعد.</p> : null}
          {ads.length > 0 && filteredAdminAds.length === 0 ? <p style={{ color: '#94a3b8' }}>ما في نتائج.</p> : null}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '15px' }}>
            {filteredAdminAds.map(ad => (
              <div key={ad.id} style={{ backgroundColor: '#0f172a', padding: '15px', borderRadius: '10px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', border: ad.isFeatured ? '1px solid #f59e0b' : '1px solid #334155' }}>
                <div>
                  <h3 style={{ margin: '0 0 5px 0', textDecoration: ad.status === 'sold' ? 'line-through' : 'none', opacity: ad.status === 'sold' ? 0.6 : 1 }}>
                    <span style={{ color: '#f59e0b', marginLeft: '5px' }}>#{ad.shortId || '---'}</span> - {ad.title}
                  </h3>
                  <p style={{ margin: 0, color: '#10b981', fontWeight: 'bold' }}>${ad.price} <span style={{color: '#94a3b8', fontSize: '0.8rem'}}>({ad.category})</span></p>
                </div>
                <div style={{ display: 'flex', gap: '5px', flexWrap: 'wrap', justifyContent: 'flex-end' }}>
                  <button onClick={() => handleToggleFeatured(ad.id, ad.isFeatured)} style={{ padding: '8px 15px', borderRadius: '8px', border: '1px solid #f59e0b', backgroundColor: ad.isFeatured ? 'rgba(245, 158, 11, 0.2)' : 'transparent', color: '#f59e0b', cursor: 'pointer', fontWeight: 'bold' }}>{ad.isFeatured ? 'إلغاء' : 'تثبيت'}</button>
                  <button onClick={() => handleEditClick(ad)} style={{ padding: '8px 15px', borderRadius: '8px', border: '1px solid #3b82f6', backgroundColor: 'rgba(59, 130, 246, 0.1)', color: '#60a5fa', cursor: 'pointer', fontWeight: 'bold' }}>تعديل</button>
                  <button onClick={() => handleMarkSold(ad.id, ad.status)} style={{ padding: '8px 15px', borderRadius: '8px', border: 'none', backgroundColor: ad.status === 'sold' ? '#3b82f6' : 'rgba(245, 158, 11, 0.2)', color: ad.status === 'sold' ? 'white' : '#f59e0b', cursor: 'pointer', fontWeight: 'bold' }}>{ad.status === 'sold' ? 'إرجاع' : 'تم البيع'}</button>
                  <button onClick={() => handleDelete(ad.id)} style={{ padding: '8px 15px', borderRadius: '8px', border: '1px solid #ef4444', backgroundColor: 'rgba(239, 68, 68, 0.2)', color: '#ef4444', cursor: 'pointer', fontWeight: 'bold' }}>حذف</button>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
